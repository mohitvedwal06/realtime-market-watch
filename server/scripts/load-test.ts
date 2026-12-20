import { parseArgs } from 'node:util';
import { WebSocket } from 'ws';

const { values } = parseArgs({
  options: {
    clients: { type: 'string', default: '50' },
    seconds: { type: 'string', default: '30' },
    url: { type: 'string', default: 'http://localhost:3000' },
  },
});
const clientCount = Number(values.clients);
const seconds = Number(values.seconds);

const response = await fetch(`${values.url}/api/stocks`);
const stocks = (await response.json()) as { symbol: string }[];
const allSymbols = stocks.map((s) => s.symbol);

let messages = 0;
let wrongStocks = 0;
let errors = 0;
let disconnects = 0;
let delaySum = 0;
let maxDelay = 0;
let updates = 0;
let isFinished = false;
const clientsWithUpdates = new Set<number>();

function pickSymbols() {
  const count = 5 + Math.floor(Math.random() * 6);
  const shuffled = allSymbols
    .map((symbol) => ({ symbol, order: Math.random() }))
    .sort((a, b) => a.order - b.order);
  return shuffled.slice(0, count).map((s) => s.symbol);
}

function openClient(id: number) {
  return new Promise<WebSocket>((resolve) => {
    const symbols = pickSymbols();
    const socket = new WebSocket(`${values.url.replace('http', 'ws')}/ws`);

    socket.on('open', () => {
      socket.send(JSON.stringify({ event: 'subscribe', data: { symbols } }));
      resolve(socket);
    });
    socket.on('message', (text) => {
      const message = JSON.parse(String(text));
      messages++;
      if (message.event === 'error') {
        errors++;
        return;
      }
      for (const stock of message.data) {
        if (!symbols.includes(stock.symbol)) wrongStocks++;
      }
      if (message.event === 'update') {
        const delay = Date.now() - message.ts;
        updates++;
        delaySum += delay;
        maxDelay = Math.max(maxDelay, delay);
        clientsWithUpdates.add(id);
      }
    });
    socket.on('error', () => {
      errors++;
      resolve(socket);
    });
    socket.on('close', () => {
      if (!isFinished) disconnects++;
    });
  });
}

const sockets = await Promise.all(
  Array.from({ length: clientCount }, (_, id) => openClient(id)),
);
// count only what arrives while every client is connected
messages = updates = delaySum = maxDelay = 0;
await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
isFinished = true;
sockets.forEach((s) => s.close());

console.log(`clients            ${clientCount}`);
console.log(`got updates        ${clientsWithUpdates.size}`);
console.log(`duration           ${seconds}s`);
console.log(`messages/sec       ${(messages / seconds).toFixed(0)}`);
console.log(`average delay      ${(delaySum / updates).toFixed(1)} ms`);
console.log(`max delay          ${maxDelay} ms`);
console.log(`errors             ${errors}`);
console.log(`disconnects        ${disconnects}`);
console.log(`wrong stocks       ${wrongStocks}`);
