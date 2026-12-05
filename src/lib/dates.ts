/** The current instant as an ISO-8601 UTC string, e.g. "2026-12-04T15:30:00.000Z". */
export function nowIso(): string {
  return new Date().toISOString();
}

const shortDate = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** A plain date ("2026-12-04") for display, e.g. "Dec 4, 2026" in the user's locale. */
export function formatPlainDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  // Built from parts in local time, so the day doesn't shift with the time zone.
  return shortDate.format(new Date(year, month - 1, day));
}
