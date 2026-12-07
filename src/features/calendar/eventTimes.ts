import { Temporal } from "temporal-polyfill";
import type { CalendarEvent } from "@/data/schema";

export interface EventTimes {
  allDay: boolean;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
}

export type EventTimeFields = Pick<
  CalendarEvent,
  "allDay" | "startAt" | "endAt" | "startDate" | "endDate" | "timeZone"
>;

export function localTimeZone(): string {
  return Temporal.Now.timeZoneId();
}

function zoned(date: Date): Temporal.ZonedDateTime {
  return Temporal.Instant.fromEpochMilliseconds(date.getTime()).toZonedDateTimeISO(localTimeZone());
}

function hhmm(time: Temporal.PlainTime): string {
  return time.toString({ smallestUnit: "minute" });
}

export function toPlainDate(date: Date): string {
  return zoned(date).toPlainDate().toString();
}

export function todayPlainDate(): string {
  return Temporal.Now.plainDateISO().toString();
}

export function addDays(date: string, days: number): string {
  return Temporal.PlainDate.from(date).add({ days }).toString();
}

function toInstant(date: string, time: string): string {
  return Temporal.PlainDateTime.from(`${date}T${time}`)
    .toZonedDateTime(localTimeZone())
    .toInstant()
    .toString();
}

function fromInstant(iso: string): { date: string; time: string } {
  const local = Temporal.Instant.from(iso).toZonedDateTimeISO(localTimeZone());
  return { date: local.toPlainDate().toString(), time: hhmm(local.toPlainTime()) };
}

export function timesOf(event: CalendarEvent): EventTimes {
  if (event.allDay || !event.startAt || !event.endAt) {
    const startDate = event.startDate ?? todayPlainDate();
    return {
      allDay: true,
      startDate,
      startTime: "09:00",
      endDate: event.endDate ?? startDate,
      endTime: "10:00",
    };
  }
  const start = fromInstant(event.startAt);
  const end = fromInstant(event.endAt);
  return {
    allDay: false,
    startDate: start.date,
    startTime: start.time,
    endDate: end.date,
    endTime: end.time,
  };
}

export function timesFromRange(start: Date, end: Date | null, allDay: boolean): EventTimes {
  const from = zoned(start);
  if (allDay) {
    const lastDay = end ? zoned(end).toPlainDate().subtract({ days: 1 }) : from.toPlainDate();
    return {
      allDay: true,
      startDate: from.toPlainDate().toString(),
      startTime: "09:00",
      endDate:
        Temporal.PlainDate.compare(lastDay, from.toPlainDate()) < 0
          ? from.toPlainDate().toString()
          : lastDay.toString(),
      endTime: "10:00",
    };
  }
  const to = end ? zoned(end) : from.add({ hours: 1 });
  return {
    allDay: false,
    startDate: from.toPlainDate().toString(),
    startTime: hhmm(from.toPlainTime()),
    endDate: to.toPlainDate().toString(),
    endTime: hhmm(to.toPlainTime()),
  };
}

export function defaultTimes(date?: string): EventTimes {
  const now = Temporal.Now.zonedDateTimeISO(localTimeZone());
  const day = date ?? now.toPlainDate().toString();
  const hour = date && date !== now.toPlainDate().toString() ? 9 : Math.min(now.hour + 1, 23);
  const start = Temporal.PlainDateTime.from(`${day}T${String(hour).padStart(2, "0")}:00`);
  const end = start.add({ hours: 1 });
  return {
    allDay: false,
    startDate: day,
    startTime: hhmm(start.toPlainTime()),
    endDate: end.toPlainDate().toString(),
    endTime: hhmm(end.toPlainTime()),
  };
}

export function isValidRange(times: EventTimes): boolean {
  if (times.allDay) return times.endDate >= times.startDate;
  return (
    Temporal.PlainDateTime.compare(
      Temporal.PlainDateTime.from(`${times.endDate}T${times.endTime}`),
      Temporal.PlainDateTime.from(`${times.startDate}T${times.startTime}`),
    ) > 0
  );
}

export function moveStart(times: EventTimes, startDate: string, startTime: string): EventTimes {
  const oldStart = Temporal.PlainDateTime.from(`${times.startDate}T${times.startTime}`);
  const oldEnd = Temporal.PlainDateTime.from(`${times.endDate}T${times.endTime}`);
  const newStart = Temporal.PlainDateTime.from(`${startDate}T${startTime}`);
  const length = oldStart.until(oldEnd);
  const days = Temporal.PlainDate.from(times.startDate).until(times.endDate).days;
  const newEnd = newStart.add(length.sign < 0 ? { hours: 1 } : length);
  return {
    ...times,
    startDate,
    startTime,
    endDate: times.allDay
      ? Temporal.PlainDate.from(startDate)
          .add({ days: Math.max(days, 0) })
          .toString()
      : newEnd.toPlainDate().toString(),
    endTime: times.allDay ? times.endTime : hhmm(newEnd.toPlainTime()),
  };
}

export function fieldsFromTimes(times: EventTimes): EventTimeFields {
  const timeZone = localTimeZone();
  if (times.allDay) {
    return {
      allDay: true,
      startDate: times.startDate,
      endDate: times.endDate,
      startAt: undefined,
      endAt: undefined,
      timeZone,
    };
  }
  return {
    allDay: false,
    startAt: toInstant(times.startDate, times.startTime),
    endAt: toInstant(times.endDate, times.endTime),
    startDate: undefined,
    endDate: undefined,
    timeZone,
  };
}

function localDate(date: string, time = "00:00"): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  return new Date(y, m - 1, d, h, min);
}

const dayFormat = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
});
const dateRangeFormat = new Intl.DateTimeFormat(undefined, {
  month: "long",
  day: "numeric",
  year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function formatTimes(times: EventTimes): string {
  if (times.allDay) {
    return times.startDate === times.endDate
      ? dayFormat.format(localDate(times.startDate))
      : dateRangeFormat.formatRange(localDate(times.startDate), localDate(times.endDate));
  }
  const start = localDate(times.startDate, times.startTime);
  const end = localDate(times.endDate, times.endTime);
  if (times.startDate === times.endDate) {
    return `${dayFormat.format(start)} · ${timeFormat.formatRange(start, end)}`;
  }
  return dateTimeFormat.formatRange(start, end);
}
