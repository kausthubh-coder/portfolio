// The wheel that picks a bot in Chitti's Android assistant, ported from the app
// (features/assist/wheel.logic.ts and useAssistantWheel.ts): same arc, springs and timing.
const STEP = 64;

export const wrap = (position: number, count: number) => ((position % count) + count) % count;

export function wheelOffset(index: number, position: number, count: number) {
  const distance = wrap(index - position, count);
  return distance > count / 2 ? distance - count : distance;
}

export function wheelSlot(
  index: number,
  position: number,
  count: number,
  bloom: number,
  home: number,
  width: number,
  height: number,
  still: boolean,
) {
  const distance = wheelOffset(index, still ? Math.round(position) : position, count);
  const steps = Math.abs(distance);
  const along = Math.sign(distance) * (68 * Math.min(steps, 1) + 54 * Math.max(steps - 1, 0));
  const size = 54 * (steps <= 1 ? 1 - 0.22 * steps : Math.max(0.56, 0.78 - 0.1 * (steps - 1)));
  const angle = along / 900;
  const x = width / 2 + 900 * Math.sin(angle);
  const y = 46 + 900 * (1 - Math.cos(angle)) + (54 - size) * 0.35;
  const opacity = steps > 3.5 ? 0 : (1 - 0.1 * steps) * Math.min(1, (3.5 - steps) / 0.5);
  if (still) return { x, y, size, opacity: opacity * bloom, steps };
  if (index === home)
    return {
      x: 32 + (x - 32) * bloom,
      y: height - 32 + (y - height + 32) * bloom,
      size: 64 + (size - 64) * bloom,
      opacity,
      steps,
    };
  return { x: width / 2 + (x - width / 2) * bloom, y, size, opacity: opacity * bloom ** 2, steps };
}

/** The sheet's outline: a rounded card with a bite out of the corner for the face. */
export function cradlePath(width: number, height: number) {
  const corner = 32;
  const notch = 36;
  const blend = 10;
  const reach = Math.sqrt((notch + blend) ** 2 - (corner - blend) ** 2);
  const centerY = height - corner;
  const left = centerY - reach;
  const bottom = corner + reach;
  const ratio = notch / (notch + blend);
  const first = `${corner + (blend - corner) * ratio},${centerY - reach * ratio}`;
  const second = `${corner + reach * ratio},${centerY + (corner - blend) * ratio}`;
  return [
    `M32,0 L${width - corner},0 A32 32 0 0 1 ${width},32`,
    `L${width},${height - corner} A32 32 0 0 1 ${width - corner},${height}`,
    `L${bottom},${height} A10 10 0 0 1 ${second} A36 36 0 0 0 ${first} A10 10 0 0 1 0,${left}`,
    "L0,32 A32 32 0 0 1 32,0 Z",
  ].join(" ");
}

type Spin = {
  count: number;
  chosen: number;
  still: () => boolean;
  /** Draws a frame. `middle` is the bot the wheel points at. */
  draw: (state: { open: boolean; position: number; bloom: number; home: number; middle: number }) => void;
  pick: (index: number) => void;
  /** Every bot that passes the middle, for a tick of the phone's motor. */
  tick: () => void;
};

export function createWheel({ count, chosen, still, draw, pick, tick }: Spin) {
  const s = { open: true, position: chosen, bloom: 1, home: chosen, velocity: 0, last: chosen, roll: 0, unfold: 0, commit: 0 };
  let drag: { fromFace: boolean; x: number; position: number; moved: boolean; samples: { time: number; position: number }[] } | null = null;

  const paint = () =>
    draw({ open: s.open, position: s.position, bloom: s.bloom, home: s.home, middle: s.open ? wrap(Math.round(s.position), count) : chosen });

  function stop() {
    cancelAnimationFrame(s.roll);
    clearTimeout(s.commit);
  }

  function animate(to: number, duration: number) {
    cancelAnimationFrame(s.unfold);
    const from = s.bloom;
    const start = performance.now();
    const step = (now: number) => {
      const elapsed = Math.max(0, Math.min(1, (now - start) / duration));
      s.bloom = from + (to - from) * (still() ? elapsed : 1 - (1 - elapsed) ** 3);
      paint();
      if (elapsed < 1) s.unfold = requestAnimationFrame(step);
    };
    s.unfold = requestAnimationFrame(step);
  }

  function close(target?: number) {
    stop();
    drag = null;
    const next = target === undefined ? chosen : wrap(target, count);
    s.open = false;
    s.home = next;
    s.position = next;
    chosen = next;
    paint();
    animate(0, 220);
    if (target !== undefined) pick(next);
  }

  function detent() {
    const index = Math.round(s.position);
    if (index === s.last) return;
    s.last = index;
    tick();
  }

  function settle(target: number, commit = true) {
    stop();
    const stiffness = 380;
    const damping = 2 * Math.sqrt(stiffness) * (still() ? 1 : 0.82);
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.max(0, Math.min(0.032, (now - last) / 1000));
      last = now;
      s.velocity += (stiffness * (target - s.position) - damping * s.velocity) * dt;
      s.position += s.velocity * dt;
      detent();
      if (Math.abs(s.velocity) < 0.02 && Math.abs(target - s.position) < 0.002) {
        s.position = target;
        paint();
        if (commit) s.commit = window.setTimeout(() => close(target), 160);
        return;
      }
      paint();
      s.roll = requestAnimationFrame(step);
    };
    s.roll = requestAnimationFrame(step);
  }

  function open() {
    if (s.open) return;
    s.open = true;
    s.position = s.home = s.last = chosen;
    paint();
    animate(1, 260);
  }

  paint();
  return {
    open,
    close,
    paint,
    isOpen: () => s.open,
    /** Turns to a bot without choosing it, to show that it turns. */
    nudge: (by: number) => settle(Math.round(s.position) + by, false),
    choose(index: number) {
      const here = Math.round(s.position);
      settle(here + wheelOffset(index, here, count));
    },
    step(by: number) {
      open();
      settle(Math.round(s.position) + by);
    },
    start(x: number, fromFace: boolean) {
      stop();
      open();
      s.velocity = 0;
      drag = { fromFace, x, position: s.position, moved: false, samples: [{ time: performance.now(), position: s.position }] };
    },
    move(x: number) {
      if (!drag) return;
      const dx = x - drag.x;
      drag.moved ||= Math.abs(dx) > 6;
      if (!drag.moved) return;
      s.position = drag.position - dx / STEP;
      const now = performance.now();
      drag.samples.push({ time: now, position: s.position });
      while (drag.samples.length > 2 && now - drag.samples[0]!.time > 80) drag.samples.shift();
      const sample = drag.samples[0]!;
      s.velocity = now > sample.time ? ((s.position - sample.position) * 1000) / (now - sample.time) : 0;
      detent();
      paint();
    },
    release(hit: number) {
      const active = drag;
      drag = null;
      if (!active) return;
      const here = Math.round(s.position);
      if (active.moved) {
        if (performance.now() - active.samples.at(-1)!.time > 80) s.velocity = 0;
        settle(Math.round(s.position + s.velocity * 0.18));
      } else if (!active.fromFace) {
        if (hit < 0) close();
        else settle(here + wheelOffset(hit, here, count));
      }
    },
    cancel() {
      if (drag) close();
    },
  };
}
