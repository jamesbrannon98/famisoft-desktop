export function nowIso(): string {
  return new Date().toISOString();
}

const shortDate = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatPlainDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return shortDate.format(new Date(year, month - 1, day));
}

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function startOfLocalWeek(date: Date): Date {
  const daysSinceMonday = (date.getDay() + 6) % 7; // getDay(): Sunday = 0
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysSinceMonday);
}

export function startOfLocalMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}
