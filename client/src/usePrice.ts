import { useSyncExternalStore } from 'react';
import { priceStore } from './priceStore';
import type { Stock } from './types';

export function usePrice(symbol: string, field: keyof Stock) {
  return useSyncExternalStore(
    (onChange) => priceStore.subscribe(symbol, field, onChange),
    () => priceStore.get(symbol, field) as number | undefined,
  );
}
