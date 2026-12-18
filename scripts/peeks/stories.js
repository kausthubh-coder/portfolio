// One storyboard per project: a few seconds that show what the product does,
// built from its real screenshots plus a few overlays drawn to match. Times are
// in milliseconds; every clip ends on its first frame so it loops cleanly.
// Positions inside a screenshot are written in that screenshot's own pixels and
// converted with `at`, so they stay right if the shot is drawn at another size.
(() => {
  const img = (slug, file) => `../../src/content/projects/${slug}/${file}`;
  // Real UI states captured for a clip, kept next to the storyboards.
  const shot = (slug, file) => `shots/${slug}/${file}`;
  // Where a camera group goes so the box W screenshot pixels wide around (cx, cy)
  // fills the stage. `f` is stage pixels per screenshot pixel.
  const frame = (f, W, cx, cy, w = 1120, h = 700) => {
    const s = w / (W * f);
    return { s, x: w / 2 - cx * f * s, y: h / 2 - cy * f * s };
  };

  const stories = {
    studi: {
      size: [1120, 700],
      bg: "#eee4cc",
      duration: 7600,
      build(P) {
        const f = 1120 / 1440;
        // The week fills only the top of its screenshot, so start zoomed in on it.
        const z = 1.35;
        const oy = -42;
        P.image(img("studi", "01-week.webp"), {
          w: 1120,
         
          kfs: [{ t: 0, s: z, y: oy }, { t: 2300, s: z + 0.04, y: oy - 6 }, { t: 2600, o: 0, s: z + 0.08, y: oy - 14 }, { t: 7100, s: z, y: oy }, { t: 7600, o: 1 }],
        });
        // The assignment card lights up as it's picked.
        P.anim(
          P.el("div", {
            style: `width:${z * 187 * f}px;height:${z * 101 * f}px;border-radius:16px;box-shadow:0 0 0 4px #f5c542, 0 10px 30px -6px rgba(0,0,0,.25)`,
          }),
          [{ t: 0, o: 0, x: z * 23 * f, y: oy + z * 387 * f }, { t: 1650, o: 0 }, { t: 1800, o: 1, e: "out" }, { t: 2300, o: 1 }, { t: 2500, o: 0 }],
        );
        P.cursor(
          [{ t: 0, x: 620, y: 640, o: 0 }, { t: 300, o: 1 }, { t: 1500, x: z * 120 * f + 10, y: oy + z * 432 * f + 12 }, { t: 2300 }, { t: 2500, o: 0 }],
          [1700],
        );
        P.image(img("studi", "02-assignment.webp"), {
          w: 1120,
         
          kfs: [
            { t: 0, o: 0, s: 0.9, x: 56, y: 40 },
            { t: 2150 },
            { t: 2550, o: 1, s: 1, x: 0, y: -30, e: "out" },
            { t: 3300 },
            { t: 4800, s: 1.3, x: 60 - 1.3 * 40 * 0.8, y: 120 - 1.3 * 60 * 0.8 },
            { t: 5250 },
            { t: 5550, o: 0 },
          ],
        });
        P.image(img("studi", "03-school-check.webp"), {
          w: 1120,
         
          kfs: [{ t: 0, o: 0, y: 150 }, { t: 5300 }, { t: 5700, o: 1, y: 110, e: "out" }, { t: 7100 }, { t: 7500, o: 0 }],
        });
        P.caption("Inky checks your classes", 200, 2300);
        P.caption("Then does the work on the real school page", 2600, 5300);
        P.caption("And tells you when you're caught up", 5700, 7400);
      },
    },

    kriyan: {
      size: [540, 960],
      scale: 4 / 3,
      bg: "#000000",
      duration: 9900,
      build(P) {
        // The phone app. Captures are 1170 wide (390 pt at 3x); the screen is drawn
        // the stage's full height, so `at` turns capture pixels into stage pixels.
        const w = 444;
        const at = (n) => (n * w) / 1170;
        const g = P.group([
          { t: 0, x: (540 - w) / 2, y: 0, s: 1 },
          { t: 9900, x: (540 - w) / 2, y: 0, s: 1 },
        ]);
        const add = (n) => shot("kriyan", `phone-add-0${n}.webp`);
        const plan = (n) => shot("kriyan", `phone-plan-0${n}.webp`);
        P.states(
          [
            // Type a task the way you'd say it, and it lands in the free hour.
            { src: add(1), t: 0 },
            { src: add(2), t: 700 },
            { src: add(3), t: 1250 },
            { src: add(4), t: 1750 },
            { src: add(5), t: 2250 },
            { src: add(6), t: 2750 },
            { src: add(7), t: 3550 },
            // Claude suggests three blocks, and you accept them.
            { src: plan(1), t: 4400 },
            { src: plan(2), t: 5000 },
            { src: plan(3), t: 6250 },
            { src: plan(4), t: 6950 },
            { src: plan(5), t: 7700 },
            { src: add(1), t: 9300 },
          ],
          { w, parent: g, fade: 180 },
        );
        P.tap(at(585), at(2342), 500, { parent: g, size: 84 });
        P.tap(at(585), at(2376), 3350, { parent: g, size: 84 });
        P.tap(at(336), at(2293), 6750, { parent: g, size: 84 });

        const top = "top:20px;bottom:auto;font-size:28px";
        P.caption("Type it the way you'd say it", 200, 3350, top);
        P.caption("And it lands in a free hour", 3500, 4350, top);
        P.caption("Your AI suggests a plan", 4900, 6300, top);
        P.caption("You accept what fits", 6450, 9100, top);
      },
    },

    critly: {
      size: [1120, 700],
      bg: "#e7e7e3",
      duration: 13000,
      build(P) {
        // A landing page an agent built on its own, then fixed one Critly concept at a
        // time. The states come from scripts/peeks/critly-fix/ (page.html, captured by
        // capture.mjs), and the counts are what `critly check` reported on each one
        // with that folder's policy.json.
        const w = 940;
        const x = (1120 - w) / 2;
        const page = P.group([{ t: 0, x, y: 68 }]);
        const fix = (n) => shot("critly", `fix-0${n}.webp`);
        const steps = [
          { t: 0, n: 36 },
          { t: 1900, n: 31, text: "One accent colour, no gradients" },
          { t: 3400, n: 12, text: "One typeface, five sizes" },
          { t: 4900, n: 12, text: "One icon set, no emoji" },
          { t: 6400, n: 11, text: "One radius, no cards in cards" },
          { t: 7900, n: 2, text: "Spacing on a scale" },
          { t: 9400, n: 0, text: "One main button, plain words" },
        ];
        const wipe = 520;
        const shade = "box-shadow:0 0 0 1px rgba(0,0,0,.08),0 30px 60px -20px rgba(0,0,0,.35);border-radius:12px";
        const nodes = steps.map((_, i) => {
          const node = P.el("img", { parent: page, style: `width:${w}px;${shade}` });
          node.src = fix(i);
          return node;
        });
        // The way back to the start, so the loop is seamless.
        const back = P.el("img", { parent: page, style: `width:${w}px;${shade}` });
        back.src = fix(0);
        // A bright edge sweeps across as each fix lands.
        const scan = P.el("div", {
          parent: page,
          style: `width:3px;height:${(w * 700) / 1120}px;background:#fff;box-shadow:0 0 18px 4px rgba(255,255,255,.8),0 0 2px #1f6f5c`,
        });
        P.fn((t) => {
          let edge = null;
          nodes.forEach((node, i) => {
            if (i === 0) return;
            const p = P.ease.inOut(P.clamp((t - steps[i].t) / wipe));
            node.style.clipPath = `inset(0 ${(1 - p) * 100}% 0 0 round 12px)`;
            node.style.opacity = t < steps[i].t ? "0" : "1";
            if (p > 0 && p < 1) edge = p;
          });
          scan.style.opacity = edge === null ? "0" : "1";
          scan.style.transform = `translateX(${(edge ?? 0) * w - 1.5}px)`;
          back.style.opacity = String(P.ease.soft(P.clamp((t - 12350) / 600)));
        });

        // The check's count, ticking down after each fix.
        const pill = P.el("div", {
          style:
            "left:50%;top:16px;display:flex;align-items:center;gap:12px;padding:8px 18px 8px 14px;border-radius:999px;background:#161616;color:#fafafa;font-size:22px;font-weight:600;letter-spacing:-.01em;white-space:nowrap;box-shadow:0 12px 30px -10px rgba(0,0,0,.5)",
          html: `<span style="color:#9a9a96;font-weight:500">critly check</span><b data-n style="font-variant-numeric:tabular-nums"></b>`,
        });
        const count = pill.querySelector("[data-n]");
        P.fn((t) => {
          const shown = steps.filter((s) => t >= s.t + wipe * 0.6).pop() ?? steps[0];
          const n = shown.n;
          count.textContent = n === 0 ? "0 problems ✓" : `${n} problems`;
          count.style.color = n === 0 ? "#7fd1b0" : n > 20 ? "#ff8a80" : "#ffd27a";
          const inP = P.ease.out(P.clamp((t - 700) / 420));
          const outP = P.ease.in(P.clamp((t - 12300) / 300));
          // A small bump each time the number changes.
          const since = Math.min(...steps.filter((s) => t >= s.t + wipe * 0.6).map((s) => t - (s.t + wipe * 0.6)));
          const bump = since < 220 ? Math.sin((since / 220) * Math.PI) * 0.06 : 0;
          pill.style.opacity = String(inP * (1 - outP));
          pill.style.transform = `translateX(-50%) translateY(${(1 - inP) * -10}px) scale(${1 + bump})`;
        });

        P.caption("A page an agent built on its own", 250, 1850);
        steps.slice(1).forEach((s) => P.caption(s.text, s.t + 80, s.t + 1460));
        P.caption("Critly's lint passes", 10950, 12300);
      },
    },

    likh: {
      size: [1120, 700],
      bg: "linear-gradient(160deg,#f2f2f2,#d9d9d9)",
      duration: 9400,
      build(P) {
        // Any app you're typing in. Likh doesn't care which.
        const scene = P.group([
          { t: 0, o: 1 },
          { t: 6200 },
          { t: 6500, o: 0, s: 0.96, x: 22, y: 14, e: "soft" },
          { t: 8900, o: 0, s: 1, x: 0, y: 0 },
          { t: 9400, o: 1, e: "out" },
        ]);
        const win = P.el("div", {
          parent: scene,
          style:
            "width:800px;height:380px;border-radius:22px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.06),0 40px 80px -24px rgba(0,0,0,.28);padding:24px 32px;font-size:25px;color:#171717",
          html: `<div style="display:flex;gap:8px;margin-bottom:28px"><i style="width:13px;height:13px;border-radius:50%;background:#e5e5e5"></i><i style="width:13px;height:13px;border-radius:50%;background:#e5e5e5"></i><i style="width:13px;height:13px;border-radius:50%;background:#e5e5e5"></i></div>
            <div style="color:#737373;font-size:19px">sam</div><div style="margin:4px 0 22px">standup in 5?</div>
            <div style="position:absolute;left:32px;right:32px;bottom:28px;min-height:78px;border-radius:14px;box-shadow:0 0 0 2px #e8e8e8;display:flex;align-items:center;padding:0 22px;white-space:pre">
              <span data-placeholder style="color:#a3a3a3">message #general</span><span data-msg></span><span data-more></span><span data-caret style="width:2px;height:30px;margin-left:2px;background:#171717"></span>
            </div>`,
        });
        P.anim(win, [{ t: 0, x: 160, y: 50 }]);
        const msg = win.querySelector("[data-msg]");
        const more = win.querySelector("[data-more]");
        // Held: the words land when you let go. Hands-free: once you go quiet.
        P.typed(msg, "running 5 min late,", 2650, 26);
        P.typed(more, " start without me", 6000, 26);
        P.fn((t) => {
          const reset = t > 8000;
          msg.style.display = more.style.display = reset ? "none" : "";
          win.querySelector("[data-placeholder]").style.display = msg.textContent && !reset ? "none" : "";
          win.querySelector("[data-caret]").style.opacity = Math.floor(t / 450) % 2 ? "0" : "1";
        });
        // Ctrl + Space: held while you talk, then tapped once for hands-free.
        const keys = P.el("div", {
          parent: scene,
          style: "display:flex;align-items:center;gap:14px;font-size:24px;color:#404040",
          html: `<span data-key style="width:110px;height:66px;display:grid;place-items:center;border-radius:14px;background:#fff">ctrl</span>+<span data-key style="width:190px;height:66px;display:grid;place-items:center;border-radius:14px;background:#fff">space</span>`,
        });
        P.fn((t) => {
          const down = (t > 600 && t < 2400) || (t > 3800 && t < 3960);
          keys.querySelectorAll("[data-key]").forEach((key) => {
            key.style.transform = down ? "translateY(4px)" : "";
            key.style.boxShadow = down ? "0 0 0 1px rgba(0,0,0,.08),0 1px 0 #c4c4c4" : "0 0 0 1px rgba(0,0,0,.08),0 5px 0 #c4c4c4";
            key.style.background = down ? "#f2f2f2" : "#fff";
          });
        });
        P.anim(keys, [{ t: 0, o: 0, x: 60, y: 480 }, { t: 250, o: 1, y: 466, e: "out" }, { t: 4300 }, { t: 4600, o: 0, y: 474 }]);
        // The real pill, drawn by likh's own renderer, under the window.
        const pill = (name) => shot("likh", `pill-${name}.webp`);
        const talk = [];
        for (let t = 760; t < 2400; t += 130) talk.push({ src: pill(talk.length % 2 ? "hold-04-listening" : "hold-03-listening"), t });
        P.states(
          [
            { src: pill("hold-01-hidden"), t: 0 },
            { src: pill("hold-02-growing"), t: 640 },
            ...talk,
            { src: pill("hold-05-thinking"), t: 2400 },
            { src: pill("hold-06-done"), t: 2650 },
            { src: pill("hold-07-gone"), t: 2800 },
            { src: pill("hold-02-growing"), t: 3900 },
            { src: pill("free-01-listening"), t: 4000 },
            { src: pill("free-02-quiet"), t: 4700 },
            { src: pill("free-03-quiet"), t: 5000 },
            { src: pill("free-04-quiet"), t: 5300 },
            { src: pill("free-05-quiet"), t: 5600 },
            { src: pill("free-06-thinking"), t: 5800 },
            { src: pill("hold-06-done"), t: 6000 },
            { src: pill("hold-07-gone"), t: 6150 },
          ],
          { w: 1000, fade: 90, parent: P.group([{ t: 0, x: 60, y: 330 }], { parent: scene }) },
        );

        // Or pick your own shortcut, right on the keyboard.
        const f = 820 / 1440;
        const g = P.group([
          { t: 0, o: 0, ...frame(f, 2100, 720, 520) },
          { t: 6350 },
          { t: 6800, o: 1, ...frame(f, 1980, 720, 560), e: "out" },
          { t: 7050 },
          { t: 7650, ...frame(f, 1080, 900, 420) },
          { t: 8800, ...frame(f, 1030, 900, 410), e: "soft" },
          { t: 9200, o: 0 },
        ]);
        const sc = (n) => shot("likh", `shortcut-0${n}.webp`);
        P.states(
          [
            { src: sc(1), t: 0 },
            { src: sc(2), t: 7750 },
            { src: sc(3), t: 8050 },
            { src: sc(4), t: 8250 },
            { src: sc(5), t: 8500 },
          ],
          { w: 820, fade: 140, parent: g, style: "border-radius:18px;box-shadow:0 40px 80px -20px rgba(0,0,0,.5)" },
        );
        P.cursor(
          [
            { t: 0, x: 1000 * f, y: 700 * f, o: 0 },
            { t: 7100, o: 0 },
            { t: 7250, o: 1 },
            { t: 7650, x: 812 * f, y: 302 * f },
            { t: 7850 },
            { t: 8050, o: 0 },
          ],
          [7680],
          { parent: g, size: 0.7 },
        );

        P.caption("Hold Ctrl + Space, talk, let go", 300, 3500);
        P.caption("Or tap once, and it stops when you go quiet", 3700, 6300);
        P.caption("Pick any shortcut you like", 6800, 9000);
      },
    },

    krida: {
      size: [1120, 700],
      bg: "#000000",
      duration: 13400,
      build(P) {
        // 1. The dock on a laptop (captures 1440 wide, CSS pixels): hover along the bubbles,
        // then press search and it stretches out of its bubble while the panel grows above it.
        const f = 1120 / 1440;
        const cam = (W, cx, cy) => frame(f, W, cx, cy);
        const desk = (n) => shot("krida", `desk-${String(n).padStart(2, "0")}.webp`);
        const close = cam(700, 720, 750);
        const wide = cam(1080, 720, 553);
        const g0 = P.group([
          { t: 0, o: 1, ...close },
          { t: 2150, ...close },
          { t: 3500, ...wide, e: "inOut" },
          { t: 5900, ...cam(1060, 720, 553), o: 1 },
          { t: 6300, o: 0 },
          { t: 12600, o: 0, ...close },
          { t: 13400, o: 1, e: "out" },
        ]);
        const open = [];
        for (let n = 5; n <= 27; n++) open.push({ src: desk(n), t: 2150 + (n - 5) * 52 });
        P.states(
          [
            { src: desk(1), t: 0 },
            { src: desk(2), t: 620 },
            { src: desk(3), t: 1180 },
            { src: desk(4), t: 1720 },
            ...open,
            { src: desk(28), t: 3500 },
            { src: desk(29), t: 4300 },
            { src: desk(1), t: 12000 },
          ],
          { w: 1120, parent: g0, fade: 90 },
        );
        // The pointer rides the camera, so it's drawn half size to look normal at 2x.
        const pt = (x, y) => ({ x: x * f, y: y * f });
        P.cursor(
          [
            { t: 0, ...pt(980, 620), o: 0 },
            { t: 200, o: 1 },
            { t: 560, ...pt(656, 852) },
            { t: 1120, ...pt(768, 852) },
            { t: 1660, ...pt(844, 852) },
            { t: 2300 },
            { t: 2700, ...pt(900, 760), o: 0 },
          ],
          [2100],
          { parent: g0, size: 0.5 },
        );

        // 2. The player on a phone held sideways (captures 2532 wide): scrub, then the party.
        const O = 6600;
        const land = (n) => shot("krida", `land-0${n}.webp`);
        const lw = 1120;
        const ly = (700 - (lw * 1170) / 2532) / 2;
        const la = (n) => (n * lw) / 2532;
        const g1 = P.group([
          { t: 0, o: 0, x: 0, y: ly, s: 1 },
          { t: O - 300 },
          { t: O + 100, o: 1, e: "out" },
          { t: O + 5800 },
          { t: O + 6200, o: 0 },
        ]);
        P.states(
          [
            { src: land(1), t: 0 },
            { src: land(2), t: O + 1100 },
            { src: land(1), t: O + 2900 },
            { src: land(3), t: O + 3700 },
          ],
          { w: lw, parent: g1, fade: 200 },
        );
        P.tap(la(1380), la(849), O + 900, { parent: g1, size: 72 });
        P.tap(la(4950 / 2), la(103), O + 3500, { parent: g1, size: 72 });

        const top = "top:24px;bottom:auto";
        const low = "bottom:14px";
        P.caption("The nav is one glass bubble", 250, 2000, top);
        P.caption("Search stretches out of it", 2300, 5800, top);
        P.caption("Hold the timeline to see that moment", O + 200, O + 2950, low);
        P.caption("Watch together, with a queue and chat", O + 3700, O + 5700, low);
      },
    },

    amy: {
      size: [540, 960],
      scale: 4 / 3,
      bg: "#111111",
      duration: 9200,
      build(P) {
        const f = 540 / 1080;
        const cam = (W, cx, cy) => frame(f, W, cx, cy, 540, 960);
        const at = (n) => n * f;

        // Type a line, press enter, and the calories land next to it.
        const g1 = P.group([
          { t: 0, o: 1, ...cam(1100, 540, 960) },
          { t: 3100, ...cam(1080, 540, 940), e: "soft" },
          { t: 3450, o: 0, ...cam(1040, 540, 920) },
          { t: 8700, o: 0, ...cam(1160, 540, 980) },
          { t: 9200, o: 1, ...cam(1100, 540, 960), e: "out" },
        ]);
        const line = (n) => shot("amy", `line-0${n}.webp`);
        P.states(
          [
            { src: line(1), t: 0 },
            { src: line(2), t: 700 },
            { src: line(3), t: 1350 },
            { src: line(4), t: 2200 },
            { src: line(1), t: 8000 },
          ],
          { w: 540, parent: g1, fade: 120 },
        );

        // Every line opens up into numbers you can still change.
        const g2 = P.group([
          { t: 0, o: 0, ...cam(1180, 540, 1000) },
          { t: 3250 },
          { t: 3650, o: 1, ...cam(1100, 540, 980), e: "out" },
          { t: 6000, ...cam(1080, 540, 1000), e: "soft" },
          { t: 6350, o: 0 },
        ]);
        P.image(shot("amy", "01-today.webp"), { w: 540, parent: g2 });
        P.tap(at(300), at(471), 4350, { parent: g2, size: 100 });
        P.image(shot("amy", "03-line-detail.webp"), {
          w: 540,
         
          parent: g2,
          kfs: [{ t: 0, o: 0, y: 120 }, { t: 4450 }, { t: 4800, o: 1, y: 0, e: "out" }],
        });

        // And the streak keeps you coming back.
        const g3 = P.group([
          { t: 0, o: 0, ...cam(1180, 540, 1060) },
          { t: 6100 },
          { t: 6550, o: 1, ...cam(1100, 540, 1080), e: "out" },
          { t: 8600, ...cam(1080, 540, 1100), e: "soft" },
          { t: 8900, o: 0 },
        ]);
        P.image(shot("amy", "04-streaks.webp"), { w: 540, parent: g3 });

        const low = "bottom:56px;font-size:32px";
        P.caption("Type what you ate", 250, 3200, low);
        P.caption("Every number stays editable", 3700, 6100, low);
        P.caption("And keep the streak going", 6600, 8700, low);
      },
    },
  };

  window.stories = stories;
  window.build = (slug) => {
    const story = stories[slug];
    window.P.size(story.size[0], story.size[1], story.bg);
    story.build(window.P);
    return { size: story.size, duration: story.duration };
  };
})();
