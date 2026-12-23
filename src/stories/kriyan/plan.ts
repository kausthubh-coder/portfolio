// Claude's plan in the app: dashed blocks that wait for a yes. The wording is Kriyan's.

import { formatClock } from "./core/dates.ts";
import { formatSpan, landingText, type DayItem } from "./core/today.ts";
import { icon } from "./icons.ts";
import { block, esc, row } from "./render.ts";

const base = { note: "", done: false } as const;
const study = (id: string, title: string, time: number, length: number): DayItem => ({
  ...base, id, title, time, length, kind: "task", space: "Calculus", color: "purple", proposed: true,
});

export const startPlan = (): DayItem[] => [
  { ...base, id: "gym", title: "Climbing with Sam", kind: "task", time: 600, length: 60, space: "Life", color: "orange" },
  study("s1", "Rework problem set 4", 690, 90),
  study("s2", "Practice exam", 840, 60),
  { ...base, id: "call", title: "Call home", kind: "task", time: 930, length: 30, space: "Life", color: "orange" },
  study("s3", "Go over mistakes", 990, 45),
];

export function planHtml(items: DayItem[]): string {
  let out = "";
  let cursor = 0;
  for (const i of items) {
    if (cursor && i.time! - cursor >= 15)
      out += row(`g${i.time}`, "", `<div class="kr-gap"><span><b>${formatSpan(i.time! - cursor)}</b> free</span></div>`);
    const html = block(i);
    out += row(
      i.id,
      formatClock(i.time!),
      i.proposed
        ? html.replace(/<span class="kr-title">(.*?)<\/span>/, `<button type="button" class="kr-title" data-open="${i.id}" aria-haspopup="dialog">$1</button>`)
        : html,
    );
    cursor = i.time! + i.length!;
  }
  return out;
}

export const bannerHtml = (n: number) =>
  n
    ? `<span class="kriyan-plan__say">${icon("sparkles", 18)}Claude proposed ${n} ${n === 1 ? "block" : "blocks"}</span><span class="kriyan-plan__do"><button type="button" data-all="no">Discard</button><button type="button" data-all="yes" class="is-yes">Accept all</button></span>`
    : `<span class="kriyan-plan__say" data-over></span><span class="kriyan-plan__do"><button type="button" data-again>Ask again</button></span>`;

const cardHtml = (i: DayItem) => `<p class="kriyan-plan__by">Suggested by Claude</p><h3>${esc(i.title)}</h3><p class="kriyan-plan__when">Sat, ${landingText(i.time!, i.length)}</p>
  <div class="kriyan-plan__tiles"><button type="button" class="is-yes" data-one="yes">${icon("square-check", 22)}Accept</button><button type="button" data-one="no">${icon("arrow-right", 22)}Not now</button></div>`;

export function mountPlan(root: HTMLElement) {
  const $ = (sel: string) => root.querySelector<HTMLElement>(sel)!;
  const calm = !document.documentElement.hasAttribute("data-motion");
  const card = $("[data-card]");
  const ease = { duration: 260, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };
  let items = startPlan();
  let open: string | null = null;
  let added = 0;

  function draw() {
    const before = new Map<string, number>();
    const waiting = new Set<string>();
    for (const el of root.querySelectorAll<HTMLElement>("[data-key]")) {
      before.set(el.dataset.key!, el.getBoundingClientRect().top);
      if (el.querySelector(".is-proposed")) waiting.add(el.dataset.key!);
    }
    $("[data-plan]").innerHTML = planHtml(items);
    const left = items.filter((i) => i.proposed).length;
    $("[data-banner]").innerHTML = bannerHtml(left);
    if (!left) $("[data-over]").textContent = added ? `Added ${added} to your plan` : "Discarded 3 proposed";
    if (calm) return;
    for (const el of root.querySelectorAll<HTMLElement>("[data-key]")) {
      const key = el.dataset.key!;
      const was = before.get(key);
      const dy = was === undefined ? 0 : was - el.getBoundingClientRect().top;
      if (was === undefined) el.animate([{ opacity: 0 }, { opacity: 1 }], ease);
      else if (dy) el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], ease);
      if (waiting.has(key) && !el.querySelector(".is-proposed"))
        el.querySelector(".kr-block")!.animate([{ transform: "scale(0.97)" }, { transform: "scale(1.012)", offset: 0.6 }, { transform: "none" }], { duration: 320, easing: "ease-out" });
    }
  }

  const settle = (ids: string[], yes: boolean) => {
    if (yes) added += ids.length;
    items = yes ? items.map((i) => (ids.includes(i.id) ? { ...i, proposed: false } : i)) : items.filter((i) => !ids.includes(i.id));
    draw();
  };

  const show = (id: string | null) => {
    const was = open;
    open = id;
    root.classList.toggle("is-asking", Boolean(id));
    card.hidden = !id;
    if (id) {
      card.innerHTML = cardHtml(items.find((i) => i.id === id)!);
      if (!calm) card.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], ease);
      card.querySelector<HTMLElement>("button")!.focus({ preventScroll: true });
    } else if (was) (root.querySelector<HTMLElement>(`[data-open="${was}"]`) ?? root.querySelector<HTMLElement>("[data-banner] button"))?.focus({ preventScroll: true });
  };

  root.addEventListener("click", (event) => {
    const target = event.target as Element;
    const hit = (sel: string) => target.closest<HTMLElement>(sel);
    if (hit("[data-one]")) {
      const id = open!;
      settle([id], hit("[data-one]")!.dataset.one === "yes");
      return show(null);
    }
    if (open) {
      if (!card.contains(target)) show(null);
      return;
    }
    if (hit("[data-all]")) {
      settle(items.filter((i) => i.proposed).map((i) => i.id), hit("[data-all]")!.dataset.all === "yes");
      return root.querySelector<HTMLElement>("[data-again]")?.focus({ preventScroll: true });
    }
    if (hit("[data-again]")) {
      items = startPlan();
      added = 0;
      return draw();
    }
    const done = hit("[data-done]")?.dataset.done;
    if (done) {
      items = items.map((i) => (i.id === done ? { ...i, done: !i.done } : i));
      draw();
      return root.querySelector<HTMLElement>(`[data-done="${done}"]`)?.focus({ preventScroll: true });
    }
    const id = hit(".is-proposed")?.closest<HTMLElement>("[data-key]")?.dataset.key;
    if (id) show(id);
  });
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && open) show(null);
  });
}
