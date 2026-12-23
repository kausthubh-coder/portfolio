// The frame-rate governor, from src/features/perf/governor.sim.ts in the game: the same
// thresholds, waits and steps. Only the slow computer is made up (see `rate`).
export const STEPS = [
  { name: "High", size: 1 },
  { name: "High", size: 0.85 },
  { name: "High", size: 0.7 },
  { name: "Medium", size: 0.7 },
  { name: "Low", size: 0.7 },
];
export const LOW = 50;
export const HIGH = 58;
const LOW_HOLD = 2;
const HIGH_HOLD = 4;

export class Governor {
  step = 0;
  below = 0;
  above = 0;
  patience = 1;
  private sinceRaise = Infinity;

  update(dt: number, fps: number) {
    this.sinceRaise += dt;
    this.below = fps < LOW ? this.below + dt : 0;
    this.above = fps > HIGH ? this.above + dt : 0;
    if (this.below >= LOW_HOLD && this.step < STEPS.length - 1) {
      // Too slow again soon after a step up: wait longer before trying that again.
      if (this.sinceRaise < 10) this.patience = Math.min(this.patience * 2, 16);
      this.step++;
      this.below = this.above = 0;
    } else if (this.above >= HIGH_HOLD * this.patience && this.step > 0) {
      this.step--;
      this.below = this.above = this.sinceRaise = 0;
    }
  }

  /** How far through its wait it is: below 0 on the way down, above 0 on the way up. */
  get wait() {
    if (this.below && this.step < STEPS.length - 1) return -this.below / LOW_HOLD;
    if (this.above && this.step > 0) return this.above / (HIGH_HOLD * this.patience);
    return 0;
  }
}

// A pretend slow computer. Each house costs time, less of it at a cheaper step.
const COST = [1, 0.72, 0.49, 0.39, 0.27];
export const rate = (houses: number, step: number) => Math.min(60, 1000 / (4.4 + houses * 8.9 * COST[step]));
