// Runs the real Critly on every state of the made-up page and saves what it said, so the story
// never shows a number that didn't come from a run. Needs a checkout or install of the package:
//   CRITLY=~/dev/critly/packages/critly node src/stories/critly/measure.mjs
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { launchBrowser } from "../../../scripts/browser.mjs";
import { FIXES, paperbird } from "./paperbird.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const critly = resolve(process.env.CRITLY ?? "node_modules/@kausthubh/critly");
const cli = join(critly, "bin", "critly.js");
const css = readFileSync(join(here, "paperbird.css"), "utf8");
const tasteSource = readFileSync(join(critly, "src", "taste.js"), "utf8");
const font = readFileSync(join(here, "../../../public/fonts/sora-latin-variable.woff2"));
const mona = readFileSync(join(here, "mona-sans.woff2"));
const views = { desk: { width: 1120, height: 700 }, phone: { width: 390, height: 600 } };
const policy = {
  fonts: ["Sora"],
  typeScale: [14, 16, 20, 32, 40, 48, 72],
  spacing: [0, 2, 4, 8, 12, 16, 20, 24, 32, 48, 64],
  schemes: { light: {} },
  rules: { "spacing-scale": "error", "nested-radius": "error" },
};

// The last state has its own direction, so it brings its own typeface and sizes. Nothing else is looser.
const direction = { fonts: ["Mona Sans"], typeScale: [14, 16, 20, 78, 112] };

const document_ = (fix) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Paperbird</title><style>
@font-face{font-family:Sora;font-weight:300 800;src:url(/sora.woff2)}
@font-face{font-family:"Mona Sans";font-weight:450 700;font-stretch:75% 100%;src:url(/mona.woff2)}
html,body{margin:0;background:${{ "": "#0b0b1e", k: "#ffc62e" }[fix] ?? "#fbfcfb"}}.pb{min-height:100vh}
${css}</style></head><body><div class="pb-host">${paperbird(fix)}</div></body></html>`;

const server = createServer((request, response) => {
  if (request.url === "/sora.woff2") return response.end(font);
  if (request.url === "/mona.woff2") return response.end(mona);
  const index = Number(new URL(request.url, "http://x").searchParams.get("fix"));
  response.setHeader("content-type", "text/html").end(document_(FIXES[index] ?? ""));
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
const url = (index) => `http://127.0.0.1:${server.address().port}/?fix=${index}`;

const temp = mkdtempSync(join(tmpdir(), "critly-story-"));
const run = async (command, index, viewports) => {
  const file = join(temp, "policy.json");
  writeFileSync(file, JSON.stringify({ ...policy, ...(FIXES[index] === "k" && direction), viewports }));
  return new Promise((done, fail) =>
    execFile("node", [cli, command, url(index), "--policy", file, "--json", ...(command === "taste" ? ["--out", temp] : [])], { maxBuffer: 1e8 }, (error, out) => {
      if (error && error.code !== 1) return fail(new Error(out + error));
      done(JSON.parse(out));
    }),
  );
};

const browser = await launchBrowser();
const states = [];
for (const [index] of FIXES.entries()) {
  const report = await run("check", index, Object.values(views));
  const state = { count: report.findings.length, exit: report.exitCode, findings: [], taste: {}, controls: {} };
  for (const f of report.findings) state.findings.push({ rule: f.rule, severity: f.severity, where: f.where, actual: f.actual, fix: f.fix, selector: f.selector, runs: f.runs, at: {} });
  for (const [name, viewport] of Object.entries(views)) {
    const page = await browser.newPage({ viewport });
    await page.goto(url(index), { waitUntil: "networkidle" });
    const read = await page.evaluate((selectors) => {
      const box = (element) => { const r = element?.getBoundingClientRect(); return r && r.width ? [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 10) / 10) : null; };
      return {
        boxes: selectors.map((selector) => { try { return box(document.querySelector(selector)); } catch { return null; } }),
        controls: [...document.querySelectorAll(".pb button, .pb a")].map((el) => ({ name: el.textContent.trim() || (el.className === "pb-x" ? "Dismiss" : "Menu"), box: box(el) })).filter((c) => c.box),
      };
    }, state.findings.map((f) => f.selector));
    read.boxes.forEach((box, i) => { if (box && state.findings[i].runs.some((r) => r.startsWith(String(viewport.width)))) state.findings[i].at[name] = box; });
    state.controls[name] = read.controls;
    if (index >= 4) {
      // What critly taste does, kept in the page so the boxes it found come along. The CLI's own
      // numbers have to match.
      const screenshot = `data:image/png;base64,${(await page.screenshot({ animations: "disabled" })).toString("base64")}`;
      await page.evaluate(tasteSource);
      const own = await page.evaluate((o) => window.__critlyTaste(o), { screenshot, blur: 6, ignore: [] });
      const cli = (await run("taste", index, [viewport])).results[0];
      if (cli.focus.ratio !== own.focus.ratio || cli.boxes.count !== own.boxes.count || cli.edges.count !== own.edges.count) throw new Error(`taste runs differ: ${cli.focus.ratio} ${own.focus.ratio}`);
      state.taste[name] = {
        boxes: { count: own.boxes.count, deep: own.boxes.maxDepth, draw: own._draw.boxes },
        edges: { count: own.edges.count, misses: own.edges.nearMisses.map((n) => n.at), draw: own._draw.edges },
        lead: { verdict: own.focus.verdict, ratio: own.focus.ratio, ranked: own.focus.ranked.slice(0, 3), draw: own._draw.ranked },
        looks: own.looks.map((l) => ({ id: l.id, text: l.look })),
      };
    }
    if (process.env.SHOTS) await page.screenshot({ path: join(process.env.SHOTS, `pb-${index}-${name}.png`) });
    await page.close();
  }
  states.push(state);
  console.log(`[${FIXES[index] || "slop"}]`, state.count, "findings, exit", state.exit, JSON.stringify(Object.fromEntries(Object.entries(Object.groupBy(state.findings, (f) => f.rule)).map(([k, v]) => [k, v.length]))));
}
await browser.close();
server.close();
rmSync(temp, { recursive: true });

const version = JSON.parse(readFileSync(join(critly, "package.json"), "utf8")).version;
writeFileSync(join(here, "measured.json"), `${JSON.stringify({ version, policy, states }, null, 1)}\n`);
console.log("wrote measured.json from critly", version);
