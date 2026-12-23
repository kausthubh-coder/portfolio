// Greenhollow's water rule, from src/game/farming-lab/board.sim.ts in the game. The game's
// board also has gates, shade and lamps; this keeps the part a ditch needs.
//
// Water runs level or downhill along dug tiles. Level tiles spend its reach and a drop starts
// the count again. Dry ground next to water is damp, if it's within one step up or down.
export const REACH = 10;

export type Kind = "grass" | "spring" | "ditch" | "wheat";
export type Tile = { kind: Kind; h: number };
export type Water = {
  /** Which tiles hold water. */
  water: boolean[];
  /** Level tiles run since the pond or the last drop. */
  reach: number[];
  /** The tile the water came from, or -1. */
  from: number[];
  damp: boolean[];
};

export const neighbours = (i: number, cols: number, size: number) => {
  const x = i % cols;
  const out: number[] = [];
  if (x > 0) out.push(i - 1);
  if (x < cols - 1) out.push(i + 1);
  if (i >= cols) out.push(i - cols);
  if (i < size - cols) out.push(i + cols);
  return out;
};

export function flow(tiles: Tile[], cols: number): Water {
  const n = tiles.length;
  const water = Array<boolean>(n).fill(false);
  const reach = Array<number>(n).fill(Infinity);
  const from = Array<number>(n).fill(-1);
  const damp = Array<boolean>(n).fill(false);
  const queue: number[] = [];
  tiles.forEach((tile, i) => {
    if (tile.kind !== "spring") return;
    reach[i] = 0;
    queue.push(i);
  });
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head];
    water[i] = true;
    for (const j of neighbours(i, cols, n)) {
      if (tiles[j].h > tiles[i].h || tiles[j].kind !== "ditch") continue;
      const r = tiles[j].h < tiles[i].h ? 0 : reach[i] + 1;
      if (r > REACH || r >= reach[j]) continue;
      reach[j] = r;
      from[j] = i;
      queue.push(j);
    }
  }
  tiles.forEach((tile, i) => {
    damp[i] = water[i] || neighbours(i, cols, n).some((j) => water[j] && Math.abs(tiles[j].h - tile.h) <= 1);
  });
  return { water, reach, from, damp };
}
