import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { WebSocket } from 'ws';
import { getConfig } from '../config.js';
import { StockUpdate } from '../types.js';
import { MarketService } from './market.service.js';

const MAX_SYMBOLS = 100;
const MAX_BUFFERED_BYTES = 1024 * 1024;
const PING_INTERVAL_MS = 30_000;

@WebSocketGateway({ path: '/ws', maxPayload: 16 * 1024 })
export class MarketGateway
  implements
    OnModuleInit,
    OnModuleDestroy,
    OnGatewayConnection,
    OnGatewayDisconnect
{
  private logger = new Logger('MarketGateway');
  private maxClients = getConfig().maxClients;
  private clients = new Map<WebSocket, Set<string>>();
  private slowClients = new Set<WebSocket>();
  private waitingForPong = new Set<WebSocket>();
  private pingTimer?: NodeJS.Timeout;

  constructor(private market: MarketService) {}

  get clientCount() {
    return this.clients.size;
  }

  onModuleInit() {
    this.market.onTick((updates) => this.sendUpdates(updates));
    this.pingTimer = setInterval(() => this.pingClients(), PING_INTERVAL_MS);
  }

  onModuleDestroy() {
    clearInterval(this.pingTimer);
  }

  handleConnection(socket: WebSocket) {
    if (this.clients.size >= this.maxClients) {
      this.logger.warn(`Refused a client, already at ${this.maxClients}`);
      socket.close(1013, 'Server is full');
      return;
    }
    this.clients.set(socket, new Set());
    socket.on('pong', () => this.waitingForPong.delete(socket));
  }

  handleDisconnect(socket: WebSocket) {
    this.clients.delete(socket);
    this.slowClients.delete(socket);
    this.waitingForPong.delete(socket);
  }

  @SubscribeMessage('subscribe')
  subscribe(
    @ConnectedSocket() socket: WebSocket,
    @MessageBody() body: unknown,
  ) {
    const followed = this.clients.get(socket);
    if (!followed) return;

    const symbols = readSymbols(body);
    if (!symbols) {
      send(socket, 'error', { message: 'symbols must be a list of strings' });
      return;
    }

    const added = [...new Set(symbols)].filter(
      (s) => this.market.has(s) && !followed.has(s),
    );
    if (followed.size + added.length > MAX_SYMBOLS) {
      send(socket, 'error', {
        message: `You can follow up to ${MAX_SYMBOLS} stocks`,
      });
      return;
    }

    added.forEach((s) => followed.add(s));
    if (added.length > 0) {
      send(socket, 'snapshot', this.market.getStocks(added));
    }
  }

  @SubscribeMessage('unsubscribe')
  unsubscribe(
    @ConnectedSocket() socket: WebSocket,
    @MessageBody() body: unknown,
  ) {
    const followed = this.clients.get(socket);
    readSymbols(body)?.forEach((s) => followed?.delete(s));
  }

  private sendUpdates(updates: StockUpdate[]) {
    // stringify each stock once, however many clients follow it
    const rows = new Map<string, string>();
    for (const update of updates) {
      rows.set(update.symbol, JSON.stringify(update));
    }
    const ts = Date.now();

    for (const [socket, followed] of this.clients) {
      if (socket.readyState !== WebSocket.OPEN) continue;

      if (socket.bufferedAmount > MAX_BUFFERED_BYTES) {
        this.slowClients.add(socket);
        continue;
      }
      if (this.slowClients.delete(socket)) {
        // it missed some updates, so send full rows this time
        send(socket, 'snapshot', this.market.getStocks([...followed]));
        continue;
      }

      const ownRows: string[] = [];
      for (const symbol of followed) {
        const row = rows.get(symbol);
        if (row) ownRows.push(row);
      }
      if (ownRows.length > 0) {
        socket.send(`{"event":"update","ts":${ts},"data":[${ownRows.join()}]}`);
      }
    }
  }

  private pingClients() {
    for (const socket of this.clients.keys()) {
      if (this.waitingForPong.has(socket)) {
        socket.terminate();
      } else {
        this.waitingForPong.add(socket);
        socket.ping();
      }
    }
  }
}

function send(socket: WebSocket, event: string, data: unknown) {
  socket.send(JSON.stringify({ event, data }));
}

function readSymbols(body: unknown): string[] | null {
  if (typeof body !== 'object' || body === null) return null;
  if (!('symbols' in body) || !Array.isArray(body.symbols)) return null;
  if (!body.symbols.every((s) => typeof s === 'string')) return null;
  return body.symbols;
}
