// Draws pie-case.svg: a pie case with a menu above it, loaded by a baker's peel.
//
//   node src/stories/amy/pie-case.build.mjs
//
// Each window is one month of the diary and the menu is the index. A plate goes in
// its window first; only then does the head drop that window's strip onto the menu.
// Everything that moves only translates, so one drawing works at every position and
// Diary.astro moves it with the axis vectors written to data-axes.
import { writeFileSync } from "node:fs";
import * as k from "../../../scripts/anatomy/iso-kit.mjs";
import * as G from "../../../scripts/anatomy/lathe.mjs";

const WIDTH = 720;
const HEIGHT = 520;

const COLS = [-75, -25, 25, 75];
const CASE = { x: -104, y: -24, w: 208, d: 44, r: 3 };
const FRONT = CASE.y + CASE.d;
const KITCHEN = { x: -162, y: -24, w: 47, d: 44, r: 3 };
const HOME = KITCHEN.x + KITCHEN.w / 2;
const FLOOR = 12;
const LINTEL = 50;
const TOP = 62;
const HALF = 22.6;
const BACK = -19;
const BASE = { x: -175, y: -35, w: 316, d: 124, r: 9 };
const BOARD = { x: -104, y: -7, w: 208, d: 5, r: 1 };
const BOARD_Z = 74;
const BOARD_H = 24;
const RAIL_Z = BOARD_Z + BOARD_H;
const STRIP_Z = BOARD_Z + 5;
const STRIP_H = 14;
const PEEL_Y = 47;
const REST_Y = 3; // where a plate stands in its window
const PLATE_Z = FLOOR + 1.4;

const P = k.fitProjection(
  [...k.boxCorners(BASE, -15, 0), ...k.boxCorners({ ...BOARD, y: -12, d: 16 }, RAIL_Z, RAIL_Z + 20)],
  WIDTH,
  HEIGHT,
  { pad: 14, azimuth: 67, elevation: 26 },
);

const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points.map(at), style);
const slab = (plan, z, h, style = {}, bevel = 0.5, steps = 4) => S(k.slabOf(plan, z, h, P, steps, bevel), { tone: "mid", ...style });
const post = (x, y, r, z, h, style = {}, bevel = 0) => S(k.cylinder(x, y, r, z, h, P, 22, bevel), { tone: "mid", ...style });
const face = (points, shade) => `<path class="iso-shade" data-shade="${shade}" d="${k.pathOf(points.map(at), true)}"/>`;
const front = (x0, x1, z0, z1, y = FRONT) => [
  [x0, y, z0],
  [x1, y, z0],
  [x1, y, z1],
  [x0, y, z1],
];
const outline = (points, style) => L(k.pathOf(points.map(at), true), style);
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

// ---- base ---------------------------------------------------------------
function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BASE, -15, 10, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(BASE, 20))) {
    out.push(post(x, y, 7.4, -15, 1.6, { tone: "lo" }), post(x, y, 5.6, -13.4, 3.6));
  }
  out.push(S(k.slabOf(BASE, -10, 10, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(BASE, -6.5, P, 8), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(BASE, 5), 0, P), { tone: "faint" }));
  const screws = k.corners(BASE, 11);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }), D(screws.map(([x, y]) => [x, y, 0])));
  return out.join("");
}

// ---- a cabinet with openings you can see into ---------------------------
function opening(cx, half, id) {
  const [x0, x1] = [cx - half, cx + half];
  const hole = front(x0, x1, FLOOR, LINTEL);
  const clip = `<clipPath id="amy-hole-${id}"><path d="${k.pathOf(hole.map(at), true)}"/></clipPath>`;
  const inside = [
    face(hole, 1),
    face([[x0, BACK, FLOOR], [x1, BACK, FLOOR], [x1, BACK, LINTEL], [x0, BACK, LINTEL]], 1),
    face([[x0, BACK, FLOOR], [x0, FRONT, FLOOR], [x0, FRONT, LINTEL], [x0, BACK, LINTEL]], 0),
    face([[x0, BACK, FLOOR], [x1, BACK, FLOOR], [x1, FRONT, FLOOR], [x0, FRONT, FLOOR]], 3),
    L(k.pathOf([[x0, BACK, LINTEL], [x0, BACK, FLOOR], [x1, BACK, FLOOR]].map(at)), { tone: "lo" }),
    L(k.segment([x0, BACK, FLOOR], [x0, FRONT, FLOOR], P), { tone: "lo" }),
  ].join("");
  return {
    clip,
    // The way in, swept toward the viewer: what a plate halfway through the window may cover.
    sweep: `<clipPath id="amy-way-${id}"><path d="${sweep(hole)}"/></clipPath>`,
    inside: `<g clip-path="url(#amy-hole-${id})">${inside}</g>`,
    frame:
      outline(front(x0 - 2.4, x1 + 2.4, FLOOR - 2.4, LINTEL + 2.4), { tone: "faint" }) +
      outline(hole, { tone: "hi" }) +
      D([[x0 - 1.2, FRONT, LINTEL + 5], [x1 + 1.2, FRONT, LINTEL + 5]], { size: 0.45 }),
  };
}

function sweep(hole) {
  const pts = [...hole, ...hole.map(([x, y, z]) => [x, y + 120, z])].map(at);
  return k.pathOf(G.hullOf(pts), true);
}

const ways = COLS.map((x, i) => opening(x, HALF, i));
const hatch = opening(HOME, 19, "k");

function cabinet() {
  const out = [];
  out.push(slab({ x: CASE.x - 1.5, y: CASE.y, w: CASE.w + 3, d: CASE.d + 1.5, r: 3 }, 0, 4, { tone: "lo" }, 0.4));
  out.push(slab(CASE, 4, TOP - 4, { inner: L(k.sideSeam(CASE, TOP - 5, P, 4), { tone: "faint" }) }));
  // Vents and a door on the end that faces us.
  const side = CASE.x + CASE.w;
  const plate = [[side, -16, 14], [side, 12, 14], [side, 12, 48], [side, -16, 48]];
  out.push(outline(plate, { tone: "faint" }));
  for (const z of [20, 25, 30, 35, 40]) out.push(L(k.segment([side, -10, z], [side, 6, z], P), { tone: "lo", free: true }));
  out.push(D([[side, -13, 17], [side, 9, 17], [side, -13, 45], [side, 9, 45]], { size: 0.4 }));
  return out.join("");
}

function kitchen() {
  const out = [];
  out.push(slab({ x: KITCHEN.x - 1.5, y: KITCHEN.y, w: KITCHEN.w + 3, d: KITCHEN.d + 1.5, r: 3 }, 0, 4, { tone: "lo" }, 0.4));
  out.push(slab(KITCHEN, 4, 66, {}));
  out.push(hatch.inside, hatch.frame);
  // Two knobs over the hatch, an oven's worth.
  for (const x of [HOME - 9, HOME + 9]) {
    const F = G.frameAlong([x, FRONT, 61], [0, 1, 0]);
    out.push(S(G.disc(0, 2.6, 3, F, P), { tone: "mid" }));
  }
  // The stack.
  out.push(post(HOME, -6, 8, 70, 2.4), post(HOME, -6, 5.6, 72.4, 26, { crease: "none" }));
  out.push(L([80, 90].map((z) => k.sideArc(HOME, -6, 5.6, z, P, 18)).join(""), { tone: "faint" }));
  out.push(post(HOME, -6, 8.4, 98.4, 3, {}, 0.5), post(HOME, -6, 3, 101.4, 3));
  return out.join("");
}

function windows() {
  return COLS.map(
    (x, i) =>
      `${ways[i].inside}<g clip-path="url(#amy-hole-${i})"><g class="row row-${i}"><use href="#amy-food-${i}" transform="${k.translateAlong(P, [x, REST_Y, 0])}"/></g></g>${ways[i].frame}`,
  ).join("");
}

const lamp = S(G.solidOf([[0, 3], [2.4, 2.9, 1], [4, 2.1, 1], [5, 0.6, 1]], G.frameAlong([0, 14, TOP + 5.7], [0, 0, 1]), P, { steps: 24, smooth: { rows: 2 } }), { tone: "hi" });

function cornice() {
  const plan = { x: CASE.x - 3, y: CASE.y - 2, w: CASE.w + 6, d: CASE.d + 5, r: 3 };
  const out = [slab(plan, TOP, 4.5, {}, 0.8)];
  // One lamp per window: the check at start-up.
  COLS.forEach((x, i) => {
    out.push(post(x, 14, 4.2, TOP + 4.5, 1.2, { tone: "lo" }));
    out.push(`<g class="lamp lamp-${i}"><use href="#amy-lamp" transform="${k.translateAlong(P, [x, 0, 0])}"/></g>`);
  });
  return out.join("");
}

function menu() {
  const out = [];
  for (const x of [-88, 0, 88]) {
    out.push(post(x, -4.5, 4.4, TOP + 4.5, 1.6, { tone: "lo" }), post(x, -4.5, 2.2, TOP + 6.1, BOARD_Z - TOP - 6.1, { crease: "none" }));
  }
  out.push(slab(BOARD, BOARD_Z, BOARD_H));
  const y = BOARD.y + BOARD.d;
  out.push(outline(front(BOARD.x + 2.5, BOARD.x + BOARD.w - 2.5, BOARD_Z + 2.2, RAIL_Z - 2.2, y), { tone: "faint" }));
  COLS.forEach((x) => {
    out.push(outline(front(x - 19, x + 19, STRIP_Z, STRIP_Z + STRIP_H, y), { tone: "lo" }));
  });
  out.push(D([-101, 101].flatMap((x) => [[x, y, BOARD_Z + 4.6], [x, y, RAIL_Z - 4.6]]), { size: 0.45 }));
  // The rail the head runs on.
  out.push(slab({ x: BOARD.x - 4, y: -7.4, w: BOARD.w + 8, d: 5.8, r: 1.4 }, RAIL_Z, 2.4, {}, 0.3));
  out.push(D([-100, -50, 0, 50, 100].map((x) => [x, -4.5, RAIL_Z + 2.4]), { size: 0.4 }));
  return out.join("");
}

// A strip hangs at rest in its slot; it comes from inside the head.
function strip() {
  const y = BOARD.y + BOARD.d;
  const plan = { x: -18.4, y, w: 36.8, d: 1.8, r: 0.6 };
  const f = y + 1.8;
  return (
    S(k.slabOf(plan, STRIP_Z + 0.5, STRIP_H - 1, P, 2), { lit: true }) +
    L(k.segment([-14, f, STRIP_Z + 9.4], [6, f, STRIP_Z + 9.4], P), { tone: "lit", free: true }) +
    L(k.segment([-14, f, STRIP_Z + 5], [-3, f, STRIP_Z + 5], P), { tone: "mid", free: true }) +
    L(k.segment([9, f, STRIP_Z + 5], [14, f, STRIP_Z + 5], P), { tone: "mid", free: true })
  );
}

function head() {
  const out = [];
  out.push(slab({ x: -22, y: -11, w: 44, d: 13.6, r: 2.4 }, RAIL_Z + 1.4, 17, {}, 0.8));
  out.push(L(k.pathOf(front(-18, 18, RAIL_Z + 4, RAIL_Z + 7.4, 2.6).map(at), true), { tone: "lo" }));
  out.push(D([[-18, 2.6, RAIL_Z + 14.6], [18, 2.6, RAIL_Z + 14.6]], { size: 0.45 }));
  out.push(post(-10, -4.2, 5.4, RAIL_Z + 18.4, 3), L(k.knurl(-10, -4.2, 5.4, RAIL_Z + 18.4, RAIL_Z + 21.4, 30, P), { tone: "lo" }));
  out.push(L(k.lineOnTop([-10, -4.2], [-10, 0.4], RAIL_Z + 21.4, P), { tone: "hi" }));
  out.push(D([[10, -8, RAIL_Z + 18.4], [18, -8, RAIL_Z + 18.4], [10, -1, RAIL_Z + 18.4], [18, -1, RAIL_Z + 18.4]], { size: 0.45 }));
  return out.join("");
}

// ---- rails, carriage and peel -------------------------------------------
function rails() {
  const out = [];
  for (const y of [36, 58]) {
    out.push(slab({ x: -165, y, w: 267, d: 4.4, r: 1 }, 0, 3, {}, 0.3));
    out.push(D([-159, -92, -26, 38, 96].map((x) => [x, y + 2.2, 3]), { size: 0.4 }));
  }
  const strip = { x: -159, y: 45.8, w: 259, d: 6.4, r: 1 };
  out.push(slab(strip, 0, 0.6, { tone: "lo", crease: "none" }, 0));
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 5, 5, strip.y + 0.8, 0.6, [2, 3.8], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  for (const x of [-169, 102]) {
    out.push(slab({ x, y: 33, w: 4, d: 33, r: 1.2 }, 0, 7, {}, 0.4), D([[x + 2, 38, 7], [x + 2, 61, 7]], { size: 0.45 }));
  }
  return out.join("");
}

function carriage() {
  const out = [];
  out.push(`<path class="iso-halo" d="${k.haloOf({ x: -17, y: 33, w: 34, d: 33, r: 3 }, 3, 0.1, P)}" style="filter:blur(4px)"/>`);
  out.push(slab({ x: -18, y: 32, w: 36, d: 34, r: 3 }, 3, 4.4, {}, 0.6, 5));
  out.push(D([[-14, 36, 7.4], [14, 36, 7.4], [-14, 62, 7.4], [14, 62, 7.4]], { size: 0.45 }));
  for (const y of [36, 57]) out.push(slab({ x: -7, y, w: 14, d: 6, r: 1.4 }, 7.4, FLOOR - 7.4, {}, 0.4));
  return out.join("");
}

function peel() {
  const ring = [...k.circleRing(0, PEEL_Y, 12.5, 40)];
  const out = [S(k.extrude(ring, FLOOR, 1.4, P, { bevel: 0.4 }), { tone: "mid" })];
  out.push(slab({ x: -2.2, y: PEEL_Y + 11, w: 4.4, d: 24, r: 1.6 }, FLOOR, 1.6, {}, 0.3));
  const F = G.frameAlong([0, PEEL_Y + 34, FLOOR + 0.8], [0, 1, 0]);
  out.push(S(G.solidOf([[0, 2.6], [8, 3.2]], F, P), { tone: "mid" }));
  return out.join("");
}

// ---- what's on the plates (all centred on x 0, y 0) ----------------------
const upright = (z) => G.frameAlong([0, 0, z], [0, 0, 1]);
const turned = (profile, z, style = {}) => S(G.solidOf(profile, upright(z), P, { steps: 36, smooth: { rows: 3 } }), { tone: "mid", ...style });

function plate() {
  return (
    turned([[0, 10], [0.6, 10.5], [2, 16.6]], PLATE_Z, { tone: "hi" }) +
    L(k.ring(0, 0, 15, PLATE_Z + 2, P, 44) + k.ring(0, 0, 11, PLATE_Z + 2, P, 40), { tone: "faint" })
  );
}

const Z = PLATE_Z + 2;
// Poured to face the viewer: the point is toward +y.
const heart = (size) =>
  Array.from({ length: 28 }, (_, i) => {
    const t = (i / 28) * Math.PI * 2;
    return [(size * Math.sin(t) ** 3), (-size * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))) / 16];
  });
const FOODS = [
  // A latte.
  () => {
    const cup = [[0, 5], [0.8, 5.2], [4, 8, 1], [9, 9.4, 1], [12, 9.6]];
    const handle = [];
    for (let i = 0; i <= 14; i++) {
      const a = -Math.PI / 2 + (Math.PI * i) / 14;
      handle.push([8 + 6 * Math.cos(a), 0, Z + 7 + 4 * Math.sin(a)]);
    }
    const d = k.pathOf(handle.map(at));
    return (
      `<path class="iso-line" data-tone="hi" d="${d}" style="stroke-width:4.4"/><path d="${d}" style="fill:none;stroke:var(--anatomy-shade-3);stroke-width:3"/>` +
      turned(cup, Z, { tone: "hi" }) +
      L(k.ring(0, 0, 8.6, Z + 12, P, 40), { tone: "lo" }) +
      `<path class="iso-shade" data-shade="0" d="${k.onTop(k.circleRing(0, 0, 7.9, 40), Z + 11.6, P, true)}"/>` +
      L(k.onTop(heart(5), Z + 11.7, P, true), { tone: "hi" })
    );
  },
  // A stack of pancakes with butter.
  () =>
    [0, 1, 2, 3]
      .map((n) => S(k.cylinder(n % 2 ? 0.7 : -0.5, n % 2 ? -0.5 : 0.4, 11.4 - n * 0.35, Z + n * 3.1, 2.8, P, 32, 0.4), { tone: "hi", crease: "lo" }))
      .join("") + slab({ x: -3.2, y: -3, w: 6.4, d: 6, r: 0.8 }, Z + 12.2, 2.4, { tone: "hi" }, 0.3),
  // A burger.
  () => {
    const seeds = [[-3, 2], [3, 3], [0, -3], [5, -1], [-5, -2], [1, 5.6]].map(([x, y]) => [x, y, Z + 9.4 + 6.4 * Math.sqrt(Math.max(0, 1 - (x * x + y * y) / 118))]);
    return (
      turned([[0, 9.8], [0.8, 10.6, 1], [3, 10.8]], Z, { tone: "hi" }) +
      S(k.extrude(k.circleRing(0, 0, 12, 40).map(([x, y], i) => [x * (i % 2 ? 0.93 : 1.02), y * (i % 2 ? 0.93 : 1.02)]), Z + 3, 1, P, { convex: false }), { tone: "lo", crease: "none" }) +
      turned([[0, 11], [0.6, 11.5], [3, 11.5], [3.4, 11]], Z + 4, { tone: "hi" }) +
      S(k.slabOf({ x: -9.4, y: -9.4, w: 18.8, d: 18.8, r: 0.6 }, Z + 7.4, 0.9, P, 2), { tone: "lo" }) +
      turned([[0, 11], [1.4, 11, 1], [4.4, 9.2, 1], [6.8, 5.4, 1], [7.8, 0.4, 1]], Z + 8.3, { tone: "hi" }) +
      D(seeds, { size: 0.7, tone: "mid" })
    );
  },
  // A pie, one slice gone.
  () => {
    const R = 12.4;
    const from = 0.62;
    const to = 1.36;
    const ring = [[0, 0]];
    for (let i = 0; i <= 44; i++) {
      const a = to + ((Math.PI * 2 - (to - from)) * i) / 44;
      ring.push([R * Math.cos(a), R * Math.sin(a)]);
    }
    const crimp = [];
    for (let i = 0; i < 40; i++) {
      const a = to + ((Math.PI * 2 - (to - from)) * i) / 39;
      crimp.push([(R - 1.8) * Math.cos(a), (R - 1.8) * Math.sin(a), Z + 7.2]);
    }
    const cuts = [0, 1, 2, 3, 4, 5].map((i) => to + 0.74 * (i + 1)).map((a) => k.lineOnTop([0, 0], [(R - 2.6) * Math.cos(a), (R - 2.6) * Math.sin(a)], Z + 7.2, P));
    return S(k.extrude(ring, Z, 7.2, P, { convex: false }), { tone: "hi", crease: "mid" }) + D(crimp, { size: 0.55 }) + L(cuts.join(""), { tone: "lo", free: true });
  },
];
const foods = FOODS.map((draw, i) => `<g id="amy-food-${i}">${plate()}${draw()}</g>`).join("");

// ---- the plug ------------------------------------------------------------
const SOCKET = { x: 112, y: 18, w: 18, d: 12, r: 2 };
function socket() {
  const f = SOCKET.y + SOCKET.d;
  return (
    slab(SOCKET, 0, 17, {}, 0.6) +
    outline(front(SOCKET.x + 3, SOCKET.x + SOCKET.w - 3, 4, 14, f), { tone: "lo" }) +
    L(k.segment([118.4, f, 7.4], [118.4, f, 11], P) + k.segment([123.6, f, 7.4], [123.6, f, 11], P), { tone: "hi" }) +
    D([[SOCKET.x + 9, f, 15.4]], { size: 0.45 })
  );
}
function plug() {
  const f = SOCKET.y + SOCKET.d;
  const pins = [118.4, 123.6].map((x) => slab({ x: x - 0.7, y: f - 6, w: 1.4, d: 7, r: 0.4 }, 8.2, 2, { tone: "mid", crease: "none" }, 0)).join("");
  return (
    `<clipPath id="amy-pins"><path data-hold d="${sweep(front(112, 130, 0, 17, f))}"/></clipPath><g clip-path="url(#amy-pins)">${pins}</g>` +
    slab({ x: 115, y: f + 0.4, w: 12, d: 10, r: 2.6 }, 4.6, 9, { tone: "hi" }, 0.5) +
    slab({ x: 118.4, y: f + 10.4, w: 5.2, d: 5, r: 1.4 }, 6.6, 5, { tone: "mid" }, 0.3)
  );
}

const zero = k.axisVector(P, [0, 0, 0]);
const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => k.axisVector(P, v).map((n) => Math.round(n * 1e4) / 1e4));
if (zero[0] || zero[1]) throw new Error("the projection isn't linear");
const T = (dx, dy, dz) => k.translateAlong(P, [dx, dy, dz]);
const LIFT = RAIL_Z + 3 - STRIP_Z; // how far up a strip starts, inside the head

const body = [
  `<defs>${foods}<g id="amy-lamp">${lamp}</g><g id="amy-strip">${strip()}</g>${ways.map((w) => w.clip + w.sweep).join("")}${hatch.clip}${hatch.sweep}</defs>`,
  base(),
  kitchen(),
  cabinet(),
  windows(),
  cornice(),
  menu(),
  // At rest three months are saved: that's the picture without motion or script.
  COLS.map((x, i) => `<g class="strip strip-${i}" transform="${T(x, 0, 0)}"><use href="#amy-strip"/></g>`).join(""),
  `<g class="head" transform="${T(COLS[2], 0, 0)}">${head()}</g>`,
  socket(),
  `<path class="cord cord-out"/><path class="cord cord-in"/><g class="plug">${plug()}</g>`,
  rails(),
  `<g class="carriage" transform="${T(HOME, 0, 0)}">${carriage()}</g>`,
  `<g class="way"><g class="peel" transform="${T(HOME, 0, 0)}">${peel()}${COLS.map((_, i) => `<g class="load load-${i}"><use href="#amy-food-${i}" transform="${T(0, PEEL_Y, 0)}"/></g>`).join("")}</g></g>`,
];

const model = { axes, origin: at([0, 0, 0]).map((n) => Math.round(n * 100) / 100), cols: COLS, home: HOME, reach: PEEL_Y - REST_Y, lift: LIFT, cord: { from: [121, SOCKET.y + SOCKET.d + 15, 9], to: [104, 8, 8] } };
// The kit writes absolute points to a tenth. Counting in tenths, relative moves say the
// same thing in half the bytes, with no rounding to drift.
const digits = (n) => (n / 10).toString().replace(/^(-?)0\./, "$1.");
const pair = (x, y) => digits(x) + (y < 0 ? "" : " ") + digits(y);
const tighten = (d) => {
  let [x, y, x0, y0, out, last] = [0, 0, 0, 0, "", ""];
  for (const [, op, a, b] of d.matchAll(/([MLZ])(?:(-?[\d.]+) (-?[\d.]+))?/g)) {
    if (op === "Z") {
      out += "z";
      [x, y, last] = [x0, y0, "z"];
      continue;
    }
    const [nx, ny] = [Math.round(a * 10), Math.round(b * 10)];
    const [dx, dy] = [nx - x, ny - y];
    if (op === "M") {
      out += `M${pair(nx, ny)}`;
      [x0, y0] = [nx, ny];
    } else if (dx || dy) out += (last === "l" ? (dx < 0 ? "" : " ") : "l") + pair(dx, dy);
    else continue;
    [x, y, last] = [nx, ny, op === "M" ? "M" : "l"];
  }
  return out;
};

const svg = k
  .figureSvg({
    width: WIDTH,
    height: HEIGHT,
    label:
      "A pie case with four windows, a small kitchen beside it and a menu board on top. A baker's peel on rails carries a plate from the kitchen into a window. When the plate is in, a head on the menu's rail drops a strip for that window onto the board. A plug sits in a socket at the end.",
    body,
  })
  .replace("<svg ", `<svg data-model='${JSON.stringify(model)}' `)
  .replace(/ d="([^"]+)"/g, (_, d) => ` d="${tighten(d)}"`)
  .replace(/ xmlns="[^"]+"/, "");
writeFileSync(new URL("./pie-case.svg", import.meta.url), svg);
console.log(`pie-case.svg ${(svg.length / 1024).toFixed(0)} KB, ${(svg.match(/iso-solid/g) ?? []).length} solids`);
