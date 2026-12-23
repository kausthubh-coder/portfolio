// A grading conveyor: two belts with a gap between them. A button rides across when it's at least
// as wide as the gap and drops into the bin when it isn't, which is what the lint's hit-area rule
// does with a number. One unit is one px, and the buttons are the ones the lint measured on
// Paperbird at 390px (measured.json).   node src/stories/critly/grader.build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../../scripts/anatomy/iso-kit.mjs";
import * as G from "../../../scripts/anatomy/lathe.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const { states } = JSON.parse(readFileSync(join(here, "measured.json"), "utf8"));

const PLATE = { x: -156, y: -72, w: 318, d: 146, r: 9 };
const TOP = 64; // the belts' top, and both tables'
const IN = [-112, -68]; // the feed table
const BELT = [-64, 92];
const OUT = [96, 112];
const BELT_W = 12;
const GAP = 44;
const PART_H = 6;
const LONGEST = 62;

const P = k.fitProjection([...k.boxCorners(PLATE, -17, 0), [-152, -30, 104], [150, -30, 100]], 660, 430, { pad: 16, azimuth: 41, elevation: 33 });
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const box = (x0, x1, y0, y1, z, h, tone = "mid", r = 1.5, bevel = 0.5) => S(k.slabOf({ x: x0, y: y0, w: x1 - x0, d: y1 - y0, r }, z, h, P, 4, bevel), { tone });
// A flat shape on a face that looks along +x or +y.
const face = (points) => k.pointsAt(points, P).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("") + "Z";
const across = (x, z) => G.frameOf([x, 0, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);

function bench() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -17, 12, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 22))) {
    out.push(S(k.cylinder(x, y, 7, -17, 1.6, P, 28), { tone: "lo" }), S(k.cylinder(x, y, 5.4, -15.4, 3.4, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -12, 12, P, 8, 1.6), { tone: "mid" }), L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "faint" }));
  const screws = k.corners(PLATE, 12);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }), D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.6 }));
  return out.join("");
}

function feeder() {
  const out = [];
  const f = { x: -152, y: -34, w: 40, d: 68, r: 3 };
  for (const [x, y] of byDepth([[-146, -27], [-118, -27], [-146, 27], [-118, 27]])) out.push(S(k.cylinder(x, y, 3, 0, 52, P, 20), { tone: "mid", crease: "none" }), S(k.cylinder(x, y, 4.6, 0, 3, P, 20), { tone: "mid" }));
  out.push(S(k.slabOf(f, 52, 46, P, 5, 0.8), { tone: "mid", inner: L(k.sideSeam(f, 88, P, 5), { tone: "faint" }) }));
  // Hopper lid, louvres, and the slot the buttons come out of.
  out.push(S(k.slabOf(k.insetPlan(f, 5), 98, 3, P, 4, 0.5), { tone: "mid" }), S(k.cylinder(-132, 0, 5, 101, 4, P, 28), { tone: "mid" }), L(k.knurl(-132, 0, 5, 101, 105, 28, P), { tone: "lo" }));
  const x = f.x + f.w;
  out.push(`<path class="gr-void" d="${face([[x, -30, TOP], [x, 30, TOP], [x, 30, TOP + 9], [x, -30, TOP + 9]])}"/>`);
  for (const z of [79, 82, 85]) out.push(L(k.segment([x, -16, z], [x, 16, z], P), { tone: "lo", free: true }));
  out.push(D([[x, -29, 94], [x, 29, 94], [x, -29, 56], [x, 29, 56]].map(at), { size: 0.6 }));
  return out.join("");
}

function table([x0, x1], tone = "mid") {
  const out = [];
  const plan = { x: x0, y: -34, w: x1 - x0, d: 68, r: 1.5 };
  const legs = x1 - x0 > 30 ? [[x1 - 7, -28], [x1 - 7, 28]] : [[x0 + 8, -28], [x0 + 8, 28]];
  for (const [x, y] of byDepth(legs)) out.push(S(k.cylinder(x, y, 2.6, 0, TOP - 5, P, 18), { tone: "mid", crease: "none" }), S(k.cylinder(x, y, 4.4, 0, 2.6, P, 20), { tone: "mid" }));
  out.push(S(k.slabOf(plan, TOP - 5, 5, P, 3, 0.5), { tone }));
  return out.join("");
}

const BIN = { x0: -56, x1: 44, y: 32, h: 26, t: 3 };
const binBack = () =>
  [
    `<path class="iso-halo" style="filter:blur(4px)" d="${k.haloOf({ x: BIN.x0, y: -BIN.y, w: BIN.x1 - BIN.x0, d: BIN.y * 2, r: 2 }, 0, 0.1, P)}"/>`,
    box(BIN.x0, BIN.x1, -BIN.y, BIN.y, 0, 2, "lo", 1, 0),
    box(BIN.x0, BIN.x1, -BIN.y, -BIN.y + BIN.t, 2, BIN.h, "mid", 0.6, 0.3),
    box(BIN.x0, BIN.x0 + BIN.t, -BIN.y + BIN.t, BIN.y, 2, BIN.h, "mid", 0.6, 0.3),
  ].join("");
const binFront = () => {
  const x = (BIN.x0 + BIN.x1) / 2;
  const y = BIN.y;
  return [
    box(BIN.x1 - BIN.t, BIN.x1, -BIN.y, BIN.y - BIN.t, 2, BIN.h, "mid", 0.6, 0.3),
    box(BIN.x0, BIN.x1, BIN.y - BIN.t, BIN.y, 2, BIN.h, "mid", 0.6, 0.3),
    // Pull handle on the near side.
    box(x - 14, x - 11, y, y + 5, 14, 3, "mid", 0.5, 0),
    box(x + 11, x + 14, y, y + 5, 14, 3, "mid", 0.5, 0),
    box(x - 16, x + 16, y + 5, y + 8, 13.5, 4, "mid", 1.2, 0.3),
    D([[BIN.x0 + 6, y, 23], [BIN.x1 - 6, y, 23], [BIN.x0 + 6, y, 7], [BIN.x1 - 6, y, 7]].map(at), { size: 0.55 }),
  ].join("");
};

function beam(side) {
  const y = side * 51;
  const out = [];
  for (const x of [-52, 14, 80]) {
    out.push(box(x - 6, x + 6, y - 5, y + 5, 0, 2.5, "mid", 1.5, 0.3), box(x - 3, x + 3, y - 3, y + 3, 2.5, 41.5, "mid", 1, 0.3));
  }
  const plan = { x: -66, y: y - 3.5, w: 160, d: 7, r: 1.5 };
  out.push(S(k.slabOf(plan, 44, 9, P, 4, 0.6), { tone: "mid", inner: L(k.sideSeam(plan, 46.4, P, 4), { tone: "faint" }) }));
  if (side > 0) out.push(D([-60, -40, -20, 0, 20, 40, 60, 80].map((x) => at([x, y + 3.5, 49.5])), { size: 0.5 }));
  out.push(D([-60, 86].map((x) => at([x, y, 53])), { size: 0.55 }));
  return out.join("");
}

const axle = (x) => S(G.disc(-50, 50, 2.4, across(x, TOP - 6), P), { tone: "mid", crease: "none" });

// One belt, drawn touching y = 0 on its inner side, so its place is only ever the gap.
function belt(side, name) {
  const r = 6;
  const z = TOP - r;
  const [x0, x1] = [BELT[0] + r, BELT[1] - r];
  const ring = [];
  for (let i = 0; i <= 14; i++) ring.push([x1 + r * Math.sin((Math.PI * i) / 14), r * Math.cos((Math.PI * i) / 14)]);
  for (let i = 0; i <= 14; i++) ring.push([x0 - r * Math.sin((Math.PI * i) / 14), -r * Math.cos((Math.PI * i) / 14)]);
  const F = G.frameOf([0, side > 0 ? 0 : -BELT_W, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  const [y0, y1] = side > 0 ? [0, BELT_W] : [-BELT_W, 0];
  const near = G.frameOf([0, y1, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  const on = (x, rr) => L(G.circleOf({ ...near, o: [x, y1, z] }, 0, rr, P, 28), { tone: "lo" });
  const ribs = [];
  for (let x = x0 - 8; x <= x1 + 8; x += 8) ribs.push(k.segment([x, y0, TOP], [x, y1, TOP], P));
  const clip = face([[x0, y0, TOP], [x1, y0, TOP], [x1, y1, TOP], [x0, y1, TOP]]);
  return `<g class="gr-belt gr-belt--${name}" transform="${k.translateAlong(P, [0, (side * GAP) / 2, 0])}">${S(G.prismOf(F, ring, 0, BELT_W, P), { tone: "hi", crease: "lo" })}
<clipPath id="gr-${name}"><path d="${clip}"/></clipPath><g clip-path="url(#gr-${name})"><g class="gr-ribs">${L(ribs.join(""), { tone: "lo" })}</g></g>
${on(x0, 3.6)}${on(x1, 3.6)}${[-30, -4, 22, 48].map((x) => on(x, 2.2)).join("")}${D([x0, x1, -30, -4, 22, 48].map((x) => at([x, y1, z])), { size: 0.6 })}</g>`;
}

const COLLECT = { x: 112, y: -34, w: 44, d: 68, r: 3 };
function collector() {
  const c = COLLECT;
  const x = c.x + c.w;
  const out = [S(k.slabOf(k.insetPlan(c, 3), 0, 4, P, 5, 0.5), { tone: "mid" }), S(k.slabOf(c, 4, 78, P, 5, 0.8), { tone: "mid", inner: L(k.sideSeam(c, 74, P, 5) + k.sideSeam(c, 12, P, 5), { tone: "faint" }) })];
  out.push(S(k.slabOf(k.insetPlan(c, 5), 82, 2.4, P, 4, 0.5), { tone: "mid" }), D(k.corners(c, 9).map(([a, b]) => at([a, b, 84.4])), { size: 0.55 }));
  // The counter's window and its two little lamps.
  const rect = (y0, y1, z0, z1) => face([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]]);
  out.push(`<path class="gr-void" d="${rect(-13, 13, 38, 62)}"/>`, L(rect(-13, 13, 38, 62), { tone: "mid" }), L(rect(-16, 16, 35, 65), { tone: "faint" }));
  const [ox, oy] = at([x, 0, 43]);
  const [ax, ay] = k.axisVector(P, [0, 1, 0]);
  const [bx, by] = k.axisVector(P, [0, 0, 1]);
  // Text on the +x face reads from +y to -y, left to right on screen.
  out.push(`<text class="gr-count" transform="matrix(${[-ax, -ay, -bx, -by, ox, oy].map((n) => n.toFixed(4)).join(" ")})" text-anchor="middle" font-size="20">0</text>`);
  out.push(D([[x, -27, 70], [x, 27, 70], [x, -27, 16], [x, 27, 16]].map(at), { size: 0.6 }));
  for (const z of [19, 22, 25]) out.push(L(k.segment([x, -14, z], [x, 14, z], P), { tone: "lo", free: true }));
  return out.join("");
}

function motor() {
  const F = across(86, TOP - 6);
  return [
    box(76, 96, 58, 70, 0, 3, "mid", 1.5, 0.4),
    box(82, 90, 60, 68, 3, 48, "mid", 1, 0.3),
    S(G.disc(54.5, 58, 5, F, P), { tone: "mid" }),
    S(G.disc(58, 70, 10, F, P), { tone: "mid" }),
    L(G.ribsOf(F, 60, 68, 10, 30, P, { seams: true }), { tone: "lo" }),
    L(G.circleOf(F, 70, 6.5, P, 32), { tone: "faint" }),
    D(G.dotsOf(F, 70, 8.2, 6, P, { all: true }), { size: 0.55 }),
  ].join("");
}

// The gauge: a rule across the lane at the end of the belts, and a knob that sets the gap.
const KNOB = [-92, 54, 26];
function gauge() {
  const [x, y, z] = KNOB;
  return [
    box(x - 13, x + 13, y - 12, y + 12, 0, 20, "mid", 3, 0.6),
    D([[x - 9, y + 12, 15], [x + 9, y + 12, 15], [x - 9, y + 12, 5], [x + 9, y + 12, 5]].map(at), { size: 0.55 }),
    S(k.cylinder(x, y, 11, 20, 1.6, P, 40), { tone: "mid" }),
    `<g class="gr-knob">${S(k.cylinder(x, y, 9, 21.6, 7, P, 40, 0.5), { tone: "hi" })}${L(k.knurl(x, y, 9, 21.6, 28.6, 44, P), { tone: "lo" })}${L(k.ring(x, y, 6.6, 28.6, P, 32), { tone: "faint" })}<path class="gr-pointer iso-line" data-tone="lit" d=""/></g>`,
  ].join("");
}
function ruler() {
  const strip = { x: OUT[0] + 4.5, y: -32, w: 6, d: 64, r: 0.8 };
  const t = k.topTicks(-28, 28, 4, 7, strip.x + 0.4, TOP + 0.6, [2, 3.8], P, "y");
  return S(k.slabOf(strip, TOP, 0.6, P, 2), { tone: "lo", crease: "none" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" });
}

const pick = (state) => {
  const found = states[state].controls.phone;
  return ["Dismiss", "Menu", "Log in", "Start Free Trial", "Book a Demo"].map((name) => {
    const [, , w, h] = found.find((c) => c.name === name).box;
    return { name, w, h, size: Math.min(w, h) };
  });
};
const rounds = [pick(0), pick(4)];
function part({ name, w, size }) {
  const long = Math.min(w, LONGEST);
  const plan = { x: -long / 2, y: -size / 2, w: long, d: size, r: Math.min(size * 0.24, 9) };
  const lines = [];
  const z = PART_H;
  if (name === "Dismiss") lines.push(k.lineOnTop([-4, -4], [4, 4], z, P), k.lineOnTop([4, -4], [-4, 4], z, P));
  else if (name === "Menu") for (const y of [-4, 0, 4]) lines.push(k.lineOnTop([-6, y], [6, y], z, P));
  else lines.push(k.lineOnTop([-long * 0.28, 0], [long * 0.28, 0], z, P));
  return S(k.slabOf(plan, 0, PART_H, P, 6, 0.7), { tone: "hi", lit: true }) + L(k.planOutline(k.insetPlan(plan, 2.4), z, P, 6), { tone: "faint" }) + L(lines.join(""), { tone: "hi", free: true });
}
const parts = rounds.flatMap((round, r) => round.map((control, i) => `<g class="gr-part" data-round="${r}" data-index="${i}" style="display:none">${part(control)}</g>`)).join("");

// What the feeder's slot and the collector let you see of a button.
const lane = k.pointsAt([IN[0], COLLECT.x + 30].flatMap((x) => [-32, 32].flatMap((y) => [TOP - 1, TOP + 9].map((z) => [x, y, z]))), P);
const hull = `M${G.hullOf(lane).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;

const svg = k.figureSvg({
  width: 660,
  height: 430,
  label: "A small conveyor on a bench. Buttons come out of a feeder and ride on two belts with a gap between them. One that is narrower than the gap drops into a bin below. The others reach a box that counts them.",
  className: "gr",
  body: [
    bench(), feeder(), table(IN), beam(-1), binBack(), `<g class="gr-landed"></g>`, axle(BELT[0] + 6), axle(BELT[1] - 6), belt(-1, "far"),
    `<g class="gr-falling"></g>`, binFront(), belt(1, "near"), beam(1), table(OUT), ruler(), gauge(),
    `<clipPath id="gr-lane"><path d="${hull}"/></clipPath><g class="gr-riding" clip-path="url(#gr-lane)">${parts}</g>`,
    motor(), collector(),
  ],
});
// Points as steps from the last one, in tenths. The same drawing in about half the bytes.
const n = (value) => String(+(value / 10).toFixed(1)).replace(/^(-?)0\./, "$1.");
const relative = (d) => {
  if (/[^MLZ\d\s.,-]/.test(d)) return d;
  let [x, y] = [0, 0];
  let out = "";
  for (const [, op, ax, ay] of d.matchAll(/([MLZ])(?:(-?[\d.]+)[ ,](-?[\d.]+))?/g)) {
    if (op === "Z") { out += "z"; continue; }
    const [nx, ny] = [Math.round(ax * 10), Math.round(ay * 10)];
    out += op === "M" ? `M${n(nx)} ${n(ny)}` : `l${n(nx - x)} ${n(ny - y)}`;
    [x, y] = [nx, ny];
  }
  return out.replace(/ -/g, "-");
};
const small = svg.replace(/ d="([^"]+)"/g, (_, d) => ` d="${relative(d)}"`);
const model = {
  axes: { x: k.axisVector(P, [1, 0, 0]), y: k.axisVector(P, [0, 1, 0]), z: k.axisVector(P, [0, 0, 1]) },
  knob: at([KNOB[0], KNOB[1], 28.6]),
  top: TOP, start: IN[0], edge: IN[1], end: COLLECT.x + 30, gap: GAP, beltWidth: BELT_W,
  rounds: rounds.map((round) => round.map(({ name, w, size }) => ({ name, size, long: Math.min(w, LONGEST) }))),
};
writeFileSync(join(here, "grader.svg"), small);
writeFileSync(join(here, "grader.json"), `${JSON.stringify(model, null, 1)}\n`);
console.log("grader.svg", Math.round(small.length / 1024), "KB,", (svg.match(/class="iso-solid/g) ?? []).length, "solids", JSON.stringify(rounds.map((r) => r.map((c) => c.size))));
