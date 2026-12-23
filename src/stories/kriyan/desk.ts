// The planner's two moving truths. `u` is the lever: 0 waits, 1 is yes, -1 is not now. `clock`
// is the cart's time of day. A block is on the plan only when it has dropped into the channel,
// and the bell only looks at those, ten minutes ahead, which is Kriyan's default reminder.

import geometry from "./desk.json";
import { formatClock } from "./core/dates.ts";

const TITLES: Record<string, string> = {
  climb: "Climbing with Sam",
  s1: "Rework problem set 4",
  s2: "Practice exam",
  call: "Call home",
  s3: "Go over mistakes",
};
const REMIND = 10;
const SWING = 0.62; // radians the lever leans either way
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function mountDesk(root: HTMLElement) {
  const g = geometry;
  const svg = root.querySelector("svg")!;
  const part = (sel: string) => svg.querySelector<SVGGElement>(sel)!;
  const machine = root.querySelector<HTMLElement>(".machine")!;
  const readout = root.querySelector<HTMLElement>("[data-readout]")!;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("[data-lever]")];
  const cart = part(".cart");
  const calm = !document.documentElement.hasAttribute("data-motion");
  const shift = (el: SVGElement, x: number, y: number, z: number) =>
    el.setAttribute("transform", `translate(${(x * g.x[0]! + y * g.y[0]! + z * g.z[0]!).toFixed(2)} ${(x * g.x[1]! + y * g.y[1]! + z * g.z[1]!).toFixed(2)})`);
  const claude = g.blocks.filter((b) => b.claude).map((b, i) => ({ ...b, i, els: Object.fromEntries(["tray", "shelf", "day"].map((where) => [where, part(`[data-b="${b.id}"][data-in="${where}"]`)])) as Record<"tray" | "shelf" | "day", SVGGElement> }));
  root.classList.add("is-live");

  let u = 0;
  let want = 0;
  let clock = 10 * 60 - 25;
  let rewinding = false;
  let held: "lever" | "cart" | null = null;
  let mine = false;
  let rang = "";
  let ringing = 0;
  let frame = 0;
  let last = 0;

  const drop = (i: number) => clamp((u - 0.68 - i * 0.05) / 0.2) ** 2;
  const seated = (id: string) => {
    const b = claude.find((c) => c.id === id);
    return !b || drop(b.i) >= 1;
  };

  function draw() {
    const yes = Math.max(0, u);
    const no = Math.max(0, -u);
    const push = smooth(clamp((yes - 0.2) / 0.45));
    const pull = smooth(clamp((no - 0.25) / 0.6));
    shift(part(".gate"), 0, 0, -17 * smooth(clamp(yes / 0.22)));
    shift(part(".pusher"), 0, (g.day[0]! - g.shelf[0]!) * push,
      // The bar lifts to let them past, then comes down behind them.
      24 * smooth(clamp(no / 0.25)) * (1 - smooth(clamp((no - 0.82) / 0.18))));
    for (const b of claude) {
      const down = drop(b.i);
      const where = no > 0 && pull > 0.5 ? "tray" : push > 0.4 ? "day" : "shelf";
      const y = no > 0 ? mix(g.shelf[0]!, g.tray[0]!, pull) : mix(g.shelf[0]!, g.day[0]!, push);
      const z = no > 0 ? mix(g.shelf[1]!, g.tray[1]!, clamp((no - 0.85) / 0.15)) : mix(g.shelf[1]!, g.day[1]!, down);
      for (const [name, el] of Object.entries(b.els)) el.classList.toggle("is-here", name === where);
      b.els[where].classList.toggle("is-waiting", down < 1 && no < 1);
      shift(b.els[where], 0, y, z);
    }
    const lean = u * SWING;
    const [px, py] = g.lever.pivot as [number, number];
    const dy = Math.sin(lean) * g.lever.length;
    const dz = Math.cos(lean) * g.lever.length;
    const tip = [px + dy * g.y[0]! + dz * g.z[0]!, py + dy * g.y[1]! + dz * g.z[1]!];
    for (const p of svg.querySelectorAll(".lever > path")) p.setAttribute("d", `M${px} ${py}L${tip[0]!.toFixed(1)} ${tip[1]!.toFixed(1)}`);
    part(".knob-at").setAttribute("transform", `translate(${tip[0]!.toFixed(1)} ${tip[1]!.toFixed(1)})`);
    shift(cart, (clock / 60 - g.from) * g.hour, 0, 0);

    const down = claude.filter((b) => drop(b.i) >= 1).length;
    const fixed = g.blocks.length - claude.length;
    const first = u <= -1 ? `${claude.length} set aside, ${fixed} on the plan` : down === claude.length ? `0 waiting, ${fixed + down} on the plan` : `${claude.length - down} waiting, ${fixed + down} on the plan`;
    const text = `${first}\nThe cart is at ${formatClock(Math.round(clock / 5) * 5)}${rang ? `\n${rang}` : ""}`;
    if (readout.textContent !== text) readout.textContent = text;
    const at = String(Math.round(want));
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.lever === at));
  }

  /** Moves the cart, ringing for every seated block whose reminder it passes. */
  function roll(to: number) {
    const from = clock;
    clock = clamp(to, g.from * 60 - 15, g.to * 60);
    if (clock < from) {
      rang = "";
      return;
    }
    for (const b of g.blocks) {
      const due = b.start - REMIND;
      if (from < due && clock >= due && seated(b.id)) {
        rang = `Ding. ${TITLES[b.id]} in ${REMIND} minutes`;
        ringing = 1.6;
        cart.classList.remove("is-ringing");
        void cart.getBoundingClientRect();
        cart.classList.add("is-ringing");
      }
    }
  }

  const tour = [0, 1, 0, -1];
  let stop = 0;
  function tick(now: number) {
    const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
    last = now;
    const speed = held === "lever" ? 18 : 3.2;
    u += (want - u) * (1 - Math.exp(-dt * speed));
    if (Math.abs(want - u) < 0.004) u = want;
    if (ringing > 0 && (ringing -= dt) <= 0) rang = "";
    if (held !== "cart" && machine.classList.contains("is-playing")) {
      if (rewinding) {
        roll(clock - dt * 420);
        if (clock <= g.from * 60 - 14) rewinding = false;
      } else if (u === want || mine) {
        roll(clock + dt * 52);
        if (clock >= g.to * 60) {
          rewinding = true;
          if (!mine) want = tour[(stop = (stop + 1) % tour.length)]!;
        }
      }
    }
    draw();
    frame = machine.classList.contains("is-playing") || held || u !== want ? requestAnimationFrame(tick) : ((last = 0), 0);
  }
  const wake = () => (frame ||= requestAnimationFrame(tick));

  function set(to: number) {
    mine = true;
    want = to;
    if (calm) u = to;
    calm ? draw() : wake();
  }

  for (const b of buttons) b.addEventListener("click", () => set(Number(b.dataset.lever)));

  // Pointer travel in the drawing's units, measured along one of the object's own axes.
  const along = (event: PointerEvent, from: { x: number; y: number }, axis: number[]) => {
    const scale = svg.viewBox.baseVal.width / svg.getBoundingClientRect().width;
    return (((event.clientX - from.x) * axis[0]! + (event.clientY - from.y) * axis[1]!) * scale) / (axis[0]! ** 2 + axis[1]! ** 2);
  };
  const pull = (el: SVGElement, what: "lever" | "cart", move: (d: number, start: number) => void, start: () => number, done: () => void) =>
    el.addEventListener("pointerdown", (event) => {
      if (event.button) return;
      event.preventDefault();
      mine = true;
      held = what;
      const from = { x: event.clientX, y: event.clientY };
      const began = start();
      root.classList.add("is-pulling");
      el.setPointerCapture(event.pointerId);
      const onMove = (e: PointerEvent) => {
        move(along(e, from, what === "lever" ? g.y : g.x), began);
        if (calm) {
          u = want;
          draw();
        } else wake();
      };
      const end = () => {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerup", end);
        el.removeEventListener("pointercancel", end);
        root.classList.remove("is-pulling");
        held = null;
        done();
        if (calm) {
          u = want;
          draw();
        } else wake();
      };
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerup", end);
      el.addEventListener("pointercancel", end);
    });
  pull(
    part(".lever"),
    "lever",
    (d, start) => (want = clamp(start + d / (Math.sin(SWING) * g.lever.length), -1, 1)),
    () => u,
    // Let go past halfway and it falls the rest of the way; short of it, it springs back.
    () => (want = Math.abs(want) > 0.5 ? Math.sign(want) : 0),
  );
  pull(cart, "cart", (d, start) => roll(start + (d / g.hour) * 60), () => clock, () => (rewinding = false));

  draw();
  if (!calm) new MutationObserver(() => machine.classList.contains("is-playing") && wake()).observe(machine, { attributes: true, attributeFilter: ["class"] });
}
