const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

// Prices are stored in cents (see convex/schema.ts); 1999 → "$19.99".
export function formatPrice(cents: number): string {
  return usd.format(cents / 100);
}
