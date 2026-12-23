// A coin sorter for key presses, the machine in "The shortcut kept dying".
//
// Every key press is a disc rolling down one track to the typewriter. A
// keyboard hook is the arm that comes down across the track: each disc stops
// until Likh answers, and the dial is how long Windows waits. A system hotkey is
// a gap in the track that only the shortcut's smaller disc falls through.
//
//   node src/stories/likh/sorter.build.mjs   writes sorter.svg beside this file
//
// Sorter.astro moves the parts. It reads the numbers it needs from data-geo, so
// the drawing and the model share one set of measurements.
import { writeFileSync } from "node:fs";
import * as k from "../../../scripts/anatomy/iso-kit.mjs";
import * as G from "../../../scripts/anatomy/lathe.mjs";

const WIDTH = 760;
const HEIGHT = 470;

const PLATE = { x: -150, y: -84, w: 300, d: 146, r: 10 };
const PLATE_H = 9;
const FOOT_H = 5;

// The track: where a disc starts, the slope, and the gap Likh sits under.
const MOUTH = -106;
const END = 98;
const SLOPE = 0.13;
const floorAt = (x) => 74 - SLOPE * (x - MOUTH);
const GAP = [-5, 13];
const BLADE = 13.5;
const BLADE_LIFT = 27;
const DISC = { key: 12, cut: 7.5 };
const HALF = 3;
const POST_X = 14.5;
const ARM_Z = 104;
const ARM_H = 6;
const PAN_Z = ARM_Z + ARM_H + 4;
const GATE_BACK = -38;
const DIAL_R = 10;
const PILL = { x: -30, y: 15, w: 66, d: 31, r: 15.5 };
const PILL_H = 13;
const PINS = 7;
const PIN_RISE = 15;
const WEIGHT_PARK = [66, 40, 0];

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [-146, -20, 112], [POST_X, 0, 160]],
  WIDTH,
  HEIGHT,
  { pad: 26, azimuth: 57 },
);

const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points.map(at), style);
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const box = (x, y, z, w, d, h, r = 1, bevel = 0) => k.slabOf({ x, y, w, d, r }, z, h, P, 4, bevel);
const alongY = (x = 0, z = 0) => G.frameOf([x, 0, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
const alongX = (y = 0, z = 0) => G.frameOf([0, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
// A piece of the sloping track: x from a to b, y from y0 to y1, and its height
// above the running surface from low to high.
const ramp = (a, b, y0, y1, low, high) =>
  G.prismOf(alongY(), [[a, floorAt(a) + low], [b, floorAt(b) + low], [b, floorAt(b) + high], [a, floorAt(a) + high]], y0, y1, P);
const part = (name, body, extra = "") => `<g class="${name}"${extra}>${Array.isArray(body) ? body.join("") : body}</g>`;

function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 24))) {
    out.push(S(k.cylinder(x, y, 8, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "faint" }));
  const screws = k.corners(PLATE, 13);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.6, 0, P, 18)).join(""), { tone: "lo" }), D(screws.map(([x, y]) => [x, y, 0]), { size: 0.6 }));
  // The two rails the arm slides away on, with a stop at the far end.
  for (const x of [POST_X - 11, POST_X + 7]) out.push(S(box(x, -78, 0, 4, 60, 2.4), { tone: "mid" }), D([[x + 2, -75, 2.4], [x + 2, -21, 2.4]], { size: 0.45 }));
  out.push(S(box(POST_X - 13, -82, 0, 26, 4, 6, 1), { tone: "mid" }), D([[POST_X - 9, -80, 6], [POST_X + 9, -80, 6]], { size: 0.45 }));
  // Where the weight waits.
  out.push(S(k.cylinder(WEIGHT_PARK[0], WEIGHT_PARK[1], 12, 0, 1.2, P, 40), { tone: "lo", crease: "none" }), L(k.ring(WEIGHT_PARK[0], WEIGHT_PARK[1], 10.2, 1.2, P, 36), { tone: "faint" }));
  // A maker's plate, front left of the pill.
  const tag = { x: -74, y: 40, w: 28, d: 14, r: 1.5 };
  out.push(S(k.slabOf(tag, 0, 0.8, P, 4), { tone: "lo", crease: "none" }), L(k.planOutline(k.insetPlan(tag, 1.6), 0.8, P, 4), { tone: "faint" }));
  out.push(L([[5, 18], [8, 22], [11, 14]].map(([dy, w]) => k.lineOnTop([tag.x + 4, tag.y + dy - 1], [tag.x + 4 + w, tag.y + dy - 1], 0.8, P)).join(""), { tone: "lo", free: true }));
  return out.join("");
}

// Where the discs come from: a magazine with a slot in its side.
function magazine() {
  const out = [];
  out.push(S(box(-146, -20, 0, 40, 40, 8, 3, 0.8), { tone: "mid" }));
  out.push(S(box(-144, -18, 8, 38, 36, 96, 3, 1), { tone: "mid", inner: L(k.sideSeam({ x: -144, y: -18, w: 38, d: 36, r: 3 }, 50, P, 4) + k.sideSeam({ x: -144, y: -18, w: 38, d: 36, r: 3 }, 97, P, 4), { tone: "faint" }) }));
  // The slot, a little taller than the biggest disc.
  const z = floorAt(MOUTH);
  const mouth = [[MOUTH, -4.5, z], [MOUTH, 4.5, z], [MOUTH, 4.5, z + 26], [MOUTH, -4.5, z + 26]].map(at);
  out.push(`<path class="iso-shade" data-shade="0" d="${k.pathOf(mouth, true)}"/>`, L(k.pathOf(mouth, true), { tone: "mid" }));
  out.push(D([[MOUTH, -11, z + 22], [MOUTH, 11, z + 22], [MOUTH, -11, 16], [MOUTH, 11, 16]], { size: 0.6 }));
  // Louvres on the long face.
  for (let i = 0; i < 5; i++) {
    const v = 22 + i * 5;
    out.push(L(k.pathOf([[-137, 18, v], [-115, 18, v], [-115, 18, v + 2], [-137, 18, v + 2]].map(at), true), { tone: "lo" }));
  }
  // Lid, and the knob that opens it.
  out.push(S(box(-146, -20, 104, 42, 40, 3.5, 3.5, 0.8), { tone: "mid" }));
  out.push(L(k.planOutline({ x: -142, y: -16, w: 34, d: 32, r: 2 }, 107.5, P, 4), { tone: "faint" }));
  out.push(D(k.corners({ x: -146, y: -20, w: 42, d: 40 }, 6).map(([x, y]) => [x, y, 107.5]), { size: 0.5 }));
  out.push(S(k.cylinder(-125, 0, 7, 107.5, 1.4, P, 32), { tone: "mid" }), S(k.cylinder(-125, 0, 5, 108.9, 5, P, 32, 0.6), { tone: "mid" }), L(k.knurl(-125, 0, 5, 108.9, 113.9, 26, P), { tone: "lo" }));
  return out.join("");
}

function keyboard() {
  const out = [];
  const body = { x: -144, y: 26, w: 56, d: 28, r: 4 };
  out.push(S(k.slabOf(body, 0, 9, P, 6, 1), { tone: "mid", inner: L(k.sideSeam(body, 3, P, 6), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(body, 2.5), 9, P, 6), { tone: "faint" }));
  const cap = (x, w, name) => {
    const well = { x: x - 1.5, y: 31.5, w: w + 3, d: 17, r: 2.5 };
    out.push(`<path class="iso-shade" data-shade="0" d="${k.planOutline(well, 9, P, 5)}"/>`, L(k.planOutline(well, 9, P, 5), { tone: "lo" }));
    out.push(part(`lk-key lk-key-${name}`, [S(box(x, 33, 9, w, 14, 6, 2.2, 0.8), { tone: "hi", crease: "lo" }), L(k.planOutline({ x: x + 2, y: 34.6, w: w - 4, d: 10, r: 1.6 }, 15, P, 5), { tone: "faint" })]));
  };
  cap(-139, 14, "key");
  cap(-119, 26, "cut");
  return out.join("");
}

function supports() {
  const out = [];
  for (const x of [-78, 62]) {
    const top = floorAt(x) - 5;
    out.push(S(k.cylinder(x, 0, 8, 0, 2.4, P, 32), { tone: "mid" }), S(k.cylinder(x, 0, 5, 2.4, 4, P, 28), { tone: "mid" }));
    out.push(D([[x - 5.8, 3, 2.4], [x + 5.4, 3, 2.4], [x + 2, 6.6, 2.4]], { size: 0.45 }));
    out.push(S(k.cylinder(x, 0, 3, 6.4, top - 6.4, P, 24), { tone: "mid", crease: "none" }));
    out.push(L(k.sideArc(x, 0, 3, top - 9, P, 14) + k.sideArc(x, 0, 3, 14, P, 14), { tone: "faint" }));
    out.push(S(box(x - 8, -8, top - 4, 16, 16, 5, 1.5, 0.5), { tone: "mid" }));
  }
  return out.join("");
}

// Likh, under the gap: a cup for the disc and the pill, its bars seven pins.
const cupBack = () => S(box(-9, -9, 0, 26, 5, 15, 1.5), { tone: "mid" }) + S(box(-9, -4, 0, 4, 8, 15, 0), { tone: "mid" });
const cupFront = () => S(box(13, -4, 0, 4, 8, 15, 0), { tone: "mid" }) + S(box(-9, 4, 0, 26, 5, 15, 1.5), { tone: "mid" }) + D([[-5, 9, 8], [13, 9, 8]], { size: 0.5 });

function pill() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PILL, 0, 1, P)}" style="filter:blur(5px)"/>`];
  out.push(S(k.slabOf(PILL, 0, 3, P, 14), { tone: "mid" }));
  out.push(part("lk-body", S(k.slabOf(k.insetPlan(PILL, 1), 3, PILL_H - 3, P, 14), { tone: "hi", crease: "lo" })));
  const y = PILL.y + PILL.d / 2;
  for (let i = 0; i < PINS; i++) {
    const x = PILL.x + PILL.w / 2 + (i - 3) * 6.6;
    const hole = k.circleRing(x, y, 2.3, 28).map(([a, b]) => at([a, b, PILL_H]));
    const open = k.extrude(k.circleRing(x, y, 2.6, 28), PILL_H, PIN_RISE + 6, P).fill;
    out.push(`<path class="iso-shade" data-shade="0" d="${k.pathOf(hole, true)}"/>`, L(k.pathOf(hole, true), { tone: "lo" }));
    out.push(`<clipPath id="lk-pin-${i}"><path d="${open}"/></clipPath><g clip-path="url(#lk-pin-${i})">${part("lk-pin", S(k.cylinder(x, y, 2.2, PILL_H - PIN_RISE - 4, PIN_RISE + 4.6, P, 24), { tone: "hi", crease: "none" }))}</g>`);
  }
  return out.join("");
}

function disc(name) {
  const r = DISC[name];
  const F = alongY();
  const face = k.sideMatrix([0, HALF], 0, P, "left");
  const holes = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2;
    return `<circle class="iso-line" data-tone="mid" cx="${(Math.cos(a) * r * 0.55).toFixed(2)}" cy="${(Math.sin(a) * r * 0.55).toFixed(2)}" r="${(r * 0.15).toFixed(2)}"/>`;
  });
  const rim = `<circle class="iso-line" data-tone="lo" r="${(r * 0.82).toFixed(2)}"/><circle class="iso-line" data-tone="mid" r="${(r * 0.18).toFixed(2)}"/>`;
  return part(`lk-disc lk-disc-${name}`, [S(G.disc(-HALF, HALF, r, F, P), { tone: "hi", crease: "lo" }), `<g transform="${face}"><g class="lk-spin">${rim}${holes.join("")}</g></g>`]);
}

// The arm. Its post stands behind the track, the rest hangs over it.
function gateLow() {
  const out = [S(box(POST_X - 13, -46, 2.4, 26, 24, 5, 2, 0.6), { tone: "mid" })];
  out.push(D(k.corners({ x: POST_X - 13, y: -46, w: 26, d: 24 }, 3.4).map(([x, y]) => [x, y, 7.4]), { size: 0.5 }));
  out.push(S(k.cylinder(POST_X, -33, 6.4, 7.4, 4, P, 30), { tone: "mid" }), S(k.cylinder(POST_X, -33, 4, 11.4, ARM_Z - 11.4, P, 28), { tone: "mid", crease: "none" }));
  out.push(L([20, 86, 96].map((z) => k.sideArc(POST_X, -33, 4, z, P, 16)).join(""), { tone: "faint" }));
  return out.join("");
}

function gateHigh() {
  const z = floorAt(POST_X);
  const blade = [];
  blade.push(S(box(BLADE, -6.4, z + 0.6, 2.4, 13, 17, 0.6), { tone: "hi", crease: "lo" }));
  blade.push(D([[BLADE + 2.4, -4, z + 14], [BLADE + 2.4, 4, z + 14]], { size: 0.45 }));
  blade.push(S(box(BLADE - 1.6, -3, z + 17.6, 5.6, 6, 4, 1), { tone: "mid" }));
  blade.push(S(k.cylinder(POST_X, 0, 1.7, z + 21.6, ARM_Z - z - 21.6, P, 18), { tone: "mid", crease: "none" }));
  const pan = [];
  pan.push(S(k.cylinder(POST_X, 0, 1.7, ARM_Z + ARM_H - BLADE_LIFT - 4, PAN_Z - ARM_Z - ARM_H + BLADE_LIFT + 4, P, 18), { tone: "mid", crease: "none" }));
  pan.push(S(k.cylinder(POST_X, 0, 10.4, PAN_Z, 1.6, P, 44, 0.5), { tone: "mid" }), L(k.ring(POST_X, 0, 8.4, PAN_Z + 1.6, P, 36), { tone: "faint" }));
  const out = [part("lk-blade", blade)];
  // The rod slides down through the arm, so only what's above its bushing shows.
  const arm = { x: POST_X - 6, y: -41, w: 12, d: 50, r: 3 };
  out.push(S(k.slabOf(arm, ARM_Z, ARM_H, P, 6, 0.8), { tone: "mid" }), L(k.planOutline(k.insetPlan(arm, 2), ARM_Z + ARM_H, P, 6), { tone: "faint" }));
  out.push(S(k.cylinder(POST_X, -33, 5, ARM_Z + ARM_H, 2.4, P, 28), { tone: "mid" }), D([[POST_X, -33, ARM_Z + ARM_H + 2.4]], { size: 0.6 }));
  out.push(D([[POST_X - 3.5, -22, ARM_Z + ARM_H], [POST_X + 3.5, -22, ARM_Z + ARM_H], [POST_X, -14, ARM_Z + ARM_H]], { size: 0.45 }));
  out.push(S(k.cylinder(POST_X, 0, 3.6, ARM_Z + ARM_H, 2, P, 24), { tone: "mid" }));
  const above = k.extrude(k.circleRing(POST_X, 0, 11, 40), ARM_Z + ARM_H + 2, BLADE_LIFT + 14, P).fill;
  out.push(`<clipPath id="lk-rod"><path d="${above}"/></clipPath><g clip-path="url(#lk-rod)">${part("lk-pan", pan)}</g>`);
  // Windows' patience, on the front of the arm.
  const F = G.frameOf([POST_X, 9, ARM_Z + 1], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  out.push(S(G.disc(0, 5, DIAL_R, F, P), { tone: "hi", crease: "lo" }), L(G.circleOf(F, 5, DIAL_R - 1.6, P), { tone: "lo" }));
  const tick = (i, inner) => {
    const a = Math.PI / 2 - (i / 12) * Math.PI * 2;
    const spot = (r) => at([POST_X + Math.cos(a) * r, 14, ARM_Z + 1 + Math.sin(a) * r]);
    return k.pathOf([spot(inner), spot(DIAL_R - 1.6)]);
  };
  out.push(L([1, 2, 4, 5, 7, 8, 10, 11].map((i) => tick(i, 6.9)).join(""), { tone: "lo" }), L([3, 6, 9].map((i) => tick(i, 6)).join(""), { tone: "mid" }));
  const face = k.sideMatrix([POST_X, 14], ARM_Z + 1, P, "left");
  out.push(`<g transform="${face}"><path class="iso-line" data-tone="hi" d="M0 -8.4V-5.4" style="stroke-width:1.6"/><path class="lk-spent"/><path class="iso-line lk-needle" data-tone="lit" data-free="start" d="M0 1.8V-6.4" style="stroke-width:1.4"/><circle class="iso-wire-end" r="1.1"/></g>`);
  return out.join("");
}

// The end of the track: a hopper, and the page the keys land on.
const PAGE = { x: 97, y: 13, w: 48, z: 26, h: 58 };
const ROWS = 4;
const COLS = 9;
function typewriter() {
  const out = [];
  out.push(S(box(94, -28, 0, 54, 60, 7, 4, 1), { tone: "mid" }));
  out.push(D(k.corners({ x: 94, y: -28, w: 54, d: 60 }, 5).map(([x, y]) => [x, y, 7]), { size: 0.5 }));
  out.push(S(box(98, -20, 7, 46, 30, 60, 3, 1), { tone: "mid", inner: L(k.sideSeam({ x: 98, y: -20, w: 46, d: 30, r: 3 }, 60, P, 4), { tone: "faint" }) }));
  out.push(L(k.planOutline({ x: 103, y: -15, w: 36, d: 20, r: 2 }, 67, P, 4), { tone: "faint" }));
  out.push(D([[102, -16, 67], [140, -16, 67], [102, 6, 67], [140, 6, 67]], { size: 0.45 }));
  // The page stands in front of the hopper, rolled round the platen below it.
  out.push(part("lk-page", [
    S(G.prismOf(alongY(), [[PAGE.x, PAGE.z], [PAGE.x + PAGE.w, PAGE.z], [PAGE.x + PAGE.w, PAGE.z + PAGE.h], [PAGE.x, PAGE.z + PAGE.h]], PAGE.y, PAGE.y + 0.8, P), { tone: "hi", crease: "none" }),
    `<g transform="${k.sideMatrix([PAGE.x, PAGE.y + 0.8], PAGE.z + PAGE.h, P, "left")}">${Array.from({ length: ROWS * COLS }, (_, i) => {
      const x = 5 + (i % COLS) * 4.3;
      const y = 9 + Math.floor(i / COLS) * 7.4;
      return `<g class="lk-mark"><path class="lk-ink" d="M${x} ${y}h2.6"/><path class="lk-space" d="M${x} ${y - 1.6}v2.2h2.7v-2.2"/></g>`;
    }).join("")}</g>`,
  ]));
  const F = alongX(20, 25);
  out.push(S(box(98, 12, 7, 6, 16, 16, 1.5, 0.5), { tone: "mid" }));
  out.push(S(G.disc(95, 99, 4.6, F, P), { tone: "mid" }), S(G.disc(99, 144, 6.4, F, P), { tone: "mid", crease: "lo" }));
  out.push(S(box(139, 12, 7, 6, 16, 16, 1.5, 0.5), { tone: "mid" }), D([[145, 16, 12], [145, 24, 12]], { size: 0.45 }));
  out.push(S(G.disc(146, 148, 3, F, P), { tone: "mid" }), S(G.disc(148, 153, 7, F, P), { tone: "mid", crease: "lo" }), L(G.ribsOf(F, 148, 153, 7, 26, P), { tone: "lo" }));
  out.push(S(box(104, 28, 7, 34, 3, 3, 0.8), { tone: "lo" }));
  return out.join("");
}

function weight() {
  const out = [`<path class="iso-halo" d="${k.haloOf({ x: -8, y: -8, w: 16, d: 16, r: 8 }, 1.2, 0.1, P)}" style="filter:blur(4px)"/>`];
  out.push(S(k.cylinder(0, 0, 9, 1.2, 10.8, P, 36), { tone: "hi", crease: "lo", inner: L(k.sideArc(0, 0, 9, 3.6, P, 24) + k.sideArc(0, 0, 9, 9.6, P, 24), { tone: "faint" }) }));
  out.push(S(k.cylinder(0, 0, 3, 12, 2.4, P, 24), { tone: "hi", crease: "none" }), S(k.cylinder(0, 0, 4.6, 14.4, 3.2, P, 28, 0.6), { tone: "hi", crease: "lo" }));
  return part("lk-weight", out, ` transform="${k.translateAlong(P, WEIGHT_PARK)}"`);
}

const wallRivets = (from, to) => {
  const spots = [];
  for (let x = from; x <= to; x += 16) spots.push([x, -6, floorAt(x) + 9.5]);
  return D(spots, { size: 0.45 });
};

const heldX = BLADE - DISC.cut;
const held = k.translateAlong(P, [heldX, 0, floorAt(heldX) + DISC.cut * Math.hypot(1, SLOPE)]);
// Discs leave the magazine through its slot, so nothing left of it is drawn.
const mouthX = at([MOUTH, HALF, 0])[0];

const body = part(
  "lk-sorter",
  [
    plate(),
    magazine(),
    part("lk-gate-low", gateLow()),
    supports(),
    cupBack(),
    S(ramp(MOUTH, GAP[0], -8, 8, -5, 0), { tone: "mid" }),
    part("lk-door", S(ramp(GAP[0], GAP[1], -7, 6, -2.6, 0), { tone: "hi", crease: "lo" })),
    S(ramp(MOUTH, GAP[1], -8, -6, 0, 12), { tone: "mid" }),
    wallRivets(-98, 8),
    `<g data-slot="fall"></g>`,
    cupFront(),
    S(ramp(GAP[1], END, -8, 8, -5, 0), { tone: "mid" }),
    S(ramp(GAP[1], END, -8, -6, 0, 12), { tone: "mid" }),
    wallRivets(24, 92),
    pill(),
    `<clipPath id="lk-mouth"><path d="M${mouthX.toFixed(1)} 0H${WIDTH}V${HEIGHT}H${mouthX.toFixed(1)}Z"/></clipPath><g clip-path="url(#lk-mouth)" data-slot="near">${disc("cut").replace('class="lk-disc lk-disc-cut"', `class="lk-disc lk-disc-cut" transform="${held}"`)}${disc("key").replace('class="lk-disc lk-disc-key"', 'class="lk-disc lk-disc-key" visibility="hidden"')}</g>`,
    part("lk-gate-high", gateHigh()),
    `<g data-slot="far"></g>`,
    S(ramp(MOUTH, GAP[0], 6, 8, 0, 3), { tone: "mid" }),
    S(ramp(GAP[1], END, 6, 8, 0, 3), { tone: "mid" }),
    keyboard(),
    typewriter(),
    weight(),
  ],
  ` data-geo='${JSON.stringify({
    x: k.axisVector(P, [1, 0, 0]),
    y: k.axisVector(P, [0, 1, 0]),
    z: k.axisVector(P, [0, 0, 1]),
    mouth: MOUTH,
    end: END,
    slope: SLOPE,
    top: 74,
    gap: GAP,
    blade: BLADE,
    lift: BLADE_LIFT,
    disc: DISC,
    back: GATE_BACK,
    rise: PIN_RISE,
    park: WEIGHT_PARK,
    pan: [POST_X, 0, PAN_Z + 0.4],
    marks: [ROWS, COLS],
  })}'`,
);

// The kit writes every point from the corner of the drawing. Steps from the last
// point say the same thing in about half the bytes.
const compact = (svg) =>
  svg.replace(/ d="((?:M[\d. -]+(?:L[\d. -]+)+Z?)+)"/g, (_, d) => {
    let px = 0;
    let py = 0;
    const short = (n) => String(n / 10).replace(/^(-?)0\./, "$1.");
    const pair = (x, y) => short(x) + (y < 0 ? "" : " ") + short(y);
    const steps = d.replace(/([ML])(-?[\d.]+) (-?[\d.]+)/g, (_, letter, a, b) => {
      const x = Math.round(a * 10);
      const y = Math.round(b * 10);
      const text = letter === "M" ? `M${pair(x, y)}` : `l${pair(x - px, y - py)}`;
      [px, py] = [x, y];
      return text;
    });
    return ` d="${steps}"`;
  });

const svg = compact(k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "A coin sorter. Two keys at the left release discs that roll down a sloping track to a typewriter at the right. An arm comes down across the track and stops each disc, with a dial on the front that runs out while a disc waits. Under the track, below a small trapdoor, sits a pill with seven pins.",
  body,
}));
writeFileSync(new URL("./sorter.svg", import.meta.url), svg);
console.log("sorter.svg", (svg.length / 1024).toFixed(0) + " KB", (svg.match(/iso-solid/g) ?? []).length + " solids");
