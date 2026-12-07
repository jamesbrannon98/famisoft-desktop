import type { EventInput } from "@fullcalendar/react";
import type { CalendarEvent } from "@/data/schema";
import { projectColorStyles } from "@/features/projects/colors";
import { untitled } from "./anchors";
import { addDays } from "./eventTimes";
import { occurrenceKeys, occurrenceOf, occurrenceRange, type Occurrence } from "./series";

export interface ItemRef {
  eventId?: string;
  seriesId?: string;
  key?: string;
}

function input(
  id: string,
  event: CalendarEvent,
  range: { start: string; end: string },
  ref: ItemRef,
): EventInput {
  return {
    id,
    title: event.title || untitled,
    color: projectColorStyles[event.color ?? "blue"].hex,
    contrastColor: "#ffffff",
    allDay: event.allDay,
    start: range.start,
    end: event.allDay ? addDays(range.end, 1) : range.end,
    extendedProps: ref,
  };
}

export function buildInputs(
  events: CalendarEvent[],
  visible: { from: string; to: string } | null,
): EventInput[] {
  const overridden = new Set(
    events.filter((e) => e.recurringEventId).map((e) => `${e.recurringEventId}|${e.originalStart}`),
  );
  const inputs: EventInput[] = [];
  for (const event of events) {
    if (event.recurrence) {
      if (!visible) continue;
      for (const key of occurrenceKeys(event, visible.from, visible.to)) {
        const id = `${event.id}|${key}`;
        if (overridden.has(id)) continue;
        inputs.push(input(id, event, occurrenceRange(event, key), { seriesId: event.id, key }));
      }
      continue;
    }
    const range = event.allDay
      ? { start: event.startDate!, end: event.endDate! }
      : { start: event.startAt!, end: event.endAt! };
    const ref: ItemRef = event.recurringEventId
      ? { eventId: event.id, seriesId: event.recurringEventId, key: event.originalStart }
      : { eventId: event.id };
    inputs.push(input(event.id, event, range, ref));
  }
  return inputs;
}

export function resolveItem(
  ref: ItemRef,
  eventsById: Map<string, CalendarEvent>,
): { event: CalendarEvent; occurrence?: Occurrence } | undefined {
  const own = ref.eventId ? eventsById.get(ref.eventId) : undefined;
  const series = ref.seriesId ? eventsById.get(ref.seriesId) : undefined;
  if (series?.recurrence && ref.key) {
    return { event: own ?? series, occurrence: occurrenceOf(series, ref.key, own) };
  }
  return own ? { event: own } : undefined;
}
