// Draws desk.svg: a mechanical day. The front channel is the plan, the shelf above it is where
// Claude's blocks wait over the hour they want, the tray at the back is Recently deleted.
// The cart is the clock; its bell only reaches blocks that sit in the channel.
//   node src/stories/kriyan/desk.build.mjs
import { writeFileSync } from "node:fs";
import * as k from "../../../scripts/anatomy/iso-kit.mjs";
import { disc, frameAlong, solidOf, sphereOf } from "../../../scripts/anatomy/lathe.mjs";

const WIDTH = 760;
const HEIGHT = 440;
const HOUR = 24; // x units an hour
const FROM = 9.5;
const TO = 17.75;
const X = (hour) => (hour - FROM) * HOUR;
const END = X(TO);

const BASE = { x: -26, y: -66, w: END + 82, d: 146, r: 9 };
const FOOT = 6;
const SLAB = 13;
const FLOOR = 4; // the channel's floor
const SHELF_Z = 30;
const BLOCK_H = 17;
const BLOCK_D = 24;
const DAY_Y = 18; // a seated block's back edge
const SHELF_Y = -20;
const TRAY_Y = -56;
const CART_Y = 58;
const LEVER = [END + 34, -4, 22];
const LEVER_LEN = 50;

const P = k.fitProjection(
  [...k.boxCorners(BASE, -SLAB - FOOT, 0), [LEVER[0], LEVER[1], LEVER[2] + LEVER_LEN + 8], [-10, TRAY_Y, SHELF_Z + BLOCK_H]],
  WIDTH,
  HEIGHT,
  { pad: 22, azimuth: 60, elevation: 32 },
);

const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points.map(at), style);
const slab = (x, y, w, d, z, h, style = {}, r = 1.2, bevel = 0) => S(k.slabOf({ x, y, w, d, r }, z, h, P, 3, bevel), { tone: "mid", ...style });
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const screws = (points, z, r = 1.9) =>
  L(points.map(([x, y]) => k.ring(x, y, r, z, P, 14)).join(""), { tone: "lo" }) +
  L(points.map(([x, y]) => k.lineOnTop([x - r * 0.6, y - r * 0.3], [x + r * 0.6, y + r * 0.3], z, P)).join(""), { tone: "lo" });

function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BASE, -SLAB - FOOT, SLAB, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(BASE, 20))) {
    out.push(S(k.cylinder(x, y, 8, -SLAB - FOOT, 2, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6, -SLAB - FOOT + 2, FOOT - 2, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(BASE, -SLAB, SLAB, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.sideSeam(BASE, -5, P), { tone: "faint" }));
  out.push(L(k.planOutline(k.insetPlan(BASE, 4.5), 0, P), { tone: "faint" }));
  out.push(screws(k.corners(BASE, 10), 0, 2.3));
  return out.join("");
}

function tray() {
  const out = [];
  const x = -10;
  const w = END + 20;
  out.push(slab(x, TRAY_Y - 5, w, BLOCK_D + 10, 0, SHELF_Z - 4, { tone: "lo" }, 2));
  // A back wall and two ends, lined with felt.
  out.push(slab(x, TRAY_Y - 5, w, 3, SHELF_Z - 4, 12, { tone: "mid" }, 1));
  out.push(slab(x, TRAY_Y - 2, 3, BLOCK_D + 4, SHELF_Z - 4, 10, { tone: "mid" }, 1));
  out.push(L(k.planOutline({ x: x + 6, y: TRAY_Y, w: w - 12, d: BLOCK_D, r: 2 }, SHELF_Z - 4, P), { tone: "faint", dotted: true }));
  return out.join("");
}
const trayEnd = () => slab(END + 7, TRAY_Y - 2, 3, BLOCK_D + 4, SHELF_Z - 4, 10, { tone: "mid" }, 1);

function shelf() {
  const out = [];
  out.push(slab(-10, SHELF_Y - 6, END + 20, BLOCK_D + 12, 0, SHELF_Z - 4, { tone: "mid" }, 2));
  out.push(slab(-10, SHELF_Y - 6, END + 20, BLOCK_D + 12, SHELF_Z - 4, 4, { tone: "mid" }, 2, 0.6));
  // Scribed hours, so a waiting block is seen to stand over the time it wants.
  for (let h = Math.ceil(FROM); h <= TO; h++) out.push(L(k.lineOnTop([X(h), SHELF_Y - 3], [X(h), SHELF_Y + BLOCK_D + 4], SHELF_Z, P), { tone: "faint" }));
  out.push(screws([[-5, SHELF_Y - 2], [END + 5, SHELF_Y - 2], [-5, SHELF_Y + BLOCK_D + 2], [END + 5, SHELF_Y + BLOCK_D + 2]], SHELF_Z, 1.6));
  // Four bolts through the front face.
  const face = SHELF_Y - 6 + BLOCK_D + 12;
  for (const h of [10.6, 12.6, 14.6, 16.6]) out.push(S(disc(0, 1.4, 2.6, frameAlong([X(h), face, 9], [0, 1, 0]), P), { tone: "lo" }));
  return out.join("");
}

// Pushes the waiting blocks: a bar on two rods that run through bushings at the shelf's ends.
function pusher() {
  const y = SHELF_Y - 4;
  const out = [];
  for (const x of [-4, END + 1]) {
    out.push(slab(x, y - 18, 3, 22, SHELF_Z + 3, 3, { tone: "mid", crease: "none" }, 0.6));
  }
  out.push(slab(-5, y, END + 10, 3, SHELF_Z + 1, 9, { tone: "mid" }, 0.8, 0.4));
  out.push(D([[-2.5, y + 1.5, SHELF_Z + 10], [END + 2.5, y + 1.5, SHELF_Z + 10]], { size: 0.8 }));
  return out.join("");
}

// The gate: it drops in front of the shelf when the lever says yes.
function gate() {
  const y = SHELF_Y + BLOCK_D + 6.6;
  const out = [];
  out.push(slab(-6, y, END + 12, 2.6, SHELF_Z - 6, 13, { tone: "mid" }, 0.8, 0.4));
  out.push(D([[2, y + 2.6, SHELF_Z + 1], [END - 2, y + 2.6, SHELF_Z + 1], [END / 2, y + 2.6, SHELF_Z + 1]], { size: 0.8 }));
  return out.join("");
}
function gateGuides() {
  const y = SHELF_Y + BLOCK_D + 6;
  return [-10, END + 6].map((x) => slab(x, y, 4, 5, 0, SHELF_Z + 10, { tone: "mid" }, 0.8, 0.5) + D([[x + 2, y + 2.5, SHELF_Z + 10]], { size: 0.8 })).join("");
}

function channel() {
  const out = [];
  out.push(slab(-10, DAY_Y - 4, END + 20, BLOCK_D + 9, 0, FLOOR, { tone: "mid" }, 1.5));
  for (let h = Math.ceil(FROM); h <= TO; h++) out.push(L(k.lineOnTop([X(h), DAY_Y - 2], [X(h), DAY_Y + BLOCK_D], FLOOR, P), { tone: "faint" }));
  out.push(slab(-10, DAY_Y - 4, 4, BLOCK_D + 9, FLOOR, 9, { tone: "mid" }, 1));
  return out.join("");
}
// The front lip and the ruler: in front of whatever sits in the channel.
function lip() {
  const y = DAY_Y + BLOCK_D + 1;
  const out = [slab(END + 6, DAY_Y - 4, 4, BLOCK_D + 9, FLOOR, 9, { tone: "mid" }, 1)];
  out.push(slab(-10, y, END + 20, 13, 0, 7, { tone: "mid" }, 1.2, 0.5));
  const ticks = k.topTicks(0, END, HOUR / 4, 4, y + 1.6, 7, [3, 6.5], P);
  // The ruler starts at half past nine, so whole hours sit on the other mark.
  const hours = [];
  for (let h = Math.ceil(FROM); h <= TO; h++) hours.push(k.lineOnTop([X(h), y + 1.6], [X(h), y + 9.5], 7, P));
  out.push(L(ticks.minor + ticks.major, { tone: "lo" }), L(hours.join(""), { tone: "hi" }));
  out.push(screws([[-6, y + 10], [END + 6, y + 10]], 7, 1.4));
  // Two rails for the cart.
  for (const ry of [CART_Y + 1, CART_Y + 12]) out.push(slab(-14, ry, END + 28, 2, 0, 2.4, { tone: "lo", crease: "none" }, 0.8));
  for (const x of [-17, END + 13]) out.push(slab(x, CART_Y - 1, 4, 17, 0, 6, { tone: "mid" }, 1, 0.4));
  return out.join("");
}

function block(hour, minutes, lit) {
  const w = (minutes / 60) * HOUR - 1.4;
  const x = X(hour) + 0.7;
  const out = [slab(x, 0, w, BLOCK_D, 0, BLOCK_H, { tone: "hi", crease: "lo", lit }, 1.6, 0.8)];
  out.push(L(k.planOutline({ x: x + 2.6, y: 2.6, w: w - 5.2, d: BLOCK_D - 5.2, r: 1 }, BLOCK_H, P, 3), { tone: "faint" }));
  // The pin the bell's finger catches.
  out.push(S(k.cylinder(x + 3.4, BLOCK_D - 5, 1.3, BLOCK_H, 4.6, P, 14), { tone: "hi", crease: "none", lit }));
  return out.join("");
}

// The clock: a cart on the front rail with a bell on its mast and a finger over the channel.
function cart() {
  const out = [];
  const y = CART_Y;
  for (const x of [-7, 7]) out.push(S(disc(0, 2, 3.4, frameAlong([x, y - 1.4, 5], [0, 1, 0]), P), { tone: "mid" }));
  out.push(slab(-11, y, 22, 14, 4.4, 5, { tone: "hi", crease: "lo" }, 2, 0.8));
  for (const x of [-7, 7]) out.push(S(disc(0, 2.2, 3.6, frameAlong([x, y + 14, 5], [0, 1, 0]), P), { tone: "hi" }));
  out.push(D([[-8.6, y + 2.6, 9.4], [8.6, y + 2.6, 9.4]], { size: 0.7 }));
  out.push(S(k.cylinder(0, y + 6, 2, 9.4, 25, P, 18), { tone: "hi", crease: "none" }));
  out.push(slab(-1.6, y - 24, 3.2, 31, 30, 2.6, { tone: "hi", crease: "none" }, 1.2));
  out.push(`<g class="finger">${slab(-0.8, y - 23.4, 1.6, 2.4, 22.6, 7.4, { tone: "hi", crease: "none" }, 0.4)}</g>`);
  const dome = [[0, 8.6], [1.2, 8.2], [4, 7.2], [6.4, 5], [7.6, 2.4], [8, 0.8]];
  out.push(`<g class="bell">${S(solidOf(dome, frameAlong([0, y + 6, 37], [0, 0, 1]), P, { steps: 40 }), { tone: "hi" })}${S(sphereOf([0, y + 6, 46], 1.5, P, { steps: 16 }), { tone: "hi" })}</g>`);
  const [bx, by] = at([0, y + 6, 40]);
  const arc = (r, a) => `M${(bx + r * Math.cos(a - 0.5)).toFixed(1)} ${(by + r * Math.sin(a - 0.5)).toFixed(1)}A${r} ${r} 0 0 1 ${(bx + r * Math.cos(a + 0.5)).toFixed(1)} ${(by + r * Math.sin(a + 0.5)).toFixed(1)}`;
  out.push(`<g class="waves">${L([22, 29].flatMap((r) => [arc(r, 0), arc(r, Math.PI)]).join(""), { tone: "lit" })}</g>`);
  return out.join("");
}

function leverBase() {
  const [x, y] = LEVER;
  const out = [];
  // The maker's plate, engraved with nothing to read.
  const plate = { x: x - 13, y: 38, w: 30, d: 20, r: 1.5 };
  out.push(S(k.slabOf(plate, 0, 0.9, P, 3), { tone: "lo", crease: "none" }));
  out.push(L([5, 9, 13].map((d, i) => k.lineOnTop([plate.x + 6, plate.y + d + 1], [plate.x + (i === 1 ? 24 : 18), plate.y + d + 1], 0.9, P)).join(""), { tone: "lo" }));
  out.push(D([[plate.x + 2.4, plate.y + 10, 0.9], [plate.x + 27.6, plate.y + 10, 0.9]], { size: 0.7 }));
  out.push(slab(x - 11, y - 16, 22, 32, 0, 5, { tone: "mid" }, 2.5, 0.7));
  out.push(screws([[x - 7.5, y - 12], [x + 7.5, y - 12], [x - 7.5, y + 12], [x + 7.5, y + 12]], 5, 1.5));
  out.push(slab(x - 6, y - 7, 4, 14, 5, 22, { tone: "mid" }, 1.6, 0.6));
  return out.join("");
}
function leverFront() {
  const [x, y, z] = LEVER;
  const F = frameAlong([x + 2, y, z], [1, 0, 0]);
  return slab(x + 2, y - 7, 4, 14, 5, 22, { tone: "mid" }, 1.6, 0.6) + S(disc(4, 6, 3.6, F, P), { tone: "mid" }) + S(disc(6, 7, 1.6, F, P), { tone: "lo" });
}
const ARM = k.segment(LEVER, [LEVER[0], LEVER[1], LEVER[2] + LEVER_LEN], P);
const TIP = at([LEVER[0], LEVER[1], LEVER[2] + LEVER_LEN]).map((n) => Math.round(n * 10) / 10).join(" ");
// Drawn round the drawing's own origin, so it can be put wherever the arm ends.
const knob = () => `<g transform="translate(${at([0, 0, 0]).map((n) => -n.toFixed(1)).join(" ")})">${S(sphereOf([0, 0, 0], 6, P), { tone: "hi" })}</g>`;

const DAY = [
  { id: "climb", hour: 10, minutes: 60 },
  { id: "s1", hour: 11.5, minutes: 90, lit: true },
  { id: "s2", hour: 14, minutes: 60, lit: true },
  { id: "call", hour: 15.5, minutes: 30 },
  { id: "s3", hour: 16.5, minutes: 45, lit: true },
];
const place = (y, z) => `transform="${k.translateAlong(P, [0, y, z])}"`;
const waiting = DAY.filter((b) => b.lit);

// The shelf hides the foot of what lies in the tray, so blocks in the tray are drawn before it.
const body = [
  base(),
  tray(),
  ...waiting.map((b) => `<g class="b" data-in="tray" data-b="${b.id}" ${place(TRAY_Y, SHELF_Z - 4)}>${block(b.hour, b.minutes, true)}</g>`),
  trayEnd(),
  shelf(),
  `<g class="pusher">${pusher()}</g>`,
  ...waiting.map((b) => `<g class="b" data-in="shelf" data-b="${b.id}" ${place(SHELF_Y, SHELF_Z)}>${block(b.hour, b.minutes, true)}</g>`),
  `<g class="gate">${gate()}</g>`,
  gateGuides(),
  channel(),
  ...DAY.map((b) => `<g class="b" ${b.lit ? `data-in="day" data-b="${b.id}"` : ""} ${place(DAY_Y, FLOOR)}>${block(b.hour, b.minutes, b.lit)}</g>`),
  lip(),
  leverBase(),
  `<g class="lever">${["lever-hit", "arm-edge", "arm"].map((c) => `<path class="${c}" d="${ARM}"/>`).join("")}<g class="knob-at" transform="translate(${TIP})">${knob()}</g></g>`,
  leverFront(),
  `<g class="cart" transform="${k.translateAlong(P, [X(10) - 10, 0, 0])}">${cart()}</g>`,
];
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "A long wooden day planner. Blocks sit in a channel along a ruler marked in hours. Three brighter blocks wait on a shelf behind it, each over its own hour, held by a gate. A lever at the right end lets them down into the channel or draws them back into a tray. A small cart with a bell runs along the ruler and rings only at blocks in the channel.",
  body,
});
writeFileSync(new URL("./desk.svg", import.meta.url), `${svg}\n`);

// What the page needs to move the parts, in the drawing's own units.
const v = (d) => k.axisVector(P, d).map((n) => Math.round(n * 1000) / 1000);
const origin = at([0, 0, 0]);
writeFileSync(
  new URL("./desk.json", import.meta.url),
  `${JSON.stringify(
    {
      x: v([1, 0, 0]), y: v([0, 1, 0]), z: v([0, 0, 1]),
      hour: HOUR, from: FROM, to: TO,
      day: [DAY_Y, FLOOR], shelf: [SHELF_Y, SHELF_Z], tray: [TRAY_Y, SHELF_Z - 4],
      lever: { pivot: at(LEVER).map((n) => Math.round(n * 10) / 10), length: LEVER_LEN },
      origin: origin.map((n) => Math.round(n * 10) / 10),
      blocks: DAY.map(({ id, hour, minutes, lit }) => ({ id, start: hour * 60, minutes, claude: Boolean(lit) })),
    },
    null,
    2,
  )}\n`,
);
console.log("desk.svg", Math.round(svg.length / 1024), "KB,", (svg.match(/class="iso-solid/g) ?? []).length, "solids");
