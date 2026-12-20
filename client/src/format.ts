const priceFormat = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});
const timeFormat = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

export function formatPrice(price: number) {
  return `₹ ${priceFormat.format(price)}`;
}

export function formatPercent(percent: number) {
  const sign = percent > 0 ? '+' : '';
  return `${sign}${percent.toFixed(2)}%`;
}

export function formatVolume(volume: number) {
  return `${(volume / 1_000_000).toFixed(1)}M`;
}

export function formatDate(date: Date) {
  return dateFormat.format(date);
}

export function formatTime(date: Date) {
  return timeFormat.format(date);
}
