const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

// Prices are stored in cents (see convex/schema.ts); 1999 → "$19.99".
export function formatPrice(cents: number): string {
  return usd.format(cents / 100);
}

// "2027-03-14" → "March 14, 2027". Read as UTC so the day never shifts by
// time zone.
const longDate = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });
export function formatDate(isoDate: string): string {
  return longDate.format(new Date(`${isoDate}T00:00:00Z`));
}
