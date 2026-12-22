// Age rules, shared by the server (which enforces them) and the sign-up page
// (which checks early so under-13s never create an account).

export const MIN_AGE = 13;
export const ADULT_AGE = 18;

// Whole years between a "YYYY-MM-DD" birthday and `today`, or null if the
// birthday isn't a real past date.
export function ageOn(birthDate: string, today: Date): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  // Reject dates like 2010-02-31 that JavaScript would quietly roll over.
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;

  const t = { year: today.getUTCFullYear(), month: today.getUTCMonth() + 1, day: today.getUTCDate() };
  let age = t.year - year;
  // Birthday hasn't happened yet this year.
  if (t.month < month || (t.month === month && t.day < day)) age -= 1;
  return age >= 0 && age <= 120 ? age : null;
}
