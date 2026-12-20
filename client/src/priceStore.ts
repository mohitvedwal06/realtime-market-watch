import type { Stock, StockUpdate } from './types';

type Listener = () => void;

// Live prices are kept here instead of React state, so a price change only
// re-renders the cells that listen to it.
export class PriceStore {
  private prices = new Map<string, Stock>();
  private listeners = new Map<string, Set<Listener>>();
  private waiting = new Map<string, StockUpdate>();
  private frame = 0;

  subscribe(symbol: string, field: keyof Stock, listener: Listener) {
    const key = `${symbol}:${field}`;
    const listeners = this.listeners.get(key) ?? new Set();
    listeners.add(listener);
    this.listeners.set(key, listeners);

    return () => {
      listeners.delete(listener);
    };
  }

  get(symbol: string, field: keyof Stock) {
    return this.prices.get(symbol)?.[field];
  }

  setSnapshot(stocks: Stock[]) {
    for (const stock of stocks) {
      this.waiting.delete(stock.symbol);
      this.save(stock);
    }
  }

  applyUpdates(updates: StockUpdate[]) {
    for (const update of updates) {
      const earlier = this.waiting.get(update.symbol);
      this.waiting.set(update.symbol, { ...earlier, ...update });
    }
    if (!this.frame) {
      this.frame = requestAnimationFrame(() => this.flush());
    }
  }

  remove(symbols: string[]) {
    for (const symbol of symbols) {
      this.prices.delete(symbol);
      this.waiting.delete(symbol);
    }
  }

  private flush() {
    this.frame = 0;
    for (const update of this.waiting.values()) {
      // ignore late updates for stocks that were just removed
      if (this.prices.has(update.symbol)) this.save(update);
    }
    this.waiting.clear();
  }

  private save(update: StockUpdate) {
    const current = this.prices.get(update.symbol);
    const fields = Object.keys(update) as (keyof Stock)[];
    const changed = fields.filter((f) => current?.[f] !== update[f]);

    this.prices.set(update.symbol, { ...current, ...update } as Stock);
    for (const field of changed) {
      this.listeners.get(`${update.symbol}:${field}`)?.forEach((l) => l());
    }
  }
}

export const priceStore = new PriceStore();
