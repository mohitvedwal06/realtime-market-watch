import { once } from 'node:events';
import { AddressInfo } from 'node:net';
import { INestApplication } from '@nestjs/common';
import { WsAdapter } from '@nestjs/platform-ws';
import { Test } from '@nestjs/testing';
import { WebSocket } from 'ws';
import { AppModule } from '../src/app.module.js';
import { MarketService } from '../src/market/market.service.js';
import { Stock } from '../src/types.js';

type Message = { event: string; data: Stock[] };

describe('MarketGateway', () => {
  let app: INestApplication;
  let market: MarketService;
  let url: string;
  let sockets: WebSocket[];

  beforeEach(async () => {
    // long interval, the tests call tick() themselves
    process.env.TICK_MS = '1000000';
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    app.useWebSocketAdapter(new WsAdapter(app));
    await app.listen(0);

    market = app.get(MarketService);
    const { port } = app.getHttpServer().address() as AddressInfo;
    url = `ws://localhost:${port}/ws`;
    sockets = [];
  });

  afterEach(async () => {
    sockets.forEach((s) => s.terminate());
    await app.close();
  });

  async function connect() {
    const socket = new WebSocket(url);
    sockets.push(socket);
    const messages: Message[] = [];
    socket.on('message', (text) => messages.push(JSON.parse(String(text))));
    await once(socket, 'open');

    function send(event: string, symbols: unknown) {
      socket.send(JSON.stringify({ event, data: { symbols } }));
    }
    // a pong comes back only after the server has read everything sent before it
    async function settle() {
      socket.ping();
      await once(socket, 'pong');
    }
    function updatedSymbols() {
      const updates = messages.filter((m) => m.event === 'update');
      return new Set(updates.flatMap((m) => m.data.map((s) => s.symbol)));
    }
    return { send, settle, messages, updatedSymbols };
  }

  function tickMany() {
    for (let i = 0; i < 30; i++) market.tick();
  }

  it('sends full rows on subscribe, then only updates for those stocks', async () => {
    const client = await connect();
    client.send('subscribe', ['TCS', 'INFY', 'NOPE']);
    await client.settle();

    expect(client.messages).toHaveLength(1);
    expect(client.messages[0].event).toBe('snapshot');
    expect(client.messages[0].data).toEqual(market.getStocks(['TCS', 'INFY']));

    tickMany();
    await client.settle();
    expect(client.updatedSymbols()).toEqual(new Set(['TCS', 'INFY']));
  });

  it('keeps the selections of two clients separate', async () => {
    const first = await connect();
    const second = await connect();
    first.send('subscribe', ['TCS']);
    second.send('subscribe', ['ITC', 'SBIN']);
    await Promise.all([first.settle(), second.settle()]);

    tickMany();
    await Promise.all([first.settle(), second.settle()]);
    expect(first.updatedSymbols()).toEqual(new Set(['TCS']));
    expect(second.updatedSymbols()).toEqual(new Set(['ITC', 'SBIN']));
  });

  it('stops updates after unsubscribe', async () => {
    const client = await connect();
    client.send('subscribe', ['TCS', 'ITC']);
    client.send('unsubscribe', ['TCS']);
    await client.settle();

    tickMany();
    await client.settle();
    expect(client.updatedSymbols()).toEqual(new Set(['ITC']));
  });

  it('answers bad input with an error and keeps working', async () => {
    const client = await connect();
    client.send('subscribe', 'TCS');
    client.send('subscribe', [1, 2]);
    client.send('subscribe', ['TCS']);
    await client.settle();

    const events = client.messages.map((m) => m.event);
    expect(events).toEqual(['error', 'error', 'snapshot']);
  });

  it('sends a slow client full rows once it catches up', async () => {
    const client = await connect();
    const symbols = market.getAllStocks().map((s) => s.symbol);
    client.send('subscribe', symbols);
    await client.settle();

    // nothing is flushed while this loop runs, so the buffer passes the limit
    for (let i = 0; i < 2000; i++) market.tick();
    await client.settle();
    expect(client.messages.length).toBeLessThan(2000);

    market.tick();
    await client.settle();
    const last = client.messages.at(-1);
    expect(last?.event).toBe('snapshot');
    expect(last?.data).toEqual(market.getStocks(symbols));
  });
});
