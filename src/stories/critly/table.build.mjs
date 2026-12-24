// The measuring table: a real page lies on the bed, and a gauge on a gantry crosses it. What the
// gauge has passed is fixed. The page itself is HTML (Table.astro), so this writes the drawing in
// two halves, under the page and over it, plus the matrix that lays the page down between them.
// The findings, and where each one sits, are the lint's own (measured.json).
//   node src/stories/critly/table.build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../../scripts/anatomy/iso-kit.mjs";
import * as G from "../../../scripts/anatomy/lathe.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const { states } = JSON.parse(readFileSync(join(here, "measured.json"), "utf8"));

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

/** One table, sized around the page that lies on it. `page` is in px, `half` is half its width on the table. */
function table({ page, half, width, azimuth, elevation, legs }) {
  const u = (half * 2) / page[0]; // table units per px of page
  const [A, B] = [half, (page[1] * u) / 2];
  const PLATE = { x: -(A + 40), y: -(B + 38), w: A * 2 + 88, d: B * 2 + 98, r: 10 };
  const view = { azimuth, elevation };
  // Measure first, then cut the canvas to the drawing, so nothing around it is empty.
  const corners = [...k.boxCorners(PLATE, -16, 0), [-A - 32, -B - 26, 25], [A + 32, -B - 26, 25], [0, -B - 34, 67], [A + 42, B + 36, 28], [A, -B - 34, 67], [-A, -B - 34, 67]];
  const size = k.fitProjection(corners, width, 4000, { pad: 6, ...view });
  const ys = corners.map((p) => k.iso(p, size)[1]);
  const H = Math.ceil(Math.max(...ys) - Math.min(...ys) + 22);
  const P = k.fitProjection(corners, width, H, { pad: 6, ...view });

  const S = (a, s) => k.solidSvg(a, s);
  const L = (d, s) => k.lineSvg(d, s);
  const byDepth = (ps) => [...ps].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
  const box = (x0, x1, y0, y1, z, h, tone = "mid", r = 1.5, bevel = 0.5, extra = {}) => S(k.slabOf({ x: x0, y: y0, w: x1 - x0, d: y1 - y0, r }, z, h, P, 5, bevel), { tone, ...extra });
  const face = (pts) => k.pointsAt(pts, P).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("") + "Z";
  const alongX = (y, z) => G.frameOf([0, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const screws = (pts, z, r = 2.2) =>
    L(pts.map(([x, y]) => k.ring(x, y, r, z, P, 18)).join(""), { tone: "lo" }) +
    L(pts.map(([x, y]) => k.lineOnTop([x - r * 0.6, y - r * 0.3], [x + r * 0.6, y + r * 0.3], z, P)).join(""), { tone: "mid" });
  const spread = (to, count) => Array.from({ length: count }, (_, i) => -to + (2 * to * i) / (count - 1));

  const SHEET = 21; // the top of the bed, where the page lies
  const RAIL = B + 22;
  const SCREW = B + 36;

  function base() {
    const o = [`<path class="iso-halo" d="${k.haloOf(PLATE, -16, 12, P)}"/>`];
    for (const [x, y] of byDepth(k.corners(PLATE, 22))) o.push(S(k.cylinder(x, y, 9, -16, 1.6, P, 30), { tone: "lo" }), S(k.cylinder(x, y, 7, -14.4, 3.4, P, 30), { tone: "mid" }));
    o.push(S(k.slabOf(PLATE, -11, 11, P, 9, 1.6), { tone: "mid", inner: L(k.sideSeam(PLATE, -7, P, 9), { tone: "faint" }) }), L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "faint" }), screws(k.corners(PLATE, 12), 0));
    return o.join("");
  }
  function rail(y) {
    const o = spread(A + 12, legs).map((x) => box(x - 8, x + 8, y - 8, y + 8, 0, 4, "mid", 2, 0.4));
    const plan = { x: -(A + 26), y: y - 5, w: A * 2 + 52, d: 10, r: 1.5 };
    o.push(S(k.slabOf(plan, 4, 15, P, 4, 0.7), { tone: "mid", inner: L(k.sideSeam(plan, 9, P, 4) + k.sideSeam(plan, 15, P, 4), { tone: "faint" }) }));
    o.push(L([-1.6, 1.6].map((d) => k.lineOnTop([-(A + 22), y + d], [A + 22, y + d], 19, P)).join(""), { tone: "faint" }));
    for (const x of [-(A + 29), A + 29]) o.push(box(x - 4, x + 4, y - 8, y + 8, 0, 25, "mid", 1.5, 0.5));
    return o.join("");
  }
  function bed() {
    const o = [];
    const legsAt = [-(A - 12), 0, A - 12].flatMap((x) => [-(B - 10), B - 10].map((y) => [x, y]));
    for (const [x, y] of byDepth(legsAt)) o.push(S(k.cylinder(x, y, 6, 0, 10, P, 24), { tone: "mid" }));
    const plan = { x: -(A + 12), y: -(B + 10), w: A * 2 + 24, d: B * 2 + 20, r: 5 };
    o.push(S(k.slabOf(plan, 10, 9, P, 6, 0.8), { tone: "mid", inner: L(k.sideSeam(plan, 14.5, P, 6), { tone: "faint" }) }));
    const t = k.topTicks(-A, A, 4, 7, -(B + 7.5), 19, [2, 4], P);
    const s = k.topTicks(-B, B, 4, 5, -(A + 9.5), 19, [2, 4], P, "y");
    o.push(L(t.minor + s.minor, { tone: "lo" }), L(t.major + s.major, { tone: "mid" }));
    o.push(S(k.slabOf({ x: -A, y: -B, w: A * 2, d: B * 2, r: 1.5 }, 19, 2, P, 4), { tone: "mid" }));
    return o.join("");
  }
  // Four thumb clips hold the page down, two on its long edge and one on each side.
  const clips = () =>
    [[-A * 0.8, B + 1, 0], [A * 0.8, B + 1, 0], [-A - 1, B * 0.57, 1], [A + 1, -B * 0.57, 1]]
      .map(([x, y, side]) => {
        const [w, d] = side ? [7, 6] : [6, 7];
        const pin = side ? [x + Math.sign(x) * 2, y] : [x, y + 2];
        return box(x - w, x + w, y - d, y + d, SHEET, 2.4, "mid", 2, 0.3) + S(k.cylinder(...pin, 2.6, SHEET + 2.4, 2, P, 20), { tone: "mid" });
      })
      .join("");
  // The screw that drives the gantry, and its hand wheel.
  function screw() {
    const F = alongX(SCREW, 12);
    const X = A + 28;
    const o = [
      box(-X - 6, -X + 6, SCREW - 7, SCREW + 7, 0, 20),
      S(G.disc(-X + 6, X - 6, 3, F, P), { tone: "mid", crease: "none" }),
      L(G.ribsOf(F, -X + 6, X - 6, 3, 2, P, { seams: true }) + Array.from({ length: Math.floor((X * 2 - 14) / 4) }, (_, i) => k.segment([-X + 8 + i * 4, SCREW + 2.7, 13.4], [-X + 9.6 + i * 4, SCREW + 1, 14.8], P)).join(""), { tone: "lo" }),
      box(X - 6, X + 6, SCREW - 7, SCREW + 7, 0, 20),
      S(G.disc(X + 6, X + 10, 4, F, P), { tone: "mid" }),
      S(G.disc(X + 10, X + 14, 15, F, P, 0.5), { tone: "hi" }),
      L(G.circleOf(F, X + 14, 11.5, P, 40) + G.circleOf(F, X + 14, 4, P, 24), { tone: "lo" }),
    ];
    // The holes and the handle turn with the page, so they get their own group and centre.
    const K = G.frameOf([0, SCREW, 22], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    o.push(k.dotsSvg(G.dotsOf(F, X + 14, 7.8, 6, P, { all: true }), { size: 1 }), S(G.disc(X + 14, X + 23, 2.4, K, P), { tone: "hi" }));
    return o.join("");
  }
  const post = (y) => box(-13, 13, y - 9, y + 9, 19, 9, "mid", 2, 0.6) + screws([[-9, y], [9, y]], 28, 1.8) + box(-6, 6, y - 5, y + 5, 28, 26, "mid", 1.2, 0.4);
  function gantryFront() {
    const y = RAIL;
    const plan = { x: -7, y: -(B + 34), w: 14, d: B * 2 + 68, r: 2 };
    const t = k.sideTicks(-(B + 26), B + 26, 4, 5, 7, 66, [3, 6], P, "y");
    return [
      box(-13, 13, y - 9, y + 9, 19, 9, "mid", 2, 0.6), box(-9, 9, y + 9, y + 20, 5, 16, "mid", 1.5, 0.4), screws([[-9, y], [9, y]], 28, 1.8), box(-6, 6, y - 5, y + 5, 28, 26, "mid", 1.2, 0.4),
      S(k.slabOf(plan, 54, 13, P, 5, 0.8), { tone: "hi" }), L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }),
      L(k.segment([7, -(B + 30), 57], [7, B + 30, 57], P), { tone: "faint" }), screws([-(B + 27), B + 27, -(B + 18), B + 18].map((v) => [0, v]), 67, 1.8),
    ].join("");
  }
  const at = (p) => k.iso(p, P);
  const probe = () =>
    box(7, 11, -11, 11, 50, 21, "hi", 1.5, 0.4) + k.dotsSvg([[11, -8, 67], [11, 8, 67], [11, -8, 53], [11, 8, 53]].map(at), { size: 0.9 }) +
    S(k.cylinder(13, 0, 4, 40, 18, P, 24, 0.4), { tone: "hi" }) + L(k.knurl(13, 0, 4, 50, 57, 26, P), { tone: "lo" }) +
    S(k.cylinder(13, 0, 2, 28, 12, P, 18), { tone: "mid" }) + S(k.cylinder(13, 0, 0.9, 22, 6, P, 12), { tone: "hi", lit: true });
  // Gauge blocks: the spacing scale, one block a step. 16 is the one that's lit.
  function blocks() {
    const steps = [4, 8, 12, 16, 24, 32].map((s) => [s, Math.max(5, s * 0.62)]);
    const long = steps.reduce((sum, [, w]) => sum + w + 9, 1);
    const from = -Math.min(A, long / 2 + 60);
    let x = from + 5;
    const o = [box(from, from + long, B + 43, B + 57, 0, 4, "mid", 2, 0.5)];
    for (const [s, w] of steps) {
      o.push(box(x, x + w, B + 45, B + 55, 4, 3 + s * 0.42, s === 16 ? "hi" : "mid", 0.8, 0.3, s === 16 ? { lit: true, className: "table-lit" } : {}));
      x += w + 9;
    }
    return o.join("");
  }

  const [X, Y] = [k.axisVector(P, [1, 0, 0]), k.axisVector(P, [0, 1, 0])];
  const beam = `<path class="table-beam" d="${face([[-1, -B, SHEET], [1.4, -B, SHEET], [1.4, B, SHEET], [-1, B, SHEET]])}"/>`;
  const figure = (className, body) => k.figureSvg({ width, height: H, label: "", className, body }).replace(/ d="([^"]+)"/g, (_, d) => ` d="${relative(d)}"`);
  const round = (list, to = 5) => list.map((v) => +v.toFixed(to));
  return {
    size: [width, H],
    page,
    unit: u,
    // Lays the flat page, in its own px, on the bed.
    matrix: round([X[0] * u, X[1] * u, Y[0] * u, Y[1] * u]),
    origin: round(at([-A, -B, SHEET]), 2),
    axes: { x: round(X), y: round(Y) },
    under: figure("table-under", [base(), rail(-RAIL), bed()]),
    over: figure("table-over", [clips(), `<g class="table-gauge">${post(-RAIL)}${beam}</g>`, rail(RAIL), screw(), `<g class="table-gauge">${gantryFront()}<g class="table-probe">${probe()}</g></g>`, blocks()]),
  };
}

// What the gauge finds, in the order it gets there: [across, down, rule, what it measured].
const said = ({ rule, actual }) => {
  if (rule === "text-contrast") return /^[\d.]+:1/.exec(actual)?.[0] ?? "can't tell";
  if (rule === "type-scale") return actual.replace("font-size ", "");
  if (rule === "font-family") return actual.replace("font-family ", "");
  if (rule === "spacing-scale") return [...new Set([...actual.matchAll(/([\d.]+)px/g)].map((m) => m[1]))].slice(0, 3).join(", ") + "px";
  if (rule === "letter-spacing") return /\+[\d.]+px/.exec(actual)[0];
  if (rule === "line-length") return /\d+ characters/.exec(actual)[0];
  if (rule === "nested-radius") return /radius [\d.]+px inside [\d.]+px/.exec(actual)[0].replace("radius ", "");
  if (rule === "transition-all") return "all, 300ms";
  if (rule === "icon-button-name") return "no name";
  return actual;
};
const found = (view, [w, h]) =>
  states[0].findings
    .filter((f) => f.at[view])
    .map((f) => {
      const [x, y, fw, fh] = f.at[view];
      return [Math.round(Math.min(w - 2, x + fw / 2)), Math.round(Math.min(h, y + fh / 2)), f.rule, said(f)];
    })
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);

const DESK = [1120, 700];
const PHONE = [390, 620];
const out = {
  desk: { ...table({ page: DESK, half: 112, width: 900, azimuth: 60, elevation: 43, legs: 5 }), found: found("desk", DESK) },
  phone: { ...table({ page: PHONE, half: 84, width: 374, azimuth: 70, elevation: 46, legs: 4 }), found: found("phone", PHONE) },
};
writeFileSync(join(here, "table.json"), `${JSON.stringify(out)}\n`);
for (const [name, t] of Object.entries(out)) console.log(name, t.size, t.matrix, Math.round((t.under.length + t.over.length) / 1024), "KB,", ((t.under + t.over).match(/class="iso-solid/g) ?? []).length, "solids,", t.found.length, "findings");
