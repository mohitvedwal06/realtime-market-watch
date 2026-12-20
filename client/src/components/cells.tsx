import { memo, useEffect, useRef, type RefObject } from 'react';
import { formatPercent, formatPrice, formatVolume } from '../format';
import type { Stock } from '../types';
import { usePrice } from '../usePrice';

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

type TextCellProps = { text: string; className: string };

export const TextCell = memo(function TextCell(props: TextCellProps) {
  const ref = useRef<HTMLTableCellElement>(null);
  useDebugOutline(ref);

  return (
    <td ref={ref} className={props.className}>
      <span>{props.text}</span>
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
    <td ref={ref} className="ltp">
      {price === undefined ? '—' : formatPrice(price)}
    </td>
  );
});

type PriceCellProps = { symbol: string; field: keyof Stock };

export const PriceCell = memo(function PriceCell(props: PriceCellProps) {
  const price = usePrice(props.symbol, props.field);
  const ref = useRef<HTMLTableCellElement>(null);
  useDebugOutline(ref);

  return <td ref={ref}>{price === undefined ? '—' : formatPrice(price)}</td>;
});

export const ChangeCell = memo(function ChangeCell(props: { symbol: string }) {
  const percent = usePrice(props.symbol, 'changePercent');
  const ref = useRef<HTMLTableCellElement>(null);
  useDebugOutline(ref);

  if (percent === undefined) return <td ref={ref}>—</td>;

  const direction = percent > 0 ? 'up' : percent < 0 ? 'down' : '';
  return (
    <td ref={ref} className={`change ${direction}`}>
      {formatPercent(percent)}
    </td>
  );
});

export const VolumeCell = memo(function VolumeCell(props: { symbol: string }) {
  const volume = usePrice(props.symbol, 'volume');
  const ref = useRef<HTMLTableCellElement>(null);
  useDebugOutline(ref);

  return <td ref={ref}>{volume === undefined ? '—' : formatVolume(volume)}</td>;
});
