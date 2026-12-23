// Draws two-wheels.svg: a driving-school rig with two steering wheels and one page.
//
//   node src/stories/studi/two-wheels.build.mjs
//
// Both wheels turn a sleeve on one shaft. The sleeves share a fork, so pushing one
// against the drum always pulls the other off it: only one driver ever moves the page.
// The drum turns the screw at the back, and the screw moves the pointer across the
// page. The cards in the rack are what Inky knows about the page since he last read it.
//
// Everything that moves only translates, except the spokes, the drum mark and the ink,
// which TwoWheels.astro draws from the numbers in data-model.
import { writeFileSync } from "node:fs";
import * as k from "../../../scripts/anatomy/iso-kit.mjs";
import * as G from "../../../scripts/anatomy/lathe.mjs";

const WIDTH = 760;
const HEIGHT = 560;
const BASE = { x: -172, y: -76, w: 344, d: 178, r: 12 };
const AXLE = { y: 34, z: 32 };
const SCREW = { y: -42, z: 24 };
const BOARD = { x: -104, y: -64, w: 208, d: 9, r: 3 };
const FACE = BOARD.y + BOARD.d; // the page's own plane
const BOARD_Z = 10;
const BOARD_TOP = 158;
const PAPER = { x0: -92, x1: 92, z0: 36, z1: 150 };
const ROWS = [120, 98, 76, 54]; // the four boxes on the page, by their middle
const BOX = { x0: -82, x1: 82, h: 15 };
const WHEEL = 106; // a wheel stands this far out on each side
const RIM = 27;
const THROW = 9; // how far the fork moves either way
const GAP = 9; // sleeve to drum with the fork in the middle

const P = k.fitProjection(
  [...k.boxCorners(BASE, -14, 0), ...k.boxCorners(BOARD, BOARD_TOP, BOARD_TOP + 12)],
  WIDTH,
  HEIGHT,
  { pad: 12, azimuth: 66, elevation: 27 },
);

const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, { tone: "mid", ...style });
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points.map(at), { size: 0.5, ...style });
const slab = (plan, z, h, style = {}, bevel = 0.5, steps = 4) => S(k.slabOf(plan, z, h, P, steps, bevel), style);
const post = (x, y, r, z, h, style = {}, bevel = 0) => S(k.cylinder(x, y, r, z, h, P, 24, bevel), style);
const loop = (points, style) => L(k.pathOf(points.map(at), true), style);
const front = (x0, x1, z0, z1, y) => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
const fill = (points, shade) => `<path class="iso-shade" data-shade="${shade}" d="${k.pathOf(points.map(at), true)}"/>`;
const alongX = (x, y, z) => G.frameOf([x, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
/** A turned part on the axle, from x0 to x1. */
const turned = (x0, x1, r, { y = AXLE.y, z = AXLE.z, ...style } = {}) => S(G.disc(0, x1 - x0, r, alongX(x0, y, z), P), style);
const g = (name, body, by = [0, 0, 0]) => `<g class="${name}" transform="${k.translateAlong(P, by)}">${body}</g>`;

function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BASE, -14, 9, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(BASE, 22))) out.push(post(x, y, 8, -14, 1.6, { tone: "lo" }), post(x, y, 6, -12.4, 3.4));
  out.push(S(k.slabOf(BASE, -9, 9, P, 8, 1.4), { inner: L(k.sideSeam(BASE, -5.6, P, 8), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(BASE, 6), 0, P), { tone: "faint" }));
  const screws = k.corners(BASE, 13);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.4, 0, P, 16)).join(""), { tone: "lo" }), D(screws.map(([x, y]) => [x, y, 0])));
  return out.join("");
}

function board() {
  const out = [];
  for (const x of [-84, 76]) out.push(slab({ x, y: BOARD.y - 8, w: 8, d: 26, r: 1.6 }, 0, BOARD_Z, { tone: "lo" }, 0.3));
  out.push(slab(BOARD, BOARD_Z, BOARD_TOP - BOARD_Z, {}, 0.8));
  // The page, and the four boxes on it.
  const page = front(PAPER.x0, PAPER.x1, PAPER.z0, PAPER.z1, FACE);
  out.push(`<path class="tw-paper" d="${k.pathOf(page.map(at), true)}"/>`, loop(page, { tone: "lo" }));
  out.push(L(k.segment([-82, FACE, 142], [-22, FACE, 142], P), { tone: "hi", free: true }), L(k.segment([62, FACE, 142], [82, FACE, 142], P), { tone: "lo", free: true }));
  for (const z of ROWS) {
    out.push(loop(front(BOX.x0, BOX.x1, z - BOX.h / 2, z + BOX.h / 2, FACE), { tone: "lo" }));
  }
  out.push(D([[-99, FACE, 154], [99, FACE, 154], [-99, FACE, 16], [99, FACE, 16]]));
  out.push(`<g class="tw-ink"></g>`);
  // The rail along the top that keeps the pointer's beam upright.
  out.push(slab({ x: -108, y: BOARD.y + 1, w: 216, d: 20, r: 2 }, BOARD_TOP, 5, {}, 0.5));
  out.push(L(k.lineOnTop([-102, -48.5], [102, -48.5], BOARD_TOP + 5, P) + k.lineOnTop([-102, -51.5], [102, -51.5], BOARD_TOP + 5, P), { tone: "lo" }));
  out.push(D([-100, -34, 34, 100].map((x) => [x, -58, BOARD_TOP + 5])));
  return out.join("");
}

function screw() {
  const out = [];
  for (const x of [-116, 108]) {
    out.push(slab({ x, y: SCREW.y - 9, w: 8, d: 18, r: 2 }, 0, 34, {}, 0.5));
    out.push(D([[x + 4, SCREW.y - 5, 34], [x + 4, SCREW.y + 5, 34]]));
  }
  out.push(turned(-108, 108, 3.6, { ...SCREW }));
  const F = alongX(0, SCREW.y, SCREW.z);
  let threads = "";
  for (let x = -105; x <= 105; x += 3) threads += G.arcOf(F, x, 3.6, P);
  out.push(L(threads, { tone: "lo" }));
  return out.join("");
}

/** The beam that rides the screw, and the head that rides the beam. Both drawn at x 0. */
function beam() {
  const out = [];
  out.push(slab({ x: -8, y: SCREW.y - 6.5, w: 16, d: 13, r: 2.4 }, SCREW.z - 7, 15, {}, 0.5));
  out.push(slab({ x: -2.6, y: SCREW.y - 6, w: 5.2, d: 6, r: 1 }, SCREW.z + 8, BOARD_TOP + 6 - SCREW.z - 8, {}, 0.2));
  out.push(slab({ x: -7, y: -54, w: 14, d: 13, r: 2 }, BOARD_TOP + 5, 6, {}, 0.5), D([[-4, -47.5, BOARD_TOP + 11], [4, -47.5, BOARD_TOP + 11]]));
  return out.join("");
}

function head() {
  const out = [];
  const F = G.frameAlong([0, FACE + 0.4, 0], [0, 1, 0]);
  out.push(S(G.solidOf([[0, 0.5], [7, 2.8], [10, 2.8]], F, P), { lit: true }));
  out.push(slab({ x: -7.4, y: SCREW.y - 5.4, w: 14.8, d: 11, r: 2.2 }, -6.4, 12.8, { lit: true }, 0.6));
  out.push(post(0, SCREW.y, 3.6, 6.4, 3.4, { lit: true }), L(k.knurl(0, SCREW.y, 3.6, 6.4, 9.8, 18, P), { tone: "lo" }));
  return out.join("");
}

// ---- the axle, from the far end to the near one --------------------------
function belt() {
  const mid = (AXLE.y + SCREW.y) / 2;
  const F = alongX(-3.4, SCREW.y, SCREW.z);
  // One flat loop round the drum and a pulley on the screw.
  const ring = [];
  const [dy, dz] = [AXLE.y - SCREW.y, AXLE.z - SCREW.z];
  const pts = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    pts.push([9 * Math.cos(a), 9 * Math.sin(a)], [dy + 13 * Math.cos(a), dz + 13 * Math.sin(a)]);
  }
  ring.push(...G.hullOf(pts));
  return S(G.prismOf(F, ring, 0, 6.8, P)) + L(k.segment([0, mid - 14, 40.4], [0, mid + 14, 41.8], P), { tone: "faint", free: true });
}

const drum = () => turned(-GAP, GAP, 13, {}) + L([-5, 5].map((x) => G.arcOf(alongX(0, AXLE.y, AXLE.z), x, 13, P)).join(""), { tone: "faint" });

/** A bearing block the axle runs through. */
function bearing(x) {
  const plan = { x: x - 5, y: AXLE.y - 11, w: 10, d: 22, r: 2 };
  return slab({ ...plan, x: x - 7, w: 14 }, 0, 4, { tone: "lo" }, 0.3) + slab(plan, 4, 40, {}, 0.7) + D([[x, AXLE.y - 7, 44], [x, AXLE.y + 7, 44]]);
}

const shaft = (x0, x1) => turned(x0, x1, 4.2, {}) + L(k.segment([x0 + 3, AXLE.y + 4.2, AXLE.z], [x1 - 3, AXLE.y + 4.2, AXLE.z], P), { tone: "faint", free: true });

/** A sleeve with four teeth on the side that meets the drum. Drawn with the fork in the middle. */
function sleeve(side) {
  const near = GAP + GAP; // its toothed face
  const [x0, x1] = side < 0 ? [-near - 15, -near] : [near, near + 15];
  const out = [];
  const teeth = [0.4, 1.97, 3.54, 5.11].map((a) => {
    const [y, z] = [AXLE.y + 8.4 * Math.cos(a), AXLE.z + 8.4 * Math.sin(a)];
    return turned(side < 0 ? x1 : x0 - 4, side < 0 ? x1 + 4 : x0, 2.2, { y, z });
  });
  const body = turned(x0, x1, 11.4, {}) + L([x0 + 5, x1 - 5].map((x) => G.arcOf(alongX(0, AXLE.y, AXLE.z), x, 11.4, P)).join(""), { tone: "lo" });
  out.push(side < 0 ? body + teeth.join("") : teeth.join("") + body);
  return out.join("");
}

/** The bar that ties the sleeves together, with the handle you'd push. */
function fork() {
  const out = [];
  const y = AXLE.y + 15;
  for (const x of [-25.5, 25.5]) out.push(slab({ x: x - 2, y: AXLE.y + 9, w: 4, d: 10, r: 1 }, 24, 20, { lit: true }, 0.2));
  out.push(slab({ x: -34, y, w: 68, d: 6, r: 2 }, 44, 5, { lit: true }, 0.4));
  out.push(D([[-25.5, y + 3, 49], [25.5, y + 3, 49]]));
  out.push(post(0, y + 3, 2.4, 49, 14, { lit: true, crease: "none" }));
  out.push(S(G.sphereOf([0, y + 3, 67], 5.6, P), { lit: true }));
  return out.join("");
}

/** The gearbox under a wheel, its column, and the wheel without its spokes. */
const lean = G.unit3([0, 0.66, 0.75]);
function wheel(x) {
  const out = [];
  const plan = { x: x - 13, y: AXLE.y - 13, w: 26, d: 28, r: 4 };
  out.push(slab({ ...plan, x: x - 16, y: plan.y - 2, w: 32, d: 32 }, 0, 4, { tone: "lo" }, 0.3), slab(plan, 4, 42, { inner: L(k.sideSeam(plan, 40, P, 4), { tone: "faint" }) }, 0.8));
  out.push(D(k.corners(plan, 5).map(([a, b]) => [a, b, 46])));
  const from = [x, AXLE.y + 6, 44];
  const F = G.frameAlong(from, lean);
  out.push(S(G.solidOf([[0, 8], [5, 8], [7, 4.4], [30, 4.4]], F, P)));
  return { box: out.join(""), hub: G.pointOf(F, 31, 0, 0) };
}
function rim(hub, id) {
  const F = G.frameAlong(hub, lean);
  // The kit fills a ring solid, so clip out the part you'd see through: where the near
  // and far edges of the hole overlap.
  const inner = RIM - 5.6;
  const [near, far] = [2.6, -2.6].map((s) => Array.from({ length: 180 }, (_, i) => at(G.pointOf(F, s, inner, (i * Math.PI) / 90))));
  const inside = ([x, y], ring) => ring.reduce((hit, [ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length];
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !hit : hit;
  }, false);
  const seen = [...near.filter((p) => inside(p, far)), ...far.filter((p) => inside(p, near))];
  const [cx, cy] = [0, 1].map((i) => seen.reduce((sum, p) => sum + p[i], 0) / seen.length);
  seen.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
  const hole = k.pathOf(seen, true);
  return {
    ring: `<clipPath id="tw-hole-${id}"><path clip-rule="evenodd" d="M0 0L${WIDTH} 0L${WIDTH} ${HEIGHT}L0 ${HEIGHT}Z${hole}"/></clipPath><g clip-path="url(#tw-hole-${id})">${S(G.ringBand(-2.6, 2.6, inner, RIM, F, P), { tone: "hi" })}</g>${L(hole, { tone: "hi" })}${L(k.pathOf(near, true), { tone: "lo" })}`,
    cap: S(G.solidOf([[-1, 7], [3, 7], [5, 5]], F, P), { tone: "hi" }),
    F,
  };
}

// Four slots at the front, one card for each box on the page.
const RACK = { x: -62, y: 70, w: 124, d: 16, r: 3 };
const SLOT = 12; // how high the rack stands
const CARDS = [-57, -27, 3, 33];
const cardAt = (x) =>
  slab({ x, y: 77, w: 24, d: 2, r: 0.6 }, SLOT + 1, 20, { lit: true }, 0, 2) +
  L(k.segment([x + 4, 79, SLOT + 16], [x + 13, 79, SLOT + 16], P), { tone: "lit", free: true }) +
  L(k.segment([x + 4, 79, SLOT + 11], [x + 20, 79, SLOT + 11], P) + k.segment([x + 4, 79, SLOT + 7], [x + 17, 79, SLOT + 7], P), { tone: "mid", free: true });
const slotOf = (x, z = SLOT) => [[x - 1, 76.4, z], [x + 25, 76.4, z], [x + 25, 79.6, z], [x - 1, 79.6, z]];
const rack = () =>
  slab(RACK, 0, SLOT, {}, 0.6) +
  CARDS.map((x, i) => L(k.pathOf(slotOf(x).map(at), true), { tone: "hi" }) + `<g clip-path="url(#tw-slot-${i})">${g("tw-card", cardAt(x))}</g>`).join("");

function stool(x, y) {
  return post(x, y, 13, 0, 2, { tone: "lo" }) + post(x, y, 3.4, 2, 20, { crease: "none" }) + post(x, y, 15, 22, 4.6, {}, 0.8) + L(k.ring(x, y, 11.6, 26.6, P, 40), { tone: "faint" });
}

const left = wheel(-WHEEL);
const right = wheel(WHEEL);
const L_RIM = rim(left.hub, "inky");
const R_RIM = rim(right.hub, "you");

// A card shows only above its slot.
const clips = `<defs>${CARDS.map((x, i) => `<clipPath id="tw-slot-${i}"><path d="${k.pathOf(G.hullOf([...slotOf(x), ...slotOf(x, SLOT + 40)].map(at)), true)}"/></clipPath>`).join("")}</defs>`;

const body = [
  clips,
  base(),
  board(),
  screw(),
  g("tw-beam", beam() + g("tw-head", head(), [0, 0, ROWS[1]]), [30, 0, 0]),
  belt(),
  left.box,
  shaft(-93, -13),
  bearing(-62),
  `<g class="tw-fork">${sleeve(-1)}</g>`,
  drum(),
  `<g class="tw-mark"></g>`,
  shaft(9, 93),
  `<g class="tw-fork">${sleeve(1)}</g>`,
  bearing(62),
  `<g class="tw-fork">${fork()}</g>`,
  rack(),
  right.box,
  `<g class="tw-spokes" data-side="inky"></g>`, L_RIM.ring, `<g class="tw-knob" data-side="inky"></g>`, L_RIM.cap,
  `<g class="tw-spokes" data-side="you"></g>`, R_RIM.ring, `<g class="tw-knob" data-side="you"></g>`, R_RIM.cap,
  stool(122, 82),
];

const round = (list) => list.map((n) => Math.round(n * 1e4) / 1e4);
const vector = (v) => round(k.axisVector(P, v));
const wheelModel = ({ F }) => ({ o: round(at(G.pointOf(F, 2.6, 0, 0))), u: vector(F.u), v: vector(F.v) });
const model = {
  axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(vector),
  origin: round(at([0, 0, 0])),
  face: FACE,
  rows: ROWS,
  box: BOX,
  drop: 24,
  throw: THROW,
  rim: RIM,
  axle: AXLE,
  drum: 13,
  wheels: { inky: wheelModel(L_RIM), you: wheelModel(R_RIM) },
};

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
      "A bench with two steering wheels on one axle. A fork between them pushes one wheel's sleeve against the drum in the middle and pulls the other one off, so only one wheel can move the pointer on the page behind. A rack at the front holds four cards.",
    body: body.join(""),
  })
  .replace("<svg ", `<svg data-model='${JSON.stringify(model)}' `)
  .replace(/ d="([^"]+)"/g, (_, d) => ` d="${tighten(d)}"`)
  .replace(/ xmlns="[^"]+"/, "");
writeFileSync(new URL("./two-wheels.svg", import.meta.url), svg);
console.log(`two-wheels.svg ${(svg.length / 1024).toFixed(0)} KB, ${(svg.match(/iso-solid/g) ?? []).length} solids`);
