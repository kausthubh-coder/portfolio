// Ordered dithering (an 8x8 Bayer grid) in Dreamshift's own colours, and the two things drawn
// with it: the moon that wipes one picture over another, and the eclipse scene.

export const BAYER = (() => {
  let m = [[0]];
  for (let n = 1; n < 8; n *= 2) {
    const next: number[][] = [];
    for (let y = 0; y < n * 2; y++) {
      next[y] = [];
      for (let x = 0; x < n * 2; x++) next[y][x] = 4 * m[y % n][x % n] + [[0, 2], [3, 1]][(y / n) | 0][(x / n) | 0];
    }
    m = next;
  }
  return m.map((row) => row.map((v) => (v + 0.5) / 64));
})();

type RGB = [number, number, number];
export const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;

export const SUN = ["#090b12", "#4a1a10", "#ba3410", "#f56e1e", "#ffc24d", "#fff5c4"].map(rgb);
export const SKY: Record<string, RGB[]> = {
  blue: ["#090b12", "#16285f", "#2f5cc4", "#5b8df0", "#a3c8ff", "#eef5ff"].map(rgb),
  green: ["#090b12", "#1e4a26", "#3f7a38", "#6fa84a", "#b9d865", "#f3f9c9"].map(rgb),
  teal: ["#090b12", "#0a4548", "#167a72", "#2fb3a0", "#7fe0c4", "#e0fff4"].map(rgb),
  rose: ["#090b12", "#5c1335", "#a82f58", "#e0587f", "#ffa3b8", "#ffe9ee"].map(rgb),
  gold: SUN,
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const fit = (canvas: HTMLCanvasElement, px: number) => {
  const W = Math.ceil(canvas.clientWidth / px);
  const H = Math.ceil(canvas.clientHeight / px);
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  return { W, H };
};

/* The glow, from the moon's edge outwards. On a pale screen it starts hot and fades to
   nothing; on a dark one it starts white, like the real thing. */
const EDGE = {
  light: ["#ffe2ae", "#ffc24d", "#f58a2e", "#e0561a"].map(rgb),
  dark: ["#6d1f0c", "#ba3410", "#f56e1e", "#ffc24d", "#fff5c4"].map(rgb),
};

/* Slides the moon in from the right. `at` 0 shows none of the picture inside it, 1 all of it.
   Returns where its edge is, for the handle. */
export function wipe(stage: HTMLElement, inside: HTMLElement, canvas: HTMLCanvasElement, at: number, on: "light" | "dark", px = 3) {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  if (!w || !h) return 0;
  const glow = Math.min(150, 40 + w * 0.1);
  const r = Math.max(w * 0.9, h * 0.95);
  const sag = r - Math.sqrt(r * r - (h / 2) ** 2);
  const edge = w + glow - at * (w + glow + sag + 2);
  const cx = edge + r;
  const cy = h / 2;
  inside.style.clipPath = `circle(${r}px at ${cx}px ${cy}px)`;

  const { W, H } = fit(canvas, px);
  const g = canvas.getContext("2d")!;
  g.clearRect(0, 0, W, H);
  if (at <= 0 || at >= 1) return edge;
  const from = Math.max(0, Math.floor((edge - glow) / px));
  const to = Math.min(W, Math.ceil((edge + sag + px) / px));
  if (to <= from) return edge;
  const image = g.createImageData(to - from, H);
  const data = image.data;
  const colours = EDGE[on];
  const n = colours.length;
  for (let y = 0; y < H; y++) {
    const dy = (y + 0.5) * px - cy;
    const rim = cx - Math.sqrt(Math.max(0, r * r - dy * dy));
    // Rays: uneven along the edge, and they turn as the moon moves.
    const a = dy / h;
    const ray = Math.sin(a * 19 + edge * 0.004) + Math.sin(a * 43 - edge * 0.006 + 1.7) * 0.6 + Math.sin(a * 91 + edge * 0.003) * 0.35;
    const reach = glow * (0.5 + 0.17 * ray) * (0.65 + 0.35 * Math.cos(a * 2.6 + 0.5));
    for (let x = from; x < to; x++) {
      const k = rim - (x + 0.5) * px;
      if (k < -px * 0.5) break;
      // The last bit is taken off, so the dots thin out to nothing before the edge of the drawing.
      const v = clamp(1.2 * Math.exp((-Math.max(0, k) / reach) * 2.6) - 0.07) * n;
      let q = Math.floor(v);
      if (v - q > BAYER[y & 7][x & 7]) q++;
      if (!q) continue;
      const c = colours[Math.min(n, q) - 1];
      const j = (y * (to - from) + x - from) * 4;
      data[j] = c[0];
      data[j + 1] = c[1];
      data[j + 2] = c[2];
      data[j + 3] = 255;
    }
  }
  g.putImageData(image, from, 0);
  return edge;
}

type Field = { key: string; dist: Float32Array; side: Float32Array; ray: Float32Array };
const fields = new WeakMap<HTMLCanvasElement, Field>();

export type Scene = {
  px: number;
  /** The sun, in css px. The moon is a touch bigger. */
  x: number;
  y: number;
  r: number;
  /** Where the moon is, in sun radii from the sun's centre. */
  moonX: number;
  moonY: number;
  /** How bright the light is, 0 to 1. */
  power: number;
  palette: RGB[];
  /** Move from the sun's colours to the palette's, 0 to 1. */
  tint: number;
};

export function eclipse(canvas: HTMLCanvasElement, s: Scene) {
  const { px, r } = s;
  const { W, H } = fit(canvas, px);
  if (!W || !H) return;
  const key = [W, H, s.x | 0, s.y | 0, r | 0].join();
  let field = fields.get(canvas);
  if (field?.key !== key) {
    field = { key, dist: new Float32Array(W * H), side: new Float32Array(W * H), ray: new Float32Array(W * H) };
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const dx = (x + 0.5) * px - s.x;
        const dy = (y + 0.5) * px - s.y;
        const a = Math.atan2(dy, dx);
        const i = y * W + x;
        const side = 0.5 + 0.5 * Math.cos(a + 0.85);
        const wave = Math.sin(a * 7) + Math.sin(a * 13 + 1.7) * 0.7 + Math.sin(a * 29 + 0.4) * 0.4;
        field.dist[i] = Math.hypot(dx, dy) / r - 1;
        field.side[i] = 0.42 + 0.58 * Math.pow(side, 1.2);
        field.ray[i] = (0.35 + 0.65 * side) * (1 + 0.16 * wave);
      }
    fields.set(canvas, field);
  }
  const g = canvas.getContext("2d")!;
  const image = g.createImageData(W, H);
  const data = image.data;
  const colours = SUN.map((c, i) => c.map((v, j) => Math.round(v + (s.palette[i][j] - v) * s.tint)) as RGB);
  const n = colours.length - 1;
  const mx = s.x + s.moonX * r;
  const my = s.y + s.moonY * r;
  const mr = r * 1.03;
  const covered = 1 - clamp(Math.hypot(s.moonX, s.moonY) / 1.6);
  // The corona only opens up once the sun is covered.
  const reach = (0.22 + 0.6 * covered) * (0.3 + 0.7 * s.power);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const j = i * 4;
      const dx = (x + 0.5) * px - mx;
      const dy = (y + 0.5) * px - my;
      let c = colours[0];
      if (dx * dx + dy * dy > mr * mr) {
        const k = field.dist[i];
        let v = k < 0
          ? (0.6 + 0.4 * field.side[i] - 0.18 * (1 + k)) * (0.12 + 0.88 * s.power)
          : Math.exp((-k / (reach * field.ray[i] + 0.02)) * 2) * field.side[i] * (0.15 + 0.85 * s.power) + Math.exp(-k / 0.02) * 0.5 * field.side[i] * s.power;
        v = clamp(v) * n;
        let q = Math.floor(v);
        if (v - q > BAYER[y & 7][x & 7]) q++;
        c = colours[Math.min(n, q)];
      }
      data[j] = c[0];
      data[j + 1] = c[1];
      data[j + 2] = c[2];
      data[j + 3] = 255;
    }
  g.putImageData(image, 0, 0);
}
