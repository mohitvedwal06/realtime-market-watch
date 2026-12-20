import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { MarketTable } from './components/MarketTable';
import { StockSelect } from './components/StockSelect';
import { updateSelection, useStatus } from './socket';
import type { StockName } from './types';

const STORAGE_KEY = 'selectedStocks';
const defaultStocks = [
  'RELIANCE',
  'TCS',
  'HDFCBANK',
  'INFY',
  'ICICIBANK',
  'SBIN',
  'BHARTIARTL',
  'ITC',
  'KOTAKBANK',
];

export default function App() {
  const [stocks, setStocks] = useState<StockName[]>([]);
  const [selected, setSelected] = useState(readSavedStocks);
  const status = useStatus();

  useEffect(() => {
    if (status !== 'live') return;
    loadStocks().then((loaded) => {
      setStocks(loaded);
      // a saved stock may be gone if the server now runs with fewer
      const known = loaded.map((s) => s.symbol);
      setSelected((current) => current.filter((s) => known.includes(s)));
    });
  }, [status]);

  useEffect(() => {
    updateSelection(selected);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(selected));
  }, [selected]);

  return (
    <main className="mx-auto my-2 w-[calc(100%-16px)] max-w-[1600px] rounded-xl bg-white pb-1.5 shadow-card sm:my-[17px] sm:w-[calc(100%-26px)]">
      <Header />
      <StockSelect stocks={stocks} selected={selected} onChange={setSelected} />
      <MarketTable stocks={stocks} symbols={selected} />
    </main>
  );
}

async function loadStocks(): Promise<StockName[]> {
  const response = await fetch('/api/stocks');
  return response.json();
}

function readSavedStocks(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '');
    if (Array.isArray(saved)) return saved;
  } catch {
    // nothing saved yet, or not valid JSON
  }
  return defaultStocks;
}
