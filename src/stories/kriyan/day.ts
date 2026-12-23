// The day you can plan: the state, the drawing and every way to move a task (mouse, a hold
// and drag on touch, a tap, the keyboard). The rules are Kriyan's own, from core/today.ts.

import { formatClock } from "./core/dates.ts";
import { MONTH_LONG } from "./core/format.ts";
import {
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
const day = (s: State) => timeline(s.items.filter((i) => i.time !== null), DAY_END, NOW);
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

export function fitHtml(s: State): string {
  const list = waiting(s);
  if (!list.length) return '<li class="kriyan-fit__none">Everything has a time.</li>';
  return list
    .map(
      (i) => `<li class="kriyan-fit__row${s.picked === i.id ? " is-picked" : ""}" data-key="t:${i.id}" data-drag="${i.id}" data-color="${i.color}">
        ${box(i)}<button class="kriyan-fit__title" type="button" data-task="${i.id}" aria-pressed="${s.picked === i.id}">${esc(i.title)}</button>
        <span class="kriyan-fit__note">${i.length ? `${formatSpan(i.length)}, ` : ""}${i.note}</span></li>`,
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
  return `<p class="kriyan-fill__kicker">${formatSpan(f.to - f.from)} free</p>
    <h3 class="kriyan-fill__head">Fill ${landingText(f.from, f.to - f.from)}</h3>
    <div role="radiogroup" aria-label="Tasks to fit in">${list
      .map(
        (i) =>
          `<button class="kriyan-fill__task" type="button" role="radio" aria-checked="${i.id === f.id}" data-choose="${i.id}"><i></i><span>${esc(i.title)}</span><small>${i.note}</small></button>`,
      )
      .join("")}</div>
    ${
      chosen && !lengths.length
        ? `<p class="kriyan-fill__ask">Nothing Fill offers is that short. Try a longer stretch.</p>`
        : chosen
        ? `<p class="kriyan-fill__ask">How long?</p>
      <div class="kriyan-fill__chips" role="radiogroup" aria-label="How long">${lengths
        .map((x) => `<button type="button" role="radio" aria-checked="${x === f.length}" data-length="${x}">${formatSpan(x)}</button>`)
        .join("")}</div>
      <button class="kriyan-fill__go" type="button" data-go ${f.length ? "" : "disabled"}>${f.length ? `Put it at ${landingText(f.from, f.length)}` : "Pick how long"}</button>`
        : `<p class="kriyan-fill__ask">${list.length ? "Pick something, then say how long. Kriyan never guesses a length." : "Nothing waiting. Enjoy the time."}</p>`
    }`;
}

/**
 * `figure` holds two things: the list, lying on the page, and the window with the day in it.
 * A task is dragged out of the one and into the other.
 */
export function mountDay(figure: HTMLElement) {
  const list = figure.querySelector<HTMLElement>("[data-fitcard]")!;
  const frame = figure.querySelector<HTMLElement>("[data-day-window]")!;
  const parts = [list, frame];
  const all = (sel: string) => parts.flatMap((part) => [...part.querySelectorAll<HTMLElement>(sel)]);
  const find = (sel: string) => all(sel)[0] ?? null;
  const $ = (sel: string) => find(sel)!;
  const on = <K extends keyof HTMLElementEventMap>(type: K, run: (event: HTMLElementEventMap[K]) => void, options?: AddEventListenerOptions) =>
    parts.forEach((part) => part.addEventListener(type, run, options));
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
    const focused = focus && parts.some((part) => part.contains(focus)) ? { ...focus.dataset } : null;
    const before = new Map<string, DOMRect>();
    if (!calm) for (const el of all("[data-key]")) before.set(el.dataset.key!, el.getBoundingClientRect());
    if (from) before.set(from.key, from.rect);

    fit.innerHTML = fitHtml(s);
    blocks.innerHTML = dayHtml(s);
    $("[data-count]").textContent = String(waiting(s).length);
    $("[data-verdict]").textContent = verdict(s);
    $("[data-reset]").hidden = s.items.every((i) => !i.mine || (i.time === null && !i.done));
    toast.hidden = !s.toast;
    if (s.toast) toast.firstElementChild!.textContent = s.toast;
    figure.classList.toggle("has-picked", Boolean(s.picked));

    squeeze();

    if (focused) {
      const again = focused.task
        ? `[data-task="${focused.task}"]`
        : focused.done
          ? "[data-fit] [data-done]"
          : `[data-from="${focused.from}"]`;
      (find(again) ?? find("[data-task]"))?.focus({ preventScroll: true });
    }
    if (calm) return;
    const ease = { duration: 280, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };
    const moves = all("[data-key]").map((el) => ({ el, was: before.get(el.dataset.key!), is: el.getBoundingClientRect() }));
    for (const { el, was, is } of moves) {
      if (!was) el.animate([{ opacity: 0 }, { opacity: 1 }], ease);
      else if (was.left !== is.left || was.top !== is.top)
        el.animate([{ transform: `translate(${was.left - is.left}px, ${was.top - is.top}px)` }, { transform: "none" }], ease);
    }
  }

  /** Beside the list the window has a set height, so a fuller day gets shorter blocks. On a phone it's as tall as its day. */
  function squeeze() {
    frame.style.removeProperty("--ppm");
    frame.classList.remove("is-snug", "is-tight");
    const room = parseFloat(getComputedStyle(frame).getPropertyValue("--room"));
    const over = () => room > 0 && frame.offsetHeight > innerHeight - room;
    for (let ppm = 0.9; over() && ppm > 0.3; ppm -= 0.15) frame.style.setProperty("--ppm", ppm.toFixed(2));
    if (over()) frame.classList.add("is-snug");
    if (over()) frame.classList.add("is-tight");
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
    if (card.getBoundingClientRect().bottom > innerHeight) window.scrollBy({ top: card.getBoundingClientRect().bottom - innerHeight + 16, behavior: calm ? "instant" : "smooth" });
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
    ghost.className = "kr kriyan-day__ghost";
    ghost.innerHTML = `<i data-color="${item.color}"></i><span>${esc(item.title)}</span><b></b>`;
    figure.append(ghost);
    const from = $(`[data-key="t:${id}"]`);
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
    const width = drag.ghost.offsetWidth;
    const left = Math.min(document.documentElement.clientWidth - width - 8, Math.max(8, x + (drag.lift < 0 ? -width / 2 : 12)));
    drag.ghost.style.transform = `translate(${left}px, ${y + drag.lift}px)`;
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
    const home = list.getBoundingClientRect();
    drag.back = at === null && item.time !== null && x >= home.left && x <= home.right && y >= home.top && y <= home.bottom;
    list.classList.toggle("is-over", drag.back);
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
    list.classList.remove("is-over");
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
    const up = list.getBoundingClientRect().top < 0 ? Math.min(0, drag.y - edge) : 0;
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
  on("pointerdown", (event) => {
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
  on(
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
  on(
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
    find(".is-held")?.classList.remove("is-held");
  };
  on("touchend", (event) => {
    release();
    if (!drag) return;
    event.preventDefault();
    letGo(true);
  });
  on("touchcancel", () => {
    release();
    letGo(false);
  });
  on("contextmenu", (event) => {
    if (drag || ((event as PointerEvent).pointerType === "touch" && grab(event))) event.preventDefault();
  });

  /* ---- taps and keys ------------------------------------------------------ */

  on("click", (event) => {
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

  on("keydown", (event) => {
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

  figure.addEventListener("kriyan:at", (event) => {
    if ((event as CustomEvent<number>).detail > 0) takeOver();
  });
  addEventListener("resize", squeeze);
  // On a phone the window is as tall as the day in it.
  new ResizeObserver(() => figure.style.setProperty("--day-h", `${frame.offsetHeight}px`)).observe(frame);
  document.fonts.ready.then(squeeze);
  squeeze();
  if (calm) return;
  const show = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1];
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
