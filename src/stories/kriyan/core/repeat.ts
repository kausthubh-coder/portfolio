// Kriyan's own code, copied from packages/core/src/repeat.ts and reminders.ts in github.com/kausthubh-coder/kriyan,
// so the demos on this page follow the app's rules. Trimmed to what they use.

import { addDays, daysInMonth, fromParts, weekday, type CivilDate, type Weekday } from "./dates.ts";

export type Frequency = "day" | "week" | "month" | "year";

export type MonthlyRule =
  /** On this day of the month; 29-31 fall on the last day of shorter months. */
  | { kind: "day"; day: number }
  | { kind: "last" }
  /** The nth weekday of the month; n = -1 is the last one. */
  | { kind: "nth"; n: 1 | 2 | 3 | 4 | -1; weekday: Weekday };

export type RepeatEnd = { kind: "on"; date: CivilDate } | { kind: "count"; count: number };

export interface Repeat {
  freq: Frequency;
  /** Every `interval` days, weeks, months or years. At least 1. */
  interval: number;
  /** Weekly only. Defaults to the weekday of the first date. */
  weekdays?: Weekday[];
  /** Monthly only. Defaults to the day of the month of the first date. */
  monthly?: MonthlyRule;
  end?: RepeatEnd;
  /** Count the interval from when the task is done instead of from the schedule. */
  fromCompletion?: boolean;
}

export function monthDate(year: number, month: number, rule: MonthlyRule): CivilDate {
  const last = daysInMonth(year, month);
  if (rule.kind === "day") return fromParts(year, month, Math.min(rule.day, last));
  if (rule.kind === "last") return fromParts(year, month, last);
  if (rule.n === -1) {
    const lastDate = fromParts(year, month, last);
    const back = (weekday(lastDate) - rule.weekday + 7) % 7;
    return addDays(lastDate, -back);
  }
  const firstDate = fromParts(year, month, 1);
  const forward = (rule.weekday - weekday(firstDate) + 7) % 7;
  const date = addDays(firstDate, forward + 7 * (rule.n - 1));
  // A fifth week doesn't exist in every month; n is at most 4, so this never overflows.
  return date;
}

export type Reminder =
  /** Minutes before the task starts. For a task with no time, before `defaultTime` on its day. */
  | { kind: "before"; minutes: number }
  /** A clock time on the task's day (offset 0) or a day before it (offset -1, -2, ...). */
  | { kind: "day"; offset: number; time: number };
