// Kriyan's own rules for a day, copied from packages/core/src/today.ts and the app's
// features/today/drag.ts, trimmed to what the demo on this page uses.

import { formatClock } from "./dates.ts";

export type SpaceColor = "blue" | "green" | "orange" | "purple" | "teal" | "pink";

/** "45 min", "2 h", "2 h 50": v5's lengths, as a person says them. */
export function formatSpan(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m}` : `${h} h`;
}

export interface DayItem {
  id: string;
  title: string;
  kind: "task" | "event";
  /** Minutes after midnight, or null for no time. */
  time: number | null;
  /** Minutes, or null when the person gave none. */
  length: number | null;
  space: string;
  color: SpaceColor;
  /** "due 23:59", "yesterday", "any time". */
  note: string;
  done: boolean;
  /** Suggested by an agent and waiting for the person. */
  proposed?: boolean;
}

/** When a block runs: its start, and its end when it has a length. */
export const landingText = (minutes: number, length: number | null) =>
  length ? `${formatClock(minutes)}–${formatClock(minutes + length)}` : formatClock(minutes);
