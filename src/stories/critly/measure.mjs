// Runs the real Critly on every state of the made-up page (paperbird.mjs), saves what it said to
// measured.json, and shoots the page's pictures into shots/. The red marks are drawn over the
// elements Critly flagged, so a picture can't show a problem the run didn't find.
//   CRITLY=~/dev/critly/packages/critly node src/stories/critly/measure.mjs
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { launchBrowser } from "../../../scripts/browser.mjs";
import { FIXES, paperbird } from "./paperbird.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const shots = join(here, "shots");
const critly = resolve(process.env.CRITLY ?? "node_modules/@kausthubh/critly");
const cli = join(critly, "bin", "critly.js");
const css = readFileSync(join(here, "paperbird.css"), "utf8");
const files = {
  "/sora.woff2": readFileSync(join(here, "../../../public/fonts/sora-latin-variable.woff2")),
  "/mona.woff2": readFileSync(join(here, "mona-sans.woff2")),
  "/inter.woff2": readFileSync(join(here, "inter.woff2")),
};
const views = { desk: { width: 1120, height: 700 }, phone: { width: 390, height: 600 } };
const policy = {
  fonts: ["Sora"],
  typeScale: [14, 16, 20, 32, 40, 48, 72],
  spacing: [0, 2, 4, 8, 12, 16, 20, 24, 32, 48, 64],
  schemes: { light: {} },
  rules: { "spacing-scale": "error", "nested-radius": "error" },
};
// The last state is a redesign, so it brings its own typeface and sizes. Nothing else is looser.
const redesign = { fonts: ["Mona Sans"], typeScale: [14, 16, 20, 78, 112] };

const html = (fix) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Paperbird</title><style>
@font-face{font-family:Sora;font-weight:300 800;src:url(/sora.woff2)}
@font-face{font-family:"Mona Sans";font-weight:450 700;font-stretch:75% 100%;src:url(/mona.woff2)}
@font-face{font-family:"Critly Inter";font-weight:400 700;src:url(/inter.woff2)}
html,body{margin:0;background:${{ "": "#0b0b1e", k: "#ffc62e" }[fix] ?? "#fbfcfb"}}.pb{min-height:100vh}
${css}</style></head><body><div class="pb-host">${paperbird(fix)}</div></body></html>`;

const server = createServer((request, response) => {
  if (files[request.url]) return response.end(files[request.url]);
  const index = Number(new URL(request.url, "http://x").searchParams.get("fix"));
  response.setHeader("content-type", "text/html").end(html(FIXES[index] ?? ""));
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
const url = (index) => `http://127.0.0.1:${server.address().port}/?fix=${index}`;

const temp = mkdtempSync(join(tmpdir(), "critly-story-"));
const run = (command, index, viewports) => {
  const file = join(temp, "policy.json");
  writeFileSync(file, JSON.stringify({ ...policy, ...(FIXES[index] === "k" && redesign), viewports }));
  return new Promise((done, fail) =>
    execFile("node", [cli, command, url(index), "--policy", file, "--json", ...(command === "taste" ? ["--out", temp] : [])], { maxBuffer: 1e8 }, (error, out) => {
      if (error && error.code !== 1) return fail(new Error(out + error));
      done(JSON.parse(out));
    }),
  );
};

// ---- the runs ---------------------------------------------------------------

mkdirSync(shots, { recursive: true });
const states = [];
for (const [index, fix] of FIXES.entries()) {
  const report = await run("check", index, Object.values(views));
  const state = {
    fix,
    count: report.findings.length,
    exit: report.exitCode,
    findings: report.findings.map(({ rule, where, actual, fix, selector, runs }) => ({ rule, where, actual, fix, selector, runs })),
    taste: {},
  };
  // The page with nothing left to fix, and the redesign: what the taste pass says about each.
  if (index >= 4) {
    for (const [name, viewport] of Object.entries(views)) {
      const { boxes, focus } = (await run("taste", index, [viewport])).results[0];
      state.taste[name] = { boxes: boxes.count, deep: boxes.maxDepth, verdict: focus.verdict, ratio: focus.ratio, first: focus.ranked.slice(0, 2).map(({ where }) => where) };
      if (index === 4) await sharp(join(temp, `home-${viewport.width}.squint.png`)).webp({ quality: 90 }).toFile(join(shots, `squint-${name}.webp`));
    }
  }
  states.push(state);
  console.log(`[${fix || "slop"}]`, state.count, "findings, exit", state.exit, JSON.stringify(state.taste));
}
const version = JSON.parse(readFileSync(join(critly, "package.json"), "utf8")).version;
// The page only quotes findings from the first state. The others are there for their counts.
const saved = states.map(({ findings, ...state }, i) => (i ? state : { ...state, findings }));
writeFileSync(join(here, "measured.json"), `${JSON.stringify({ version, policy, states: saved }, null, 1)}\n`);

// ---- the pictures -----------------------------------------------------------

// Draws with a red pen: loops round things, lines under them, and a label. Everything is in the
// page's own px. `rule` has to be one Critly flagged on that element, or the script stops.
const pen = ({ marks, findings }) => {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.body.appendChild(document.createElementNS(NS, "svg"));
  svg.setAttribute("style", "position:absolute;inset:0;width:100%;height:100%;overflow:visible;z-index:9");
  const add = (tag, attrs, text) => {
    const el = svg.appendChild(document.createElementNS(NS, tag));
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    if (text) el.textContent = text;
    return el;
  };
  for (const { on, rule, how = "loop", label, at, size = 25, pad = 8, weight = 4 } of marks) {
    const target = document.querySelector(on);
    if (!findings.some((f) => f.rule === rule && [...document.querySelectorAll(f.selector)].includes(target))) throw new Error(`Critly didn't flag ${on} for ${rule}`);
    const r = target.getBoundingClientRect();
    const [x, y, w, h] = [r.x - pad, r.y - pad, r.width + pad * 2, r.height + pad * 2];
    const stroke = { fill: "none", stroke: "#ff5a3c", "stroke-width": weight, "stroke-linecap": "round", "stroke-linejoin": "round" };
    if (how === "loop") {
      // One stroke that overshoots where it started, the way a hand does it.
      const c = Math.min(w, h) * 0.5;
      add("path", { ...stroke, d: `M${x + w * 0.3} ${y - 2} C${x + c * 0.2} ${y - 3} ${x - 2} ${y + h * 0.2} ${x} ${y + h * 0.55} C${x + 1} ${y + h * 0.95} ${x + c * 0.5} ${y + h + 2} ${x + w * 0.5} ${y + h + 1} C${x + w - c * 0.4} ${y + h + 1} ${x + w + 3} ${y + h * 0.9} ${x + w + 1} ${y + h * 0.45} C${x + w - 1} ${y + h * 0.05} ${x + w - c * 0.6} ${y + 1} ${x + w * 0.22} ${y + 4}` });
    } else if (how === "line") {
      add("path", { ...stroke, d: `M${x + pad} ${r.bottom + 3} Q${x + w * 0.4} ${r.bottom + 7} ${x + w - pad} ${r.bottom + 1}` });
    } else if (how === "corner") {
      add("path", { ...stroke, d: `M${r.right - 46} ${r.bottom + 9} C${r.right - 8} ${r.bottom + 12} ${r.right + 11} ${r.bottom - 6} ${r.right + 8} ${r.bottom - 48}` });
    } else if (how === "gaps") {
      const kids = [...target.children].map((kid) => kid.getBoundingClientRect());
      kids.slice(1).forEach((kid, i) => {
        const [a, b, m] = [kids[i].right + 2, kid.left - 2, kid.top + kid.height / 2];
        add("path", { ...stroke, d: `M${a} ${m - 9}V${m + 9}M${b} ${m - 9}V${m + 9}M${a} ${m}H${b}` });
      });
    }
    if (!label) continue;
    const text = add("text", { x: at[0], y: at[1], fill: "#fff", "font-size": size, "font-weight": 600, "letter-spacing": "-0.01em", style: 'font-family:"Critly Inter"' }, label);
    const b = text.getBBox();
    const tag = add("rect", { x: b.x - size * 0.4, y: b.y - size * 0.12, width: b.width + size * 0.8, height: b.height + size * 0.24, rx: size * 0.32, fill: "#c23318" });
    svg.insertBefore(tag, text);
  }
};

const close = ".pb-x";
const pictures = [
  {
    name: "before-desk", state: 0, view: "desk",
    marks: [
      { on: close, rule: "hit-area", label: "too small to click", at: [832, 28] },
      { on: ".pb h1 em", rule: "font-family", pad: 2, label: "wrong typeface", at: [762, 282] },
      { on: ".pb-sub", rule: "line-length", how: "line", label: "line too long", at: [890, 342] },
      { on: ".pb-card p", rule: "text-contrast", pad: 3, label: "too faint to read", at: [98, 684] },
      { on: ".pb-card .pb-inner", rule: "nested-radius", how: "corner", label: "corners don't match", at: [400, 684] },
    ],
  },
  {
    name: "before-phone", state: 0, view: "phone",
    marks: [
      { on: close, rule: "hit-area", label: "too small to tap", at: [142, 27], size: 22 },
      { on: ".pb h1 em", rule: "font-family", pad: 2, label: "wrong typeface", at: [100, 326], size: 24 },
    ],
  },
  { name: "after-desk", state: 5, view: "desk" },
  { name: "after-phone", state: 5, view: "phone" },
  { name: "passed-desk", state: 4, view: "desk" },
  { name: "passed-phone", state: 4, view: "phone" },
  // Close-ups. clip is x, y, width; the height keeps them all one shape.
  { name: "close-font", state: 0, view: "desk", clip: [530, 170, 480], marks: [{ on: ".pb h1 em", rule: "font-family", pad: 2, weight: 3 }] },
  { name: "close-size", state: 0, view: "desk", clip: [410, 0, 300], marks: [{ on: ".pb-promo span", rule: "type-scale", pad: 5, weight: 2.5 }] },
  { name: "close-gap", state: 0, view: "desk", clip: [367, 0, 300], marks: [{ on: ".pb-links", rule: "spacing-scale", how: "gaps", weight: 2.5 }] },
  { name: "close-target", state: 0, view: "desk", clip: [920, 0, 200], marks: [{ on: close, rule: "hit-area", pad: 4, weight: 2.5 }] },
  { name: "close-faint", state: 0, view: "desk", clip: [54, 494, 300], marks: [{ on: ".pb-card p", rule: "text-contrast", pad: 3, weight: 2 }] },
  { name: "close-long", state: 0, view: "desk", clip: [240, 298, 640], marks: [{ on: ".pb-sub", rule: "line-length", how: "line", weight: 4 }] },
];

const browser = await launchBrowser();
for (const { name, state, view, marks = [], clip } of pictures) {
  const page = await browser.newPage({ viewport: views[view], deviceScaleFactor: clip ? 4 : 2 });
  await page.goto(url(state), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.load('600 20px "Critly Inter"'));
  await page.evaluate(pen, { marks, findings: states[state].findings });
  const area = clip && { x: clip[0], y: clip[1], width: clip[2], height: Math.round(clip[2] * 0.6) };
  const image = sharp(await page.screenshot({ animations: "disabled", ...(area && { clip: area }) }));
  await (area ? image.resize({ width: 1000 }) : image).webp({ quality: 88 }).toFile(join(shots, `${name}.webp`));
  await page.close();
}
await browser.close();
server.close();
rmSync(temp, { recursive: true });
console.log("wrote measured.json and shots/ from critly", version);
