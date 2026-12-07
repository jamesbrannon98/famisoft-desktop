import { Temporal } from "temporal-polyfill";
import { eventsRepo } from "@/data/repositories/eventsRepo";
import type { CalendarEvent } from "@/data/schema";
import { addDays, fieldsFromTimes, timesOf, type EventTimes } from "./eventTimes";
import {
  countBefore,
  formatRule,
  occurrenceDates,
  parseRule,
  retargetRule,
  type Rule,
} from "./recurrence";

export type Scope = "this" | "following" | "all";

export interface Occurrence {
  series: CalendarEvent;
  key: string;
  override?: CalendarEvent;
  originalTimes: EventTimes;
  times: EventTimes;
}

export type EventDetails = Pick<CalendarEvent, "title" | "location" | "description" | "color">;

export interface OccurrenceChange {
  details?: EventDetails;
  times: EventTimes;
  rule?: Rule | null;
}

export function ruleOf(series: CalendarEvent): Rule | undefined {
  return series.recurrence ? parseRule(series.recurrence, series.timeZone) : undefined;
}

function startInZone(series: CalendarEvent): Temporal.ZonedDateTime {
  return Temporal.Instant.from(series.startAt!).toZonedDateTimeISO(series.timeZone);
}

function firstDate(series: CalendarEvent): string {
  return series.allDay ? series.startDate! : startInZone(series).toPlainDate().toString();
}

function keyFor(series: CalendarEvent, date: string): string {
  if (series.allDay) return date;
  return Temporal.PlainDate.from(date)
    .toZonedDateTime({ timeZone: series.timeZone, plainTime: startInZone(series).toPlainTime() })
    .toInstant()
    .toString();
}

function dateOfKey(series: CalendarEvent, key: string): string {
  if (series.allDay) return key;
  return Temporal.Instant.from(key).toZonedDateTimeISO(series.timeZone).toPlainDate().toString();
}

function lengthInDays(series: CalendarEvent): number {
  if (series.allDay) return Temporal.PlainDate.from(series.startDate!).until(series.endDate!).days;
  return Math.ceil(lengthInMs(series) / 86_400_000);
}

function lengthInMs(series: CalendarEvent): number {
  return (
    Temporal.Instant.from(series.endAt!).epochMilliseconds -
    Temporal.Instant.from(series.startAt!).epochMilliseconds
  );
}

export function occurrenceRange(
  series: CalendarEvent,
  key: string,
): { start: string; end: string } {
  if (series.allDay) return { start: key, end: addDays(key, lengthInDays(series)) };
  const end = Temporal.Instant.from(key).add({ milliseconds: lengthInMs(series) });
  return { start: key, end: end.toString() };
}

function occurrenceTimes(series: CalendarEvent, key: string): EventTimes {
  const { start, end } = occurrenceRange(series, key);
  return series.allDay
    ? timesOf({ ...series, startDate: start, endDate: end })
    : timesOf({ ...series, startAt: start, endAt: end });
}

export function occurrenceKeys(series: CalendarEvent, from: string, to: string): string[] {
  const rule = ruleOf(series);
  if (!rule) return [];
  const deleted = new Set(series.exceptions);
  return occurrenceDates(rule, firstDate(series), addDays(from, -(lengthInDays(series) + 1)), to)
    .map((date) => keyFor(series, date.toString()))
    .filter((key) => !deleted.has(key));
}

export function occurrenceOf(
  series: CalendarEvent,
  key: string,
  override?: CalendarEvent,
): Occurrence {
  const originalTimes = occurrenceTimes(series, key);
  return {
    series,
    key,
    override,
    originalTimes,
    times: override ? timesOf(override) : originalTimes,
  };
}

function daysBetween(from: string, to: string): number {
  return Temporal.PlainDate.from(from).until(to).days;
}

function shiftTimes(times: EventTimes, days: number): EventTimes {
  return {
    ...times,
    startDate: addDays(times.startDate, days),
    endDate: addDays(times.endDate, days),
  };
}

function sameTimes(a: EventTimes, b: EventTimes): boolean {
  return (
    a.allDay === b.allDay &&
    a.startDate === b.startDate &&
    a.endDate === b.endDate &&
    (a.allDay || (a.startTime === b.startTime && a.endTime === b.endTime))
  );
}

function changedDetails(series: CalendarEvent, details?: EventDetails): Partial<EventDetails> {
  if (!details) return {};
  return Object.fromEntries(
    Object.entries(details).filter(
      ([field, value]) => series[field as keyof EventDetails] !== value,
    ),
  );
}

async function overridesOf(series: CalendarEvent): Promise<CalendarEvent[]> {
  return (await eventsRepo.list()).filter((e) => e.recurringEventId === series.id);
}

function seriesFields(times: EventTimes, rule: Rule | undefined) {
  const timeFields = fieldsFromTimes(times);
  return {
    ...timeFields,
    recurrence: rule ? formatRule(rule, times.allDay, timeFields.timeZone) : undefined,
  };
}

async function moveDependents(
  from: CalendarEvent,
  to: CalendarEvent,
  days: number,
  exceptions: string[],
  overrides: CalendarEvent[],
  details: Partial<EventDetails>,
  editedOverrideId?: string,
): Promise<string[] | undefined> {
  const rekey = (key: string) => keyFor(to, addDays(dateOfKey(from, key), days));
  for (const override of overrides) {
    if (!to.recurrence || override.id === editedOverrideId) {
      await eventsRepo.remove(override.id);
    } else {
      await eventsRepo.update(override.id, {
        ...details,
        recurringEventId: to.id,
        originalStart: rekey(override.originalStart!),
      });
    }
  }
  if (!to.recurrence || exceptions.length === 0) return undefined;
  return exceptions.map(rekey);
}

async function changeAll(occ: Occurrence, change: OccurrenceChange): Promise<void> {
  const { series } = occ;
  const current = timesOf(series);
  const timesChanged = !sameTimes(change.times, occ.times);
  const days = timesChanged ? daysBetween(occ.times.startDate, change.times.startDate) : 0;
  const newTimes = timesChanged
    ? shiftTimes(
        change.times,
        daysBetween(change.times.startDate, addDays(current.startDate, days)),
      )
    : current;
  const oldRule = ruleOf(series);
  const rule =
    change.rule === undefined
      ? oldRule && retargetRule(oldRule, current.startDate, newTimes.startDate)
      : (change.rule ?? undefined);

  const fields = { ...change.details, ...seriesFields(newTimes, rule) };
  const updated = { ...series, ...fields };
  const exceptions = await moveDependents(
    series,
    updated,
    days,
    series.exceptions ?? [],
    await overridesOf(series),
    changedDetails(series, change.details),
    timesChanged ? occ.override?.id : undefined,
  );
  await eventsRepo.update(series.id, { ...fields, exceptions });
}

async function changeFollowing(occ: Occurrence, change: OccurrenceChange): Promise<void> {
  const { series } = occ;
  const rule = ruleOf(series)!;
  const first = firstDate(series);
  const splitDate = dateOfKey(series, occ.key);
  if (splitDate <= first) return changeAll(occ, change);

  const before = countBefore(rule, first, splitDate);
  const ending: Rule = rule.count
    ? { ...rule, count: before, until: undefined }
    : { ...rule, until: addDays(splitDate, -1) };

  const timesChanged = !sameTimes(change.times, occ.times);
  const newTimes = timesChanged ? change.times : occ.originalTimes;
  const days = daysBetween(occ.originalTimes.startDate, newTimes.startDate);
  const newRule =
    change.rule === undefined
      ? retargetRule(
          { ...rule, count: rule.count ? rule.count - before : undefined },
          occ.originalTimes.startDate,
          newTimes.startDate,
        )
      : (change.rule ?? undefined);
  const created = await eventsRepo.create({
    title: series.title,
    location: series.location,
    description: series.description,
    color: series.color,
    ...change.details,
    ...seriesFields(newTimes, newRule),
  });

  const isLater = (key: string) => dateOfKey(series, key) >= splitDate;
  const exceptions = series.exceptions ?? [];
  const movedExceptions = await moveDependents(
    series,
    created,
    days,
    exceptions.filter(isLater),
    (await overridesOf(series)).filter((o) => isLater(o.originalStart!)),
    changedDetails(series, change.details),
    occ.override?.id,
  );
  if (movedExceptions) await eventsRepo.update(created.id, { exceptions: movedExceptions });
  await eventsRepo.update(series.id, {
    recurrence: formatRule(ending, series.allDay, series.timeZone),
    exceptions: exceptions.filter((key) => !isLater(key)),
  });
}

export async function changeOccurrence(
  occ: Occurrence,
  change: OccurrenceChange,
  scope: Scope,
): Promise<void> {
  if (scope === "all") return changeAll(occ, change);
  if (scope === "following") return changeFollowing(occ, change);

  const fields = { ...change.details, ...fieldsFromTimes(change.times) };
  if (occ.override) {
    await eventsRepo.update(occ.override.id, fields);
    return;
  }
  const { series } = occ;
  await eventsRepo.create({
    title: series.title,
    location: series.location,
    description: series.description,
    color: series.color,
    ...fields,
    recurringEventId: series.id,
    originalStart: occ.key,
  });
}

export async function deleteOccurrence(occ: Occurrence, scope: Scope): Promise<void> {
  const { series } = occ;
  const overrides = await overridesOf(series);
  const first = firstDate(series);
  const splitDate = dateOfKey(series, occ.key);

  if (scope === "all" || (scope === "following" && splitDate <= first)) {
    await eventsRepo.removeMany([...overrides.map((o) => o.id), series.id]);
    return;
  }

  if (scope === "this") {
    if (occ.override) await eventsRepo.remove(occ.override.id);
    await eventsRepo.update(series.id, { exceptions: [...(series.exceptions ?? []), occ.key] });
    return;
  }

  const rule = ruleOf(series)!;
  const ending: Rule = rule.count
    ? { ...rule, count: countBefore(rule, first, splitDate), until: undefined }
    : { ...rule, until: addDays(splitDate, -1) };
  const isLater = (key: string) => dateOfKey(series, key) >= splitDate;
  await eventsRepo.removeMany(overrides.filter((o) => isLater(o.originalStart!)).map((o) => o.id));
  await eventsRepo.update(series.id, {
    recurrence: formatRule(ending, series.allDay, series.timeZone),
    exceptions: (series.exceptions ?? []).filter((key) => !isLater(key)),
  });
}
