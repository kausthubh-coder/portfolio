// Quick add, live: Kriyan's own parser reads the sentence, and the same reading is shown the
// way the app, the command line and an agent's call would have it.

import { formatClock } from "./core/dates.ts";
import { describeReminder, describeRepeat, dueWhen, formatDate, formatDay, formatDue, formatDuration, formatTimeRange } from "./core/format.ts";
import { parseTask, type ParsedTask, type SpanKind } from "./core/parse.ts";
import type { SpaceColor } from "./core/today.ts";
import { icon, type IconName } from "./icons.ts";
import { esc } from "./render.ts";

export const EXAMPLES = [
  "Lab report fri 5pm for 1h30 #school/physics remind 1h before",
  "Calculus every tue and thu 9am until 11 dec",
  "Rent every month on the 1st remind day before at 20:00",
  "Problem set 4 due thu 23:59 #school/calculus",
  "Run every 2 days after done",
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

/** What `kriyan add` prints: packages/cli/src/run.ts. */
export function printed(text: string, p: ParsedTask, today: string): string {
  const day = (date: string) => {
    const [word, full] = [formatDay(date, today), formatDate(date, today)];
    return word === full ? full : `${word}, ${full}`;
  };
  const lines: [string, string][] = [];
  if (p.date) lines.push(["Date", day(p.date)]);
  if (p.time !== undefined) lines.push(["Time", formatTimeRange(p.time, p.length)]);
  else if (p.length !== undefined) lines.push(["Length", formatDuration(p.length)]);
  if (p.deadline) lines.push(["Due", p.dueTime === undefined ? day(p.deadline) : dueWhen(p.deadline, p.dueTime, today)]);
  if (p.spaceName) lines.push(["Space", p.spaceName]);
  if (p.repeat) lines.push(["Repeats", describeRepeat(p.repeat, p.date ?? today, today)]);
  if (p.reminders.length) lines.push([p.reminders.length === 1 ? "Reminder" : "Reminders", p.reminders.map(describeReminder).join(", ")]);
  const title = p.title || text;
  if (!lines.length) return `Added "${title}" to your inbox.`;
  const width = Math.max(...lines.map(([k]) => k.length));
  return [`Added "${title}"`, ...lines.map(([k, v]) => `  ${k.padEnd(width)}  ${v}`)].join("\n");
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
  let mine = false;
  let typed = false;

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
    const quoted = text.trim() ? text.trim().replace(/"/g, '\\"') : "...";
    $("[data-cli]").innerHTML = `<b>$</b> kriyan add "${esc(quoted)}"`;
    $("[data-out]").textContent = text.trim() ? printed(text.trim(), p, today) : "";
    $("[data-mcp]").textContent = `{ "text": "${quoted}" }`;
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
    mine = true;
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
      mine = true;
      return type(EXAMPLES[Number(example.dataset.example)]!);
    }
    const kind = target.closest<HTMLElement>("[data-kind]")?.dataset.kind;
    if (kind) {
      // As in the app, taking a chip off takes its words out of the sentence.
      mine = true;
      clearInterval(typing);
      const spans = parseTask(field.value, today).spans.filter((sp) => sp.kind === kind).reverse();
      for (const sp of spans) field.value = field.value.slice(0, sp.start) + field.value.slice(sp.end);
      field.value = field.value.replace(/\s+/g, " ").trim();
      draw();
      return field.focus({ preventScroll: true });
    }
    if (target.closest("[data-add]")) {
      mine = true;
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
  if (calm) return;
  root.addEventListener("kriyan:at", (event) => {
    if ((event as CustomEvent<number>).detail !== 1 || typed) return;
    typed = true;
    if (!mine && document.activeElement !== field) window.setTimeout(() => !mine && type(EXAMPLES[0]!), 500);
  });
}

/** What the page is built with, so the picture is whole before any script runs. */
export function still() {
  const today = localToday();
  const p = parseTask(EXAMPLES[0]!, today);
  return { text: EXAMPLES[0]!, mirror: marked(EXAMPLES[0]!, p), chips: chips(p, today), out: printed(EXAMPLES[0]!, p, today) };
}
