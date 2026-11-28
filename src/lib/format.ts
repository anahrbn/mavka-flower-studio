const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export function formatPrice(cents: number) {
  return usd.format(cents / 100);
}

export function formatSize(size: string) {
  return size.charAt(0) + size.slice(1).toLowerCase();
}
