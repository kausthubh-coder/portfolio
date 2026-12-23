// Draws press.svg: the press line in Team.astro. Run it with
//   node src/stories/chitti/press.build.mjs
//
// One tray carries one bar, my message. The manager's head cuts it in three, rides
// along and presses the first piece itself while two helper heads press the others.
// A pin keeps the tray under them until every ram is up. A boom keeps it on the
// line until the button is pressed. Team.astro moves the parts.
import { writeFileSync } from "node:fs";
import * as k from "../../../scripts/anatomy/iso-kit.mjs";
import { tubePieces } from "../../../scripts/anatomy/tube.mjs";

const WIDTH = 760;
const HEIGHT = 452;
const PLATE = { x: -250, y: -62, w: 512, d: 128, r: 10 };
const P = k.fitProjection([...k.boxCorners(PLATE, -20, 0), [-208, -41, 128], [-185, 0, 138]], WIDTH, HEIGHT, { pad: 14, azimuth: 57 });

const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, tone = "lo", more) => k.lineSvg(d, { tone, ...more });
const D = (points, size = 0.5, tone = "mid") => k.dotsSvg(points.map((p) => k.iso(p, P)), { size, tone });
const box = (x, y, z, w, d, h, r = 1, tone = "mid", bevel = 0.5, more = {}) =>
  S(k.slabOf({ x, y, w, d, r }, z, h, P, r > 4 ? 8 : r > 1.6 ? 3 : 2, bevel), { tone, ...more });
const can = (x, y, z, r, h, tone = "mid", more = {}) => S(k.cylinder(x, y, r, z, h, P, r > 6 ? 24 : 12, more.bevel ?? 0), { tone, ...more });
const part = (name, body, extra = "") => `<g class="${name}"${extra}>${body.join("")}</g>`;

/* ---- what stands still ---------------------------------------------------- */

const base = () => {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -20, 12, P)}"/>`];
  const feet = [-228, 0, 236].flatMap((x) => [[x, -44], [x, 48]]).sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));
  for (const [x, y] of feet) out.push(can(x, y, -20, 9, 2, "lo"), can(x, y, -18, 7, 6));
  out.push(S(k.slabOf(PLATE, -12, 12, P, 8, 1.6), { tone: "mid", inner: L(k.sideSeam(PLATE, -8, P, 8), "faint") }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P)));
  const screws = k.corners(PLATE, 11);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.4, 0, P, 16)).join("")), D(screws.map(([x, y]) => [x, y, 0])));
  // A ruler along the front edge, and a label plate.
  out.push(box(-222, 48, 0, 250, 8, 0.8, 1, "lo", 0, { crease: "none" }));
  const ticks = k.topTicks(-218, 24, 5.5, 4, 48.8, 0.8, [2.4, 4.6], P);
  out.push(L(ticks.minor), L(ticks.major, "mid"));
  const plate = { x: 48, y: 44, w: 46, d: 14, r: 2 };
  out.push(box(plate.x, plate.y, 0, plate.w, plate.d, 0.8, 2, "lo", 0));
  out.push(L(k.planOutline(k.insetPlan(plate, 1.6), 0.8, P), "faint"));
  out.push(L([[52, 82, 48], [52, 76, 51], [52, 68, 54]].map(([a, b, y]) => k.lineOnTop([a, y], [b, y], 0.8, P)).join(""), "lo", { free: true }));
  out.push(D([[90, 48, 0.8], [90, 54, 0.8]], 0.45));
  return out;
};

const rails = () => {
  const out = [];
  for (let x = -236; x < 236; x += 26) out.push(box(x, -25, 0, 7, 50, 1.4, 1, "lo", 0, { crease: "none" }));
  for (const y of [-21, 16]) {
    out.push(box(-240, y, 1.4, 478, 5, 2.6, 0.8, "mid", 0.4));
    out.push(D(Array.from({ length: 18 }, (_, i) => [-229.5 + i * 26, y + 2.5, 4]), 0.42));
  }
  out.push(L(k.ring(26, 0, 4.4, 0, P, 20), "mid"));
  return out;
};

const BEAM = { from: -214, to: 32, y: -47, z: 96 };
const frame = () => {
  const out = [];
  for (const x of [-206, -112, 22]) {
    out.push(box(x - 11, -55, 0, 22, 26, 3, 2.5), D([[x - 8, -52, 3], [x + 8, -52, 3], [x - 8, -32, 3], [x + 8, -32, 3]], 0.45));
    out.push(box(x - 6, -48, 3, 12, 12, 7, 2));
    out.push(S(k.slabOf({ x: x - 4, y: -46, w: 8, d: 8, r: 1.4 }, 10, BEAM.z - 10, P, 3), { tone: "mid", crease: "none", inner: L([30, 34, 74].map((z) => k.sideSeam({ x: x - 4, y: -46, w: 8, d: 8, r: 1.4 }, z, P, 3)).join(""), "faint") }));
  }
  // Two braces, so the long beam looks like it could hold the heads.
  out.push(box(BEAM.from, BEAM.y, BEAM.z, BEAM.to - BEAM.from, 10, 12, 1.4, "mid", 0.8));
  const slot = { x: BEAM.from + 6, y: BEAM.y + 3.4, w: BEAM.to - BEAM.from - 12, d: 3.2, r: 1.6 };
  out.push(L(k.planOutline(slot, BEAM.z + 12, P, 4)));
  for (const x of [BEAM.from - 3, BEAM.to]) out.push(box(x, BEAM.y - 2, BEAM.z - 2, 4, 14, 16, 1.4), D([[x + 2, BEAM.y + 1, BEAM.z + 14], [x + 2, BEAM.y + 9, BEAM.z + 14]], 0.42));
  return out;
};

/* ---- the tray and the bar ------------------------------------------------- */

const TRAY = { x: -52, y: -27, w: 104, d: 54, r: 4 };
const tray = () => {
  const out = [];
  for (const x of [-44, 32]) for (const y of [-23, 14]) out.push(box(x, y, 4, 12, 9, 3, 1.4, "mid", 0));
  out.push(box(TRAY.x, TRAY.y, 7, TRAY.w, TRAY.d, 4, 4, "mid", 0.7));
  out.push(L(k.planOutline(k.insetPlan(TRAY, 4), 11, P), "faint"));
  out.push(D(k.corners(TRAY, 6).map(([x, y]) => [x, y, 11]), 0.45));
  // Lips that keep the pieces square.
  out.push(box(-48, -19, 11, 96, 2.6, 4, 0.8, "mid", 0));
  return out;
};
const piece = (i) => {
  const plan = { x: -13, y: -14, w: 26, d: 28, r: 1 };
  const out = [box(plan.x, plan.y, 11, plan.w, plan.d, 9, 1, "hi", 0.6, { crease: "lo" })];
  // What the press leaves on it: a small desk, seen from the front.
  const z = 20;
  const mark = [
    k.planOutline(k.insetPlan(plan, 3), z, P, 3),
    k.planOutline({ x: -8, y: -5, w: 16, d: 3, r: 0.6 }, z, P, 2),
    k.lineOnTop([-6, -2], [-6, 7], z, P),
    k.lineOnTop([6, -2], [6, 7], z, P),
    i === 1 ? k.lineOnTop([-6, 7], [6, 7], z, P) : "",
  ].join("");
  out.push(`<g class="stamp">${L(mark, "mid", { free: true })}</g>`);
  return part(`piece piece-${i}`, out);
};
const trayFront = () => [
  box(-48, 16.4, 11, 96, 2.6, 4, 0.8, "mid", 0),
  box(-3, 26.4, 7.6, 6, 4, 2.8, 0.8, "mid", 0),
  can(0, 32, 5.6, 3.4, 6),
  L(k.knurl(0, 32, 3.4, 5.6, 11.6, 20, P)),
];

/* ---- a press head, built over x = 0 --------------------------------------- */

const ram = (boss) => {
  const out = [];
  if (boss) {
    for (const x of [-14.6, 13]) out.push(box(x, -15, 40, 1.6, 30, 8, 0.4, "hi", 0));
    out.push(box(-15, -15, 48, 30, 30, 5, 2, "hi", 0.6, { crease: "lo" }));
    out.push(D([[-11, -11, 53], [11, -11, 53], [-11, 11, 53], [11, 11, 53]], 0.45));
  } else {
    out.push(can(0, 0, 46, 10.5, 3, "hi"), can(0, 0, 49, 8, 4, "hi", { crease: "lo" }));
  }
  out.push(can(0, 0, 53, 5, 3, "hi"), can(0, 0, 56, 3.6, 50, "hi", { crease: "none" }));
  return part("ram", out);
};
const head = (i) => {
  const boss = i === 0;
  const r = boss ? 10.5 : 9;
  const out = [box(-13, -51, 92, 26, 18, 20, 2, "mid", 0.7)];
  out.push(D([[-9, -48, 112], [9, -48, 112], [-9, -36, 112], [9, -36, 112]], 0.45));
  out.push(ram(boss));
  const body = k.cylinder(0, 0, r, 78, 20, P, 28);
  const ribs = [82, 85, 88].map((z) => k.sideArc(0, 0, r, z, P, 24)).join("");
  out.push(S(body, { tone: "mid", inner: L(ribs, "faint") }));
  out.push(box(-9, -34, 98, 18, 46, 9, 2.4, "mid", 0.7));
  out.push(L(k.planOutline({ x: -5, y: -30, w: 10, d: 14, r: 2 }, 107, P, 3), "faint"));
  return out;
};
const headTop = (i) => {
  const boss = i === 0;
  const r = boss ? 9.5 : 7.5;
  const tall = boss ? 15 : 11;
  const out = [];
  if (boss) {
    // Its job and its memory, plugged in while it reads.
    out.push(part("cards", [box(-9, -47, 112, 7, 9, 15, 1.2, "hi", 0.4), box(2, -47, 112, 7, 9, 15, 1.2, "hi", 0.4), D([[-5.5, -42.5, 127], [5.5, -42.5, 127]], 0.6)]));
  }
  const lid = 107 + tall;
  out.push(`<g clip-path="url(#flag-clip-${boss ? "boss" : "help"})">${part("flag", [can(0, 0, lid - 12, 1.6, 12, "hi"), can(0, 0, lid, 3.2, 2.4, "hi")])}</g>`);
  const can_ = k.cylinder(0, 0, r, 107, tall, P, 28, 0.6);
  const front = [
    S(can_, { tone: "mid" }),
    L(k.knurl(0, 0, r, 107 + tall - 5, 107 + tall, boss ? 40 : 32, P)),
    L(k.sideArc(0, 0, r, 107 + tall - 5, P, 24), "faint"),
    L(k.ring(0, 0, 3.4, 107 + tall, P, 20)),
  ];
  // The pin sits in the lid, so the lid is painted first and the pin over it.
  out.splice(boss ? 1 : 0, 0, ...front);
  return out;
};

/* The rod that carries a change to every head at once. */
const tube = (points, r, extra = {}) =>
  tubePieces(points, r, P, { maxLength: 400, spacing: 60, ...extra })
    .map((p) => `<path class="iso-fill" d="${p.body}"/><path class="tb-body" d="${p.body}"/>${p.shine ? `<path class="tb-shine" d="${p.shine}"/>` : ""}${p.shade ? `<path class="tb-shade" d="${p.shade}"/>` : ""}<path class="iso-line" data-tone="mid" d="${p.edges}"/>`)
    .join("");
const selector = () => {
  const out = [tube([[-222, -22, 112], [30, -22, 112]], 1.8)];
  for (const x of [-222, 30]) out.push(box(x - 2, -25, 109, 4, 6, 6, 1.4, "mid", 0));
  return out;
};

/* ---- the barrier and the button ------------------------------------------- */

const GATE = 120;
const gate = () => [
  box(GATE - 11, -56, 0, 22, 26, 3, 2.5),
  D([[GATE - 8, -53, 3], [GATE + 8, -53, 3], [GATE - 8, -33, 3], [GATE + 8, -33, 3]], 0.45),
  box(GATE - 7, -51, 3, 14, 16, 31, 2, "mid", 0.7),
  L(k.segment([GATE + 7, -47, 10], [GATE + 7, -39, 10], P) + k.segment([GATE + 7, -47, 14], [GATE + 7, -39, 14], P), "faint", { free: true }),
];
const boomAt = (degrees) => {
  const a = (degrees * Math.PI) / 180;
  const p = (s) => [GATE + 10, -42 + Math.cos(a) * s, 28 + Math.sin(a) * s];
  const stripes = [16, 28, 40, 52, 64].map((s) => tubeBand(p(s), p(s + 5))).join("");
  const nose = tube([p(-15), p(-5)], 4.6);
  const arm = tube([p(-6), p(82)], 2.3);
  const hub = `<path class="iso-fill" d="${k.sideRing([GATE + 11, -42, 28], 5, "x", P)}"/><path class="iso-line" data-tone="mid" d="${k.sideRing([GATE + 11, -42, 28], 5, "x", P)}"/>`;
  return nose + arm + `<g class="stripes">${stripes}</g>` + hub;
};
function tubeBand(from, to) {
  const [a, b] = [k.iso(from, P), k.iso(to, P)];
  return `<path class="band" d="${k.pathOf([a, b])}"/>`;
}
const FRAMES = 6;
const booms = Array.from({ length: FRAMES + 1 }, (_, i) => `<g class="boom" data-frame="${i}"${i ? ' style="display:none"' : ""}>${boomAt((i / FRAMES) * 80)}</g>`);

const rest = () => [box(GATE + 4, 33, 0, 14, 12, 3, 2), box(GATE + 7.6, 35.6, 3, 5, 7, 22, 1.4, "mid", 0)];
const BUTTON = [168, 46];
const button = () => {
  const [x, y] = BUTTON;
  const tops = [1.6, 3.2, 4.8, 6.4].map((r, i) => {
    const from = -0.4 - i * 0.18;
    return k.onTop(Array.from({ length: 15 }, (_, j) => [x + Math.sin(from + (j / 14) * (4.1 - i * 0.25)) * r, y - Math.cos(from + (j / 14) * (4.1 - i * 0.25)) * r]), 40, P);
  });
  return [
    box(x - 15, y - 13, 0, 30, 26, 3, 3, "mid", 0.6),
    D([[x - 12, y - 10, 3], [x + 12, y - 10, 3], [x - 12, y + 10, 3], [x + 12, y + 10, 3]], 0.45),
    box(x - 11, y - 10, 3, 22, 20, 27, 3, "mid", 0.8),
    can(x, y, 30, 9.6, 2.4),
    part("press-button", [S(k.cylinder(x, y, 7.8, 32.4, 7.6, P, 40, 0.8), { tone: "hi", crease: "lo", className: "watch-button" }), L(tops.join(""), "mid", { free: true })]),
  ];
};

const end = () => [
  box(242, -27, 0, 7, 54, 17, 1.6, "mid", 0.6),
  D([[245.5, -21, 17], [245.5, 0, 17], [245.5, 21, 17]], 0.45),
];
const bell = () => [
  can(222, -44, 0, 11, 3),
  can(222, -44, 3, 2.4, 13),
  part("bell", [can(222, -44, 14, 12, 4, "hi"), can(222, -44, 18, 10.4, 3, "hi"), can(222, -44, 21, 7, 2.4, "hi"), can(222, -44, 23.4, 2, 3.4, "hi")]),
];

/* ---- together, back to front ---------------------------------------------- */

const pinClip = k.cylinder(26, 0, 4, 0, 40, P, 24).fill;
const flagClip = (id, lid) => `<clipPath id="flag-clip-${id}"><path d="${k.cylinder(0, 0, 3.8, lid, 40, P, 16).fill}"/></clipPath>`;
const HEADS = [-185, -30, 2];
const place = (x) => `transform="${k.translateAlong(P, [x, 0, 0])}"`;
const vector = (by) => k.axisVector(P, by).map((n) => n.toFixed(4)).join(" ");

const body = [
  ...base(),
  ...rails(),
  ...frame(),
  ...gate(),
  ...bell(),
  `<g class="boom-back"></g>`,
  part("tray", [part("tray-body", tray()), part("bar", [piece(0), piece(1), piece(2)]), ...trayFront()], ` ${place(-185)}`),
  `<g clip-path="url(#pin-clip)"><g class="pin">${can(26, 0, 0, 3.6, 12, "hi")}</g></g>`,
  ...HEADS.map((x, i) => part(`head head-${i}`, head(i), ` ${place(x)}`)),
  part("selector", selector()),
  ...HEADS.map((x, i) => part(`head-top head-${i}`, headTop(i), ` ${place(x)}`)),
  ...end(),
  `<g class="boom-front">${booms.join("")}</g>`,
  ...rest(),
  part("ask", button()),
];

const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "A small press line. One tray carries one bar along two rails. A head cuts the bar in three, then all three pieces are pressed at once by three heads. A pin holds the tray until every head is up, and a barrier at the end holds it until a button is pressed.",
  body: [`<defs><clipPath id="pin-clip"><path d="${pinClip}"/></clipPath>${flagClip("boss", 122)}${flagClip("help", 118)}</defs>`, `<g class="press" data-ax="${vector([1, 0, 0])}" data-az="${vector([0, 0, 1])}">`, ...body, "</g>"],
});

// Paths as relative steps in tenths: the same drawing in half the bytes.
const n = (tenths) => (tenths / 10).toString().replace(/^(-?)0\./, "$1.");
const short = (d) =>
  d.replace(/[^MLZ]*[ML][^MLZ]*|Z/g, (all) => all).replace(/M[^M]*/g, (sub) => {
    const closed = /Z\s*$/.test(sub);
    const points = [...sub.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Math.round(m[1] * 10), Math.round(m[2] * 10)]);
    const kept = points.filter((q, i) => !i || q[0] !== points[i - 1][0] || q[1] !== points[i - 1][1]);
    const steps = kept.slice(1).map((q, i) => [q[0] - kept[i][0], q[1] - kept[i][1]]);
    const pair = ([x, y]) => `${n(x)}${y < 0 ? "" : " "}${n(y)}`;
    return `M${pair(kept[0])}${steps.length ? "l" + steps.map((q, i) => (i && q[0] >= 0 ? " " : "") + pair(q)).join("") : ""}${closed ? "Z" : ""}`;
  });
const small = svg
  .replace(/ d="([^"AaCcQqHhVv]*)"/g, (all, d) => (d ? ` d="${short(d)}"` : all))
  .replace(/<path[^>]* d=""[^>]*\/>/g, "");
writeFileSync(new URL("press.svg", import.meta.url), small);
console.log(`press.svg ${(small.length / 1024).toFixed(0)} KB, ${svg.match(/iso-solid/g).length} solids`);
