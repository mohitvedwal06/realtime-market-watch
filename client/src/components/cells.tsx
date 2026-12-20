import { memo, useEffect, useRef, type RefObject } from 'react';
import { formatPercent, formatPrice, formatVolume } from '../format';
import type { Stock } from '../types';
import { usePrice } from '../usePrice';
import {
  cell,
  companyColumn,
  ltpColumn,
  plainColumn,
  symbolColumn,
} from './columns';

const boldText =
  'text-[13px] font-bold tracking-[-0.04em] text-ink sm:text-[14px] sm:tracking-[-0.02em]';
const plainCell = `${cell} ${plainColumn}`;

const isDebug = new URLSearchParams(location.search).has('debug');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// with ?debug in the URL every cell shows an outline when it renders
function useDebugOutline(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!isDebug) return;
    ref.current?.animate(
      { boxShadow: ['inset 0 0 0 2px #ff8a00', 'inset 0 0 0 2px transparent'] },
      600,
    );
  });
}

export const SymbolCell = memo(function SymbolCell(props: { symbol: string }) {
  const ref = useRef<HTMLTableCellElement>(null);
  useDebugOutline(ref);

  return (
    <td
      ref={ref}
      className={`${cell} ${symbolColumn} ${boldText} z-1 bg-white`}
    >
      {props.symbol}
    </td>
  );
});

export const CompanyCell = memo(function CompanyCell(props: { name: string }) {
  const ref = useRef<HTMLTableCellElement>(null);
  useDebugOutline(ref);

  return (
    <td
      ref={ref}
      className={`${cell} ${companyColumn} z-1 bg-white whitespace-normal`}
    >
      <span className="line-clamp-2 sm:line-clamp-none">{props.name}</span>
    </td>
  );
});

export const LtpCell = memo(function LtpCell({ symbol }: { symbol: string }) {
  const price = usePrice(symbol, 'ltp');
  const lastPrice = useRef(price);
  const ref = useRef<HTMLTableCellElement>(null);
  useDebugOutline(ref);

  useEffect(() => {
    const previous = lastPrice.current;
    lastPrice.current = price;
    if (!price || !previous || price === previous) return;
    if (reducedMotion.matches) return;

    const color = price > previous ? '#cdf3df' : '#fdd7d9';
    ref.current?.animate({ backgroundColor: [color, '#ffffff'] }, 700);
  }, [price]);

  return (
    <td ref={ref} className={`${cell} ${ltpColumn} ${boldText} z-1 bg-white`}>
      {price === undefined ? '—' : formatPrice(price)}
    </td>
  );
});

type PriceCellProps = { symbol: string; field: keyof Stock };

export const PriceCell = memo(function PriceCell(props: PriceCellProps) {
  const price = usePrice(props.symbol, props.field);
  const ref = useRef<HTMLTableCellElement>(null);
  useDebugOutline(ref);

  return (
    <td ref={ref} className={plainCell}>
      {price === undefined ? '—' : formatPrice(price)}
    </td>
  );
});

export const ChangeCell = memo(function ChangeCell(props: { symbol: string }) {
  const percent = usePrice(props.symbol, 'changePercent');
  const ref = useRef<HTMLTableCellElement>(null);
  useDebugOutline(ref);

  if (percent === undefined) {
    return (
      <td ref={ref} className={plainCell}>
        —
      </td>
    );
  }

  let color = '';
  if (percent > 0) color = "text-up before:content-['▲']";
  if (percent < 0) color = "text-down before:content-['▼']";
  return (
    <td
      ref={ref}
      className={`${plainCell} font-semibold before:mr-[5px] before:text-[10px] ${color}`}
    >
      {formatPercent(percent)}
    </td>
  );
});

export const VolumeCell = memo(function VolumeCell(props: { symbol: string }) {
  const volume = usePrice(props.symbol, 'volume');
  const ref = useRef<HTMLTableCellElement>(null);
  useDebugOutline(ref);

  return (
    <td ref={ref} className={plainCell}>
      {volume === undefined ? '—' : formatVolume(volume)}
    </td>
  );
});
