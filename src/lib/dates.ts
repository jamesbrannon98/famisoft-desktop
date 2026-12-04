/** The current instant as an ISO-8601 UTC string, e.g. "2026-12-04T15:30:00.000Z". */
export function nowIso(): string {
  return new Date().toISOString();
}
