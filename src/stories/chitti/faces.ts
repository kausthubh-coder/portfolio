// Chitti's living faces, ported from its own code (packages/core/src/facePoses.ts,
// faceDraw.logic.ts and facePlayer.logic.ts): same shapes, poses and springs.
// drawFace() also runs at build time, so a face is right before any script runs.

export type FaceName =
  | "resting"
  | "thinking"
  | "working"
  | "reading"
  | "need"
  | "listening"
  | "speaking"
  | "finished";

export const BLOBS = [
  "M12 1.8c5.6 0 10.2 3.9 10.2 10.1 0 6.1-4.4 10.3-10.2 10.3S1.8 18 1.8 11.9C1.8 5.7 6.4 1.8 12 1.8z",
  "M9 2h6q7 0 7 7v6q0 7-7 7H9q-7 0-7-7V9q0-7 7-7Z",
  "M2.1 13.9C2 9 6.5 2 12.5 1.6 17.6 1.3 22.3 9 22 14.4c-.4 5.7-4.5 7.2-10.2 7.2-5.3 0-9.7-2.5-9.7-7.7Z",
];

const RELAXED = {
  px: 0, py: 0,
  fx: 0, fy: 0, brow: 0, worry: 0, mw: 1.3, mc: 0.6, mo: 0, mx: 0,
  lid: 0, arc: 0, blink: 0, es: 1, browOn: 0,
  x: 0, y: 0, r: 0, sx: 1, sy: 1,
};
type Values = typeof RELAXED;
type Name = keyof Values;
type Move = Partial<Values>;
type Cue = readonly [ms: number, to: Move | "pose"];

const spring = (ms: number, bounce: number) => {
  const speed = (2 * Math.PI) / (ms / 1000);
  return { k: speed * speed, c: 2 * (1 - bounce) * speed };
};
const EYE = spring(160, 0);
const HEAD = spring(340, 0.12);
const LID = spring(180, 0);
const BODY = spring(420, 0.36);
const SPRING: Record<Name, { k: number; c: number }> = {
  px: EYE, py: EYE,
  fx: HEAD, fy: HEAD, brow: HEAD, worry: HEAD, mw: HEAD, mc: HEAD, mo: HEAD, mx: HEAD,
  lid: LID, arc: LID, blink: LID, es: LID, browOn: LID,
  x: BODY, y: BODY, r: BODY, sx: BODY, sy: BODY,
};
const NAMES = Object.keys(RELAXED) as Name[];

type Motion = {
  pose: Move;
  enter?: readonly Cue[];
  loop?: { ms: number; cues: readonly Cue[] };
  turns?: readonly (readonly Cue[])[];
  blink?: readonly [number, number];
};

const LEFT: Cue[] = [[0, { px: -1, fx: -1.5 }], [950, { px: 0.3, fx: 0.4 }], [1500, { px: 0, fx: 0 }]];
const RIGHT: Cue[] = [[0, { px: 1, fx: 1.6, fy: -0.4 }], [1100, { px: 0, fx: 0, fy: 0 }]];
const JUMP: Cue[] = [
  [0, { sy: 0.84, sx: 1.1 }],
  [120, { y: -4.4, sy: 1.1, sx: 0.93, r: -5 }],
  [360, { y: 0, sy: 0.92, sx: 1.06, r: 0 }],
  [470, { sy: 1, sx: 1 }],
];
const POKE: Cue[] = [
  [0, { sy: 0.8, sx: 1.13, es: 1.15, lid: 0 }],
  [100, { sy: 1, sx: 1 }],
  [380, { arc: 1, mc: 1.1, mw: 1.6 }],
  [1150, "pose"],
];
const TICKLE: Cue[] = [
  [0, { arc: 1, mc: 1, mw: 1.7, mo: 0.8, r: -9 }],
  [100, { r: 9 }], [200, { r: -8 }], [300, { r: 8 }], [400, { r: -5 }], [500, { r: 0 }],
  [1200, "pose"],
];
const readLine = (at: number, py: number, fy: number): Cue[] => [
  [at, { px: -1, fx: -0.8, py, fy }],
  [at + 360, { px: -0.35, fx: -0.3 }],
  [at + 680, { px: 0.35, fx: 0.3 }],
  [at + 1000, { px: 1, fx: 0.8 }],
];

const MOTION: Record<FaceName, Motion> = {
  resting: {
    pose: { lid: 0.2, py: 0.15, mc: 0.75, mw: 1.55 },
    blink: [3200, 6800],
    turns: [
      LEFT,
      RIGHT,
      [[0, { sy: 1.035, sx: 0.985, fy: -0.4 }], [700, { sy: 0.975, sx: 1.02, fy: 0.2, lid: 0.42 }], [1500, { sy: 1, sx: 1, fy: 0, lid: 0.2 }]],
      [[0, { arc: 1, mc: 1, fy: -0.2 }], [2200, { arc: 0, mc: 0.75, fy: 0 }]],
    ],
  },
  thinking: {
    pose: { lid: 0.05, px: 0.75, py: -1.2, fx: 1.1, fy: -1, brow: 0.5, browOn: 1, mc: 0, mw: 0.75 },
    blink: [2600, 5200],
    loop: { ms: 3400, cues: [[0, { px: 0.75, fx: 1.1, r: 3 }], [1700, { px: -0.75, fx: -1.1, r: -3 }]] },
  },
  working: {
    pose: { lid: 0.12, py: 0.8, fy: 0.9, es: 1.12, brow: -0.95, worry: -0.42, browOn: 1, mc: 0.15, mw: 0.8, mx: 0.9 },
    blink: [3000, 6000],
    loop: {
      ms: 2600,
      cues: [
        [0, { px: -1, py: 0.4, fx: -1, fy: 0.2 }],
        [560, { px: 0.7, py: 0.9, fx: 0.8, fy: 0.7 }],
        [900, { sy: 0.955, sx: 1.025 }],
        [1000, { sy: 1, sx: 1 }],
        [1450, { px: 1, py: 0.3, fx: 1.1, fy: 0.1 }],
        [1950, { px: -0.3, py: 0.9, fx: -0.2, fy: 0.8 }],
        [2250, { sy: 0.955, sx: 1.025 }],
        [2350, { sy: 1, sx: 1 }],
      ],
    },
  },
  reading: {
    pose: { lid: 0.3, py: 0.7, fy: 0.4, es: 1.04, mc: 0.3, mw: 0.9 },
    blink: [3400, 6400],
    loop: { ms: 3900, cues: [...readLine(0, 0.1, 0), ...readLine(1300, 0.5, 0.35), ...readLine(2600, 0.95, 0.7)] },
  },
  need: {
    pose: { es: 1.14, py: 0.05, brow: 0.9, browOn: 1, mc: 0, mw: 0.55, mo: 0.75 },
    enter: [[0, { sy: 0.86, sx: 1.09 }], [110, { y: -3.6, sy: 1.08, sx: 0.95 }], [300, { y: 0, sy: 0.93, sx: 1.05 }], [400, { sy: 1, sx: 1 }]],
    blink: [2400, 4600],
    turns: [
      [
        [0, { sy: 0.87, sx: 1.08 }], [110, { y: -3, sy: 1.07, sx: 0.95 }], [280, { y: 0, sy: 0.94, sx: 1.04 }],
        [390, { y: -1.5, sy: 1.03, sx: 0.98 }], [530, { y: 0, sy: 1, sx: 1 }], [900, { r: 8, fx: 0.5 }], [2100, { r: 0, fx: 0 }],
      ],
      [[0, { r: 8, fx: 0.5, brow: 1.4 }], [1300, { r: 0, fx: 0, brow: 0.9 }]],
    ],
  },
  listening: {
    pose: { lid: 0.08, r: 4, fy: -0.2, mc: 0.7, mw: 1.3 },
    blink: [2800, 5200],
    loop: {
      ms: 5200,
      cues: [[0, { r: 4 }], [500, { fy: 0.9 }], [700, { fy: -0.2 }], [900, { fy: 0.7 }], [1100, { fy: -0.2 }], [2700, { r: -2 }]],
    },
  },
  speaking: {
    pose: { lid: 0.08, r: 4, fy: -0.2, mc: 0.7, mw: 1.3 },
    blink: [2800, 5200],
    loop: {
      ms: 1300,
      cues: [
        [0, { r: -2, mo: 0.75, mc: 0.9 }], [140, { mo: 0.2 }], [270, { mo: 0.95 }], [420, { mo: 0.35 }],
        [560, { mo: 0.8, sy: 1.02 }], [720, { mo: 0.15, sy: 1 }], [860, { mo: 0.9 }], [1020, { mo: 0.3 }], [1160, { mo: 0.7 }],
      ],
    },
  },
  finished: {
    pose: { arc: 1, mc: 0.9, mw: 1.8, mo: 0.7, fy: -0.3 },
    enter: JUMP,
    turns: [[[0, { r: -4, fx: -0.5 }], [380, { r: 4, fx: 0.5 }], [760, { r: 0, fx: 0 }]]],
  },
};

export const poseOf = (face: FaceName): Values => ({ ...RELAXED, ...MOTION[face].pose });

/** Under 28px a face drops its brows and mouth and gets bigger eyes, as in the app. */
export const SMALL = 28;

export function drawFace(v: Values, small: boolean) {
  const n = (value: number) => Math.round(value * 100) / 100;
  const oval = (x: number, y: number, rx: number, ry: number) =>
    `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0Z`;
  const fy = v.fy + (small ? 0.5 : 0);
  const closing = Math.min(1, Math.abs(v.arc) * 2);
  const bend = Math.max(0, Math.abs(v.arc) - 0.5) * 2 * Math.sign(v.arc);
  const smiling = closing > 0.96;
  const gap = small ? 3.75 : 3.2;
  const open = Math.max(0.07, (1 - closing) * (1 - 0.93 * Math.max(0, Math.min(1, v.blink))));
  const top = -2.5 + v.lid * 5.5;
  let whites = "";
  let pupils = "";
  let lids = "";
  let smile = "";
  let brows = "";
  for (const side of [-1, 1]) {
    const away = Math.max(0, side * v.fx);
    if (smiling) {
      const x = 12 + side * gap + v.fx - 1.95;
      smile += `M${n(x)} ${n(11.4 + bend * 0.75 + fy)}q1.95 ${n(-3 * bend)} 3.9 0`;
    } else {
      const x = 12 + side * (gap - away * 0.22) + v.fx;
      const y = 11 + fy;
      const sx = v.es * (small ? 1.34 : 1) * (1 - away * 0.085);
      const sy = v.es * (small ? 1.34 : 1) * open;
      const r = small ? 1.4 : 1.25;
      whites += oval(x, y, 2.3 * sx, 2.7 * sy);
      pupils += oval(x + v.px * 0.95 * sx, y + v.py * 1.05 * sy, r * sx, r * sy);
      const edge = n(y + top * sy);
      lids += `M${n(x - 2.7 * sx)} ${n(y - 3.3 * sy)}H${n(x + 2.7 * sx)}V${edge}Q${n(x)} ${n(y + (top - 1.6) * sy)} ${n(x - 2.7 * sx)} ${edge}Z`;
    }
    if (!small) {
      const x = 12 + side * 3.35 + v.fx;
      const y = 6.9 - v.brow * 0.75 - v.worry * 0.1 + fy;
      const inner = y - v.worry * 0.75;
      const outer = y + v.worry * 0.55;
      const middle = (inner + outer) / 2 - 0.75 * (1 - 0.7 * v.worry);
      brows += `M${n(x - side * 1.75)} ${n(inner)}Q${n(x)} ${n(middle)} ${n(x + side * 1.75)} ${n(outer)}`;
    }
  }
  const x = 12 + v.mx + v.fx;
  const y = 16.5 - v.mc * 0.3 + fy;
  const up = n(y + v.mc * 1.35 - v.mo * 0.9);
  const down = n(y + v.mc * 1.35 + v.mo * 2.3);
  const w = v.mw;
  const none = "M0 0";
  return {
    whites: whites || none,
    pupils: pupils || none,
    lids: lids || none,
    smile: smile || none,
    brows: brows || none,
    browsOn: Math.max(0, Math.min(1, v.browOn)),
    mouth: small
      ? none
      : `M${n(x - w)} ${n(y)}C${n(x - w * 0.6)} ${up} ${n(x + w * 0.6)} ${up} ${n(x + w)} ${n(y)}C${n(x + w * 0.9)} ${down} ${n(x - w * 0.9)} ${down} ${n(x - w)} ${n(y)}Z`,
    place: `translate(${n(12 + v.x)} ${n(22 + v.y)}) rotate(${n(v.r)}) scale(${v.sx.toFixed(3)} ${v.sy.toFixed(3)}) translate(-12 -22)`,
  };
}

/* ---- in the browser ------------------------------------------------------ */

type Due = { at: number; tag: "enter" | "loop" | "turn" | "blink"; to: Cue[1] | (() => void) };

const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;
const live = new Map<Element, LiveFace>();
let frame = 0;
let last = 0;
let seen: IntersectionObserver | undefined;

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function tick(now: number) {
  const ms = Math.min(now - last, 40);
  last = now;
  frame = 0;
  let awake = false;
  for (const face of live.values()) {
    if (!face.awake) continue;
    awake = true;
    face.run(ms);
  }
  if (awake) frame = requestAnimationFrame(tick);
}

function wake() {
  if (frame || document.hidden) return;
  last = performance.now();
  frame = requestAnimationFrame(tick);
}

export class LiveFace {
  awake = false;
  private clock = 0;
  private due: Due[] = [];
  private values: Values;
  private target: Values;
  private speed: Partial<Record<Name, number>> = {};
  private pokes: number[] = [];

  constructor(
    readonly root: HTMLElement,
    public face: FaceName,
    private small: boolean,
  ) {
    this.values = poseOf(face);
    this.target = poseOf(face);
    this.idle(Math.random() * 900);
  }

  show(face: FaceName) {
    if (face === this.face) return;
    this.face = face;
    this.root.dataset.face = face;
    this.due = [];
    this.target = poseOf(face);
    if (still()) {
      this.values = poseOf(face);
      this.draw();
      return;
    }
    const { enter } = MOTION[face];
    if (enter) this.play(enter, "enter");
    this.idle(500);
  }

  poke() {
    if (still()) return;
    this.pokes = [...this.pokes.filter((at) => this.clock - at < 1200), this.clock];
    this.due = this.due.filter((cue) => cue.tag === "blink");
    this.play(this.pokes.length > 2 ? TICKLE : POKE, "enter");
  }

  /** Looks towards a point, measured in pixels from the middle of the face. */
  look(x: number, y: number) {
    if (still() || MOTION[this.face].pose.arc) return;
    const far = Math.max(60, Math.hypot(x, y));
    const { px, py, fx, fy } = poseOf(this.face);
    this.play(
      [
        [0, { px: x / far, py: y / far, fx: (1.5 * x) / far, fy: (1.1 * y) / far }],
        [1400, { px, py, fx, fy }],
      ],
      "turn",
    );
  }

  run(ms: number) {
    this.clock += ms;
    while (this.due[0] && this.due[0].at <= this.clock) {
      const { to } = this.due.shift()!;
      if (typeof to === "function") to();
      else if (to === "pose") {
        this.target = poseOf(this.face);
        this.idle(300);
      } else Object.assign(this.target, to);
    }
    const steps = Math.max(1, Math.ceil(ms / 4));
    const dt = ms / steps / 1000;
    let moving = false;
    for (const name of NAMES) {
      const to = this.target[name];
      let value = this.values[name];
      let speed = this.speed[name] ?? 0;
      if (Math.abs(value - to) < 0.002 && Math.abs(speed) < 0.02) {
        this.values[name] = to;
        this.speed[name] = 0;
        continue;
      }
      const { k, c } = SPRING[name];
      for (let i = 0; i < steps; i++) {
        speed += (k * (to - value) - c * speed) * dt;
        value += speed * dt;
      }
      this.values[name] = value;
      this.speed[name] = speed;
      moving = true;
    }
    if (moving) this.draw();
  }

  private play(cues: readonly Cue[], tag: Due["tag"]) {
    this.due = this.due.filter((cue) => cue.tag !== tag);
    this.add(cues.map(([ms, to]) => ({ at: this.clock + ms, tag, to })));
  }

  private add(cues: Due[]) {
    this.due = [...this.due, ...cues].sort((a, b) => a.at - b.at);
  }

  private idle(after: number) {
    const { blink, turns } = MOTION[this.face];
    this.due = this.due.filter((cue) => cue.tag === "enter");
    this.loop(after + Math.random() * 600);
    if (blink) this.blinkLater(after);
    if (turns) this.turnLater(after);
  }

  private loop(after: number) {
    const { loop } = MOTION[this.face];
    if (!loop) return;
    const start = this.clock + after;
    this.add([
      ...loop.cues.map(([ms, to]) => ({ at: start + ms, tag: "loop" as const, to })),
      { at: start + loop.ms, tag: "loop", to: () => this.loop(0) },
    ]);
  }

  private turnLater(after: number) {
    this.add([
      {
        at: this.clock + after + 2400 + Math.random() * 5200,
        tag: "turn",
        to: () => {
          const { turns } = MOTION[this.face];
          if (!turns) return;
          this.play(pick(turns), "turn");
          this.turnLater(2400);
        },
      },
    ]);
  }

  private blinkLater(after: number) {
    const range = MOTION[this.face].blink;
    if (!range) return;
    const at = this.clock + after + range[0] + Math.random() * (range[1] - range[0]);
    this.add([
      { at, tag: "blink", to: { blink: 1 } },
      { at: at + 85, tag: "blink", to: { blink: 0 } },
      { at: at + 86, tag: "blink", to: () => this.blinkLater(0) },
    ]);
  }

  private draw() {
    const next = drawFace(this.values, this.small);
    const body = this.root.querySelector("g")!;
    const [, whites, pupils, lids, smile, brows, mouth] = body.children;
    body.setAttribute("transform", next.place);
    whites!.setAttribute("d", next.whites);
    pupils!.setAttribute("d", next.pupils);
    lids!.setAttribute("d", next.lids);
    smile!.setAttribute("d", next.smile);
    brows!.setAttribute("d", next.brows);
    brows!.setAttribute("opacity", String(next.browsOn));
    mouth!.setAttribute("d", next.mouth);
  }
}

/** The live face on an element Face.astro drew. The first call wakes it up. */
export function faceOf(root: HTMLElement): LiveFace {
  const known = live.get(root);
  if (known) return known;
  const face = new LiveFace(root, root.dataset.face as FaceName, root.dataset.small !== undefined);
  live.set(root, face);
  if (!still()) {
    if (!seen) {
      seen = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
          const entry = live.get(target);
          if (entry) entry.awake = isIntersecting;
        }
        wake();
      });
      document.addEventListener("visibilitychange", wake);
    }
    seen.observe(root);
  }
  return face;
}
