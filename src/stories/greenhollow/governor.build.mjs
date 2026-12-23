// Draws governor.svg: a steam engine's ball governor wired to a rail with five notches.
//
//   node src/stories/greenhollow/governor.build.mjs
//
// The spindle turns as fast as the frame rate. Slow, the balls hang low and the sleeve sinks;
// fast, they fly out and lift it. The sleeve tips a lever, and the lever moves the lit collar
// one notch along the rail once it has waited long enough. A belt drives a table of houses:
// the more there are, the slower it all turns. The still parts are here. Governor.astro draws
// what turns (balls, arms, houses, lever) from the same projection.
import { writeFileSync } from "node:fs";
import * as k from "../../../scripts/anatomy/iso-kit.mjs";
import * as G from "../../../scripts/anatomy/lathe.mjs";

const [WIDTH, HEIGHT] = [720, 560];
const BASE = { x: -122, y: -52, w: 244, d: 104, r: 10 };
const GOV = [-58, 4];
const TABLE = [58, 6];
const RAIL = [2, -36];
const CROWN = 128;
const NOTCHES = [118, 99, 80, 61, 42];
const BELT = 27;

const P = k.fitProjection([...k.boxCorners(BASE, -16, 0), [GOV[0], GOV[1], 150], [RAIL[0], RAIL[1], 146]], WIDTH, HEIGHT, { pad: 16, azimuth: 62, elevation: 24 });
const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points.map(at), style);
const slab = (plan, z, h, style = {}, bevel = 0.5, steps = 4) => S(k.slabOf(plan, z, h, P, steps, bevel), { tone: "mid", ...style });
const post = (x, y, r, z, h, style = {}, bevel = 0, steps = 26) => S(k.cylinder(x, y, r, z, h, P, steps, bevel), { tone: "mid", ...style });
const turned = (profile, [x, y], z, style = {}, steps = 40) => S(G.solidOf(profile, G.frameAlong([x, y, z], [0, 0, 1]), P, { steps, smooth: { rows: 3 } }), { tone: "mid", ...style });
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));

function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BASE, -16, 10, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(BASE, 20))) out.push(post(x, y, 8, -16, 2, { tone: "lo" }), post(x, y, 5.6, -14, 4));
  out.push(S(k.slabOf(BASE, -10, 10, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(BASE, -6.5, P, 8), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(BASE, 5), 0, P), { tone: "faint" }));
  const screws = k.corners(BASE, 11);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.4, 0, P, 16)).join(""), { tone: "lo" }), D(screws.map(([x, y]) => [x, y, 0])));
  return out.join("");
}

// The rail: a tall bar with five notches the collar can rest in.
const BAR = { x: RAIL[0] - 5, y: RAIL[1] - 3, w: 10, d: 6, r: 1 };
function rail() {
  const f = BAR.y + BAR.d;
  const out = [slab({ x: RAIL[0] - 15, y: RAIL[1] - 11, w: 30, d: 22, r: 3 }, 0, 5, {}, 0.6)];
  out.push(D([[-11, -7], [11, -7], [-11, 7], [11, 7]].map(([x, y]) => [RAIL[0] + x, RAIL[1] + y, 5]), { size: 0.5 }));
  out.push(slab(BAR, 5, 132, { crease: "lo" }, 0.3, 2));
  for (const z of NOTCHES) {
    out.push(slab({ x: BAR.x - 6, y: BAR.y + 1, w: 6, d: 4, r: 0.6 }, z - 1.2, 2.4, { tone: "lo" }, 0));
    out.push(L(k.segment([BAR.x, f, z], [BAR.x + BAR.w, f, z], P), { tone: "lo", free: true }));
  }
  for (let z = 12; z < 132; z += 4.75) out.push(L(k.segment([BAR.x + BAR.w - 3, f, z], [BAR.x + BAR.w, f, z], P), { tone: "faint", free: true }));
  out.push(slab({ x: RAIL[0] - 9, y: RAIL[1] - 6, w: 18, d: 12, r: 2 }, 137, 4, {}, 0.5), post(...RAIL, 3, 141, 3, {}, 0.3, 18));
  return out.join("");
}
// Drawn at z 0, moved to its notch.
function collar() {
  const plan = { x: RAIL[0] - 11, y: RAIL[1] - 7, w: 22, d: 14, r: 2.4 };
  const f = plan.y + plan.d;
  return (
    S(k.slabOf(plan, -6, 12, P, 4, 0.6), { lit: true }) +
    L(k.pathOf([[RAIL[0] - 6, f, -2], [RAIL[0] + 6, f, -2], [RAIL[0] + 6, f, 2], [RAIL[0] - 6, f, 2]].map(at), true), { tone: "lit", free: true }) +
    D([[RAIL[0] - 8.6, f, 3.6], [RAIL[0] + 8.6, f, 3.6]], { size: 0.5 })
  );
}
// The dashpot under the lever: how much of the wait has gone by.
const DASH = [2, -12];
const dash = () => post(...DASH, 10, 0, 3, { tone: "lo" }) + post(...DASH, 7.4, 3, 24, { crease: "none" }, 0.4) + L([9, 15, 21].map((z) => k.sideArc(...DASH, 7.4, z, P, 18)).join(""), { tone: "faint" }) + L(k.ring(...DASH, 3, 27, P, 18), { tone: "lo" });
const plunger = () => post(...DASH, 1.7, 0, 30, { crease: "none" }, 0, 14) + post(...DASH, 4.4, 30, 3, {}, 0.3, 20);

function foot([x, y], r) {
  const out = [post(x, y, r + 5, 0, 3, { tone: "lo" }, 0.4, 44)];
  const screws = Array.from({ length: 6 }, (_, i) => [x + (r + 1.6) * Math.cos((i * Math.PI) / 3), y + (r + 1.6) * Math.sin((i * Math.PI) / 3)]);
  out.push(turned([[0, r - 1], [3, r - 2.4, 1], [9, r * 0.52, 1], [18, r * 0.44]], [x, y], 3, {}));
  out.push(D(screws.map(([a, b]) => [a, b, 3]), { size: 0.5 }));
  return out.join("");
}
const pulley = ([x, y], r) => post(x, y, r, BELT - 5, 3, {}, 0.3, 44) + post(x, y, r - 2.4, BELT - 2, 4, { tone: "lo", crease: "none" }, 0, 44) + post(x, y, r, BELT + 2, 3, {}, 0.4, 44) + L(k.ring(x, y, r - 5, BELT + 5, P, 40), { tone: "faint" });

// The belt runs outside both pulleys, so its near side crosses in front of them.
const R = [19, 24];
function belt() {
  const [ax, ay] = GOV;
  const [bx, by] = TABLE;
  const d = Math.hypot(bx - ax, by - ay);
  const dir = Math.atan2(by - ay, bx - ax);
  const lean = Math.acos((R[0] - R[1]) / d);
  const p = (c, r, a) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), BELT];
  const run = (s) => k.pathOf([p(GOV, R[0] - 1.4, dir + s * lean), p(TABLE, R[1] - 1.4, dir + s * lean)].map(at));
  return { far: run(-1), near: run(1) };
}
const ropes = belt();
const rope = (d) => `<path class="gov-rope" d="${d}"/><path class="gov-rope-run" d="${d}"/>`;

// The table: a turntable with a rim. The houses on it are drawn live.
const PLATE = 44;
const table = () => turned([[0, 9], [4, 11, 1], [7, PLATE - 3, 1], [8.4, PLATE], [12, PLATE]], TABLE, 32, { tone: "hi" }, 72) + L(k.ring(...TABLE, PLATE - 2.6, 44, P, 64), { tone: "faint" });

const spindle = () => post(...GOV, 2.2, 32, CROWN - 32, { crease: "none" }, 0, 16);
const crown = () => turned([[0, 4], [1, 8.4, 1], [7, 8.4, 1], [9, 5, 1], [13, 3.4, 1], [16, 4.6, 1], [20, 3.6, 1], [22, 0.5, 1]], GOV, CROWN - 6, { tone: "hi" }, 36);
// Drawn at z 0, moved up and down the spindle.
const sleeve = () => turned([[0, 9.6], [2.4, 9.6], [2.6, 6], [6.4, 6], [6.6, 9.6], [9, 9.6], [9.4, 5], [13, 5]], GOV, -4.5, { tone: "hi" }, 36);

// A scale beside the sleeve, with a longer mark at 50 and at 58 frames a second.
const SCALE = [-100, 26];
const ARM = 50;
const ELBOW = 32;
const lift = (fps) => {
  const phi = 0.3 + 0.86 * ((fps - 18) / 42);
  const r = 7 + ELBOW * Math.sin(phi);
  return CROWN - 2 - ELBOW * Math.cos(phi) - Math.sqrt(ELBOW ** 2 - (r - 9) ** 2);
};
function scale() {
  const [x, y] = SCALE;
  const out = [slab({ x: x - 9, y: y - 6, w: 18, d: 12, r: 2 }, 0, 4, {}, 0.5), slab({ x: x - 4, y: y - 1.4, w: 8, d: 2.8, r: 0.6 }, 4, 98, { crease: "lo" }, 0.2, 2)];
  const f = y + 1.4;
  for (let fps = 20; fps <= 60; fps += 5) out.push(L(k.segment([x - 4, f, lift(fps)], [x - 1, f, lift(fps)], P), { tone: "lo", free: true }));
  for (const fps of [50, 58]) out.push(slab({ x: x - 9, y: y - 2.4, w: 18, d: 4.8, r: 0.8 }, lift(fps) - 0.9, 1.8, { tone: "hi" }, 0, 2));
  out.push(D([[x - 6, y + 3, 4], [x + 6, y + 3, 4]], { size: 0.45 }));
  return out.join("");
}

// The nameplate and an oil cup, because a machine has them.
function trim() {
  const f = BASE.y + BASE.d;
  const plate = [[-24, f, -8.4], [24, f, -8.4], [24, f, -2], [-24, f, -2]];
  return L(k.pathOf(plate.map(at), true), { tone: "lo" }) + D([[-21, f, -5.2], [21, f, -5.2]], { size: 0.45 }) + post(-6, 34, 5, 0, 2, { tone: "lo" }) + turned([[0, 3.4], [6, 3.8, 1], [8, 2.4, 1], [10, 2.4]], [-6, 34], 2, {}, 24) + post(12, 36, 3.4, 0, 3, {}, 0.3, 6) + post(-24, 36, 3.4, 0, 3, {}, 0.3, 6);
}

const ball = S(G.sphereOf([0, 0, 0], 10.5, P), { tone: "hi" }) + L(k.sideArc(0, 0, 10.4, 0, P, 20), { tone: "faint" });
const move = (v) => k.translateAlong(P, v);
const body = [
  `<defs><g id="gov-ball">${ball}</g></defs>`,
  base(),
  rail(),
  `<g class="gov-collar" transform="${move([0, 0, NOTCHES[1]])}">${collar()}</g>`,
  `<g class="gov-plunger">${plunger()}</g>`,
  dash(),
  foot(GOV, 21),
  foot(TABLE, 24),
  rope(ropes.far),
  pulley(GOV, R[0]),
  pulley(TABLE, R[1]),
  rope(ropes.near),
  table(),
  `<g class="gov-town"></g>`,
  `<g class="gov-back"></g>`,
  `<g class="gov-lever"></g>`,
  spindle(),
  `<g class="gov-sleeve" transform="${move([0, 0, lift(57)])}">${sleeve()}</g>`,
  `<g class="gov-front"></g>`,
  crown(),
  scale(),
  `<g class="gov-pointer"></g>`,
  trim(),
];
const round = (list) => list.map((n) => Math.round(n * 1e4) / 1e4);
const [vx, vy] = k.towardViewer(P);
const model = {
  origin: round(at([0, 0, 0])),
  axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => round(k.axisVector(P, v))),
  view: round([vx, vy]),
  gov: GOV, table: [...TABLE, 44], rail: RAIL, dash: DASH, scale: SCALE, crown: CROWN, notches: NOTCHES, arm: ARM, elbow: ELBOW, ball: 10.5,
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
  .figureSvg({ width: WIDTH, height: HEIGHT, label: "A steam engine's ball governor. Two heavy balls spin on a spindle, joined by a belt to a turning table of small houses. A lever runs from the governor to a collar on a rail with five notches.", body })
  .replace("<svg ", `<svg data-model='${JSON.stringify(model)}' `)
  .replace(/ d="([^"]+)"/g, (_, d) => ` d="${tighten(d)}"`)
  .replace(/ xmlns="[^"]+"/, "");
writeFileSync(new URL("./governor.svg", import.meta.url), svg);
console.log(`governor.svg ${(svg.length / 1024).toFixed(0)} KB, ${(svg.match(/iso-solid/g) ?? []).length} solids`);
