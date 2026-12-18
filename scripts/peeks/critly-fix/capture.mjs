// Screenshots page.html at each fix step into scripts/peeks/shots/critly/fix-0N.webp,
// for the critly peek. Each step adds one class on <html>, so the fixes pile up.
//   node scripts/peeks/critly-fix/capture.mjs
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { launchBrowser } from "../../browser.mjs";

const here = join(process.cwd(), "scripts", "peeks", "critly-fix");
const out = join(process.cwd(), "scripts", "peeks", "shots", "critly");
const steps = ["", "c", "c t", "c t i", "c t i r", "c t i r s", "c t i r s h"];
const browser = await launchBrowser({ args: ["--allow-file-access-from-files"] });
const page = await browser.newPage({ viewport: { width: 1120, height: 700 }, deviceScaleFactor: 2 });
await page.goto(pathToFileURL(join(here, "page.html")).href);
for (const [i, cls] of steps.entries()) {
  await page.evaluate((c) => (document.documentElement.className = c), cls);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  const png = await page.screenshot();
  await sharp(png).webp({ quality: 90 }).toFile(join(out, `fix-0${i}.webp`));
  console.log(`fix-0${i}`, cls || "(slop)");
}
await browser.close();
