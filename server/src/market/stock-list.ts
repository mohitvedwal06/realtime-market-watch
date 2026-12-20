import { Stock } from '../types.js';

type StartingStock = {
  symbol: string;
  name: string;
  ltp: number;
  changePercent: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
  high52w: number;
  low52w: number;
};

// prettier-ignore
const designStocks: StartingStock[] = [
  { symbol: 'RELIANCE', name: 'Reliance Industries', ltp: 1425.6, changePercent: 2.35, dayHigh: 1430, dayLow: 1398.2, volume: 12_500_000, high52w: 1620, low52w: 1210.3 },
  { symbol: 'TCS', name: 'Tata Consultancy Services', ltp: 3467.8, changePercent: 1.21, dayHigh: 3480, dayLow: 3420.5, volume: 8_700_000, high52w: 3950, low52w: 2850.1 },
  { symbol: 'HDFCBANK', name: 'HDFC Bank', ltp: 1892.25, changePercent: -0.72, dayHigh: 1905, dayLow: 1880.3, volume: 10_100_000, high52w: 2000, low52w: 1580.2 },
  { symbol: 'INFY', name: 'Infosys', ltp: 1523.1, changePercent: 0.88, dayHigh: 1530, dayLow: 1505.2, volume: 7_300_000, high52w: 1780, low52w: 1320.4 },
  { symbol: 'ICICIBANK', name: 'ICICI Bank', ltp: 1305.75, changePercent: -0.15, dayHigh: 1314.2, dayLow: 1298, volume: 6_200_000, high52w: 1520.5, low52w: 1180.25 },
  { symbol: 'SBIN', name: 'State Bank of India', ltp: 812.4, changePercent: 1.47, dayHigh: 816.6, dayLow: 799.75, volume: 9_800_000, high52w: 950, low52w: 680.2 },
  { symbol: 'BHARTIARTL', name: 'Bharti Airtel', ltp: 1732.2, changePercent: -0.33, dayHigh: 1739, dayLow: 1720.1, volume: 5_500_000, high52w: 1980, low52w: 1420.3 },
  { symbol: 'ITC', name: 'ITC Limited', ltp: 412.15, changePercent: 0.56, dayHigh: 414, dayLow: 408.2, volume: 4_100_000, high52w: 460, low52w: 360.25 },
  { symbol: 'KOTAKBANK', name: 'Kotak Mahindra Bank', ltp: 2028.7, changePercent: -1.12, dayHigh: 2046.3, dayLow: 2015.4, volume: 3_900_000, high52w: 2380, low52w: 1720.1 },
];

const moreStocks = [
  { symbol: 'LT', name: 'Larsen & Toubro', ltp: 3620.5 },
  { symbol: 'AXISBANK', name: 'Axis Bank', ltp: 1168.3 },
  { symbol: 'HINDUNILVR', name: 'Hindustan Unilever', ltp: 2415.75 },
  { symbol: 'BAJFINANCE', name: 'Bajaj Finance', ltp: 936.4 },
  { symbol: 'MARUTI', name: 'Maruti Suzuki India', ltp: 12450.0 },
  { symbol: 'ASIANPAINT', name: 'Asian Paints', ltp: 2386.15 },
  { symbol: 'WIPRO', name: 'Wipro', ltp: 248.6 },
  { symbol: 'HCLTECH', name: 'HCL Technologies', ltp: 1542.9 },
  { symbol: 'SUNPHARMA', name: 'Sun Pharmaceutical', ltp: 1674.35 },
  { symbol: 'TITAN', name: 'Titan Company', ltp: 3512.2 },
  { symbol: 'NTPC', name: 'NTPC', ltp: 338.45 },
  { symbol: 'ONGC', name: 'Oil and Natural Gas Corporation', ltp: 246.8 },
  { symbol: 'TATASTEEL', name: 'Tata Steel', ltp: 158.7 },
  { symbol: 'TECHM', name: 'Tech Mahindra', ltp: 1486.55 },
  { symbol: 'COALINDIA', name: 'Coal India', ltp: 392.1 },
];

// NSE prices move in steps of 5 paise
export function roundPrice(price: number) {
  return Math.round(price * 20) / 20;
}

export function roundPercent(percent: number) {
  return Math.round(percent * 100) / 100;
}

function estimateFromPrice(
  symbol: string,
  name: string,
  ltp: number,
): StartingStock {
  return {
    symbol,
    name,
    ltp,
    changePercent: roundPercent(Math.random() * 4 - 2),
    dayHigh: roundPrice(ltp * 1.008),
    dayLow: roundPrice(ltp * 0.992),
    volume: Math.round(1_000_000 + Math.random() * 9_000_000),
    high52w: roundPrice(ltp * 1.2),
    low52w: roundPrice(ltp * 0.8),
  };
}

export function buildStocks(count: number): Stock[] {
  const starting = [
    ...designStocks,
    ...moreStocks.map((s) => estimateFromPrice(s.symbol, s.name, s.ltp)),
  ];
  for (let i = 1; starting.length < count; i++) {
    const id = String(i).padStart(3, '0');
    const price = roundPrice(100 + Math.random() * 3000);
    starting.push(estimateFromPrice(`SIM${id}`, `Simulated ${id}`, price));
  }

  return starting.slice(0, count).map((s) => {
    const prevClose = roundPrice(s.ltp / (1 + s.changePercent / 100));
    return {
      ...s,
      prevClose,
      open: Math.min(Math.max(prevClose, s.dayLow), s.dayHigh),
      change: roundPrice(s.ltp - prevClose),
      bid: roundPrice(s.ltp - 0.05),
      ask: roundPrice(s.ltp + 0.05),
    };
  });
}
