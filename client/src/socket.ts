import { useSyncExternalStore } from 'react';
import { priceStore } from './priceStore';

type Status = 'connecting' | 'live' | 'offline';

const MAX_RETRY_DELAY = 10_000;

let socket: WebSocket | null = null;
let status: Status = 'connecting';
let selected: string[] = [];
let retryDelay = 1000;
let retryTimer = 0;
const statusListeners = new Set<() => void>();

export function connect() {
  clearTimeout(retryTimer);
  setStatus('connecting');

  const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
  const ws = new WebSocket(`${protocol}://${location.host}/ws`);
  socket = ws;

  ws.onopen = () => {
    retryDelay = 1000;
    setStatus('live');
    send('subscribe', selected);
  };
  ws.onmessage = (e) => {
    const message = JSON.parse(e.data);
    if (message.event === 'snapshot') priceStore.setSnapshot(message.data);
    if (message.event === 'update') priceStore.applyUpdates(message.data);
    if (message.event === 'error') console.warn(message.data.message);
  };
  ws.onclose = () => {
    setStatus('offline');
    retryTimer = window.setTimeout(connect, retryDelay);
    retryDelay = Math.min(retryDelay * 2, MAX_RETRY_DELAY);
  };
}

export function updateSelection(symbols: string[]) {
  const added = symbols.filter((s) => !selected.includes(s));
  const removed = selected.filter((s) => !symbols.includes(s));
  selected = symbols;

  send('subscribe', added);
  send('unsubscribe', removed);
  priceStore.remove(removed);
}

export function refresh() {
  if (status === 'live') {
    // the server sends full rows for newly added stocks, so add them again
    send('unsubscribe', selected);
    send('subscribe', selected);
  } else if (status === 'offline') {
    connect();
  }
}

export function useStatus() {
  return useSyncExternalStore(
    (onChange) => {
      statusListeners.add(onChange);
      return () => statusListeners.delete(onChange);
    },
    () => status,
  );
}

function send(event: 'subscribe' | 'unsubscribe', symbols: string[]) {
  if (symbols.length === 0 || socket?.readyState !== WebSocket.OPEN) return;
  socket.send(JSON.stringify({ event, data: { symbols } }));
}

function setStatus(next: Status) {
  status = next;
  statusListeners.forEach((l) => l());
}
