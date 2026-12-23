// Screenshot every built route and fail on anything a visitor would notice.
//
//   bun run shots                  build, then shoot every route
//   bun run shots -- --no-build    reuse dist/
//   bun run shots -- --only /projects/kriyan/ --only /
//   bun run shots -- --keep        leave the preview server running and print its URL
//   bun run shots -- --scroll      also save what a visitor sees on the way down each page,
//                                  as one sheet of frames per route (<name>.scroll.png)
//
// Each route is shot at 1280x800 and 390x844, in light and dark. Shots and a
// report.json land in .artifacts/shots/<run>/. Exit code 1 means a page logged a
// console error, threw, requested something that 404'd, scrolled sideways, or left a
// [data-reveal] block hidden after it scrolled past.
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join, relative, sep } from "node:path";
import { launchBrowser } from "./browser.mjs";

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const only = args.flatMap((arg, i) => (arg === "--only" ? [args[i + 1]] : []));

const root = process.cwd();
const dist = join(root, "dist");
const run = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const out = join(root, ".artifacts", "shots", run);

const viewports = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "mobile", width: 390, height: 844, isMobile: true, hasTouch: true },
];
const schemes = ["light", "dark"];

if (!flag("--no-build")) {
  const build = spawnSync("bun run build", { stdio: "inherit", shell: true });
  if (build.status !== 0) process.exit(build.status ?? 1);
}

const routesIn = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return routesIn(path);
    if (name === "index.html") return ["/" + relative(dist, dir).split(sep).filter(Boolean).map((p) => p + "/").join("")];
    if (name === "404.html") return ["/404.html"];
    return [];
  });
const routes = (only.length ? only : routesIn(dist)).sort();

const freePort = () =>
  new Promise((resolve) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

const port = await freePort();
const base = `http://127.0.0.1:${port}`;
const preview = spawn(`bunx astro preview --host 127.0.0.1 --port ${port}`, {
  stdio: "ignore",
  shell: true,
  // Its own process group off Windows, so stopping it also stops astro under the shell.
  detached: process.platform !== "win32",
});
let keepPreview = false;
const stopPreview = () => {
  if (keepPreview || preview.exitCode !== null) return;
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(preview.pid), "/T", "/F"], { stdio: "ignore" });
  else try { process.kill(-preview.pid); } catch {}
};
// Runs on success, on a thrown error and on Ctrl+C, so no run strands a server.
process.on("exit", stopPreview);
process.on("SIGINT", () => process.exit(130));

for (let i = 0; ; i++) {
  try {
    if ((await fetch(base)).ok) break;
  } catch {}
  if (i > 100) throw new Error(`preview never answered on ${base}`);
  await new Promise((r) => setTimeout(r, 150));
}

mkdirSync(out, { recursive: true });
const browser = await launchBrowser();
const report = [];

// Walks down the page the way a visitor does, so scroll-driven parts have run
// before the full-page shot. With --scroll it keeps a frame per stop.
async function walk(page, { width, height }, sheet) {
  const frames = [];
  const step = Math.round(height * (sheet ? 0.5 : 0.7));
  for (let y = 0; ; y += step) {
    const end = await page.evaluate((top) => {
      window.scrollTo({ top, behavior: "instant" });
      return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    }, y);
    await page.waitForTimeout(sheet ? 700 : 80);
    if (sheet) frames.push((await page.screenshot({ type: "jpeg", quality: 80 })).toString("base64"));
    if (end || y > 60000) break;
  }
  if (sheet) {
    const cell = width > 700 ? 480 : 240;
    const columns = width > 700 ? 4 : 8;
    const paper = await page.context().browser().newPage({ viewport: { width: columns * (cell + 12) + 12, height: 800 } });
    await paper.setContent(
      `<body style="margin:12px;display:grid;grid-template-columns:repeat(${columns},${cell}px);gap:12px;background:#777">` +
        frames.map((data) => `<img style="width:${cell}px;display:block" src="data:image/jpeg;base64,${data}">`).join(""),
    );
    await paper.screenshot({ path: sheet, fullPage: true });
    await paper.close();
  }
}

for (const viewport of viewports) {
  for (const colorScheme of schemes) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
      isMobile: viewport.isMobile ?? false,
      hasTouch: viewport.hasTouch ?? false,
      colorScheme,
    });
    // Skip the one-time intro and roll call so every shot shows the settled page.
    await context.addInitScript(() => {
      sessionStorage.setItem("kausthubh:intro:v5", "1");
      sessionStorage.setItem("kausthubh:stack:rollcall", "1");
    });

    for (const route of routes) {
      const page = await context.newPage();
      const problems = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") problems.push(`console: ${msg.text()}`);
      });
      page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
      page.on("response", (response) => {
        const url = response.url();
        if (response.status() >= 400 && url.startsWith(base) && !url.endsWith("/404.html") && route !== "/404.html")
          problems.push(`${response.status()}: ${url.slice(base.length)}`);
      });

      await page.goto(base + route, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(250);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (overflow > 0) problems.push(`horizontal overflow: ${overflow}px`);
      const height = await page.evaluate(() => document.documentElement.scrollHeight);

      const slug = route === "/" ? "home" : route.replace(/^\/|\/$/g, "").replace(/[/.]/g, "-");
      const name = `${slug}.${viewport.name}.${colorScheme}`;
      const file = `${name}.png`;
      await walk(page, viewport, flag("--scroll") ? join(out, `${name}.scroll.png`) : null);
      // On a busy machine the walk can jump a block between two frames. Stop on
      // each one it missed; only a block that still won't show is broken.
      for (const block of await page.locator("[data-reveal]:not(.is-in)").elementHandles()) {
        await block.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
        await page.waitForTimeout(150);
      }
      const hidden = await page.evaluate(() => document.querySelectorAll("[data-reveal]:not(.is-in)").length);
      if (hidden) problems.push(`${hidden} [data-reveal] blocks never showed`);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForTimeout(700);
      await page.screenshot({ path: join(out, file), fullPage: true });
      report.push({ route, viewport: viewport.name, colorScheme, height, file, problems });
      await page.close();
    }
    await context.close();
  }
}

await browser.close();
writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 2));

const failed = report.filter((entry) => entry.problems.length);
for (const entry of report) {
  const mark = entry.problems.length ? "FAIL" : "ok  ";
  console.log(`${mark} ${entry.route.padEnd(24)} ${entry.viewport.padEnd(7)} ${entry.colorScheme.padEnd(5)} ${String(entry.height).padStart(5)}px`);
  for (const problem of entry.problems) console.log(`     ${problem}`);
}
console.log(`\nshots: ${relative(root, out)}`);

if (flag("--keep")) {
  keepPreview = true;
  const stop = process.platform === "win32" ? `taskkill /pid ${preview.pid} /T /F` : `kill -- -${preview.pid}`;
  console.log(`preview still running at ${base} (pid ${preview.pid}); stop it with: ${stop}`);
}
process.exit(failed.length ? 1 : 0);
