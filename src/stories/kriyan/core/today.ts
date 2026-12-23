// Kriyan's own rules for a day, copied from packages/core/src/today.ts and the app's
// features/today/drag.ts, trimmed to what the demo on this page uses.

import { formatClock } from "./dates.ts";

export type SpaceColor = "blue" | "green" | "orange" | "purple" | "teal" | "pink";

/** How tall a block is: about 1.05 px a minute, never under 58 px so its title and line fit. */
export const blockHeight = (minutes: number) => Math.max(58, Math.round(minutes * 1.05));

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

export type TimelineEntry =
  | { kind: "anchor"; anchor: "review" | "wind"; time: number }
  | { kind: "item"; item: DayItem; time: number; length: number }
  | { kind: "gap"; from: number; to: number; now: boolean };

/** A free stretch shorter than this isn't worth a row. */
const MIN_GAP = 15;

/** What's left of the day from now to Wind down, with the free stretches between. */
export function timeline(items: DayItem[], dayEnd: number, reviewTime: number, now: number): TimelineEntry[] {
  type Entry = { time: number; anchor?: "review" | "wind"; item?: DayItem };
  const entries: Entry[] = [
    { time: dayEnd, anchor: "wind" },
    { time: reviewTime, anchor: "review" },
    ...items.filter((i) => i.time !== null).map((item) => ({ time: item.time!, item })),
  ];
  const order = (e: Entry) => (e.anchor === "wind" ? 1e6 : e.time);
  entries.sort((a, b) => order(a) - order(b) || (a.item?.title ?? "").localeCompare(b.item?.title ?? ""));
  const out: TimelineEntry[] = [];
  let cursor = now;
  for (const e of entries) {
    if (e.time - cursor >= MIN_GAP) out.push({ kind: "gap", from: cursor, to: e.time, now: cursor === now });
    if (e.anchor) out.push({ kind: "anchor", anchor: e.anchor, time: e.time });
    else out.push({ kind: "item", item: e.item!, time: e.time, length: e.item!.length ?? 0 });
    cursor = Math.max(cursor, e.time + (e.item?.length ?? 0));
  }
  return out;
}

/** The lengths Fill offers for a stretch: never more than it holds, never a guess. */
export const fillLengths = (room: number) => [30, 45, 60, 90, 120].filter((x) => x <= room);

export const STEP = 15;

/** Where a dragged task would land, as the ghost and the free stretch under it say it. */
export const landingText = (minutes: number, length: number | null) =>
  length ? `${formatClock(minutes)}–${formatClock(minutes + length)}` : formatClock(minutes);

/**
 * Where in a stretch a drop lands: the stretch's top is its start, its foot its end, on the
 * quarter hour, and never so late that a task with a length runs past the end.
 */
export function slotMinutes(from: number, to: number, share: number, length: number | null): number {
  const latest = Math.max(from, to - Math.max(length ?? 0, STEP));
  const at = Math.round((from + Math.min(1, Math.max(0, share)) * (to - from)) / STEP) * STEP;
  return Math.min(latest, Math.max(from, at));
}

/** The summary card: "Good afternoon. You have 2 classes and 1 thing due today. ..." */
export function daySentence(
  classes: number,
  due: number,
  left: number,
  /** When the next thing starts, null when nothing more is planned, nothing while something is on. */
  freeUntil: number | null | undefined,
): [text: string, strong: boolean][] {
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const bits: string[] = [];
  if (classes) bits.push(plural(classes, "class", "classes"));
  if (due) bits.push(`${plural(due, "thing", "things")} due`);
  const out: [string, boolean][] = [["Good afternoon.", true]];
  if (bits.length) {
    out.push([" You have ", false]);
    bits.forEach((b, i) => {
      if (i) out.push([" and ", false]);
      out.push([b, true]);
    });
    out.push([" today.", false]);
  } else out.push([" Nothing planned today.", false]);
  if (left) out.push([" ", false], [`${left} from this week`, true], [" still open.", false]);
  if (freeUntil === undefined) return out;
  if (freeUntil !== null) out.push([" You're ", false], [`free until ${formatClock(freeUntil)}`, true], [".", false]);
  else out.push([" The rest of the day is ", false], ["yours", true], [".", false]);
  return out;
}
