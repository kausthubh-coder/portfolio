// The app's rows as strings, so the page's first paint and every later one come from the same
// markup. Sizes and wording are features/today/Blocks.tsx in Kriyan.

import { formatClock } from "./core/dates.ts";
import { blockHeight, formatSpan, landingText, type DayItem, type TimelineEntry } from "./core/today.ts";
import { icon } from "./icons.ts";

export const esc = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export const row = (key: string, hour: string, inner: string) =>
  `<li class="kr-row" data-key="${key}"><span class="kr-hour">${hour}</span><div>${inner}</div></li>`;

export const box = (item: DayItem) =>
  `<button class="kr-box" type="button" role="checkbox" aria-checked="${item.done}" data-done="${item.id}" aria-label="Done: ${esc(item.title)}">${icon("check", 14, 3)}</button>`;

export function block(item: DayItem, extra = "", attrs = ""): string {
  const range = landingText(item.time!, item.length);
  const lead = item.proposed ? icon("sparkles") : item.kind === "event" ? icon("calendar-days") : box(item);
  const meta = [range, item.space, ...(item.proposed ? ["suggested by Claude"] : [])].join(", ");
  const classes = ["kr-block", item.done && "is-done", item.proposed && "is-proposed", extra].filter(Boolean).join(" ");
  return `<div class="${classes}" data-color="${item.color}" style="min-height:${blockHeight(item.length ?? 0)}px" ${attrs}>
    <div class="kr-block__head">${lead}<span class="kr-title">${esc(item.title)}</span>${item.proposed ? '<span class="kr-pill">Suggested</span>' : ""}</div>
    <p class="kr-meta">${esc(meta)}</p>
  </div>`;
}

export const anchor = (entry: Extract<TimelineEntry, { kind: "anchor" }>) =>
  row(
    entry.anchor,
    formatClock(entry.time),
    entry.anchor === "review"
      ? `<div class="kr-thin"><span style="color:var(--kr-ink3);display:flex">${icon("list-checks")}</span>Review today</div>`
      : `<div class="kr-thin" data-color="purple"><span style="color:var(--dot);display:flex">${icon("moon", 20, 2.25)}</span>Wind down</div>`,
  );

export const gapLabel = (gap: { from: number; to: number; now: boolean }) =>
  gap.now
    ? `<span><b>Now</b>, ${formatSpan(gap.to - gap.from)} free until ${formatClock(gap.to)}</span>`
    : `<span><b>${formatSpan(gap.to - gap.from)}</b> free</span>`;
