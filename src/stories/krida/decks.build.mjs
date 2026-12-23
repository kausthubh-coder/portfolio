// Draws decks.svg: three film decks on one line shaft, for the watch party.
//
// The flywheel at the end is the room's clock. Each deck hangs a loop of film
// between its reels, and the length of that loop is what the deck has loaded. A
// deck that runs dry pulls its loop tight, its rocker tips, and the rail along
// the top drops the brake on the flywheel, so every deck stops with it.
//
//   node src/stories/krida/decks.build.mjs
import { writeFileSync } from "node:fs";
import * as k from "../../../scripts/anatomy/iso-kit.mjs";
import * as G from "../../../scripts/anatomy/lathe.mjs";

const WIDTH = 760;
const HEIGHT = 470;
const BASE = { x: -218, y: -50, w: 452, d: 92, r: 9 };
const DECKS = [-118, 0, 118];
const SHAFT_Y = -16;
const SHAFT_Z = 88;
const RAIL_Y = -12;
const RAIL_Z = 158;
const WHEEL = { x: 186, r: 45 };
const FACE = 3; // the front of every panel

const P = k.fitProjection([...k.boxCorners(BASE, -18, 0), ...k.boxCorners({ ...BASE, y: -20, d: 10 }, 0, 172)], WIDTH, HEIGHT, { pad: 8, azimuth: 62 });
const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const n = (value) => Math.round(value * 100) / 100;
const box = (x, y, z, w, d, h, style = {}, r = 1.5, bevel = 0) => S(k.slabOf({ x, y, w, d, r }, z, h, P, 2, bevel), { tone: "mid", ...style });
const front = (x, z, y = FACE) => G.frameOf([x, y, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
const along = (x) => G.frameOf([x, SHAFT_Y, SHAFT_Z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
const disc = (F, s0, s1, r, style = {}) => S(G.disc(s0, s1, r, F, P, { steps: r < 6 ? 18 : r < 12 ? 24 : r < 30 ? 36 : 56 }), { tone: "mid", ...style });
const panelPoly = (points, y = FACE) => k.pathOf(points.map(([x, z]) => at([x, y, z])), true);

/* The three decks are the same machine, so 2 and 3 reuse the first one's still parts. */
const STEP = DECKS[1] - DECKS[0];
const same = (name, i, draw) => (i ? `<use href="#decks-${name}" transform="${k.translateAlong(P, [STEP * i, 0, 0])}"/>` : `<g id="decks-${name}">${draw()}</g>`);

/* A flat face that turns: `inner` is drawn in its own plane, so a plain SVG
   rotate on .spin turns it in the drawing's perspective. */
const face = (origin, across, name, inner) => {
  const [ox, oy] = at(origin);
  const [ux, uy] = at(origin.map((v, i) => v + across[i]));
  const [vx, vy] = at([origin[0], origin[1], origin[2] + 1]);
  return `<g transform="matrix(${[ux - ox, uy - oy, vx - ox, vy - oy, ox, oy].map((v) => Math.round(v * 1e4) / 1e4).join(" ")})"><g class="spin ${name}">${inner}</g></g>`;
};
const dot = (x, y, r, cls) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" class="${cls}"/>`;
const around = (count, r, make, phase = 0) =>
  Array.from({ length: count }, (_, i) => make(Math.cos((i / count) * Math.PI * 2 + phase) * r, Math.sin((i / count) * Math.PI * 2 + phase) * r, i)).join("");

function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BASE, -18, 14, P)}"/>`];
  const feet = [...k.corners(BASE, 16), [0, BASE.y + BASE.d - 16], [0, BASE.y + 16]].sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));
  for (const [x, y] of feet) out.push(S(k.cylinder(x, y, 8, -18, 7, P, 24), { tone: "lo" }));
  out.push(S(k.slabOf(BASE, -12, 12, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(BASE, -8, P), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(BASE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(BASE, 11);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.4, 0, P, 16)).join(""), { tone: "lo" }), D(k.pointsAt(screws.map((p) => [...p, 0]), P), { size: 0.6 }));
  const strip = { x: -196, y: BASE.y + BASE.d - 16, w: 372, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.8, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 6, strip.x + strip.w - 6, 6, 5, strip.y + 1, 0.8, [2, 4], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  return out.join("");
}

function motor() {
  const F = along(-206);
  const out = [box(-206, SHAFT_Y - 16, 0, 34, 32, 10, {}, 2, 0.6), box(-201, SHAFT_Y - 10, 10, 24, 20, SHAFT_Z - 32, { tone: "lo" }, 2)];
  out.push(L([26, 42].map((z) => k.sideSeam({ x: -201, y: SHAFT_Y - 10, w: 24, d: 20, r: 2 }, z, P, 4)).join(""), { tone: "faint" }));
  out.push(disc(F, -4, 0, 15), disc(F, 0, 28, 22));
  out.push(L([3, 6, 9, 12, 15, 18, 21, 24].map((s) => G.arcOf(F, s, 22, P)).join(""), { tone: "lo" }));
  out.push(disc(F, 28, 31, 17), D(G.dotsOf(F, 31, 13, 8, P, { all: true }), { size: 0.55 }), disc(F, 31, 38, 6));
  return out.join("");
}

const shaft = (from, to, collar) => {
  const F = along(from);
  const w = to - from;
  let out = S(G.disc(0, w, 3.4, F, P), { tone: "mid", crease: "none" });
  if (collar) {
    const c = w / 2;
    out += disc(F, c - 7, c - 1, 8.5) + D(G.dotsOf(F, c - 1, 6, 6, P, { all: true }), { size: 0.45 }) + disc(F, c, c + 6, 8.5) + D(G.dotsOf(F, c + 6, 6, 6, P, { all: true }), { size: 0.45 });
  }
  return out;
};

const ribbon = (points, y0 = FACE + 4, y1 = FACE + 9) => {
  const quads = [];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    quads.push(k.pathOf([at([a[0], y0, a[1]]), at([a[0], y1, a[1]]), at([b[0], y1, b[1]]), at([b[0], y0, b[1]])], true));
  }
  return quads.map((d) => `<path class="decks-tape" d="${d}"/>`).join("");
};
const arcPoints = (x, z, r, from, to, steps = 10) => Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps).map((a) => [x + Math.cos(a) * r, z + Math.sin(a) * r]);

function reel(cx, z, deck, which, part) {
  const F = front(cx, z);
  const pack = which === "take" ? 14.5 : 17;
  const out = [disc(F, 0, 3, 7), disc(F, 3, 4, 21, { tone: "lo" }), disc(F, 4, 9, pack, { tone: "mid" })];
  out.push(L([5.2, 6.4, 7.6].map((s) => G.arcOf(F, s, pack, P)).join(""), { tone: "faint" }));
  out.push(disc(F, 9, 10.4, 21));
  out.push(L(G.circleOf(F, 10.4, 19, P), { tone: "faint" }));
  if (part === "still") return out.join("");
  out.length = 0;
  out.push(
    face([cx, FACE + 10.4, z], [1, 0, 0], `reel reel-${deck}`, around(3, 11.4, (x, y) => dot(x, y, 5.3, "decks-hole")) + around(6, 17, (x, y) => dot(x, y, 0.55, "decks-rivet"), Math.PI / 6) + dot(17, 0, 1.3, "decks-mark")),
  );
  if (part === "face") return out.join("");
  return disc(F, 10.4, 13, 4.4) + disc(F, 13, 15, 2.2) + D(G.dotsOf(F, 13, 3.3, 3, P, { all: true }), { size: 0.4 });
}

function body(cx) {
  const out = [];
  const foot = { x: cx - 46, y: -28, w: 92, d: 50, r: 3 };
  out.push(S(k.slabOf(foot, 0, 24, P, 5, 0.9), { tone: "mid", inner: L(k.sideSeam(foot, 5, P, 5) + k.sideSeam(foot, 19, P, 5), { tone: "faint" }) }));
  const bolts = k.corners(foot, 5);
  out.push(D(k.pointsAt(bolts.map((p) => [...p, 24]), P), { size: 0.55 }));
  // A label plate and two knobs on the plinth's front.
  const y = foot.y + foot.d;
  out.push(L(panelPoly([[cx - 38, 8], [cx - 8, 8], [cx - 8, 16], [cx - 38, 16]], y), { tone: "lo" }));
  out.push(D([at([cx - 36, y, 12]), at([cx - 10, y, 12])], { size: 0.4 }));
  out.push(L([10.4, 12, 13.6].map((z) => k.segment([cx - 33, y, z], [cx - 13, y, z], P)).join(""), { tone: "faint", free: true }));
  for (const x of [cx + 12, cx + 30]) {
    const F = front(x, 12, y);
    out.push(disc(F, 0, 1, 5.4, { tone: "lo" }), disc(F, 1, 5, 4), L(G.ribsOf(F, 1, 5, 4, 20, P), { tone: "lo" }), L(k.segment([x, y + 5, 12], [x, y + 5, 16], P), { tone: "hi" }));
  }
  // The panel, its bracket and its face.
  out.push(box(cx - 8, -24, 24, 16, 20, 40, { tone: "lo" }, 1.5));
  out.push(S(k.slabOf({ x: cx - 44, y: -4, w: 88, d: 7, r: 1.2 }, 24, 126, P, 3, 0.8), { tone: "mid" }));
  out.push(L(panelPoly([[cx - 41.5, 27], [cx + 41.5, 27], [cx + 41.5, 147], [cx - 41.5, 147]]), { tone: "faint" }));
  out.push(D([[cx - 38, 30.5], [cx + 38, 30.5], [cx - 38, 143.5], [cx + 38, 143.5]].map(([x, z]) => at([x, FACE, z])), { size: 0.55 }));
  // The slot the loop's weight runs in, with a scale beside it.
  const lx = cx - 31;
  out.push(L(panelPoly([[lx - 1.5, 33], [lx + 1.5, 33], [lx + 1.5, 96], [lx - 1.5, 96]]), { tone: "lo" }));
  // Rollers and the gate.
  const roller = (x, z, r = 4) => disc(front(x, z), 0, 10.4, r) + disc(front(x, z), 10.4, 11.4, r + 1.2) + D([at([x, FACE + 11.4, z])], { size: 0.5 });
  out.push(ribbon([[cx - 23, 88], ...arcPoints(cx - 19, 90, 4, Math.PI, 0), [cx - 15, 76]]));
  out.push(ribbon([[cx - 15, 48], ...arcPoints(cx - 11, 38, 4, Math.PI, Math.PI * 1.5, 6), ...arcPoints(cx + 35, 38, 4, -Math.PI / 2, 0, 6), [cx + 39, 122]].slice(0)));
  out.push(roller(cx - 19, 90, 3.6), roller(cx - 11, 38, 3.6), roller(cx + 35, 38, 3.6));
  out.push(box(cx - 21, FACE, 48, 27, 12, 28, {}, 1.2, 0.5));
  const gate = front(cx - 7, 62, FACE + 12);
  out.push(disc(gate, 0, 2, 9.5, { tone: "lo" }), disc(gate, 2, 9, 7.6), L(G.arcOf(gate, 5, 7.6, P), { tone: "faint" }), disc(gate, 9, 11, 8.4), L(G.circleOf(gate, 11, 5.6, P) + G.circleOf(gate, 11, 3, P), { tone: "lo" }));
  // A gauge that never lies: it reads the same loop.
  const dial = front(cx + 20, 68);
  out.push(disc(dial, 0, 3, 12), L(G.circleOf(dial, 3, 10, P), { tone: "faint" }), L(G.spokesOf(dial, 3, 7.6, 10, 12, P), { tone: "lo" }));
  return out.join("");
}

function deck(cx, i) {
  const out = [same("body", i, () => body(cx))];
  const lx = cx - 31;
  // A gauge that reads the same loop.
  out.push(face([cx + 20, FACE + 3, 68], [1, 0, 0], `needle needle-${i}`, `<path class="decks-needle-line" d="M0 -2.4V8"/><circle r="1.3" class="decks-mark"/>`));
  // Rod from the weight up to the rocker, behind the reel.
  out.push(`<g class="lift lift-${i}">${box(lx - 1, FACE, 94, 2, 2, 60, { crease: "none" }, 0.6)}</g>`);
  // The loop itself: two lengths of film whose bottom end follows the weight.
  const quad = (x, top) => {
    const [a, b, c, d] = [at([x, FACE + 4, top]), at([x, FACE + 9, top]), at([x, FACE + 9, 40]), at([x, FACE + 4, 40])];
    return `<path class="decks-tape loop loop-${i}" data-q="${[a, b, c, d].flat().map(n).join(" ")}" d="${k.pathOf([a, b, c, d], true)}"/>`;
  };
  out.push(quad(cx - 23, 90), quad(cx - 39, 122));
  const weight = front(lx, 40);
  const load = () =>
    `${box(lx - 5, FACE + 1, 22, 10, 8, 14, {}, 1, 0.4)}${disc(weight, 0, 10.4, 7.6)}${disc(weight, 10.4, 11.6, 9)}${L(G.circleOf(weight, 11.6, 5, P), { tone: "lo" })}${D([at([lx, FACE + 11.6, 40])], { size: 0.7 })}`;
  out.push(`<g class="weight weight-${i}">${same("load", i, load)}</g>`);
  for (const [name, x] of [["supply", cx - 22], ["take", cx + 22]]) {
    for (const part of ["still", "face", "hub"]) out.push(part === "face" ? reel(x, 122, i, name, part) : same(`${name}-${part}`, i, () => reel(x, 122, i, name, part)));
  }
  return out.join("");
}

/* The rocker on top of each deck: the rod pushes one end up, the other pulls the rail down. */
function rocker(cx, i) {
  const pivot = [cx - 10, FACE, 157];
  const out = [box(cx - 14, -4, 150, 8, 7, 5, {}, 1)];
  out.push(
    face([pivot[0], pivot[1] + 1, pivot[2]], [1, 0, 0], `rock rock-${i}`, `<path class="decks-arm" d="M-22 -1.6H22Q24 -1.6 24 0T22 1.6H-22Q-24 1.6 -24 0T-22 -1.6Z"/>${dot(-21, 0, 0.8, "decks-rivet")}${dot(21, 0, 0.8, "decks-rivet")}`),
  );
  out.push(disc(front(pivot[0], pivot[2]), 1, 3, 2.6), D([at([pivot[0], FACE + 3, pivot[2]])], { size: 0.5 }));
  return out.join("");
}

/* Pins the rail slides down on, standing behind the panels. */
const guides = (cx) => {
  const [x, y] = [cx + 34, RAIL_Y - 8];
  return S(k.cylinder(x, y, 2, 24, 148, P, 14), { tone: "mid", crease: "none" }) + S(k.cylinder(x, y, 3.6, 172, 3, P, 18), { tone: "mid" });
};

function rail() {
  const from = -164;
  const to = WHEEL.x + 10;
  const out = [];
  for (const x of DECKS) out.push(box(x + 30, RAIL_Y - 11, RAIL_Z + 1, 8, 9, 3, {}, 1));
  out.push(S(k.slabOf({ x: from, y: RAIL_Y - 3, w: to - from, d: 6, r: 1 }, RAIL_Z, 5, P, 3, 0.5), { tone: "mid" }));
  out.push(D(DECKS.flatMap((x) => [at([x + 11, RAIL_Y, RAIL_Z + 5]), at([x + 34, RAIL_Y, RAIL_Z + 5])]), { size: 0.5 }));
  for (const x of DECKS) out.push(box(x + 9, RAIL_Y + 3, RAIL_Z + 1, 4, 14, 2.4, { crease: "none" }, 0.8));
  return out.join("");
}

function brake() {
  const x = WHEEL.x + 1;
  const top = SHAFT_Z + WHEEL.r;
  const out = [];
  // A shoe with the wheel's own curve.
  const F = along(x);
  const ringPart = (r0, r1) => {
    const a = Array.from({ length: 13 }, (_, i) => Math.PI * (0.38 + (0.24 * i) / 12));
    const point = (s, r, t) => at(G.pointOf(F, s, r, t));
    const faceD = k.pathOf([...a.map((t) => point(10, r1, t)), ...a.toReversed().map((t) => point(10, r0, t))], true);
    const topD = k.pathOf([...a.map((t) => point(10, r1, t)), ...a.toReversed().map((t) => point(0, r1, t))], true);
    return `<path class="decks-shoe-top" d="${topD}"/><path class="decks-shoe" d="${faceD}"/>`;
  };
  out.push(box(x + 2, RAIL_Y - 3, top + 14, 6, 6, RAIL_Z - top - 14, { crease: "none" }, 1));
  out.push(ringPart(WHEEL.r + 6.5, WHEEL.r + 10), ringPart(WHEEL.r + 10, WHEEL.r + 15));
  return out.join("");
}

function wheel() {
  const F = along(WHEEL.x);
  const out = [];
  out.push(box(WHEEL.x - 22, SHAFT_Y - 14, 0, 16, 28, 8, {}, 1.5, 0.5), box(WHEEL.x - 19, SHAFT_Y - 8, 8, 10, 16, SHAFT_Z - 16, { tone: "lo" }, 1.5));
  out.push(disc(along(WHEEL.x - 21), 0, 14, 11), D(G.dotsOf(along(WHEEL.x - 21), 14, 8.4, 6, P, { all: true }), { size: 0.5 }), disc(F, -7, 0, 5));
  out.push(S(G.disc(0, 11, WHEEL.r, F, P, { steps: 60 }), { tone: "hi", lit: true, inner: L(G.arcOf(F, 3, WHEEL.r, P) + G.arcOf(F, 8, WHEEL.r, P), { tone: "lo" }) }));
  out.push(L(G.circleOf(F, 11, WHEEL.r - 8, P), { tone: "mid" }));
  out.push(
    face(
      [WHEEL.x + 11, SHAFT_Y, SHAFT_Z],
      [0, 1, 0],
      "wheel-face",
      around(60, WHEEL.r - 4, (x, y, i) => (i % 5 ? dot(x, y, 0.55, "decks-rivet") : dot(x, y, 1.05, "decks-mark"))) + around(5, 23, (x, y) => dot(x, y, 9.4, "decks-hole"), Math.PI / 5) + `<path class="decks-pointer" d="M-1.7 12L0 36L1.7 12Z"/>`,
    ),
  );
  out.push(disc(F, 11, 16, 11), D(G.dotsOf(F, 16, 8, 6, P, { all: true }), { size: 0.6 }), disc(F, 16, 23, 4.4), D([at([WHEEL.x + 23, SHAFT_Y, SHAFT_Z])], { size: 0.7 }));
  return out.join("");
}

const parts = [base(), motor(), shaft(-168, -120)];
DECKS.forEach((cx, i) => {
  parts.push(guides(cx), shaft(cx + 9, i < 2 ? DECKS[i + 1] : WHEEL.x - 20, i < 2));
  parts.push(deck(cx, i));
});
parts.push(wheel());
parts.push(`<g class="rail">${brake()}${rail()}</g>`);
DECKS.forEach((cx, i) => parts.push(rocker(cx, i)));

const rise = n(-(at([0, 0, 1])[1] - at([0, 0, 0])[1]));
/* Relative path steps, in tenths so nothing drifts. The same drawing in two thirds of the bytes. */
const short = (d) => {
  let [px, py] = [0, 0];
  const text = (a, b) => {
    const [x, y] = [a / 10, b / 10].map((v) => String(v).replace(/^(-?)0\./, "$1."));
    return x + (y[0] === "-" ? "" : " ") + y;
  };
  return d.replace(/([ML])(-?[\d.]+) (-?[\d.]+)/g, (_, op, x, y) => {
    const [a, b] = [Math.round(x * 10), Math.round(y * 10)];
    const step = text(a - px, b - py);
    // After a Z the pen is back at the start, so every M is written absolute.
    const out = op === "M" ? `M${text(a, b)}` : `l${step}`;
    [px, py] = [a, b];
    return out;
  });
};
const svg = k
  .figureSvg({ width: WIDTH, height: HEIGHT, label: "Three film decks on one shaft. A flywheel turns all of them, and a brake above it stops them together.", body: parts.join(""), className: "decks" })
  .replace("<svg", `<svg data-rise="${rise}"`)
  .replace(/ d="(M[-\d. MLZ]+)"/g, (_, d) => ` d="${short(d)}"`);
writeFileSync(new URL("./decks.svg", import.meta.url), svg);
console.log(`decks.svg ${Math.round(svg.length / 1024)} KB, ${(svg.match(/iso-solid/g) ?? []).length} solids drawn, rise ${rise}`);
