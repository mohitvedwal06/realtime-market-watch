import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import type { StockName } from '../types';

// same limit as the server
const MAX_SELECTED = 100;

const chip =
  'flex items-center gap-2 rounded-lg bg-chip px-2.5 py-[5px] text-[13px] leading-[18px]';
const icon =
  'fill-none stroke-table-header-text stroke-[1.5] [stroke-linecap:round] [stroke-linejoin:round]';

type Props = {
  stocks: StockName[];
  selected: string[];
  onChange: (selected: string[]) => void;
};

export function StockSelect({ stocks, selected, onChange }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [boxWidth, setBoxWidth] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setBoxWidth(entry.contentRect.width),
    );
    observer.observe(boxRef.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    function closeOnOutsideClick(e: PointerEvent) {
      if (!rootRef.current!.contains(e.target as Node)) setIsOpen(false);
    }
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () =>
      document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [isOpen]);

  function toggle(symbol: string) {
    if (selected.includes(symbol)) {
      onChange(selected.filter((s) => s !== symbol));
    } else if (selected.length < MAX_SELECTED) {
      onChange([...selected, symbol]);
    }
  }

  function selectAll(symbols: string[]) {
    const added = symbols.filter((s) => !selected.includes(s));
    onChange([...selected, ...added].slice(0, MAX_SELECTED));
  }

  function clearAll(symbols: string[]) {
    onChange(selected.filter((s) => !symbols.includes(s)));
  }

  function close() {
    setIsOpen(false);
    boxRef.current?.focus();
  }

  function onBoxKeyDown(e: KeyboardEvent) {
    if (e.target !== boxRef.current) return;
    if (['Enter', ' ', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      setIsOpen(true);
    }
  }

  const chips = selected.slice(0, countChipsThatFit(selected, boxWidth));
  const hiddenCount = selected.length - chips.length;

  return (
    <div className="flex flex-col gap-2 p-3 sm:h-[76px] sm:flex-row sm:items-center sm:gap-0 sm:py-0 sm:pr-0 sm:pl-5">
      <span
        id="select-label"
        className="w-[117px] text-[14px] font-semibold text-ink"
      >
        Select Stocks
      </span>
      <div className="relative sm:w-[427px]" ref={rootRef}>
        <div
          ref={boxRef}
          className="flex h-[41px] cursor-pointer items-center gap-1.5 rounded-lg border border-select-border pr-3.5 pl-2"
          role="combobox"
          tabIndex={0}
          aria-labelledby="select-label"
          aria-haspopup="listbox"
          aria-controls="stock-options"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          onKeyDown={onBoxKeyDown}
        >
          {chips.map((symbol) => (
            <span key={symbol} className={chip}>
              {symbol}
              <button
                className="-m-4 -ml-3.5 p-4 sm:-mx-2.5 sm:-my-1.5 sm:-ml-2 sm:p-2.5"
                aria-label={`Remove ${symbol}`}
                onClick={(e) => {
                  e.stopPropagation();
                  toggle(symbol);
                }}
              >
                <svg className={icon} viewBox="0 0 10 10" width="8" height="8">
                  <path d="m1 1 8 8M9 1 1 9" />
                </svg>
              </button>
            </span>
          ))}
          {hiddenCount > 0 && <span className={chip}>+{hiddenCount}</span>}
          {selected.length === 0 && (
            <span className="pl-1.5 text-[13px] text-table-header-text">
              Choose stocks to watch
            </span>
          )}
          <svg
            className={`ml-auto shrink-0 ${icon}`}
            viewBox="0 0 12 8"
            width="10"
            height="7"
          >
            <path d="m1 1.5 5 5 5-5" />
          </svg>
        </div>
        {isOpen && (
          <OptionsPanel
            stocks={stocks}
            selected={selected}
            onToggle={toggle}
            onSelectAll={selectAll}
            onClearAll={clearAll}
            onClose={close}
          />
        )}
      </div>
    </div>
  );
}

type PanelProps = {
  stocks: StockName[];
  selected: string[];
  onToggle: (symbol: string) => void;
  onSelectAll: (symbols: string[]) => void;
  onClearAll: (symbols: string[]) => void;
  onClose: () => void;
};

function OptionsPanel(props: PanelProps) {
  const { stocks, selected, onToggle, onSelectAll, onClearAll, onClose } =
    props;
  const [search, setSearch] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const text = search.trim().toLowerCase();
  const matches = stocks.filter(
    (s) =>
      s.symbol.toLowerCase().includes(text) ||
      s.name.toLowerCase().includes(text),
  );
  const active = matches[activeIndex];
  const matchingSymbols = matches.map((s) => s.symbol);
  const isAllSelected = matchingSymbols.every((s) => selected.includes(s));

  useEffect(() => {
    listRef.current?.children[activeIndex]?.scrollIntoView({
      block: 'nearest',
    });
  }, [activeIndex]);

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(Math.min(activeIndex + 1, matches.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(Math.max(activeIndex - 1, 0));
    } else if (e.key === 'Enter' && active) {
      onToggle(active.symbol);
    } else if (e.key === 'Backspace' && !search && selected.length > 0) {
      onToggle(selected[selected.length - 1]);
    }
  }

  return (
    <div
      className="absolute top-[calc(100%+6px)] z-10 w-full rounded-[10px] border border-select-border bg-white p-2 shadow-panel"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <input
        className="h-10 w-full rounded-lg border border-select-border bg-white px-3 text-[16px] text-ink placeholder:text-muted sm:text-[14px]"
        autoFocus
        onKeyDown={onKeyDown}
        placeholder="Search symbol or company"
        aria-label="Search stocks"
        aria-controls="stock-options"
        aria-activedescendant={active && `option-${active.symbol}`}
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setActiveIndex(0);
        }}
      />
      {matches.length > 0 && (
        <button
          className="mt-1.5 h-10 w-full rounded-lg px-2.5 text-left text-[13px] font-semibold text-brand-dark hover:bg-chip"
          onMouseDown={keepSearchFocused}
          onClick={() =>
            isAllSelected
              ? onClearAll(matchingSymbols)
              : onSelectAll(matchingSymbols)
          }
        >
          {isAllSelected ? 'Clear all' : 'Select all'} ({matches.length})
        </button>
      )}
      <ul
        id="stock-options"
        className="mt-1.5 max-h-[280px] overflow-y-auto"
        onMouseDown={keepSearchFocused}
        ref={listRef}
        role="listbox"
        aria-multiselectable="true"
        aria-labelledby="select-label"
      >
        {matches.map((s, index) => (
          <li
            key={s.symbol}
            id={`option-${s.symbol}`}
            role="option"
            aria-selected={selected.includes(s.symbol)}
            className={`group flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-[13px] ${index === activeIndex ? 'bg-chip' : ''}`}
            onClick={() => onToggle(s.symbol)}
            onPointerMove={() => setActiveIndex(index)}
          >
            <Checkbox />
            <strong className="text-ink">{s.symbol}</strong>
            <span className="truncate text-muted">{s.name}</span>
          </li>
        ))}
      </ul>
      {matches.length === 0 && (
        <p className="mx-2.5 my-3.5 text-[13px] text-muted">No stocks found</p>
      )}
    </div>
  );
}

function Checkbox() {
  return (
    <span className="grid size-4 shrink-0 place-items-center rounded border-[1.5px] border-divider group-aria-selected:border-brand group-aria-selected:bg-brand">
      <span className="-mt-0.5 hidden h-2.5 w-1.5 rotate-45 border-r-2 border-b-2 border-white group-aria-selected:block" />
    </span>
  );
}

// so the arrow keys and Esc still work after a click in the panel
function keepSearchFocused(e: MouseEvent) {
  e.preventDefault();
}

// a rough guess from the text length is close enough here
function countChipsThatFit(symbols: string[], boxWidth: number) {
  let spaceLeft = boxWidth - 80; // the +N pill and the chevron
  let count = 0;
  for (const symbol of symbols) {
    spaceLeft -= symbol.length * 8.5 + 40;
    if (spaceLeft < 0) break;
    count++;
  }
  return count;
}
