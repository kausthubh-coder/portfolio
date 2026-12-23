// The day you can plan: the state, the drawing and every way to move a task (mouse, a hold
// and drag on touch, a tap, the keyboard). The rules are Kriyan's own, from core/today.ts.

import { formatClock } from "./core/dates.ts";
import { MONTH_LONG } from "./core/format.ts";
import {
  daySentence,
  fillLengths,
  formatSpan,
  landingText,
  slotMinutes,
  STEP,
  timeline,
  type DayItem,
  type TimelineEntry,
} from "./core/today.ts";
import { icon } from "./icons.ts";
import { anchor, block, box, esc, gapLabel, row } from "./render.ts";

const NOW = 12 * 60;
const REVIEW = 21 * 60;
const DAY_END = 22 * 60;
/** The least Fill offers, so a task with no length never lands where nothing fits. */
const SHORTEST = 30;

type Gap = Extract<TimelineEntry, { kind: "gap" }>;
type Item = DayItem & { mine?: boolean };

export interface State {
  items: Item[];
  /** Picked up by a tap or the keyboard, and where the arrow keys have it. */
  picked: string | null;
  at: number | null;
  /** The Fill card: a free stretch, what goes in it and for how long. */
  fill: { from: number; to: number; id: string | null; length: number | null } | null;
  toast: string | null;
}

const task = (
  id: string,
  title: string,
  length: number | null,
  note: string,
  space: string,
  color: DayItem["color"],
): Item => ({ id, title, length, note, space, color, kind: "task", time: null, done: false, mine: true });

export const start = (): State => ({
  items: [
    { id: "calc", title: "Calculus II lecture", kind: "event", time: 810, length: 90, space: "Calculus", color: "purple", note: "", done: false },
    { id: "lab", title: "Physics lab", kind: "event", time: 960, length: 90, space: "Physics", color: "teal", note: "", done: false },
    { id: "dinner", title: "Dinner at Maya's", kind: "task", time: 1110, length: 150, space: "Life", color: "orange", note: "", done: false },
    task("ps4", "Problem set 4", 60, "due 23:59", "Calculus", "purple"),
    task("report", "Lab report", 90, "yesterday", "Physics", "teal"),
    task("read", "Read chapter 7.4", 45, "any time", "Physics", "teal"),
    task("run", "Run", 30, "any time", "Life", "orange"),
    task("dentist", "Book the dentist", null, "any time", "Life", "orange"),
  ],
  picked: null,
  at: null,
  fill: null,
  toast: null,
});

const waiting = (s: State) => s.items.filter((i) => i.time === null && !i.done);
const day = (s: State) => timeline(s.items.filter((i) => i.time !== null), DAY_END, REVIEW, NOW);
const gaps = (s: State) => day(s).filter((e): e is Gap => e.kind === "gap");
const byId = (s: State, id: string | null) => s.items.find((i) => i.id === id) ?? null;

/** The line under the demo. Everything in it is worked out from the day above it. */
export function verdict(s: State): string {
  const timed = s.items.filter((i) => i.time !== null).sort((a, b) => a.time! - b.time!);
  for (let i = 1; i < timed.length; i++) {
    const a = timed[i - 1]!;
    const over = a.time! + a.length! - timed[i]!.time!;
    if (over > 0) return `${a.title} runs ${formatSpan(over)} into ${timed[i]!.title}. Kriyan lets you. It's your day.`;
  }
  const stretches = gaps(s).map((g) => g.to - g.from);
  const free = stretches.reduce((a, b) => a + b, 0);
  const open = waiting(s);
  if (!open.length) return free ? `It all fits, with ${formatSpan(free)} to spare.` : "It all fits, to the minute.";
  const longest = Math.max(0, ...stretches);
  const stuck = open.filter((i) => (i.length ?? 0) > longest).sort((a, b) => b.length! - a.length!)[0];
  if (stuck)
    return longest
      ? `${stuck.title} needs ${formatSpan(stuck.length!)}. The longest stretch left is ${formatSpan(longest)}.`
      : `${stuck.title} needs ${formatSpan(stuck.length!)} and there's nothing left.`;
  const need = open.reduce((a, i) => a + (i.length ?? 0), 0);
  const unknown = open.find((i) => !i.length);
  const nothing = unknown ? `"${unknown.title}" has no length, so it counts as nothing.` : "";
  return need ? `${formatSpan(free)} free, ${formatSpan(need)} still to fit in. ${nothing}`.trim() : `${formatSpan(free)} free. ${nothing}`;
}

export function sentence(s: State): string {
  const next = s.items.filter((i) => (i.time ?? 0) > NOW && !i.done).sort((a, b) => a.time! - b.time!)[0];
  const busyNow = s.items.some((i) => i.time !== null && i.time <= NOW && i.time + (i.length ?? 0) > NOW);
  const said = daySentence(
    s.items.filter((i) => i.kind === "event").length,
    waiting(s).filter((i) => i.note.startsWith("due")).length,
    waiting(s).filter((i) => i.note === "yesterday").length,
    busyNow ? undefined : next ? next.time : null,
  );
  return said.map(([text, strong]) => (strong ? `<b>${esc(text)}</b>` : esc(text))).join("");
}

export function fitHtml(s: State): string {
  const list = waiting(s);
  if (!list.length) return '<li class="fit__none">Everything has a time.</li>';
  return list
    .map(
      (i) => `<li class="fit__row${s.picked === i.id ? " is-picked" : ""}" data-key="t:${i.id}" data-drag="${i.id}" data-color="${i.color}">
        ${box(i)}<button class="fit__title" type="button" data-task="${i.id}" aria-pressed="${s.picked === i.id}">${esc(i.title)}</button>
        <span class="fit__note">${i.length ? `${formatSpan(i.length)}, ` : ""}${i.note}</span></li>`,
    )
    .join("");
}

export function dayHtml(s: State): string {
  const picked = byId(s, s.picked);
  return day(s)
    .map((e) => {
      if (e.kind === "anchor") return anchor(e);
      if (e.kind === "item") {
        const item = e.item as Item;
        const html = block(item, item.mine ? `is-mine${s.picked === item.id ? " is-picked" : ""}` : "", item.mine ? `data-drag="${item.id}"` : "");
        return row(
          `t:${item.id}`,
          formatClock(e.time),
          item.mine
            ? html.replace(/<span class="kr-title">(.*?)<\/span>/, `<button class="kr-title" type="button" data-task="${item.id}" aria-pressed="${s.picked === item.id}">$1</button>`)
            : html,
        );
      }
      const here = picked && s.at !== null && s.at >= e.from && s.at < e.to;
      const at = here ? s.at! : e.from;
      const label = picked ? `<span>Put it at ${landingText(at, picked.length)}</span>` : gapLabel(e);
      const cls = ["kr-gap", e.now && !picked && "is-now", picked && "is-open", here && "is-over"].filter(Boolean).join(" ");
      return row(
        `g${e.to}`,
        "",
        `<button class="${cls}" type="button" data-from="${e.from}" data-to="${e.to}" data-now="${e.now}">${label}<i>${icon("plus", 14, 2.5)}</i></button>`,
      );
    })
    .join("");
}

export function fillHtml(s: State): string {
  const f = s.fill;
  if (!f) return "";
  const list = waiting(s);
  const chosen = byId(s, f.id);
  const lengths = fillLengths(f.to - f.from);
  return `<p class="fill__kicker">${formatSpan(f.to - f.from)} free</p>
    <h3 class="fill__head">Fill ${landingText(f.from, f.to - f.from)}</h3>
    <div role="radiogroup" aria-label="Tasks to fit in">${list
      .map(
        (i) =>
          `<button class="fill__task" type="button" role="radio" aria-checked="${i.id === f.id}" data-choose="${i.id}"><i></i><span>${esc(i.title)}</span><small>${i.note}</small></button>`,
      )
      .join("")}</div>
    ${
      chosen && !lengths.length
        ? `<p class="fill__ask">Nothing Fill offers is that short. Try a longer stretch.</p>`
        : chosen
        ? `<p class="fill__ask">How long?</p>
      <div class="fill__chips" role="radiogroup" aria-label="How long">${lengths
        .map((x) => `<button type="button" role="radio" aria-checked="${x === f.length}" data-length="${x}">${formatSpan(x)}</button>`)
        .join("")}</div>
      <button class="fill__go" type="button" data-go ${f.length ? "" : "disabled"}>${f.length ? `Put it at ${landingText(f.from, f.length)}` : "Pick how long"}</button>`
        : `<p class="fill__ask">${list.length ? "Pick something, then say how long. Kriyan never guesses a length." : "Nothing waiting. Enjoy the time."}</p>`
    }`;
}

export function mountDay(figure: HTMLElement) {
  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => figure.querySelector<T>(sel)!;
  const frame = $("[data-frame]");
  const fit = $("[data-fit]");
  const blocks = $("[data-blocks]");
  const card = $("[data-fill]");
  const toast = $("[data-toast]");
  const live = $("[data-live]");
  const calm = !document.documentElement.hasAttribute("data-motion");
  let s = start();
  let undo: State | null = null;
  let touched = false;
  let demoing = false;
  // Any press or key ends the opening demo for good, before it's acted on.
  const takeOver = () => {
    touched = true;
    if (demoing) letGo(false);
    demoing = false;
  };

  // The day on show is the reader's own.
  const now = new Date();
  $("[data-dow]").textContent = now.toLocaleDateString("en", { weekday: "short" });
  $("[data-date]").innerHTML = `${now.getDate()} ${MONTH_LONG[now.getMonth()]}<br>${now.getFullYear()}`;

  const say = (text: string) => (live.textContent = text);

  function draw(from?: { key: string; rect: DOMRect }) {
    const focus = document.activeElement?.closest<HTMLElement>("[data-task],[data-from],[data-done]");
    const focused = focus && figure.contains(focus) ? { ...focus.dataset } : null;
    const before = new Map<string, DOMRect>();
    if (!calm) for (const el of figure.querySelectorAll<HTMLElement>("[data-key]")) before.set(el.dataset.key!, el.getBoundingClientRect());
    if (from) before.set(from.key, from.rect);

    fit.innerHTML = fitHtml(s);
    blocks.innerHTML = dayHtml(s);
    $("[data-count]").textContent = String(waiting(s).length);
    $("[data-sum]").innerHTML = sentence(s);
    $("[data-verdict]").textContent = verdict(s);
    $("[data-reset]").hidden = s.items.every((i) => !i.mine || (i.time === null && !i.done));
    toast.hidden = !s.toast;
    if (s.toast) toast.firstElementChild!.textContent = s.toast;
    figure.classList.toggle("has-picked", Boolean(s.picked));

    if (focused) {
      const again = focused.task
        ? `[data-task="${focused.task}"]`
        : focused.done
          ? "[data-fit] [data-done]"
          : `[data-from="${focused.from}"]`;
      (figure.querySelector<HTMLElement>(again) ?? figure.querySelector<HTMLElement>("[data-task]"))?.focus({ preventScroll: true });
    }
    if (calm) return;
    const ease = { duration: 280, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };
    const moves = [...figure.querySelectorAll<HTMLElement>("[data-key]")].map((el) => ({ el, was: before.get(el.dataset.key!), is: el.getBoundingClientRect() }));
    for (const { el, was, is } of moves) {
      if (!was) el.animate([{ opacity: 0 }, { opacity: 1 }], ease);
      else if (was.left !== is.left || was.top !== is.top)
        el.animate([{ transform: `translate(${was.left - is.left}px, ${was.top - is.top}px)` }, { transform: "none" }], ease);
    }
  }

  function openFill(from: number, to: number, id: string | null) {
    s = { ...s, picked: null, at: null, fill: { from, to, id, length: byId(s, id)?.length ?? null } };
    draw();
    drawFill();
    card.hidden = false;
    // Over the stretch it fills, kept inside the frame.
    const box = frame.getBoundingClientRect();
    const gap = blocks.querySelector(`[data-to="${to}"]`)?.getBoundingClientRect();
    const top = (gap ? gap.top - box.top : 80) - 24;
    card.style.top = `${Math.max(16, Math.min(top, box.height - card.offsetHeight - 16))}px`;
    if (!calm) card.animate([{ opacity: 0, transform: "scale(0.97)" }, { opacity: 1, transform: "none" }], { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    card.querySelector<HTMLElement>('[aria-checked="true"], button')?.focus({ preventScroll: true });
    card.scrollIntoView({ block: "nearest", behavior: calm ? "instant" : "smooth" });
    frame.classList.add("is-filling");
  }

  function drawFill() {
    const was = document.activeElement instanceof HTMLElement && card.contains(document.activeElement) ? { ...document.activeElement.dataset } : null;
    card.innerHTML = fillHtml(s);
    if (!was) return;
    const sel = was.choose ? `[data-choose="${was.choose}"]` : was.length ? `[data-length="${was.length}"]` : "[data-go]";
    card.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true });
  }

  function closeFill(refocus = true) {
    if (!s.fill) return;
    const to = s.fill.to;
    s = { ...s, fill: null };
    card.hidden = true;
    frame.classList.remove("is-filling");
    if (refocus) blocks.querySelector<HTMLElement>(`[data-to="${to}"]`)?.focus({ preventScroll: true });
  }

  function change(id: string, patch: Partial<Item>, words: string, from?: DOMRect) {
    undo = { ...s, picked: null, at: null, fill: null, toast: null };
    s = { ...s, picked: null, at: null, items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)), toast: words };
    draw(from ? { key: `t:${id}`, rect: from } : undefined);
    say(`${words}. ${verdict(s)}`);
  }

  function place(id: string, at: number, from?: DOMRect) {
    const item = byId(s, id)!;
    const gap = gaps(s).find((g) => at >= g.from && at < g.to);
    if (!item.length) return openFill(at, gap?.to ?? at + 30, id);
    change(id, { time: at }, `${item.title}, ${landingText(at, item.length)}`, from);
  }

  function pick(id: string, keyboard: boolean) {
    const item = byId(s, id)!;
    if (s.picked === id) s = { ...s, picked: null, at: null };
    else {
      const first = gaps(s).find((g) => g.to - g.from >= (item.length ?? STEP)) ?? gaps(s)[0];
      s = { ...s, picked: id, at: keyboard && first ? first.from : null };
      say(keyboard && first ? `${item.title} picked up. ${landingText(first.from, item.length)}. Arrow keys move it, Enter drops it, Escape puts it back.` : `${item.title} picked up. Choose a free time.`);
    }
    draw();
  }

  function nudge(step: number) {
    const item = byId(s, s.picked)!;
    const stops = gaps(s).flatMap((g) => {
      const last = Math.max(g.from, g.to - (item.length ?? SHORTEST));
      return Array.from({ length: Math.floor((last - g.from) / STEP) + 1 }, (_, i) => g.from + i * STEP);
    });
    if (!stops.length) return;
    const i = s.at === null ? -1 : stops.indexOf(s.at);
    s = { ...s, at: stops[Math.min(stops.length - 1, Math.max(0, i + step))]! };
    draw();
    say(landingText(s.at!, item.length));
  }

  /* ---- dragging ---------------------------------------------------------- */

  type Drag = { id: string; ghost: HTMLElement; row: HTMLElement; at: number | null; back: boolean; lift: number; x: number; y: number };
  let drag: Drag | null = null;
  let scroller = 0;

  function lift(id: string, x: number, y: number, touch: boolean): void {
    if (s.picked) {
      s = { ...s, picked: null, at: null };
      draw();
    }
    const item = byId(s, id)!;
    const ghost = document.createElement("div");
    ghost.className = "day__ghost";
    ghost.dataset.color = item.color;
    ghost.innerHTML = `<i></i><span>${esc(item.title)}</span><b></b>`;
    frame.append(ghost);
    const from = figure.querySelector<HTMLElement>(`[data-key="t:${id}"]`)!;
    from.classList.add("is-lifted");
    figure.classList.add("is-dragging");
    for (const g of blocks.querySelectorAll(".kr-gap")) g.classList.add("is-open");
    drag = { id, ghost, row: from, at: null, back: false, lift: touch ? -64 : 8, x, y };
    move(x, y);
  }

  function move(x: number, y: number) {
    if (!drag) return;
    drag.x = x;
    drag.y = y;
    const box = frame.getBoundingClientRect();
    const width = drag.ghost.offsetWidth;
    const left = Math.min(box.width - width - 8, Math.max(8, x - box.left + (drag.lift < 0 ? -width / 2 : 12)));
    drag.ghost.style.transform = `translate(${left}px, ${y - box.top + drag.lift}px)`;
    const item = byId(s, drag.id)!;
    let at: number | null = null;
    for (const g of blocks.querySelectorAll<HTMLElement>(".kr-gap")) {
      const r = g.getBoundingClientRect();
      const inside = at === null && y >= r.top - 8 && y <= r.bottom + 8 && x >= r.left - 64 && x <= r.right + 24;
      const from = Number(g.dataset.from);
      const to = Number(g.dataset.to);
      if (inside) at = slotMinutes(from, to, (y - r.top) / r.height, item.length ?? SHORTEST);
      if (inside !== g.classList.contains("is-over") || inside) {
        g.classList.toggle("is-over", inside);
        g.firstElementChild!.outerHTML = inside
          ? `<span>Put it at ${landingText(at!, item.length)}</span>`
          : gapLabel({ from, to, now: g.dataset.now === "true" });
      }
    }
    const home = $("[data-fitcard]").getBoundingClientRect();
    drag.back = at === null && item.time !== null && x >= home.left && x <= home.right && y >= home.top && y <= home.bottom;
    $("[data-fitcard]").classList.toggle("is-over", drag.back);
    drag.at = at;
    drag.ghost.lastElementChild!.textContent = at === null ? "" : landingText(at, item.length);
  }

  function letGo(drop: boolean) {
    if (!drag) return;
    const { id, ghost, row, at, back } = drag;
    const rect = ghost.getBoundingClientRect();
    drag = null;
    cancelAnimationFrame(scroller);
    ghost.remove();
    row.classList.remove("is-lifted");
    figure.classList.remove("is-dragging");
    $("[data-fitcard]").classList.remove("is-over");
    if (drop && at !== null) place(id, at, rect);
    else if (drop && back) change(id, { time: null }, `${byId(s, id)!.title}, back in To fit in`, rect);
    else draw({ key: `t:${id}`, rect });
  }

  // Near the top or bottom of the screen the page scrolls along, so a phone can reach 21:00,
  // but only while there's more of the day that way.
  function edges() {
    if (!drag) return;
    const edge = drag.lift < 0 ? 96 : 48;
    const box = frame.getBoundingClientRect();
    const up = box.top < 0 ? Math.min(0, drag.y - edge) : 0;
    const down = box.bottom > innerHeight ? Math.max(0, drag.y - innerHeight + edge) : 0;
    const pull = up + down;
    if (pull) {
      window.scrollBy({ top: pull / 8, behavior: "instant" });
      move(drag.x, drag.y);
    }
    scroller = requestAnimationFrame(edges);
  }

  const grab = (event: Event) => {
    const target = event.target as Element;
    return target.closest("[data-done]") ? null : target.closest<HTMLElement>("[data-drag]");
  };

  let quietClick = false;
  frame.addEventListener("pointerdown", (event) => {
    takeOver();
    quietClick = false;
    const from = event.pointerType !== "touch" && event.button === 0 ? grab(event) : null;
    if (!from) return;
    const { clientX, clientY } = event;
    const onMove = (e: PointerEvent) => {
      if (!drag && Math.hypot(e.clientX - clientX, e.clientY - clientY) > 6) {
        lift(from.dataset.drag!, e.clientX, e.clientY, false);
        scroller = requestAnimationFrame(edges);
        getSelection()?.removeAllRanges();
      } else move(e.clientX, e.clientY);
    };
    const stop = (e: Event) => {
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", stop);
      removeEventListener("pointercancel", stop);
      if (!drag) return;
      // The click a drop can end with isn't a tap.
      quietClick = true;
      setTimeout(() => (quietClick = false));
      letGo(e.type === "pointerup");
    };
    addEventListener("pointermove", onMove);
    addEventListener("pointerup", stop);
    addEventListener("pointercancel", stop);
  });

  // Touch: a hold lifts. Until then the finger belongs to the page, so scrolling is never caught.
  let hold = 0;
  let origin = { x: 0, y: 0 };
  frame.addEventListener(
    "touchstart",
    (event) => {
      takeOver();
      clearTimeout(hold);
      const from = event.touches.length === 1 ? grab(event) : null;
      if (!from) return;
      origin = { x: event.touches[0]!.clientX, y: event.touches[0]!.clientY };
      from.classList.add("is-held");
      hold = window.setTimeout(() => {
        from.classList.remove("is-held");
        lift(from.dataset.drag!, origin.x, origin.y, true);
        scroller = requestAnimationFrame(edges);
      }, 400);
    },
    { passive: true },
  );
  frame.addEventListener(
    "touchmove",
    (event) => {
      const t = event.touches[0]!;
      if (drag) {
        event.preventDefault();
        move(t.clientX, t.clientY);
      } else if (Math.hypot(t.clientX - origin.x, t.clientY - origin.y) > 8) release();
    },
    { passive: false },
  );
  const release = () => {
    clearTimeout(hold);
    figure.querySelector(".is-held")?.classList.remove("is-held");
  };
  frame.addEventListener("touchend", (event) => {
    release();
    if (!drag) return;
    event.preventDefault();
    letGo(true);
  });
  frame.addEventListener("touchcancel", () => {
    release();
    letGo(false);
  });
  frame.addEventListener("contextmenu", (event) => {
    if (drag || (event as PointerEvent).pointerType === "touch") event.preventDefault();
  });

  /* ---- taps and keys ------------------------------------------------------ */

  figure.addEventListener("click", (event) => {
    if (quietClick) {
      quietClick = false;
      return;
    }
    const target = event.target as Element;
    const hit = (sel: string) => target.closest<HTMLElement>(sel);
    const keyboard = event.detail === 0;
    if (s.fill && !card.contains(target)) return closeFill();
    if (hit("[data-choose]")) {
      const id = hit("[data-choose]")!.dataset.choose!;
      const length = byId(s, id)!.length;
      s = { ...s, fill: { ...s.fill!, id, length: length && length <= s.fill!.to - s.fill!.from ? length : null } };
      return drawFill();
    }
    if (hit("[data-length]")) {
      s = { ...s, fill: { ...s.fill!, length: Number(hit("[data-length]")!.dataset.length) } };
      return drawFill();
    }
    if (hit("[data-go]")) {
      const { id, from, length } = s.fill!;
      closeFill(false);
      return change(id!, { time: from, length }, `${byId(s, id)!.title}, ${landingText(from, length)}`);
    }
    if (hit("[data-undo]")) {
      if (undo) s = undo;
      draw();
      return say("Undone");
    }
    if (hit("[data-reset]")) {
      s = start();
      draw();
      return say("The day is back to how it started");
    }
    if (hit("[data-done]")) {
      const item = byId(s, hit("[data-done]")!.dataset.done!)!;
      return change(item.id, { done: !item.done }, item.done ? `${item.title}, not done` : `${item.title}, done`);
    }
    const gap = hit(".kr-gap");
    if (gap) {
      const from = Number(gap.dataset.from);
      const to = Number(gap.dataset.to);
      const at = s.at !== null && s.at >= from && s.at < to ? s.at : from;
      return s.picked ? place(s.picked, at) : openFill(from, to, null);
    }
    const from = grab(event);
    if (from) pick(from.dataset.drag!, keyboard);
  });

  figure.addEventListener("keydown", (event) => {
    takeOver();
    if (event.key === "Escape") {
      if (drag) letGo(false);
      else if (s.fill) closeFill();
      else if (s.picked) pick(s.picked, true);
      else return;
      return event.preventDefault();
    }
    const id = (event.target as HTMLElement).dataset.task;
    if (!id) return;
    if (s.picked === id && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      nudge(event.key === "ArrowDown" ? 1 : -1);
    } else if (s.picked === id && s.at !== null && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      place(id, s.at);
    } else if ((event.key === "Backspace" || event.key === "Delete") && byId(s, id)!.time !== null) {
      event.preventDefault();
      change(id, { time: null }, `${byId(s, id)!.title}, back in To fit in`);
    }
  });
  // A mouse drag can be let go of with Escape wherever the focus is.
  addEventListener("keydown", (event) => {
    if (event.key === "Escape" && drag) letGo(false);
  });

  /* ---- shown once, until someone takes over ------------------------------- */

  if (calm) return;
  const show = new IntersectionObserver(
    ([entry]) => {
      if (!entry!.isIntersecting) return;
      show.disconnect();
      window.setTimeout(demo, 900);
    },
    { threshold: 0, rootMargin: "0px 0px -55% 0px" },
  );
  show.observe(blocks);

  function demo() {
    const from = fit.querySelector<HTMLElement>('[data-drag="run"]');
    const to = [...blocks.querySelectorAll<HTMLElement>(".kr-gap")][2];
    if (touched || !from || !to) return;
    const a = from.getBoundingClientRect();
    const x0 = a.left + 90;
    demoing = true;
    lift("run", x0, a.top + a.height / 2, false);
    const began = performance.now();
    const y0 = scrollY + a.top + a.height / 2;
    const step = (t: number) => {
      if (!demoing) return;
      const p = Math.min(1, (t - began) / 1300);
      const e = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
      const b = to.getBoundingClientRect();
      move(x0 + (b.left + 120 - x0) * e, y0 - scrollY + (b.top + 2 - (y0 - scrollY)) * e);
      if (t - began < 1900) requestAnimationFrame(step);
      else {
        demoing = false;
        letGo(true);
      }
    };
    requestAnimationFrame(step);
  }
}
