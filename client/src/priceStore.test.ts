import { beforeEach, expect, test, vi } from 'vitest';
import { PriceStore } from './priceStore';
import type { Stock } from './types';

const tcs = { symbol: 'TCS', ltp: 3467.8, volume: 100, dayHigh: 3480 } as Stock;
const itc = { symbol: 'ITC', ltp: 412.15, volume: 50, dayHigh: 414 } as Stock;

let runFrame: () => void;

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
    runFrame = callback;
    return 1;
  });
});

test('only the listener of the changed field is called', () => {
  const store = new PriceStore();
  store.setSnapshot([tcs, itc]);

  const onLtp = vi.fn();
  const onVolume = vi.fn();
  const onOtherStock = vi.fn();
  store.subscribe('TCS', 'ltp', onLtp);
  store.subscribe('TCS', 'volume', onVolume);
  store.subscribe('ITC', 'ltp', onOtherStock);

  store.applyUpdates([{ symbol: 'TCS', ltp: 3470, volume: 100 }]);
  runFrame();

  expect(store.get('TCS', 'ltp')).toBe(3470);
  expect(onLtp).toHaveBeenCalledTimes(1);
  expect(onVolume).not.toHaveBeenCalled();
  expect(onOtherStock).not.toHaveBeenCalled();
});

test('updates between two frames are merged', () => {
  const store = new PriceStore();
  store.setSnapshot([tcs]);
  const onLtp = vi.fn();
  store.subscribe('TCS', 'ltp', onLtp);

  store.applyUpdates([{ symbol: 'TCS', ltp: 3470, volume: 120 }]);
  store.applyUpdates([{ symbol: 'TCS', ltp: 3471 }]);
  runFrame();

  expect(onLtp).toHaveBeenCalledTimes(1);
  expect(store.get('TCS', 'ltp')).toBe(3471);
  expect(store.get('TCS', 'volume')).toBe(120);
});

test('late updates for a removed stock are ignored', () => {
  const store = new PriceStore();
  store.setSnapshot([tcs]);
  store.remove(['TCS']);
  store.applyUpdates([{ symbol: 'TCS', ltp: 3470 }]);
  runFrame();

  expect(store.get('TCS', 'ltp')).toBeUndefined();
});
