import { useEffect, useState, type UIEvent } from 'react';
import { priceStore } from '../priceStore';
import type { StockName } from '../types';
import { TableRow } from './TableRow';
import './MarketTable.css';

type SortColumn = 'symbol' | 'ltp' | 'changePercent';
type Sort = { column: SortColumn; direction: 'asc' | 'desc' };

type Props = { stocks: StockName[]; symbols: string[] };

export function MarketTable({ stocks, symbols }: Props) {
  const [sort, setSort] = useState<Sort | null>(null);
  const [order, setOrder] = useState(symbols);

  useEffect(() => {
    function updateOrder() {
      const next = sortSymbols(symbols, sort);
      setOrder((current) => (current.join() === next.join() ? current : next));
    }
    updateOrder();

    // prices keep moving, but re-sorting on every tick would make rows jump
    if (!sort || sort.column === 'symbol') return;
    const timer = setInterval(updateOrder, 1000);
    return () => clearInterval(timer);
  }, [symbols, sort]);

  function toggleSort(column: SortColumn) {
    if (sort?.column !== column) setSort({ column, direction: 'asc' });
    else if (sort.direction === 'asc') setSort({ column, direction: 'desc' });
    else setSort(null);
  }

  const names = new Map(stocks.map((s) => [s.symbol, s.name]));
  const sortProps = { sort, onSort: toggleSort };

  return (
    <div className="table-scroll" onScroll={showStickyShadow}>
      <table>
        <colgroup>
          <col className="col-symbol" />
          <col className="col-company" />
          <col className="col-ltp" />
          <col style={{ width: 96 }} />
          <col style={{ width: 83 }} />
          <col style={{ width: 101 }} />
          <col style={{ width: 93 }} />
          <col style={{ width: 84 }} />
          <col span={5} style={{ width: 93 }} />
          <col />
        </colgroup>
        <thead>
          <tr>
            <SortHeader column="symbol" label="Symbol" {...sortProps} />
            <th>Company</th>
            <SortHeader column="ltp" label="LTP" {...sortProps} />
            <SortHeader
              column="changePercent"
              label="Change %"
              {...sortProps}
            />
            <td />
            <th>Day High</th>
            <th>Day Low</th>
            <th>Volume</th>
            <th>52W High</th>
            <th>52W Low</th>
            <th>Open</th>
            <th>Prev Close</th>
            <th>Bid</th>
            <th>Ask</th>
          </tr>
        </thead>
        <tbody>
          {order.map((symbol) => (
            <TableRow
              key={symbol}
              symbol={symbol}
              name={names.get(symbol) ?? ''}
            />
          ))}
        </tbody>
      </table>
      {symbols.length === 0 && (
        <p className="empty">Select a stock above to see its live price.</p>
      )}
    </div>
  );
}

type SortHeaderProps = {
  column: SortColumn;
  label: string;
  sort: Sort | null;
  onSort: (column: SortColumn) => void;
};

function SortHeader({ column, label, sort, onSort }: SortHeaderProps) {
  const direction = sort?.column === column ? sort.direction : undefined;

  return (
    <th aria-sort={direction && `${direction}ending`}>
      <button
        className={`sort ${direction ?? ''}`}
        onClick={() => onSort(column)}
      >
        {label}
        <svg viewBox="0 0 8 12" width="7" height="11" aria-hidden="true">
          <path className="arrow-up" d="M4 0 7.5 4.5h-7z" />
          <path className="arrow-down" d="M4 12 .5 7.5h7z" />
        </svg>
      </button>
    </th>
  );
}

function sortSymbols(symbols: string[], sort: Sort | null) {
  if (!sort) return symbols;

  const sorted = [...symbols].sort((a, b) => {
    if (sort.column === 'symbol') return a.localeCompare(b);
    const first = Number(priceStore.get(a, sort.column) ?? 0);
    const second = Number(priceStore.get(b, sort.column) ?? 0);
    return first - second;
  });
  return sort.direction === 'asc' ? sorted : sorted.reverse();
}

function showStickyShadow(e: UIEvent<HTMLElement>) {
  const box = e.currentTarget;
  box.classList.toggle('scrolled', box.scrollLeft > 0);
}
