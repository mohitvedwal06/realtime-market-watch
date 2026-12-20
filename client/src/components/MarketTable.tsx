import { useEffect, useState, type UIEvent } from 'react';
import { priceStore } from '../priceStore';
import type { StockName } from '../types';
import {
  cell,
  companyColumn,
  ltpColumn,
  plainColumn,
  symbolColumn,
} from './columns';
import { TableRow } from './TableRow';

const columnWidths =
  '[--symbol-width:94px] [--company-width:94px] [--ltp-width:84px] sm:[--symbol-width:115px] sm:[--company-width:148px] sm:[--ltp-width:93px]';
const headerCell = `${cell} top-0 bg-table-header text-[12px] font-medium text-table-header-text`;
const plainHeader = `${headerCell} ${plainColumn} sticky z-2`;
const plainLabels = [
  'Day High',
  'Day Low',
  'Volume',
  '52W High',
  '52W Low',
  'Open',
  'Prev Close',
  'Bid',
  'Ask',
];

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
    <div
      className={`table-scroll group max-h-[calc(100dvh-164px)] overflow-auto overscroll-x-contain rounded-b-xl sm:max-h-[calc(100dvh-175px)] ${columnWidths}`}
      onScroll={showStickyShadow}
    >
      <table className="w-full min-w-[calc(var(--symbol-width)+var(--company-width)+var(--ltp-width)+1015px)] table-fixed border-separate border-spacing-0 text-left text-[13px] whitespace-nowrap tabular-nums">
        <colgroup>
          <col className="w-(--symbol-width)" />
          <col className="w-(--company-width)" />
          <col className="w-(--ltp-width)" />
          <col className="w-[96px]" />
          <col className="w-[83px]" />
          <col className="w-[101px]" />
          <col className="w-[93px]" />
          <col className="w-[84px]" />
          <col span={5} className="w-[93px]" />
          <col />
        </colgroup>
        <thead>
          <tr className="h-[47px]">
            <SortHeader
              column="symbol"
              label="Symbol"
              className={`${symbolColumn} z-3`}
              {...sortProps}
            />
            <th className={`${headerCell} ${companyColumn} z-3`}>Company</th>
            <SortHeader
              column="ltp"
              label="LTP"
              className={`${ltpColumn} z-3`}
              {...sortProps}
            />
            <SortHeader
              column="changePercent"
              label="Change %"
              className={`${plainColumn} sticky z-2`}
              {...sortProps}
            />
            <td className={plainHeader} />
            {plainLabels.map((label) => (
              <th key={label} className={plainHeader}>
                {label}
              </th>
            ))}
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
        <p className="sticky left-0 px-5 py-10 text-center text-[14px]">
          Select a stock above to see its live price.
        </p>
      )}
    </div>
  );
}

type SortHeaderProps = {
  column: SortColumn;
  label: string;
  className: string;
  sort: Sort | null;
  onSort: (column: SortColumn) => void;
};

function SortHeader(props: SortHeaderProps) {
  const { column, label, className, sort, onSort } = props;
  const direction = sort?.column === column ? sort.direction : undefined;

  return (
    <th
      className={`${headerCell} ${className}`}
      aria-sort={direction && `${direction}ending`}
    >
      <button
        className="flex h-10 w-full items-center justify-between pr-0.5 sm:pr-2"
        onClick={() => onSort(column)}
      >
        {label}
        <svg viewBox="0 0 8 12" width="7" height="11" aria-hidden="true">
          <path
            className={direction === 'asc' ? 'fill-brand' : 'fill-sort-arrow'}
            d="M4 0 7.5 4.5h-7z"
          />
          <path
            className={direction === 'desc' ? 'fill-brand' : 'fill-sort-arrow'}
            d="M4 12 .5 7.5h7z"
          />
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
  box.toggleAttribute('data-scrolled', box.scrollLeft > 0);
}
