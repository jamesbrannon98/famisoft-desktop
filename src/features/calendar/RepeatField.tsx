import { Temporal } from "temporal-polyfill";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { WeekStart } from "@/data/schema";
import { cn } from "@/lib/utils";
import {
  describeChoice,
  describeNthWeekday,
  initialRepeat,
  isLastOfMonth,
  nthOfMonth,
  presetChoices,
  presetRule,
  weekdayCodes,
  weekdayName,
  weekdayOf,
  type Frequency,
  type RepeatChoice,
  type RepeatState,
  type Rule,
} from "./recurrence";

interface RepeatFieldProps {
  startDate: string;
  value: RepeatState;
  onChange: (value: RepeatState) => void;
  weekStartsOn: WeekStart;
}

const units: { value: Frequency; label: string }[] = [
  { value: "DAILY", label: "day" },
  { value: "WEEKLY", label: "week" },
  { value: "MONTHLY", label: "month" },
  { value: "YEARLY", label: "year" },
];

export function RepeatField({ startDate, value, onChange, weekStartsOn }: RepeatFieldProps) {
  const choices = presetChoices(startDate);
  if (value.choice !== "custom" && !choices.includes(value.choice)) choices.push(value.choice);
  choices.push("custom");

  function choose(choice: RepeatChoice) {
    if (choice !== "custom") {
      onChange({ ...value, choice });
      return;
    }
    const preset = presetRule(value.choice, startDate);
    onChange({ choice, custom: preset ?? initialRepeat(undefined, startDate).custom });
  }

  return (
    <div className="grid gap-1.5">
      <Label htmlFor="event-repeat">Repeat</Label>
      <NativeSelect
        id="event-repeat"
        value={value.choice}
        onChange={(e) => choose(e.target.value as RepeatChoice)}
      >
        {choices.map((choice) => (
          <NativeSelectOption key={choice} value={choice}>
            {describeChoice(choice, startDate)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {value.choice === "custom" && (
        <CustomRule
          rule={value.custom}
          startDate={startDate}
          weekStartsOn={weekStartsOn}
          onChange={(custom) => onChange({ ...value, custom })}
        />
      )}
    </div>
  );
}

interface CustomRuleProps {
  rule: Rule;
  startDate: string;
  weekStartsOn: WeekStart;
  onChange: (rule: Rule) => void;
}

type MonthlyKind = "day" | "nth" | "last";
type EndKind = "never" | "on" | "after";

function CustomRule({ rule, startDate, weekStartsOn, onChange }: CustomRuleProps) {
  const start = Temporal.PlainDate.from(startDate);
  const weekOrder =
    weekStartsOn === "monday" ? weekdayCodes : (["SU", ...weekdayCodes.slice(0, 6)] as const);
  const days = rule.byDay?.length ? rule.byDay : [weekdayOf(start)];
  const monthly: MonthlyKind = !rule.nthWeekday ? "day" : rule.nthWeekday.n === -1 ? "last" : "nth";
  const ends: EndKind = rule.count ? "after" : rule.until ? "on" : "never";

  function setFreq(freq: Frequency) {
    onChange({
      freq,
      interval: rule.interval,
      count: rule.count,
      until: rule.until,
      byDay: freq === "WEEKLY" ? [weekdayOf(start)] : undefined,
    });
  }

  function toggleDay(day: (typeof weekdayCodes)[number]) {
    const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day];
    if (next.length > 0) onChange({ ...rule, byDay: next });
  }

  function setMonthly(kind: MonthlyKind) {
    const day = weekdayOf(start);
    onChange({
      ...rule,
      byMonthDay: undefined,
      nthWeekday:
        kind === "day"
          ? undefined
          : { n: kind === "last" ? -1 : Math.min(nthOfMonth(start), 4), day },
    });
  }

  function setEnds(kind: EndKind) {
    onChange({
      ...rule,
      count: kind === "after" ? (rule.count ?? 13) : undefined,
      until: kind === "on" ? (rule.until ?? start.add({ months: 3 }).toString()) : undefined,
    });
  }

  return (
    <div className="mt-1 grid gap-3 rounded-lg border p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span>Repeat every</span>
        <Input
          type="number"
          min={1}
          max={99}
          aria-label="Interval"
          value={rule.interval}
          onChange={(e) =>
            onChange({ ...rule, interval: Math.min(99, Math.max(1, Number(e.target.value) || 1)) })
          }
          className="w-16"
        />
        <NativeSelect
          aria-label="Unit"
          value={rule.freq}
          onChange={(e) => setFreq(e.target.value as Frequency)}
        >
          {units.map((unit) => (
            <NativeSelectOption key={unit.value} value={unit.value}>
              {rule.interval === 1 ? unit.label : `${unit.label}s`}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {rule.freq === "WEEKLY" && (
        <div className="grid gap-1.5">
          <span>Repeat on</span>
          <div className="flex gap-1.5">
            {weekOrder.map((day) => {
              const on = days.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={on}
                  aria-label={weekdayName(day)}
                  onClick={() => toggleDay(day)}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full text-xs font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    on
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground",
                  )}
                >
                  {weekdayName(day).charAt(0)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {rule.freq === "MONTHLY" && (
        <NativeSelect
          aria-label="Monthly on"
          value={monthly}
          onChange={(e) => setMonthly(e.target.value as MonthlyKind)}
        >
          <NativeSelectOption value="day">Monthly on day {start.day}</NativeSelectOption>
          {(nthOfMonth(start) <= 4 || monthly === "nth") && (
            <NativeSelectOption value="nth">
              Monthly on {describeNthWeekday(Math.min(nthOfMonth(start), 4), weekdayOf(start))}
            </NativeSelectOption>
          )}
          {(isLastOfMonth(start) || monthly === "last") && (
            <NativeSelectOption value="last">
              Monthly on {describeNthWeekday(-1, weekdayOf(start))}
            </NativeSelectOption>
          )}
        </NativeSelect>
      )}

      <fieldset className="grid gap-2">
        <legend className="mb-2">Ends</legend>
        <label className="flex cursor-pointer items-center gap-2.5">
          <input
            type="radio"
            name="repeat-ends"
            checked={ends === "never"}
            onChange={() => setEnds("never")}
            className="size-4 accent-primary"
          />
          Never
        </label>
        <div className="flex items-center gap-2.5">
          <label className="flex w-14 cursor-pointer items-center gap-2.5">
            <input
              type="radio"
              name="repeat-ends"
              checked={ends === "on"}
              onChange={() => setEnds("on")}
              className="size-4 accent-primary"
            />
            On
          </label>
          <Input
            type="date"
            aria-label="End date"
            value={rule.until ?? ""}
            disabled={ends !== "on"}
            min={startDate}
            onChange={(e) =>
              /^\d{4}-\d{2}-\d{2}$/.test(e.target.value) &&
              onChange({ ...rule, until: e.target.value, count: undefined })
            }
            className="w-fit"
          />
        </div>
        <div className="flex items-center gap-2.5">
          <label className="flex w-14 cursor-pointer items-center gap-2.5">
            <input
              type="radio"
              name="repeat-ends"
              checked={ends === "after"}
              onChange={() => setEnds("after")}
              className="size-4 accent-primary"
            />
            After
          </label>
          <Input
            type="number"
            min={1}
            max={999}
            aria-label="Number of occurrences"
            value={rule.count ?? 13}
            disabled={ends !== "after"}
            onChange={(e) =>
              onChange({
                ...rule,
                count: Math.min(999, Math.max(1, Number(e.target.value) || 1)),
                until: undefined,
              })
            }
            className="w-20"
          />
          <span className={cn(ends !== "after" && "text-muted-foreground")}>occurrences</span>
        </div>
      </fieldset>
    </div>
  );
}
