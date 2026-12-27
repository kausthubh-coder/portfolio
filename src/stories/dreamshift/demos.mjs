// Copies the two finished mockups into public/dreamshift/ and marks them as a concept, so nobody
// takes them for Dreamshift's own site.
//   node src/stories/dreamshift/demos.mjs <folder with app.html and landing.html>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const from = process.argv[2];
if (!from) throw new Error("say which folder app.html and landing.html are in");
// Its own row on top, so it never covers the mockup. The app takes the height that's left.
const note = `<style>.concept{display:flex;align-items:center;justify-content:center;gap:4px;height:44px;background:#17171a;color:#fff;font:500 13px/44px Geist,system-ui,sans-serif}.concept a{padding:0 12px;color:#ffc24d;text-decoration:none}.concept a:hover{text-decoration:underline}.app{height:calc(100dvh - 44px)!important}</style><div class="concept">Concept, not official<a href="/dreamshift/">Before and after</a></div>`;
// Only when it's the whole page: inside another page, that page already says it.
const script = `<script>if(top===self)document.body.insertAdjacentHTML("afterbegin",${JSON.stringify(note)})</script>`;
for (const [file, title] of [["app.html", "Dreamshift app, a redesign concept by Kausthubh N"], ["landing.html", "Dreamshift website, a redesign concept by Kausthubh N"]]) {
  const html = readFileSync(join(from, file), "utf8")
    .replace(/<title>.*?<\/title>/, () => `<title>${title}</title><meta name="robots" content="noindex"><style>@view-transition{navigation:auto}</style><link rel="icon" href="/favicon.png">`)
    .replace("<body>", () => `<body>${script}`);
  if (!html.includes("noindex") || !html.includes("Concept, not official")) throw new Error(`${file} changed shape`);
  writeFileSync(join("public/dreamshift", file), html);
}
