import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { eventsRepo } from "@/data/repositories/eventsRepo";
import { settingsRepo } from "@/data/repositories/settingsRepo";
import type { CalendarEvent, ProjectColor } from "@/data/schema";
import { ColorPicker } from "@/features/projects/ColorPicker";
import { fieldsFromTimes, isValidRange, moveStart, timesOf, type EventTimes } from "./eventTimes";
import { formatRule, initialRepeat, ruleFromRepeat, type RepeatState } from "./recurrence";
import { RepeatField } from "./RepeatField";
import {
  changeOccurrence,
  deleteOccurrence,
  ruleOf,
  type EventDetails,
  type Occurrence,
} from "./series";
import type { AskScope } from "./useScopePrompt";

export type EventDialogTarget =
  | { kind: "edit"; event: CalendarEvent }
  | { kind: "occurrence"; occurrence: Occurrence }
  | { kind: "new"; title: string; times: EventTimes };

interface EventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target?: EventDialogTarget;
  askScope: AskScope;
}

function targetKey(target: EventDialogTarget): string {
  if (target.kind === "edit") return target.event.id;
  if (target.kind === "occurrence")
    return `${target.occurrence.series.id}|${target.occurrence.key}`;
  return "new";
}

export function EventDialog({ open, onOpenChange, target, askScope }: EventDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-lg">
        {target && (
          <EventForm
            key={targetKey(target)}
            target={target}
            askScope={askScope}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function initialValues(target: EventDialogTarget) {
  if (target.kind === "new") {
    return { title: target.title, times: target.times, source: undefined, rule: undefined };
  }
  if (target.kind === "edit") {
    const { event } = target;
    return { title: event.title, times: timesOf(event), source: event, rule: ruleOf(event) };
  }
  const { occurrence } = target;
  const source = occurrence.override ?? occurrence.series;
  return {
    title: source.title,
    times: occurrence.times,
    source,
    rule: ruleOf(occurrence.series),
  };
}

interface EventFormProps {
  target: EventDialogTarget;
  askScope: AskScope;
  onDone: () => void;
}

function EventForm({ target, askScope, onDone }: EventFormProps) {
  const [initial] = useState(() => initialValues(target));
  const event = initial.source;
  const occurrence = target.kind === "occurrence" ? target.occurrence : undefined;
  const { weekStartsOn } = settingsRepo.useSettings();

  const [title, setTitle] = useState(initial.title);
  const [times, setTimes] = useState<EventTimes>(initial.times);
  const [location, setLocation] = useState(event?.location ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [color, setColor] = useState<ProjectColor>(event?.color ?? "blue");
  const [repeat, setRepeat] = useState<RepeatState>(() =>
    initialRepeat(initial.rule, initial.times.startDate),
  );
  const [repeatTouched, setRepeatTouched] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const filledIn =
    /^\d{4}-\d{2}-\d{2}$/.test(times.startDate) &&
    /^\d{4}-\d{2}-\d{2}$/.test(times.endDate) &&
    (times.allDay ||
      (/^\d{2}:\d{2}$/.test(times.startTime) && /^\d{2}:\d{2}$/.test(times.endTime)));
  const rangeOk = filledIn && isValidRange(times);

  function changeStart(startDate: string, startTime: string) {
    // Keep the event's length, like Google Calendar, as long as the new start is complete.
    if (/^\d{4}-\d{2}-\d{2}$/.test(startDate) && /^\d{2}:\d{2}$/.test(startTime) && rangeOk) {
      setTimes(moveStart(times, startDate, startTime));
    } else {
      setTimes({ ...times, startDate, startTime });
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!rangeOk) return;
    const details: EventDetails = {
      title: title.trim(),
      location: location.trim() || undefined,
      description: description.trim() || undefined,
      color: color === "blue" ? undefined : color,
    };
    const rule = ruleFromRepeat(repeat, times.startDate);

    if (occurrence) {
      const ruleChanged =
        repeatTouched &&
        (rule ? formatRule(rule, times.allDay, "UTC") : undefined) !==
          (initial.rule ? formatRule(initial.rule, times.allDay, "UTC") : undefined);
      const source = initial.source!;
      const unchanged =
        !ruleChanged &&
        JSON.stringify(times) === JSON.stringify(initial.times) &&
        details.title === source.title &&
        details.location === source.location &&
        details.description === source.description &&
        details.color === source.color;
      if (unchanged) {
        onDone();
        return;
      }
      // Changing the repeat rule applies to the series, so "This event" isn't offered.
      const scope = await askScope("edit", ruleChanged ? ["following", "all"] : undefined);
      if (!scope) return;
      await changeOccurrence(
        occurrence,
        { details, times, rule: ruleChanged ? (rule ?? null) : undefined },
        scope,
      );
      onDone();
      return;
    }

    const timeFields = fieldsFromTimes(times);
    const fields = {
      ...details,
      ...timeFields,
      recurrence: rule ? formatRule(rule, times.allDay, timeFields.timeZone) : undefined,
    };
    if (event) await eventsRepo.update(event.id, fields);
    else await eventsRepo.create(fields);
    onDone();
  }

  async function handleDelete() {
    if (occurrence) {
      const scope = await askScope("delete");
      if (!scope) return;
      await deleteOccurrence(occurrence, scope);
    } else if (event) {
      await eventsRepo.remove(event.id);
    }
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{event ? "Edit event" : "New event"}</DialogTitle>
        <DialogDescription className="sr-only">
          {event ? "Change the details of this event." : "Add an event to the calendar."}
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-1.5">
        <Label htmlFor="event-title">Title</Label>
        <Input
          id="event-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add title"
          autoFocus
        />
      </div>

      <div className="grid gap-2">
        <label className="flex w-fit cursor-pointer items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={times.allDay}
            onChange={(e) => setTimes({ ...times, allDay: e.target.checked })}
            className="size-4 accent-primary"
          />
          All day
        </label>

        <div className="flex flex-wrap items-end gap-2">
          <div className="grid gap-1.5">
            <Label htmlFor="event-start-date">Starts</Label>
            <div className="flex gap-2">
              <Input
                id="event-start-date"
                type="date"
                value={times.startDate}
                onChange={(e) => changeStart(e.target.value, times.startTime)}
                className="w-fit"
              />
              {!times.allDay && (
                <Input
                  type="time"
                  aria-label="Start time"
                  value={times.startTime}
                  onChange={(e) => changeStart(times.startDate, e.target.value)}
                  className="w-fit"
                />
              )}
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="event-end-date">Ends</Label>
            <div className="flex gap-2">
              <Input
                id="event-end-date"
                type="date"
                value={times.endDate}
                onChange={(e) => setTimes({ ...times, endDate: e.target.value })}
                className="w-fit"
              />
              {!times.allDay && (
                <Input
                  type="time"
                  aria-label="End time"
                  value={times.endTime}
                  onChange={(e) => setTimes({ ...times, endTime: e.target.value })}
                  className="w-fit"
                />
              )}
            </div>
          </div>
        </div>
        {filledIn && !rangeOk && (
          <p className="text-sm text-destructive">The end must be after the start.</p>
        )}
      </div>

      <RepeatField
        startDate={
          /^\d{4}-\d{2}-\d{2}$/.test(times.startDate) ? times.startDate : initial.times.startDate
        }
        value={repeat}
        weekStartsOn={weekStartsOn}
        onChange={(value) => {
          setRepeat(value);
          setRepeatTouched(true);
        }}
      />

      <div className="grid gap-1.5">
        <Label htmlFor="event-location">Location</Label>
        <Input id="event-location" value={location} onChange={(e) => setLocation(e.target.value)} />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="event-description">Description</Label>
        <Textarea
          id="event-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />
      </div>

      <ColorPicker name="event-color" value={color} onChange={setColor} />

      <DialogFooter className="sm:justify-between">
        {!event ? (
          <span />
        ) : occurrence ? (
          <Button type="button" variant="destructive" onClick={handleDelete}>
            Delete…
          </Button>
        ) : confirmingDelete ? (
          <div className="flex items-center gap-2">
            <span className="text-sm">Delete this event?</span>
            <Button type="button" variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
            <Button type="button" variant="ghost" onClick={() => setConfirmingDelete(false)}>
              Keep
            </Button>
          </div>
        ) : (
          <Button type="button" variant="destructive" onClick={() => setConfirmingDelete(true)}>
            Delete…
          </Button>
        )}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={!rangeOk}>
            Save
          </Button>
        </div>
      </DialogFooter>
    </form>
  );
}
