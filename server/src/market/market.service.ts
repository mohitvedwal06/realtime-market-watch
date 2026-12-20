import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { getConfig } from '../config.js';
import { Stock, StockUpdate } from '../types.js';
import { buildStocks, roundPercent, roundPrice } from './stock-list.js';

type TickListener = (updates: StockUpdate[]) => void;

@Injectable()
export class MarketService implements OnModuleInit, OnModuleDestroy {
  private config = getConfig();
  private stocks = new Map<string, Stock>();
  private timer?: NodeJS.Timeout;
  private sendUpdates: TickListener = () => {};

  constructor() {
    for (const stock of buildStocks(this.config.stockCount)) {
      this.stocks.set(stock.symbol, stock);
    }
  }

  onModuleInit() {
    this.timer = setInterval(() => this.tick(), this.config.tickMs);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  onTick(listener: TickListener) {
    this.sendUpdates = listener;
  }

  has(symbol: string) {
    return this.stocks.has(symbol);
  }

  getAllStocks() {
    return [...this.stocks.values()].map((s) => ({ ...s }));
  }

  getStocks(symbols: string[]) {
    const found: Stock[] = [];
    for (const symbol of symbols) {
      const stock = this.stocks.get(symbol);
      if (stock) found.push({ ...stock });
    }
    return found;
  }

  tick() {
    const updates: StockUpdate[] = [];
    for (const stock of this.stocks.values()) {
      if (Math.random() > 0.6) continue;

      const next = moveStock(stock);
      updates.push(getChanges(stock, next));
      this.stocks.set(stock.symbol, next);
    }
    if (updates.length > 0) this.sendUpdates(updates);
  }
}

function moveStock(stock: Stock): Stock {
  const randomStep = stock.ltp * (Math.random() - 0.5) * 0.003;
  // small pull back to the previous close so prices don't wander off over hours
  const pull = (stock.prevClose - stock.ltp) * 0.002;
  const ltp = roundPrice(stock.ltp + randomStep + pull);
  const change = roundPrice(ltp - stock.prevClose);

  return {
    ...stock,
    ltp,
    change,
    changePercent: roundPercent((change / stock.prevClose) * 100),
    dayHigh: Math.max(stock.dayHigh, ltp),
    dayLow: Math.min(stock.dayLow, ltp),
    high52w: Math.max(stock.high52w, ltp),
    low52w: Math.min(stock.low52w, ltp),
    volume: stock.volume + Math.ceil(Math.random() * 5000),
    bid: roundPrice(ltp - 0.05 * Math.ceil(Math.random() * 2)),
    ask: roundPrice(ltp + 0.05 * Math.ceil(Math.random() * 2)),
  };
}

function getChanges(before: Stock, after: Stock): StockUpdate {
  const changed = Object.entries(after).filter(
    ([field, value]) => before[field as keyof Stock] !== value,
  );
  return { symbol: after.symbol, ...Object.fromEntries(changed) };
}
