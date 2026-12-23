// The day behind the page. Each picture is the same held camera in the game with its clock
// set to a different time, in two crops: wide for screens, tall for phones.
// 0 is midnight and 0.5 is noon, the way the game counts (src/content/weather.ts there).
import { getImage } from "astro:assets";
import type { ImageMetadata } from "astro";

const files = import.meta.glob<{ default: ImageMetadata }>("./img/*.webp", { eager: true });

export function picture(name: string): ImageMetadata {
  const file = files[`./img/${name}.webp`];
  if (!file) throw new Error(`greenhollow: no img/${name}.webp`);
  return file.default;
}

export const url = async (name: string) => (await getImage({ src: picture(name), format: "webp", quality: 80 })).src;

export async function both(name: string) {
  return { wide: await url(`wide-${name}`), tall: await url(`tall-${name}`) };
}

// The last one is dawn again, a day later.
export const HOURS: [time: number, file: string][] = [
  [0.24, "240"],
  [0.262, "262"],
  [0.3, "300"],
  [0.37, "370"],
  [0.5, "500"],
  [0.6, "600"],
  [0.68, "680"],
  [0.725, "725"],
  [0.748, "748"],
  [0.768, "768"],
  [0.79, "790"],
  [0.9, "900"],
  [1.24, "240"],
];

export const TALL = "(max-aspect-ratio: 4/5)";
