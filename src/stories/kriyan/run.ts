// One window, four shapes. Which part of the page is passing sets data-at on the run, and the
// styles in kriyan.astro give the window its place, size and screen from that. The last part
// also drives the week with --p.

export function mountRun(run: HTMLElement) {
  const calm = !document.documentElement.hasAttribute("data-motion");
  const parts = [...run.querySelectorAll<HTMLElement>("[data-part]")];
  const screens = [...run.querySelectorAll<HTMLElement>("[data-on]")];
  const week = parts.at(-1)!;
  let at = -1;
  let last = -1;
  let frame = 0;

  const update = () => {
    frame = 0;
    const height = innerHeight;
    const phone = innerWidth < 900;
    let next = 0;
    parts.forEach((part, i) => {
      // On a wide screen the window crosses to where the list was, so it waits for the list to leave.
      const line = phone ? 0.55 : i === 1 ? 0.4 : 0.62;
      if (part.getBoundingClientRect().top <= height * line) next = i;
    });
    const box = week.getBoundingClientRect();
    let p = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - height)));
    const beat = p < 0.28 ? 0 : p < 0.7 ? 1 : 2;
    // Without motion the week is one of three stills instead of a scrub.
    if (calm) p = [0, 0.55, 1][beat]!;
    if (p !== last) {
      last = p;
      run.style.setProperty("--p", p.toFixed(4));
      run.dataset.beat = String(beat);
    }
    if (next === at) return;
    at = next;
    run.dataset.at = String(at);
    for (const screen of screens) screen.inert = !screen.dataset.on!.split(" ").includes(String(at));
    run.dispatchEvent(new CustomEvent("kriyan:at", { detail: at }));
  };
  const ask = () => (frame ||= requestAnimationFrame(update));
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  update();
  // The first shape is set, not travelled to.
  requestAnimationFrame(() => requestAnimationFrame(() => run.classList.add("is-live")));
}
