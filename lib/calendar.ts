// Build an .ics calendar file for a wishlist's date, so gift givers without
// an account can still get a reminder from their own calendar app. It's an
// all-day event with an alarm a week before.
export function downloadCalendarFile({ title, date, url }: { title: string; date: string; url: string }) {
  const day = date.replaceAll("-", ""); // "2027-03-14" → "20270314"
  const [y, m, d] = date.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10).replaceAll("-", "");
  // Commas, semicolons and backslashes must be escaped in .ics text.
  const text = (s: string) => s.replace(/[\\,;]/g, (c) => `\\${c}`);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Wishly//BPA demo//EN",
    "BEGIN:VEVENT",
    `UID:${day}-${crypto.randomUUID()}@wishly`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${day}`,
    `DTEND;VALUE=DATE:${next}`,
    `SUMMARY:${text(title)}`,
    `DESCRIPTION:${text(`Wishlist: ${url}`)}`,
    `URL:${url}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${text(title)} is in a week`,
    "TRIGGER:-P7D",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  link.download = "wishly-reminder.ics";
  link.click();
  URL.revokeObjectURL(link.href);
}
