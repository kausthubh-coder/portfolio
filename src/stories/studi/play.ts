// What the page's little plays share: a run that can be dropped at any point, Inky's
// face, and his pointer.
import { inkySvg, type InkyState } from "./inky";

export const still = !document.documentElement.hasAttribute("data-motion");

const DROPPED = Symbol("dropped");
export type Wait = (ms: number) => Promise<void>;

/** Runs one script at a time inside `root` (a [data-play]). Its waits only count time while someone can see it. */
export function stage(root: HTMLElement) {
  let run = 0;
  return {
    drop: () => void run++,
    play(script: (wait: Wait) => Promise<void>) {
      const id = ++run;
      const wait: Wait = (ms) =>
        new Promise((resolve, reject) => {
          let left = still ? 0 : ms;
          let last = performance.now();
          const tick = () => {
            if (id !== run) return reject(DROPPED);
            const now = performance.now();
            if (still || root.classList.contains("is-playing")) left -= Math.min(now - last, 120);
            last = now;
            if (left <= 0) resolve();
            else setTimeout(tick, Math.min(Math.max(left, 8), 60));
          };
          tick();
        });
      script(wait).catch((reason) => {
        if (reason !== DROPPED) throw reason;
      });
    },
  };
}

export function face(inky: HTMLElement, state: InkyState) {
  if (inky.dataset.state === state) return;
  inky.dataset.state = state;
  inky.innerHTML = inkySvg(state);
}

/** Slides the pointer's tip to a spot on `target`, given as fractions of its box. Returns how long it takes. */
export function pointAt(pointer: HTMLElement, target: Element, [fx, fy]: [number, number] = [0.5, 0.5], speed = 1) {
  // The pointer is an svg, so it has no offsetParent. Its parent is always the positioned stage.
  const frame = pointer.parentElement!.getBoundingClientRect();
  const box = target.getBoundingClientRect();
  const x = box.left - frame.left + box.width * fx;
  const y = box.top - frame.top + box.height * fy;
  const [px, py] = [Number(pointer.dataset.x ?? x), Number(pointer.dataset.y ?? y)];
  const ms = still ? 0 : Math.min(900, 260 + Math.hypot(x - px, y - py) * 0.9) / speed;
  pointer.dataset.x = String(x);
  pointer.dataset.y = String(y);
  pointer.style.transitionDuration = `${ms}ms`;
  pointer.style.transform = `translate(${x}px, ${y}px)`;
  return ms;
}
