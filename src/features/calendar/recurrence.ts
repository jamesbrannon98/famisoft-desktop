import { Temporal } from "temporal-polyfill";

export const weekdayCodes = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"] as const;
export type Weekday = (typeof weekdayCodes)[number];

export type Frequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

export interface Rule {
  freq: Frequency;
  interval: number;
  byDay?: Weekday[];
  nthWeekday?: { n: number; day: Weekday };
  byMonthDay?: number;
  count?: number;
  until?: string;
}

export function weekdayOf(date: Temporal.PlainDate): Weekday {
  return weekdayCodes[date.dayOfWeek - 1];
}

export function nthOfMonth(date: Temporal.PlainDate): number {
  return Math.ceil(date.day / 7);
}

export function isLastOfMonth(date: Temporal.PlainDate): boolean {
  return date.day + 7 > date.daysInMonth;
}

function compactDate(date: string): string {
  return date.replace(/-/g, "");
}

function expandDate(compact: string): string {
  return `${compact.slice(0, 4)}-${compact.slice(4, 6)}-${compact.slice(6, 8)}`;
}

export function formatRule(rule: Rule, allDay: boolean, timeZone: string): string {
  const parts = [`FREQ=${rule.freq}`];
  if (rule.interval > 1) parts.push(`INTERVAL=${rule.interval}`);
  if (rule.freq === "WEEKLY" && rule.byDay?.length) parts.push(`BYDAY=${rule.byDay.join(",")}`);
  if (rule.freq === "MONTHLY" && rule.nthWeekday) {
    parts.push(`BYDAY=${rule.nthWeekday.n}${rule.nthWeekday.day}`);
  } else if (rule.freq === "MONTHLY" && rule.byMonthDay) {
    parts.push(`BYMONTHDAY=${rule.byMonthDay}`);
  }
  if (rule.count) parts.push(`COUNT=${rule.count}`);
  else if (rule.until) {
    if (allDay) parts.push(`UNTIL=${compactDate(rule.until)}`);
    else {
      const end = Temporal.PlainDate.from(rule.until)
        .toZonedDateTime({ timeZone, plainTime: "23:59:59" })
        .toInstant()
        .toString();
      parts.push(`UNTIL=${end.replace(/[-:]/g, "")}`);
    }
  }
  return parts.join(";");
}

export function parseRule(text: string, timeZone: string): Rule | undefined {
  const fields = new Map(
    text
      .replace(/^RRULE:/, "")
      .split(";")
      .map((part) => part.split("=") as [string, string]),
  );
  const freq = fields.get("FREQ") as Frequency | undefined;
  if (!freq || !["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].includes(freq)) return undefined;

  const rule: Rule = { freq, interval: Math.max(1, Number(fields.get("INTERVAL") ?? 1) || 1) };
  const byDay = fields.get("BYDAY");
  if (byDay && freq === "WEEKLY") {
    rule.byDay = byDay.split(",").filter((d): d is Weekday => weekdayCodes.includes(d as Weekday));
  }
  if (byDay && freq === "MONTHLY") {
    const match = /^(-?\d)(MO|TU|WE|TH|FR|SA|SU)$/.exec(byDay);
    if (match) rule.nthWeekday = { n: Number(match[1]), day: match[2] as Weekday };
  }
  const byMonthDay = Number(fields.get("BYMONTHDAY"));
  if (freq === "MONTHLY" && byMonthDay >= 1 && byMonthDay <= 31) rule.byMonthDay = byMonthDay;
  const count = Number(fields.get("COUNT"));
  if (count > 0) rule.count = count;
  const until = fields.get("UNTIL");
  if (until) {
    const date = expandDate(until);
    rule.until = until.includes("T")
      ? Temporal.Instant.from(
          `${date}T${until.slice(9, 11)}:${until.slice(11, 13)}:${until.slice(13, 15)}Z`,
        )
          .toZonedDateTimeISO(timeZone)
          .toPlainDate()
          .toString()
      : date;
  }
  return rule;
}

const MAX_PERIODS = 20000;

function nthWeekdayIn(
  month: Temporal.PlainYearMonth,
  n: number,
  day: Weekday,
): Temporal.PlainDate | undefined {
  const target = weekdayCodes.indexOf(day) + 1;
  if (n === -1) {
    const last = month.toPlainDate({ day: month.daysInMonth });
    return last.subtract({ days: (last.dayOfWeek - target + 7) % 7 });
  }
  const first = month.toPlainDate({ day: 1 });
  const date = first.add({ days: ((target - first.dayOfWeek + 7) % 7) + (n - 1) * 7 });
  return date.month === first.month ? date : undefined;
}

function* candidateDates(rule: Rule, start: Temporal.PlainDate): Generator<Temporal.PlainDate> {
  const { interval } = rule;
  for (let k = 0; k < MAX_PERIODS; k++) {
    switch (rule.freq) {
      case "DAILY":
        yield start.add({ days: k * interval });
        break;
      case "WEEKLY": {
        const days = (rule.byDay?.length ? rule.byDay : [weekdayOf(start)])
          .map((d) => weekdayCodes.indexOf(d))
          .sort((a, b) => a - b);
        const monday = start.subtract({ days: start.dayOfWeek - 1 }).add({ weeks: k * interval });
        for (const offset of days) {
          const date = monday.add({ days: offset });
          if (Temporal.PlainDate.compare(date, start) >= 0) yield date;
        }
        break;
      }
      case "MONTHLY": {
        const month = start.toPlainYearMonth().add({ months: k * interval });
        let date: Temporal.PlainDate | undefined;
        if (rule.nthWeekday) date = nthWeekdayIn(month, rule.nthWeekday.n, rule.nthWeekday.day);
        else {
          const day = rule.byMonthDay ?? start.day;
          if (day <= month.daysInMonth) date = month.toPlainDate({ day });
        }
        if (date && Temporal.PlainDate.compare(date, start) >= 0) yield date;
        break;
      }
      case "YEARLY": {
        const month = Temporal.PlainYearMonth.from({
          year: start.year + k * interval,
          month: start.month,
        });
        if (start.day <= month.daysInMonth) yield month.toPlainDate({ day: start.day });
        break;
      }
    }
  }
}

export function occurrenceDates(
  rule: Rule,
  start: string,
  from: string,
  to: string,
): Temporal.PlainDate[] {
  const first = Temporal.PlainDate.from(start);
  const result: Temporal.PlainDate[] = [];
  let seen = 0;
  for (const date of candidateDates(rule, first)) {
    const value = date.toString();
    if (value >= to) break;
    if (rule.until && value > rule.until) break;
    if (rule.count && seen >= rule.count) break;
    seen++;
    if (value >= from) result.push(date);
  }
  return result;
}

/** How many occurrences come before the given date. */
export function countBefore(rule: Rule, start: string, date: string): number {
  return occurrenceDates({ ...rule, count: undefined }, start, start, date).length;
}

export type RepeatChoice =
  "none" | "daily" | "weekly" | "monthlyNth" | "monthlyLast" | "yearly" | "weekdays" | "custom";

export function presetRule(choice: RepeatChoice, startDate: string): Rule | undefined {
  const start = Temporal.PlainDate.from(startDate);
  switch (choice) {
    case "daily":
      return { freq: "DAILY", interval: 1 };
    case "weekly":
      return { freq: "WEEKLY", interval: 1, byDay: [weekdayOf(start)] };
    case "monthlyNth":
      return {
        freq: "MONTHLY",
        interval: 1,
        nthWeekday: { n: Math.min(nthOfMonth(start), 4), day: weekdayOf(start) },
      };
    case "monthlyLast":
      return { freq: "MONTHLY", interval: 1, nthWeekday: { n: -1, day: weekdayOf(start) } };
    case "yearly":
      return { freq: "YEARLY", interval: 1 };
    case "weekdays":
      return { freq: "WEEKLY", interval: 1, byDay: ["MO", "TU", "WE", "TH", "FR"] };
    default:
      return undefined;
  }
}

export function presetChoices(startDate: string): RepeatChoice[] {
  const start = Temporal.PlainDate.from(startDate);
  const choices: RepeatChoice[] = ["none", "daily", "weekly"];
  if (nthOfMonth(start) <= 4) choices.push("monthlyNth");
  if (isLastOfMonth(start)) choices.push("monthlyLast");
  choices.push("yearly", "weekdays");
  return choices;
}

function sameRule(a: Rule, b: Rule): boolean {
  return formatRule(a, true, "UTC") === formatRule(b, true, "UTC");
}

export function matchPreset(rule: Rule | undefined, startDate: string): RepeatChoice {
  if (!rule) return "none";
  for (const choice of presetChoices(startDate)) {
    const preset = presetRule(choice, startDate);
    if (preset && sameRule(preset, rule)) return choice;
  }
  return "custom";
}

export function retargetRule(rule: Rule, oldStart: string, newStart: string): Rule {
  const before = Temporal.PlainDate.from(oldStart);
  const after = Temporal.PlainDate.from(newStart);
  if (rule.freq === "WEEKLY" && rule.byDay?.length === 1 && rule.byDay[0] === weekdayOf(before)) {
    return { ...rule, byDay: [weekdayOf(after)] };
  }
  if (rule.freq === "MONTHLY" && rule.nthWeekday) {
    const { n, day } = rule.nthWeekday;
    if (day !== weekdayOf(before)) return rule;
    if (n === -1) return { ...rule, nthWeekday: { n: -1, day: weekdayOf(after) } };
    const nth = nthOfMonth(after);
    return { ...rule, nthWeekday: { n: nth > 4 ? -1 : nth, day: weekdayOf(after) } };
  }
  if (rule.freq === "MONTHLY" && rule.byMonthDay === before.day) {
    return { ...rule, byMonthDay: after.day };
  }
  return rule;
}

const ordinals: Record<number, string> = {
  1: "first",
  2: "second",
  3: "third",
  4: "fourth",
  [-1]: "last",
};

const weekdayNameFormat = new Intl.DateTimeFormat(undefined, { weekday: "long" });
export function weekdayName(day: Weekday): string {
  return weekdayNameFormat.format(new Date(2024, 0, 1 + weekdayCodes.indexOf(day)));
}

const monthDayFormat = new Intl.DateTimeFormat(undefined, { month: "long", day: "numeric" });
const untilFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

function plural(n: number, unit: string): string {
  return n === 1 ? unit : `${n} ${unit}s`;
}

export function describeNthWeekday(n: number, day: Weekday): string {
  return `the ${ordinals[n] ?? `${n}th`} ${weekdayName(day)}`;
}

export function describeRule(rule: Rule, startDate: string): string {
  const start = Temporal.PlainDate.from(startDate);
  const every = rule.interval > 1;
  let text: string;
  switch (rule.freq) {
    case "DAILY":
      text = every ? `Every ${plural(rule.interval, "day")}` : "Daily";
      break;
    case "WEEKLY": {
      const days = (rule.byDay?.length ? rule.byDay : [weekdayOf(start)])
        .slice()
        .sort((a, b) => weekdayCodes.indexOf(a) - weekdayCodes.indexOf(b));
      if (!every && days.join() === "MO,TU,WE,TH,FR") {
        text = "Every weekday (Monday to Friday)";
      } else {
        text = `${every ? `Every ${plural(rule.interval, "week")}` : "Weekly"} on ${days.map(weekdayName).join(", ")}`;
      }
      break;
    }
    case "MONTHLY": {
      const on = rule.nthWeekday
        ? describeNthWeekday(rule.nthWeekday.n, rule.nthWeekday.day)
        : `day ${rule.byMonthDay ?? start.day}`;
      text = `${every ? `Every ${plural(rule.interval, "month")}` : "Monthly"} on ${on}`;
      break;
    }
    case "YEARLY": {
      const on = monthDayFormat.format(new Date(2024, start.month - 1, start.day));
      text = `${every ? `Every ${plural(rule.interval, "year")}` : "Annually"} on ${on}`;
      break;
    }
  }
  if (rule.count) text += rule.count === 1 ? ", once" : `, ${rule.count} times`;
  else if (rule.until) {
    const [y, m, d] = rule.until.split("-").map(Number);
    text += `, until ${untilFormat.format(new Date(y, m - 1, d))}`;
  }
  return text;
}

export function describeChoice(choice: RepeatChoice, startDate: string): string {
  if (choice === "none") return "Does not repeat";
  if (choice === "custom") return "Custom…";
  return describeRule(presetRule(choice, startDate)!, startDate);
}

export interface RepeatState {
  choice: RepeatChoice;
  custom: Rule;
}

export function initialRepeat(rule: Rule | undefined, startDate: string): RepeatState {
  const choice = matchPreset(rule, startDate);
  return {
    choice,
    custom: rule ?? {
      freq: "WEEKLY",
      interval: 1,
      byDay: [weekdayOf(Temporal.PlainDate.from(startDate))],
    },
  };
}

export function ruleFromRepeat(repeat: RepeatState, startDate: string): Rule | undefined {
  return repeat.choice === "custom" ? repeat.custom : presetRule(repeat.choice, startDate);
}
