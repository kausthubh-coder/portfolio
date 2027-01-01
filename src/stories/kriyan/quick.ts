// Quick add, live: Kriyan's own parser reads the sentence, and the chips say what it understood.

import { formatClock } from "./core/dates.ts";
import { describeReminder, describeRepeat, formatDay, formatDue, formatDuration } from "./core/format.ts";
import { parseTask, type ParsedTask, type SpanKind } from "./core/parse.ts";
import type { SpaceColor } from "./core/today.ts";
import { icon, type IconName } from "./icons.ts";
import { esc } from "./render.ts";

export const EXAMPLES = [
  { name: "", text: "Lab report fri 5pm for 1h30 #school/physics remind 1h before" },
  { name: "A class", text: "Calculus every tue and thu 9am for 1h15 #school/calculus" },
  { name: "Homework", text: "Problem set 4 due thu 23:59 #school/calculus" },
  { name: "A habit", text: "Run every 2 days after done" },
];

/** The spaces this made-up person already has. */
const SPACES: Record<string, { path: string; color: SpaceColor }> = {
  school: { path: "School", color: "green" },
  "school/physics": { path: "School / Physics", color: "teal" },
  "school/calculus": { path: "School / Calculus", color: "purple" },
  work: { path: "Work", color: "blue" },
  "work/kriyan": { path: "Work / Kriyan", color: "blue" },
  life: { path: "Life", color: "orange" },
};

const chip = (kind: SpanKind, label: string, lead: string, color?: SpaceColor) =>
  `<button type="button" class="kriyan-qa__chip" data-kind="${kind}" ${color ? `data-color="${color}"` : ""} aria-label="Remove ${esc(label)}">${lead}${esc(label)}</button>`;

export function chips(p: ParsedTask, today: string): string {
  const small = (name: IconName) => icon(name, 16, 2);
  const out: string[] = [];
  if (p.date) out.push(chip("date", formatDay(p.date, today), small("calendar-days")));
  if (p.time !== undefined) out.push(chip("time", formatClock(p.time), small("clock")));
  if (p.length) out.push(chip("length", formatDuration(p.length), small("hourglass")));
  if (p.repeat) out.push(chip("repeat", describeRepeat(p.repeat, p.date ?? today, today, { compact: true }), small("repeat-2")));
  p.reminders.forEach((r, i) => out.push(chip("reminder", describeReminder(r), small(i ? "alarm-clock" : "bell"))));
  if (p.deadline) out.push(chip("deadline", formatDue(p.deadline, p.dueTime, today), small("flag")));
  if (p.spaceName) {
    const known = SPACES[p.spaceName.toLowerCase()];
    const fresh = p.spaceName.split("/").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" / ");
    out.push(known ? chip("space", known.path, "<i></i>", known.color) : chip("space", `New space: ${fresh}`, small("inbox")));
  }
  return out.join("");
}

/** The words the parser understood, in blue. */
export function marked(text: string, p: ParsedTask): string {
  let out = "";
  let at = 0;
  for (const span of p.spans) {
    out += `${esc(text.slice(at, span.start))}<mark>${esc(text.slice(span.start, span.end))}</mark>`;
    at = span.end;
  }
  return `${out}${esc(text.slice(at))}\n`;
}

const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function mountQuick(root: HTMLElement) {
  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const field = $<HTMLTextAreaElement>("textarea");
  const add = $<HTMLButtonElement>("[data-add]");
  const calm = !document.documentElement.hasAttribute("data-motion");
  const today = localToday();
  let typing = 0;

  const draw = () => {
    const text = field.value;
    const p = parseTask(text, today);
    $("[data-mirror]").innerHTML = marked(text, p);
    const next = chips(p, today);
    const box = $("[data-chips]");
    if (box.innerHTML !== next) {
      const had = new Set([...box.children].map((c) => c.textContent));
      box.innerHTML = next;
      if (!calm)
        for (const c of box.children)
          if (!had.has(c.textContent)) c.animate([{ opacity: 0, transform: "scale(0.9)" }, { opacity: 1, transform: "none" }], { duration: 180, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    }
    add.disabled = !text.trim();
  };

  const type = (text: string) => {
    clearInterval(typing);
    if (calm) {
      field.value = text;
      return draw();
    }
    let n = 0;
    typing = window.setInterval(() => {
      field.value = text.slice(0, (n += 1));
      draw();
      if (n >= text.length) clearInterval(typing);
    }, 34);
  };

  field.addEventListener("pointerdown", () => clearInterval(typing));
  field.addEventListener("input", () => {
    clearInterval(typing);
    field.value = field.value.replace(/\n/g, " ");
    draw();
  });
  field.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (!add.disabled) add.click();
  });
  root.addEventListener("click", (event) => {
    const target = event.target as Element;
    const example = target.closest<HTMLElement>("[data-example]");
    if (example) {
      return type(EXAMPLES[Number(example.dataset.example)]!.text);
    }
    const kind = target.closest<HTMLElement>("[data-kind]")?.dataset.kind;
    if (kind) {
      // As in the app, taking a chip off takes its words out of the sentence.
      clearInterval(typing);
      const spans = parseTask(field.value, today).spans.filter((sp) => sp.kind === kind).reverse();
      for (const sp of spans) field.value = field.value.slice(0, sp.start) + field.value.slice(sp.end);
      field.value = field.value.replace(/\s+/g, " ").trim();
      draw();
      return field.focus({ preventScroll: true });
    }
    if (target.closest("[data-add]")) {
      clearInterval(typing);
      const p = parseTask(field.value, today);
      $("[data-said]").textContent = `Added "${p.title || field.value.trim()}"`;
      field.value = "";
      draw();
      field.focus({ preventScroll: true });
      setTimeout(() => ($("[data-said]").textContent = ""), 2400);
    }
  });

  draw();
}

/** What the page is built with, so the picture is whole before any script runs. */
export function still() {
  const today = localToday();
  const { text } = EXAMPLES[0]!;
  const p = parseTask(text, today);
  return { text, mirror: marked(text, p), chips: chips(p, today) };
}
