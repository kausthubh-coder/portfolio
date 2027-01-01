// The app's rows as strings, so the page's first paint and every later one come from the same
// markup. Sizes and wording are features/today/Blocks.tsx in Kriyan.

import { landingText, type DayItem } from "./core/today.ts";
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
  return `<div class="${classes}" data-color="${item.color}" style="--min:${item.length ?? 0}" ${attrs}>
    <div class="kr-block__head">${lead}<span class="kr-title">${esc(item.title)}</span>${item.proposed ? '<span class="kr-pill">Suggested</span>' : ""}</div>
    <p class="kr-meta">${esc(meta)}</p>
  </div>`;
}
