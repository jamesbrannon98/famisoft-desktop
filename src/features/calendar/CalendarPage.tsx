import { useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useSearchParams } from "react-router";
import FullCalendar, {
  useCalendarController,
  type CalendarRef,
  type DateSelectInfo,
  type DatesSetInfo,
  type EventChangeInfo,
  type EventClickInfo,
} from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import listPlugin from "@fullcalendar/react/list";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import monarchTheme from "@fullcalendar/react/themes/monarch";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/monarch/theme.css";
import "@fullcalendar/react/themes/monarch/palettes/blue.css";
import "./calendar.css";
import { useTheme } from "@/app/theme-context";
import { SegmentedControl, type SegmentedOption } from "@/components/SegmentedControl";
import { Button } from "@/components/ui/button";
import { eventsRepo } from "@/data/repositories/eventsRepo";
import { settingsRepo } from "@/data/repositories/settingsRepo";
import { type Anchor, elementAnchor, pointAnchor } from "./anchors";
import { EventDetailsPopover, QuickCreatePopover } from "./CalendarPopovers";
import { buildInputs, resolveItem, type ItemRef } from "./calendarInputs";
import { EventDialog, type EventDialogTarget } from "./EventDialog";
import {
  defaultTimes,
  fieldsFromTimes,
  timesFromRange,
  timesOf,
  todayPlainDate,
  toPlainDate,
  type EventTimes,
} from "./eventTimes";
import { MiniMonth } from "./MiniMonth";
import { describeRule } from "./recurrence";
import { changeOccurrence, deleteOccurrence, ruleOf, type Occurrence } from "./series";
import { useScopePrompt } from "./useScopePrompt";

type View = "day" | "week" | "month" | "schedule";

const viewOptions: SegmentedOption<View>[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "schedule", label: "Schedule" },
];

const calendarViews: Record<View, string> = {
  day: "timeGridDay",
  week: "timeGridWeek",
  month: "dayGridMonth",
  schedule: "schedule",
};

function viewFromCalendar(type: string): View {
  return (Object.keys(calendarViews) as View[]).find((v) => calendarViews[v] === type) ?? "week";
}

const plugins = [monarchTheme, dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin];
const customViews = { schedule: { type: "list", duration: { days: 30 } } };

const isPlainDate = (value: string | null): value is string =>
  !!value && /^\d{4}-\d{2}-\d{2}$/.test(value);

function detailsRepeatText(occurrence?: Occurrence): string | undefined {
  if (!occurrence) return undefined;
  const rule = ruleOf(occurrence.series);
  return rule && describeRule(rule, timesOf(occurrence.series).startDate);
}

type Popup =
  | { kind: "create"; times: EventTimes; anchor: Anchor }
  | { kind: "details"; item: ItemRef; anchor: Anchor };

export default function CalendarPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  // The address sets where the calendar opens; after that the calendar leads and the address follows.
  const [initial] = useState(() => ({
    view: (Object.keys(calendarViews) as View[]).includes(searchParams.get("view") as View)
      ? (searchParams.get("view") as View)
      : "week",
    date: isPlainDate(searchParams.get("date")) ? searchParams.get("date")! : todayPlainDate(),
  }));

  const controller = useCalendarController();
  const calendarRef = useRef<CalendarRef>(null);
  const { theme } = useTheme();
  const { weekStartsOn } = settingsRepo.useSettings();

  const [shown, setShown] = useState({
    view: initial.view,
    date: initial.date,
    title: "",
    visibleStart: initial.date,
    visibleEnd: initial.date,
  });

  const [visible, setVisible] = useState<{ from: string; to: string } | null>(null);
  const events = eventsRepo.useList();
  const eventInputs = useMemo(() => buildInputs(events, visible), [events, visible]);
  const eventsById = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);
  const { prompt: scopePrompt, ask: askScope } = useScopePrompt();

  const [popup, setPopup] = useState<Popup | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogTarget, setDialogTarget] = useState<EventDialogTarget>();

  function handleDatesSet(info: DatesSetInfo) {
    const view = viewFromCalendar(info.view.type);
    const current = controller.getDate();
    const date = current ? toPlainDate(current) : toPlainDate(info.view.currentStart);
    setShown({
      view,
      date,
      title: info.view.title,
      visibleStart: toPlainDate(info.view.currentStart),
      visibleEnd: toPlainDate(info.view.currentEnd),
    });
    const from = toPlainDate(info.start);
    const to = toPlainDate(info.end);
    if (visible?.from !== from || visible?.to !== to) setVisible({ from, to });
    if (searchParams.get("view") !== view || searchParams.get("date") !== date) {
      setSearchParams({ view, date }, { replace: true });
    }
  }

  function closePopup() {
    setPopup(null);
    calendarRef.current?.getApi().unselect();
  }

  function openDialog(target: EventDialogTarget) {
    setPopup(null);
    calendarRef.current?.getApi().unselect();
    setDialogTarget(target);
    setDialogOpen(true);
  }

  const lastPointer = useRef<Anchor | null>(null);

  function handleSelect(info: DateSelectInfo) {
    const anchor = info.jsEvent
      ? pointAnchor(info.jsEvent.clientX, info.jsEvent.clientY)
      : (lastPointer.current ?? pointAnchor(window.innerWidth / 2, window.innerHeight / 3));
    lastPointer.current = anchor;

    const oneSlot = !info.allDay && info.end.getTime() - info.start.getTime() <= 30 * 60 * 1000;
    const end = oneSlot ? new Date(info.start.getTime() + 60 * 60 * 1000) : info.end;
    setPopup({ kind: "create", times: timesFromRange(info.start, end, info.allDay), anchor });
    if (oneSlot) calendarRef.current?.getApi().select({ start: info.start, end, allDay: false });
  }

  function handleEventClick(info: EventClickInfo) {
    info.jsEvent.preventDefault();
    setPopup({
      kind: "details",
      item: info.event.extendedProps as ItemRef,
      anchor: elementAnchor(info.el),
    });
  }

  async function handleEventChange(info: EventChangeInfo) {
    const { start, end, allDay, extendedProps } = info.event;
    const found = resolveItem(extendedProps as ItemRef, eventsById);
    if (!start || !found) {
      info.revert();
      return;
    }
    const times = timesFromRange(start, end, allDay);
    if (!found.occurrence) {
      await eventsRepo.update(found.event.id, fieldsFromTimes(times));
      return;
    }
    const scope = await askScope("edit");
    if (!scope) {
      info.revert();
      return;
    }
    await changeOccurrence(found.occurrence, { times }, scope);
  }

  async function deleteRepeating(occurrence: Occurrence) {
    setPopup(null);
    const scope = await askScope("delete");
    if (scope) await deleteOccurrence(occurrence, scope);
  }

  const details = popup?.kind === "details" ? resolveItem(popup.item, eventsById) : undefined;

  return (
    <div className="flex h-full">
      <aside className="flex w-60 shrink-0 flex-col gap-6 border-r p-4">
        <Button
          size="lg"
          className="h-11 w-fit rounded-xl px-4 text-sm"
          onClick={() =>
            openDialog({
              kind: "new",
              title: "",
              times: defaultTimes(shown.date),
            })
          }
        >
          <Plus className="size-5" />
          Create
        </Button>
        <MiniMonth
          date={shown.date}
          visibleStart={shown.visibleStart}
          visibleEnd={shown.visibleEnd}
          weekStartsOn={weekStartsOn}
          onSelect={(date) => controller.gotoDate(date)}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <Button variant="outline" onClick={() => controller.today()}>
            Today
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous"
            onClick={() => controller.prev()}
          >
            <ChevronLeft />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Next" onClick={() => controller.next()}>
            <ChevronRight />
          </Button>
          <h1 className="mr-auto ml-2 text-xl font-medium" aria-live="polite">
            {shown.title}
          </h1>
          <SegmentedControl
            label="Calendar view"
            options={viewOptions}
            value={shown.view}
            onChange={(view) => controller.changeView(calendarViews[view])}
          />
        </header>

        <div className="min-h-0 flex-1">
          <FullCalendar
            ref={calendarRef}
            controller={controller}
            plugins={plugins}
            views={customViews}
            initialView={calendarViews[initial.view]}
            initialDate={initial.date}
            height="100%"
            borderless
            colorScheme={theme}
            firstDay={weekStartsOn === "monday" ? 1 : 0}
            nowIndicator
            navLinks
            dayMaxEvents
            scrollTime="07:00:00"
            selectable
            selectMirror
            unselectAuto={false}
            editable
            events={eventInputs}
            datesSet={handleDatesSet}
            select={handleSelect}
            eventClick={handleEventClick}
            eventDrop={handleEventChange}
            eventResize={handleEventChange}
          />
        </div>
      </div>

      {popup?.kind === "create" && (
        <QuickCreatePopover
          key={`${popup.times.startDate}T${popup.times.startTime}/${popup.times.endDate}T${popup.times.endTime}/${popup.times.allDay}`}
          times={popup.times}
          anchor={popup.anchor}
          onClose={closePopup}
          onMoreOptions={(title) => openDialog({ kind: "new", title, times: popup.times })}
        />
      )}
      {popup?.kind === "details" && details && (
        <EventDetailsPopover
          key={`${popup.item.eventId}|${popup.item.seriesId}|${popup.item.key}`}
          event={details.event}
          times={details.occurrence?.times ?? timesOf(details.event)}
          repeatText={detailsRepeatText(details.occurrence)}
          anchor={popup.anchor}
          onClose={closePopup}
          onEdit={() =>
            openDialog(
              details.occurrence
                ? { kind: "occurrence", occurrence: details.occurrence }
                : { kind: "edit", event: details.event },
            )
          }
          onDeleteRepeating={
            details.occurrence ? () => deleteRepeating(details.occurrence!) : undefined
          }
        />
      )}

      <EventDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        target={dialogTarget}
        askScope={askScope}
      />
      {scopePrompt}
    </div>
  );
}
