import { broken, keyOf, movesFrom, small, START, type Bug, type Move, type State } from "./model";

// How many states are first reached after 0, 1, 2... steps. The check below arrives at
// these itself; the page needs them first to know where every dot goes.
const DEPTHS = [
  1, 3, 11, 35, 95, 215, 435, 790, 1338, 2028, 2786, 3525, 3997, 4307, 4415, 4334, 4144, 3848, 3435, 2982, 2470, 1949, 1487, 1108, 760, 445, 250, 139,
  62, 19, 4, 1,
];
const ALL = DEPTHS.reduce((sum, n) => sum + n, 0);
const MOST = Math.max(...DEPTHS);
const FIRST = DEPTHS.map((_, d) => DEPTHS.slice(0, d).reduce((sum, n) => sum + n, 0));

type Spot = { x: number; y: number };
type Step = { name: string; state: State; spot: Spot };
type Column = { left: number; wide: number; tall: number; across: number; rows: number; dot: number };

const MANAGER = { none: "Asleep", run: "Working", abort: "Being stopped" };
const WORKER = { none: "None", run: "Working", abort: "Being stopped", quiet: "Stopped, still finishing" };

const FIXES: Record<string, string> = {
  stop: "Stop is written down now, and a restart reads that before it wakes anyone.",
  message: "What waits for a bot is saved now, so a restart finds it.",
  report: "Work that finishes during a pause is kept now, and arrives when I resume.",
  cutoff: "A manager that starts again is told which work was cut off.",
};

export function startMap(root: HTMLElement) {
  const one = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const dots = one<HTMLCanvasElement>("[data-dots]");
  const over = one<HTMLCanvasElement>("[data-path]");
  const under = dots.getContext("2d")!;
  const line = over.getContext("2d")!;
  const moving = document.documentElement.hasAttribute("data-motion");

  // The check, breadth first, so the first way it finds to a state is a shortest one.
  const list: State[] = [START];
  const parent = [-1];
  const by = [""];
  const seen = new Map([[keyOf(START), 0]]);
  let checked = 0;
  let clean = true;

  let columns: Column[] = [];
  let spots = new Float32Array();
  let ratio = 1;
  let drawn = 0;
  let steps: Step[] = [];
  let next: (Move & { spot: Spot })[] = [];
  let lit = -1;
  let grown = 1;

  /* ---- where the dots go ---- */

  const measure = () => {
    ratio = Math.min(3, devicePixelRatio);
    const width = Math.round(over.clientWidth * ratio);
    const height = Math.round(over.clientHeight * ratio);
    for (const canvas of [dots, over]) {
      canvas.width = width;
      canvas.height = height;
    }
    // Columns with few states get more room, because most walks happen there.
    const share = DEPTHS.map((n) => (MOST / n) ** 0.17);
    const side = Math.max(6 * ratio, width * 0.02);
    const unit = (width - side * 2) / share.reduce((sum, n) => sum + n, 0);
    let left = side;
    columns = DEPTHS.map((n, d) => {
      const wide = share[d]! * unit;
      const tall = height * 0.92 * (n / MOST) ** 0.34;
      const pitch = Math.min(22 * ratio, Math.sqrt((wide * tall) / n));
      const across = Math.max(1, Math.min(n, Math.round(wide / pitch)));
      const column = { left, wide, tall, across, rows: Math.ceil(n / across), dot: Math.max(1, Math.min(7 * ratio, pitch * 0.5)) };
      left += wide;
      return column;
    });
    spots = new Float32Array(ALL * 2);
    // A small, fixed scatter. On a strict grid this many dots turn into stripes.
    let dice = 7;
    const roll = () => (dice = (dice * 16807) % 2147483647) / 2147483647 - 0.5;
    const middles = columns.map((column) => column.left + column.wide / 2);
    const tallAt = (x: number) => {
      const d = middles.findIndex((middle) => middle > x);
      if (d <= 0) return columns[d === 0 ? 0 : columns.length - 1]!.tall;
      const part = (x - middles[d - 1]!) / (middles[d]! - middles[d - 1]!);
      return columns[d - 1]!.tall * (1 - part) + columns[d]!.tall * part;
    };
    let index = 0;
    DEPTHS.forEach((n, d) => {
      const { left: from, wide, across, rows } = columns[d]!;
      const loose = n < 12 ? 0.3 : 0.95;
      for (let i = 0; i < n; i++, index++) {
        const row = Math.floor(i / across);
        const inRow = row === rows - 1 ? n - row * across : across;
        const x = from + (wide * ((i % across) + 0.5 + roll() * loose)) / inRow;
        spots[index * 2] = x;
        spots[index * 2 + 1] = height * 0.47 + tallAt(x) * ((row + 0.5 + roll() * loose) / rows - 0.5);
      }
    });
    drawn = 0;
  };
  const spotOf = (index: number): Spot => ({ x: spots[index * 2]!, y: spots[index * 2 + 1]! });

  const fill = (to: number) => {
    under.fillStyle = "#9a9a9a";
    let d = 0;
    for (; drawn < to; drawn++) {
      while (d + 1 < FIRST.length && FIRST[d + 1]! <= drawn) d++;
      const { dot } = columns[d]!;
      const x = spots[drawn * 2]!;
      const y = spots[drawn * 2 + 1]!;
      if (dot < 2.5 * ratio) {
        // Whole pixels only, so a dot between two sizes gets its weight from its shade.
        const size = Math.ceil(dot - 0.05);
        under.globalAlpha = Math.min(1, (dot / size) ** 1.5);
        under.fillRect(Math.round(x), Math.round(y), size, size);
      } else {
        under.globalAlpha = 1;
        under.beginPath();
        under.arc(x, y, dot / 2, 0, 7);
        under.fill();
      }
    }
  };

  /* ---- the way through them ---- */

  const curve = (from: Spot, to: Spot, part = 1) => {
    const bend = (to.x - from.x) * 0.5;
    line.beginPath();
    line.moveTo(from.x, from.y);
    if (part >= 1) line.bezierCurveTo(from.x + bend, from.y, to.x - bend, to.y, to.x, to.y);
    else
      for (let t = 0; t <= part; t += 0.04) {
        const u = 1 - t;
        line.lineTo(
          u ** 3 * from.x + 3 * u * u * t * (from.x + bend) + 3 * u * t * t * (to.x - bend) + t ** 3 * to.x,
          (u ** 3 + 3 * u * u * t) * from.y + (3 * u * t * t + t ** 3) * to.y,
        );
      }
    line.stroke();
  };
  const ring = ({ x, y }: Spot, r: number, full: boolean) => {
    line.beginPath();
    line.arc(x, y, r * ratio, 0, 7);
    line.lineWidth = 2 * ratio;
    line.fillStyle = full ? "#fff" : "#111";
    line.fill();
    line.stroke();
  };
  const paint = () => {
    line.clearRect(0, 0, over.width, over.height);
    const here = steps.at(-1)!;
    line.strokeStyle = "rgb(255 255 255 / 0.45)";
    line.lineWidth = ratio;
    if (grown >= steps.length - 1)
      next.forEach((move, i) => {
        line.strokeStyle = i === lit ? "#fff" : "rgb(255 255 255 / 0.4)";
        line.lineWidth = (i === lit ? 3 : 1) * ratio;
        curve(here.spot, move.spot);
        ring(move.spot, i === lit ? 6 : 3.5, i === lit);
      });
    line.strokeStyle = "#fff";
    for (let i = 1; i < steps.length && i - 1 < grown; i++) {
      // A dark edge under the line keeps it readable over the crowd.
      line.strokeStyle = "rgb(0 0 0 / 0.75)";
      line.lineWidth = 7 * ratio;
      curve(steps[i - 1]!.spot, steps[i]!.spot, Math.min(1, grown - i + 1));
      line.strokeStyle = "#fff";
      line.lineWidth = 3 * ratio;
      curve(steps[i - 1]!.spot, steps[i]!.spot, Math.min(1, grown - i + 1));
    }
    steps.forEach((step, i) => i <= grown && ring(step.spot, i === steps.length - 1 ? 9 : 4, broken(step.state) < 0));
  };
  let growing = 0;
  const grow = (from: number) => {
    cancelAnimationFrame(growing);
    const end = steps.length - 1;
    grown = moving ? from : end;
    const each = Math.min(420, 1800 / Math.max(1, end - from));
    let last = performance.now();
    const tick = (now: number) => {
      grown = Math.min(end, grown + (now - last) / each);
      last = now;
      paint();
      if (grown < end) growing = requestAnimationFrame(tick);
    };
    if (grown < end) growing = requestAnimationFrame(tick);
    else paint();
  };

  /* ---- words ---- */

  const lower = (text: string) => (/^(I|Chitti) /.test(text) ? text : text[0]!.toLowerCase() + text.slice(1));
  const count = (n: number, word: string) => (n ? `${n} ${word}${n > 1 ? "s" : ""}` : "");
  const show = (from: number, title?: string) => {
    const { state } = steps.at(-1)!;
    const rule = broken(state);
    one("[data-title]").textContent = title ?? (steps.length === 1 ? "Nothing has happened yet" : steps.at(-1)!.name);
    one("[data-way]").replaceChildren(
      ...(steps.length > 2 || title ? steps.slice(1) : []).map((step, i) => {
        const li = document.createElement("li");
        li.textContent = i ? lower(step.name) : step.name;
        return li;
      }),
    );
    one("[data-manager]").textContent = state.paused && state.manager === "none" ? "Paused" : MANAGER[state.manager];
    one("[data-worker]").textContent = WORKER[state.worker];
    const sum = (kind: 0 | 1) => state.queue.reduce((n, item) => n + item[kind], 0);
    one("[data-queue]").textContent = [count(sum(0), "message"), count(sum(1) + state.held, "report")].filter(Boolean).join(", ") || "Nothing";
    one("[data-login]").textContent = state.subs ? (state.believe ? "Has room" : "Has room, not noticed yet") : state.believe ? "Used up, not noticed yet" : "Used up";
    root.querySelectorAll("[data-rule]").forEach((li, i) => li.toggleAttribute("data-broken", i === rule));
    one("[data-reset]").hidden = steps.length === 1;

    next = [];
    if (rule < 0)
      for (const move of movesFrom(state)) {
        const at = seen.get(keyOf(move.to));
        if (at === undefined || move.to === state || next.some((other) => other.name === move.name)) continue;
        if (steps.length && at === seen.get(keyOf(state))) continue;
        next.push({ ...move, spot: spotOf(at) });
      }
    one("[data-ask]").textContent = rule < 0 ? "What happens next?" : "How it's fixed";
    one("[data-n-label]").textContent = rule < 0 ? "situations, no rule broken" : "situations, with the bug fixed";
    next.sort((a, b) => Number(b.mine) - Number(a.mine));
    lit = -1;
    one("[data-moves]").replaceChildren(
      ...next.map((move, i) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = move.name;
        button.toggleAttribute("data-mine", move.mine);
        const light = (on: boolean) => () => {
          lit = on ? i : -1;
          if (grown >= steps.length - 1) paint();
        };
        button.addEventListener("pointerenter", light(true));
        button.addEventListener("pointerleave", light(false));
        button.addEventListener("focus", light(true));
        button.addEventListener("blur", light(false));
        return button;
      }),
    );
    if (rule >= 0) {
      const fix = document.createElement("p");
      fix.textContent = FIXES[root.querySelector<HTMLElement>('[data-bug][aria-pressed="true"]')!.dataset.bug!]!;
      one("[data-moves]").append(fix);
    }
    grow(from);
  };
  const press = (id: string) => root.querySelectorAll("[data-bug]").forEach((button) => button.setAttribute("aria-pressed", String(button.getAttribute("data-bug") === id)));
  const begin = (): Step => ({ name: "", state: START, spot: spotOf(0) });

  const goTo = (index: number) => {
    const way: number[] = [];
    for (let i = index; i > 0; i = parent[i]!) way.unshift(i);
    steps = [begin(), ...way.map((i) => ({ name: by[i]!, state: list[i]!, spot: spotOf(i) }))];
    press("");
    show(0, way.length ? `The shortest way here is ${way.length} ${way.length === 1 ? "step" : "steps"}` : undefined);
  };

  /** With the bug back in, the check stops at the first broken rule. */
  const breakIt = (bug: Bug) => {
    const states = [START];
    const back = [-1];
    const names = [""];
    const known = new Set([keyOf(START)]);
    for (let i = 0; i < states.length; i++)
      for (const move of movesFrom(states[i]!, bug)) {
        const key = keyOf(move.to);
        const bad = broken(move.to) >= 0;
        if (!bad && (!small(move.to) || known.has(key))) continue;
        known.add(key);
        states.push(move.to);
        back.push(i);
        names.push(move.name);
        if (!bad) continue;
        const way: number[] = [];
        for (let at = states.length - 1; at > 0; at = back[at]!) way.unshift(at);
        steps = [begin()];
        for (const at of way) {
          const index = seen.get(keyOf(states[at]!));
          const last = steps.at(-1)!.spot;
          // A broken state isn't on the map, so it lands outside it.
          steps.push({ name: names[at]!, state: states[at]!, spot: index === undefined || broken(states[at]!) >= 0 ? { x: last.x + over.width * 0.07, y: over.height * 0.1 } : spotOf(index) });
        }
        show(0, "Four steps in, a rule breaks".replace("Four", ["", "One", "Two", "Three", "Four", "Five", "Six"][way.length]!));
        return;
      }
  };

  /* ---- running it ---- */

  const label = () => {
    one("[data-n]").textContent = list.length.toLocaleString("en-US");
    one("[data-n-label]").textContent = checked < list.length ? "situations so far" : clean ? "situations, no rule broken" : "situations, and a rule broke";
  };
  const work = (until: number, cap: number) => {
    while (checked < list.length && list.length < cap && performance.now() < until) {
      const from = checked++;
      for (const { name, to } of movesFrom(list[from]!)) {
        if (!small(to)) continue;
        const key = keyOf(to);
        if (seen.has(key)) continue;
        seen.set(key, list.length);
        clean &&= broken(to) < 0;
        list.push(to);
        parent.push(from);
        by.push(name);
      }
    }
  };
  let ready = false;
  const finish = () => {
    ready = true;
    label();
    fill(ALL);
    if (steps.length === 1) show(0);
  };
  const run = () => {
    const started = performance.now();
    const tick = (now: number) => {
      // It could be done in a blink. Slowed to about three seconds so it can be watched.
      const part = moving ? Math.min(1, (now - started) / 3000) : 1;
      const cap = part < 1 ? Math.max(4, ALL * part ** 1.6) : Infinity;
      work(performance.now() + 9, cap);
      if (moving) fill(Math.min(ALL, list.length));
      label();
      if (checked < list.length) requestAnimationFrame(tick);
      else finish();
    };
    requestAnimationFrame(tick);
  };
  /** Someone pressed something before the check was done, so do the rest now. */
  const hurry = () => {
    if (!ready) {
      work(Infinity, Infinity);
      finish();
    }
  };

  root.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest("button");
    if (!button) return;
    hurry();
    if (button.dataset.bug) {
      press(button.dataset.bug);
      breakIt(button.dataset.bug as Bug);
      if (innerWidth < 900) one(".map__board").scrollIntoView({ block: "start", behavior: moving ? "smooth" : "instant" });
    } else if (button.hasAttribute("data-reset")) goTo(0);
    else {
      const move = next[[...button.parentElement!.children].indexOf(button)];
      if (!move) return;
      press("");
      steps.push({ name: move.name, state: move.to, spot: move.spot });
      show(steps.length - 2);
      // The buttons were replaced, so the keyboard keeps its place.
      if (event.detail === 0) one("[data-moves] button").focus({ preventScroll: true });
    }
  });
  over.addEventListener("click", (event) => {
    hurry();
    const box = over.getBoundingClientRect();
    const x = (event.clientX - box.left) * ratio;
    const y = (event.clientY - box.top) * ratio;
    let best = 0;
    let least = Infinity;
    for (let i = 0; i < ALL; i++) {
      const spot = spotOf(i);
      const far = (spot.x - x) ** 2 + (spot.y - y) ** 2;
      if (far < least) [best, least] = [i, far];
    }
    if (least < (40 * ratio) ** 2) goTo(best);
  });

  steps = [{ name: "", state: START, spot: { x: 0, y: 0 } }];
  let width = 0;
  new ResizeObserver(() => {
    // A phone's address bar changes the height while scrolling. Only a new width matters.
    if (over.clientWidth === width) return;
    width = over.clientWidth;
    const places = steps.map((step) => seen.get(keyOf(step.state)));
    measure();
    if (ready) fill(ALL);
    steps.forEach((step, i) => places[i] !== undefined && (step.spot = spotOf(places[i]!)));
    if (ready) show(steps.length - 1, one("[data-title]").textContent!);
  }).observe(over);
  const near = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1];
      if (!entry!.isIntersecting) return;
      near.disconnect();
      if (!columns.length) measure();
      run();
    },
    { rootMargin: moving ? "0px 0px -30%" : "200px" },
  );
  near.observe(over);
}
