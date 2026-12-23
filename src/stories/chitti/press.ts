// The rules of the press line, and the parts they move. Everything the stage says
// comes from this state, so the words and the machine can't disagree.
import { faceOf, type FaceName } from "./faces";

const START = -185;
const PRESS = -30;
const HOLD = 64;
const OUT = 188;
const BOSS_AT = PRESS - 32;
const DOWN = 27;
const PIN = 12;
const FLAG = 9;
const PACE = [1.25, 0.8, 1.0]; // seconds a stroke, so the heads never march in step
const DONE_AFTER = [0.5, 2.3, 1.3]; // seconds into step 4 when each report is in
const BOOMS = 6;

const near = (a: number, b: number, by = 0.6) => Math.abs(a - b) < by;

export function startPress(stage: HTMLElement) {
  const one = <T extends Element = SVGGElement>(selector: string) => stage.querySelector<T>(selector)!;
  const every = <T extends Element = SVGGElement>(selector: string) => [...stage.querySelectorAll<T>(selector)];
  const root = one(".press");
  const [ax, az] = [root.dataset.ax!, root.dataset.az!].map((v) => v.split(" ").map(Number)) as [number[], number[]];
  const move = (part: Element, x: number, z = 0) =>
    part.setAttribute("transform", `translate(${(x * ax[0]! + z * az[0]!).toFixed(2)} ${(x * ax[1]! + z * az[1]!).toFixed(2)})`);

  const parts = {
    tray: one(".tray"),
    bar: one(".bar"),
    pieces: every(".piece"),
    boss: every(".head-0"),
    rams: every(".ram"),
    flags: every(".flag"),
    cards: one(".cards"),
    selector: one(".selector"),
    pin: one(".pin"),
    button: one(".press-button"),
    bell: one(".bell"),
    booms: every(".boom"),
    front: one(".boom-front"),
    back: one(".boom-back"),
  };
  const heads = every<HTMLButtonElement>("[data-part]");
  const now = heads.map((head) => head.querySelector<HTMLElement>("[data-now]")!);
  const says = one<HTMLElement>("[data-says]");
  const end = one<HTMLElement>("[data-end]");
  const lines = every<HTMLElement>("[data-show]");
  const words = every<HTMLElement>("[data-say]");
  const stops = every<HTMLButtonElement>("[data-stop]");
  const art = one<HTMLElement>("[data-art]");
  const face = faceOf(one<HTMLElement>(".boss .face"));

  /* ---- state ---- */

  let step = 0;
  let clock = 0;
  let since = 0; // seconds since every rule for step 4 began to apply
  let cut = false;
  let approved = false;
  let refused = false;
  let done = false;
  let rung = 0;
  const kept = [false, false, false];
  const report = [false, false, false];
  const at = { tray: START, boss: START, bar: 70, cards: 26, spread: 0, selector: 0, pin: 0, boom: 0, button: 0 };
  const ram = [0, 0, 0];
  const flag = [0, 0, 0];

  const go = (key: keyof typeof at, to: number, dt: number, rate = 9, top = Infinity) => {
    const speed = Math.max(-top, Math.min(top, (to - at[key]) * rate));
    at[key] = Math.abs(to - at[key]) < 0.05 ? to : at[key] + speed * dt;
  };

  function run(dt: number) {
    clock += dt;
    // Someone who scrolls fast shouldn't outrun the machine.
    const behind = (step >= 5 && at.tray < HOLD - 2) || (step >= 3 && !cut);
    const hurry = behind ? 4 : step > 5 ? 1.6 : 1;
    if (step < 2) cut = false;
    if (step < 4) {
      since = 0;
      report.fill(false);
    }
    if (step < 5) approved = refused = false;
    if (step > 5 && !refused) approved = true;

    const loaded = at.bar < 1;
    const pressing = cut && near(at.tray, PRESS) && near(at.boss, BOSS_AT);
    if (pressing && step >= 4) since += dt;
    report.forEach((isIn, i) => {
      if (!isIn && pressing && since > DONE_AFTER[i]! / hurry && !kept[i]) report[i] = true;
    });
    const all = report.every(Boolean);
    const up = ram.every((z) => z < 1);

    // The manager's head is also the cutter. It needs the tray under it.
    const cutting = step >= 2 && !cut && loaded && near(at.tray, START) && near(at.boss, START);
    if (cutting && ram[0]! > DOWN - 0.6) cut = true;
    for (const i of [0, 1, 2]) {
      const stroke = Math.max(0, Math.sin(((clock / PACE[i]!) % 1) * Math.PI * 2));
      const to = cutting && i === 0 ? DOWN : pressing && !report[i] ? DOWN * Math.min(1, stroke * 1.25) : 0;
      ram[i]! += (to - ram[i]!) * Math.min(1, dt * (cutting ? 9 : 22));
      flag[i]! += ((report[i] ? FLAG : 0) - flag[i]!) * Math.min(1, dt * 12);
    }

    // Nothing rolls with a head down, past the pin while it's up, or under a closed barrier.
    let to = cut ? PRESS : START;
    if (cut && all && (step >= 4)) to = approved ? OUT : HOLD;
    if (!up && !near(at.tray, to)) to = at.tray;
    const past = at.tray > PRESS + 2;
    go("pin", all || past ? -PIN : 0, dt, 12);
    if (to > PRESS && !past && at.pin > -PIN + 1) to = PRESS;
    go("boom", approved || at.tray > HOLD + 2 ? 1 : 0, dt, 4);
    if (to > HOLD && at.tray <= HOLD + 1 && at.boom < 0.94) to = HOLD;
    go("tray", to, dt, 5 * Math.min(2, hurry), 170 * hurry);
    if (up) go("boss", cut ? BOSS_AT : START, dt, 5 * Math.min(2, hurry), 135 * hurry);

    go("bar", 0, dt, 6);
    go("cards", step >= 1 ? 0 : 26, dt, 7);
    go("spread", cut ? 1 : 0, dt, 8);
    go("selector", step >= 3 ? 9 : 0, dt, 7);
    go("button", approved ? -3.4 : 0, dt, 18);
    const wasDone = done;
    done = approved && at.tray > OUT - 1.5;
    if (done && !wasDone) rung = clock;
    return { pressing, all, waiting: all && near(at.tray, HOLD, 2) };
  }

  /* ---- drawing it ---- */

  function draw({ pressing, all, waiting }: ReturnType<typeof run>) {
    move(parts.tray, at.tray);
    // On a phone the drawing is wider than the screen, and this follows the tray.
    art.style.setProperty("--along", ((at.tray - START) / (OUT - START)).toFixed(3));
    move(parts.bar, 0, at.bar);
    parts.bar.style.opacity = String(Math.max(0, 1 - at.bar / 60));
    parts.pieces.forEach((piece, i) => {
      move(piece, (i - 1) * (26 + 6 * at.spread));
      piece.classList.toggle("stamped", cut && (step >= 3 || report[i]!));
    });
    parts.boss.forEach((head) => move(head, at.boss));
    move(parts.cards, 0, at.cards);
    parts.cards.style.opacity = String(1 - at.cards / 26);
    parts.rams.forEach((part, i) => move(part, 0, -ram[i]!));
    parts.flags.forEach((part, i) => move(part, 0, flag[i]!));
    move(parts.selector, at.selector);
    move(parts.pin, 0, at.pin);
    parts.pin.style.opacity = at.pin < -PIN + 0.6 ? "0" : "1";
    move(parts.button, 0, at.button);
    const ring = clock - rung;
    move(parts.bell, done && ring < 0.7 ? Math.sin(ring * 46) * 1.6 * (1 - ring / 0.7) : 0);
    const frame = Math.round(at.boom * BOOMS);
    parts.booms.forEach((boom, i) => (boom.style.display = i === frame ? "" : "none"));
    // Up, it stands behind the rails. Down, it lies across them.
    const slot = frame === BOOMS ? parts.back : parts.front;
    if (!slot.firstChild) slot.append(...parts.booms);

    const lit = step === 1 ? parts.cards : step === 4 && !all ? parts.pin : step === 5 && !approved ? parts.button : parts.pieces[1]!;
    if (!lit.classList.contains("is-lit")) {
      for (const old of every(".is-lit")) {
        old.classList.remove("is-lit");
        old.querySelectorAll(".iso-solid").forEach((solid) => solid.removeAttribute("data-lit"));
      }
      lit.classList.add("is-lit");
      lit.querySelectorAll(".iso-solid").forEach((solid) => solid.setAttribute("data-lit", ""));
    }

    const count = report.filter(Boolean).length;
    const mood: [FaceName, string] = done
      ? ["finished", "Checked. Done."]
      : refused
        ? ["resting", "Not buying it"]
        : approved
          ? ["working", "Paying"]
          : waiting
            ? step >= 5
              ? ["need", "Waiting for your yes"]
              : ["resting", "Picked one"]
            : step >= 4 && cut
              ? ["thinking", `${count} of 3 reports in`]
              : step === 3
                ? ["listening", "Passing it on: black"]
                : pressing || step === 2
                  ? ["working", cut ? "Three jobs at once" : "Splitting the work"]
                  : step === 1
                    ? ["reading", "Reading your message"]
                    : ["resting", "One new message"];
    write(says, mood[1]);
    face.show(mood[0]);

    heads.forEach((head, i) => {
      const canKeep = step >= 2 && step <= 4 && !all;
      head.disabled = !canKeep && !kept[i];
      const text = !cut ? "Not started" : waiting || approved || refused ? now[i]!.dataset.verdict! : report[i] ? now[i]!.dataset.fact! : kept[i] ? "Still busy" : "Working";
      write(now[i]!, text);
    });
    stage.toggleAttribute("data-picked", waiting || approved || refused);
    stage.toggleAttribute("data-paid", approved);
    stage.toggleAttribute("data-refused", refused);
    write(end, refused ? "OK, I won't buy it." : done ? "Ordered. It comes Thursday." : "Paying…");

    const shown = { ask: true, more: step >= 3, reply: step >= 4 && (waiting || approved || refused), pay: step >= 5 && (waiting || approved || refused) };
    let newest = lines[0]!;
    for (const line of lines) {
      const on = shown[line.dataset.show as keyof typeof shown];
      line.classList.toggle("on", on);
      if (on) newest = line;
    }
    lines.forEach((line) => line.classList.toggle("newest", line === newest));
  }
  const write = (element: HTMLElement, text: string) => {
    if (element.textContent !== text) element.textContent = text;
  };

  /* ---- when it runs ---- */

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let last = 0;
  let visible = false;
  const tick = (time: number) => {
    const dt = Math.min(0.034, (time - last) / 1000);
    last = time;
    draw(run(dt));
    frame = visible ? requestAnimationFrame(tick) : 0;
  };
  const change = () => {
    if (still.matches) {
      // No motion: work out where everything ends up, then draw that once.
      let result = run(0.02);
      for (let i = 0; i < 700; i++) result = run(0.02);
      draw(result);
    } else if (visible && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
  new IntersectionObserver((entries) => {
    const entry = entries[entries.length - 1];
    visible = entry!.isIntersecting;
    change();
  }).observe(stage);

  const show = (index: number) => {
    step = index;
    if (step > 4 || step < 2) kept.fill(false);
    heads.forEach((head, i) => head.setAttribute("aria-pressed", String(kept[i])));
    words.forEach((word, i) => word.toggleAttribute("data-on", i === index));
    stops.forEach((stop, i) => stop.setAttribute("aria-pressed", String(i === index)));
    change();
  };
  const final = stops.length - 1;
  stage.addEventListener("story:progress", (event) => {
    const { p } = (event as CustomEvent<{ p: number }>).detail;
    const index = Math.min(final, Math.floor(p * stops.length));
    if (index !== step) show(index);
  });
  // The rail scrolls to a step, so scrolling and pressing can't disagree.
  stops.forEach((stop, i) =>
    stop.addEventListener("click", () => {
      if (still.matches) return show(i);
      const box = stage.getBoundingClientRect();
      scrollTo({ top: scrollY + box.top + ((i + 0.5) / stops.length) * (box.height - innerHeight), behavior: "smooth" });
    }),
  );

  heads.forEach((head, i) =>
    head.addEventListener("click", () => {
      kept[i] = !kept[i];
      if (kept[i]) report[i] = false;
      head.setAttribute("aria-pressed", String(kept[i]));
      change();
    }),
  );
  const answer = (yes: boolean) => {
    if (step < 5 || approved || refused || !near(at.tray, HOLD, 2)) return;
    approved = yes;
    refused = !yes;
    change();
  };
  one("[data-yes]").addEventListener("click", () => answer(true));
  one("[data-no]").addEventListener("click", () => answer(false));
  one(".ask").addEventListener("click", () => answer(true));

  show(still.matches ? final : 0);
}
