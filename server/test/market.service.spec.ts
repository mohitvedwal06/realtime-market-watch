import { MarketService } from '../src/market/market.service.js';
import { Stock, StockUpdate } from '../src/types.js';

function tickMany(market: MarketService, times: number) {
  for (let i = 0; i < times; i++) market.tick();
}

describe('MarketService', () => {
  it('starts with the prices from the design', () => {
    const [reliance, tcs] = new MarketService().getStocks(['RELIANCE', 'TCS']);
    expect(reliance).toMatchObject({ ltp: 1425.6, changePercent: 2.35 });
    expect(tcs).toMatchObject({ ltp: 3467.8, changePercent: 1.21 });
  });

  it('keeps prices on the 0.05 grid', () => {
    const market = new MarketService();
    tickMany(market, 1000);
    for (const stock of market.getAllStocks()) {
      for (const price of [stock.ltp, stock.change, stock.bid, stock.ask]) {
        expect(price).toBe(Math.round(price * 20) / 20);
      }
    }
  });

  it('keeps ltp inside the day range and the day range inside 52 weeks', () => {
    const market = new MarketService();
    tickMany(market, 1000);
    for (const stock of market.getAllStocks()) {
      expect(stock.dayHigh).toBeGreaterThanOrEqual(stock.ltp);
      expect(stock.dayLow).toBeLessThanOrEqual(stock.ltp);
      expect(stock.high52w).toBeGreaterThanOrEqual(stock.dayHigh);
      expect(stock.low52w).toBeLessThanOrEqual(stock.dayLow);
    }
  });

  it('only reports fields that changed', () => {
    const market = new MarketService();
    let updates: StockUpdate[] = [];
    market.onTick((u) => (updates = u));

    for (let i = 0; i < 50; i++) {
      const before = new Map(market.getAllStocks().map((s) => [s.symbol, s]));
      updates = [];
      market.tick();

      for (const { symbol, ...changes } of updates) {
        const old = before.get(symbol)!;
        const [current] = market.getStocks([symbol]);
        expect({ ...old, ...changes }).toEqual(current);
        for (const [field, value] of Object.entries(changes)) {
          expect(value).not.toBe(old[field as keyof Stock]);
        }
      }
    }
  });
});
