export type Stock = {
  symbol: string;
  name: string;
  ltp: number;
  prevClose: number;
  open: number;
  change: number;
  changePercent: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
  high52w: number;
  low52w: number;
  bid: number;
  ask: number;
};

export type StockUpdate = Partial<Stock> & { symbol: string };

export type StockName = { symbol: string; name: string };
