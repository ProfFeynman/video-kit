import { Easing } from "remotion";
import { mulberry32 } from "./random";

// The dust engine. A scene is made of parts; each part is a number of grains
// that sit in a state and move to the next on a frame you choose. A state is
// either painted (you draw on a canvas, or sample an image with `still()`,
// and grains land where the paint is) or a field (a function that places
// every grain itself, every frame). Each grain leaves a little after its
// neighbours and arcs on the way. Everything is a function of the frame, so
// renders are deterministic. See docs/LOOK.md for how to use it.

export const W = 1920;
export const H = 1080;
export const FPS = 60;
export const FLOOR = 840; // where standing things meet the floor (DustLayer draws it and its reflection)

const TAU = Math.PI * 2;

/** A sine with a period in frames. */
export const sway = (f: number, period: number, phase = 0) => Math.sin((TAU * f) / period + phase);

// Shapes are painted in these colours; each grain takes the nearest one. The
// light is what one grain of it adds to the frame.
export const TINTS = {
  ice: { hex: "#c8dcff", light: [0.74, 0.84, 1.0] },
  white: { hex: "#ffffff", light: [1, 1, 1] },
  ash: { hex: "#7c8591", light: [0.42, 0.46, 0.53] },
  amber: { hex: "#ff9a4a", light: [1.0, 0.6, 0.29] },
} as const;
export type Tint = keyof typeof TINTS;
const NAMES = Object.keys(TINTS) as Tint[];
export const tint = (t: Tint) => NAMES.indexOf(t);
const LIGHT = NAMES.map((t) => TINTS[t].light);
const RGB = NAMES.map((t) => [1, 3, 5].map((i) => parseInt(TINTS[t].hex.slice(i, i + 2), 16)));

/** One grain as a state puts it: position, brightness and tint index. */
export type Grain = { x: number; y: number; a: number; c: number };

/**
 * A state is painted on a canvas and sampled into grains (denser where the
 * paint is more opaque), or a field that places grain k itself on every frame.
 * `r` holds four fixed randoms per grain: r[k * 4 + j]. `live` moves a painted
 * grain after it is placed (a cloud that keeps turning).
 */
export type Painted = {
  paint: (ctx: CanvasRenderingContext2D) => void;
  alpha?: number;
  live?: (k: number, f: number, g: Grain, r: Float32Array) => void;
};
export type Field = { field: (k: number, f: number, g: Grain, r: Float32Array) => void; alpha?: number };
export type State = Painted | Field;

/**
 * Grains travel to state `to`, leaving at `at` + `lag` + up to `spread`.
 * `ease` shapes the trip (the default settles; a fall accelerates).
 */
export type Move = {
  to: number;
  at: number;
  len: number;
  spread?: number;
  lag?: (x: number, y: number) => number;
  ease?: (t: number) => number;
  // Return to a state an earlier move already paired (a cut back after a
  // rewind): keep its grains where they were instead of pairing them again.
  keep?: boolean;
};

export type Part = {
  n: number;
  states: State[];
  moves?: Move[];
  loose?: number; // share of grains scattered off the shape as a halo
  scatter?: number; // how far they stray, px
  pair?: "x" | "y" | "angle"; // how grains find their places in a moved-to shape
  bright?: number;
  swirl?: number; // how far grains arc off a straight path (1 = default)
};

export type Scene = { parts: Part[] };

const settle = Easing.bezier(0.3, 0, 0.15, 1);
const SEED = 7; // per grain: delay, swirl, phase ×3, drift period, brightness

type Sampled = { xy: Float32Array; tint: Uint8Array; loose: Uint8Array };
type Seg = { from: number; to: number; at: number; len: number; spread: number; lag: Float32Array | null; ease: (t: number) => number };
type Built = { part: Part; start: number; r: Float32Array; states: (Sampled | null)[]; segs: Seg[] };
export type Sand = { parts: Built[]; n: number; seed: Float32Array; sparkle: Uint8Array };

export const gauss = (rand: () => number) => (rand() + rand() + rand() - 1.5) * 1.4;

const nearest = (r: number, g: number, b: number) => {
  let best = 0;
  let bestD = Infinity;
  RGB.forEach(([R, G, B], i) => {
    const d = (r - R) ** 2 + (g - G) ** 2 + (b - B) ** 2;
    if (d < bestD) [best, bestD] = [i, d];
  });
  return best;
};

// n grains inside whatever `paint` draws, more where it is more opaque.
const sample = (n: number, paint: Painted["paint"], rand: () => number, part: Part): Sampled => {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  paint(ctx);
  const d = ctx.getImageData(0, 0, W, H).data;
  let count = 0;
  for (let p = 3; p < d.length; p += 4) if (d[p] > 6) count++;
  const at = new Int32Array(count);
  const cum = new Float64Array(count);
  let sum = 0;
  for (let p = 0, j = 0; p < W * H; p++) {
    const a = d[p * 4 + 3];
    if (a > 6) {
      sum += a;
      at[j] = p;
      cum[j++] = sum;
    }
  }
  const xy = new Float32Array(n * 2);
  const tints = new Uint8Array(n);
  const loose = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const q = rand() * sum;
    let lo = 0;
    let hi = count - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < q) lo = mid + 1;
      else hi = mid;
    }
    const p = count ? at[lo] : (H >> 1) * W + (W >> 1);
    let x = (p % W) + rand();
    let y = Math.floor(p / W) + rand();
    tints[i] = nearest(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]);
    if (rand() < (part.loose ?? 0)) {
      const s = part.scatter ?? 10;
      x += gauss(rand) * s;
      y += gauss(rand) * s;
      loose[i] = 1;
    }
    xy[i * 2] = x;
    xy[i * 2 + 1] = y;
  }
  return { xy, tint: tints, loose };
};

/**
 * Paint part of a still into a state: its pixels at `s` scale, moved by
 * (dx, dy), with brightness as density. `keep` masks in the still's own
 * pixels, so a figure can be lifted out of a frame without the cloud above
 * it. Black stays empty; `lo` is the darkest grey that still counts.
 */
export const still =
  (
    img: CanvasImageSource,
    { s, dx, dy, keep, lo = 20, gamma = 1.25 }: { s: number; dx: number; dy: number; keep: (x: number, y: number) => boolean; lo?: number; gamma?: number },
  ) =>
  (ctx: CanvasRenderingContext2D) => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const t = c.getContext("2d", { willReadFrequently: true })!;
    t.setTransform(s, 0, 0, s, dx, dy);
    t.drawImage(img, 0, 0);
    const img2 = t.getImageData(0, 0, W, H);
    const d = img2.data;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const p = (y * W + x) * 4;
        if (!d[p + 3] || !keep((x - dx) / s, (y - dy) / s)) {
          d[p + 3] = 0;
          continue;
        }
        const r = d[p];
        const g = d[p + 1];
        const b = d[p + 2];
        const l = 0.3 * r + 0.59 * g + 0.11 * b;
        const a = Math.max(0, Math.min(1, (l - lo) / (235 - lo))) ** gamma;
        // Full-brightness colour, so a grey pixel still picks white or ice.
        const m = Math.max(r, g, b, 1);
        d[p] = (r / m) * 255;
        d[p + 1] = (g / m) * 255;
        d[p + 2] = (b / m) * 255;
        d[p + 3] = Math.round(255 * a);
      }
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.putImageData(img2, 0, 0);
    ctx.drawImage(c, 0, 0);
  };

const centroid = (xy: Float32Array) => {
  let x = 0;
  let y = 0;
  for (let i = 0; i < xy.length; i += 2) {
    x += xy[i];
    y += xy[i + 1];
  }
  const n = Math.max(1, xy.length / 2);
  return [x / n, y / n];
};

// Hand grains to new places in the same order along a key, so neighbours stay
// neighbours.
const rankPair = (from: Float32Array, to: Float32Array, kFrom: (x: number, y: number) => number, kTo = kFrom) => {
  const n = from.length / 2;
  const a = new Float64Array(n);
  const b = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    a[i] = kFrom(from[i * 2], from[i * 2 + 1]);
    b[i] = kTo(to[i * 2], to[i * 2 + 1]);
  }
  const fromOrder = Array.from({ length: n }, (_, i) => i).sort((i, j) => a[i] - a[j]);
  const toOrder = Array.from({ length: n }, (_, i) => i).sort((i, j) => b[i] - b[j]);
  const perm = new Int32Array(n);
  for (let r = 0; r < n; r++) perm[fromOrder[r]] = toOrder[r];
  return perm;
};

const permute = (s: Sampled, perm: Int32Array): Sampled => {
  const out = { xy: new Float32Array(s.xy.length), tint: new Uint8Array(s.tint.length), loose: new Uint8Array(s.loose.length) };
  perm.forEach((j, i) => {
    out.xy[i * 2] = s.xy[j * 2];
    out.xy[i * 2 + 1] = s.xy[j * 2 + 1];
    out.tint[i] = s.tint[j];
    out.loose[i] = s.loose[j];
  });
  return out;
};

const keyOf = (pair: "x" | "y" | "angle", xy: Float32Array) => {
  if (pair === "x") return (x: number) => x;
  if (pair === "y") return (_x: number, y: number) => y;
  const [cx, cy] = centroid(xy);
  return (x: number, y: number) => Math.atan2(y - cy, x - cx);
};

export const build = (scene: Scene): Sand => {
  const n = scene.parts.reduce((s, p) => s + p.n, 0);
  const rand = mulberry32(11);
  const seed = new Float32Array(n * SEED);
  const sparkle = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const s = seed.subarray(i * SEED, i * SEED + SEED);
    s[0] = rand(); // delay
    s[1] = rand() * 2 - 1; // swirl
    s[2] = rand() * TAU;
    s[3] = rand() * TAU;
    s[4] = rand() * TAU;
    s[5] = 150 + rand() * 210; // halo drift and twinkle period, frames
    s[6] = 0.5 + 0.5 * rand();
    sparkle[i] = rand() < 0.03 ? 1 : 0;
  }
  const sand: Sand = { parts: [], n, seed, sparkle };

  let start = 0;
  scene.parts.forEach((part, pi) => {
    const pr = mulberry32(101 + pi * 977);
    const r = new Float32Array(part.n * 4).map(() => pr());
    // Same seed for every state of a part, so a shape painted the same way
    // twice (or moved) lands every grain in the same place.
    const states = part.states.map((s) => ("paint" in s ? sample(part.n, s.paint, mulberry32(7 + pi * 131), part) : null));
    const moves = part.moves ?? [];
    const b: Built = { part, start, r, states, segs: [] };
    start += part.n;
    sand.parts.push(b);

    moves.forEach((m, j) => {
      const target = states[m.to];
      if (!part.pair || !target || m.keep) return;
      const from = positions(b, j ? moves[j - 1].to : 0, m.at);
      states[m.to] = permute(target, rankPair(from, target.xy, keyOf(part.pair, from), keyOf(part.pair, target.xy)));
    });
    moves.forEach((m, j) => {
      let lag: Float32Array | null = null;
      if (m.lag) {
        const to = positions(b, m.to, m.at);
        lag = new Float32Array(part.n).map((_, k) => m.lag!(to[k * 2], to[k * 2 + 1]));
      }
      b.segs.push({ from: j ? moves[j - 1].to : 0, to: m.to, at: m.at, len: m.len, spread: m.spread ?? 0, lag, ease: m.ease ?? settle });
    });
  });
  return sand;
};

// Where a state puts every grain of a part at frame f, before any drift.
const positions = (b: Built, s: number, f: number) => {
  const out = new Float32Array(b.part.n * 2);
  const g: Grain = { x: 0, y: 0, a: 1, c: 0 };
  for (let k = 0; k < b.part.n; k++) {
    raw(b, k, s, f, g);
    out[k * 2] = g.x;
    out[k * 2 + 1] = g.y;
  }
  return out;
};

const raw = (b: Built, k: number, s: number, f: number, g: Grain) => {
  const st = b.part.states[s];
  g.a = 1;
  g.c = 0;
  if ("field" in st) st.field(k, f, g, b.r);
  else {
    const p = b.states[s]!;
    g.x = p.xy[k * 2];
    g.y = p.xy[k * 2 + 1];
    g.c = p.tint[k];
    if (p.loose[k]) g.a = 0.45;
    st.live?.(k, f, g, b.r);
  }
  g.a *= st.alpha ?? 1;
};

const place = (sand: Sand, b: Built, k: number, s: number, f: number, g: Grain) => {
  raw(b, k, s, f, g);
  // At rest the shape keeps still and its halo drifts.
  if ("paint" in b.part.states[s] && b.states[s]!.loose[k]) {
    const sd = (b.start + k) * SEED;
    g.x += 3.5 * sway(f, sand.seed[sd + 5], sand.seed[sd + 2]);
    g.y += 3.5 * sway(f, sand.seed[sd + 5], sand.seed[sd + 3]);
  }
};

export type Frame = { x: Float32Array; y: Float32Array; r: Float32Array; g: Float32Array; b: Float32Array };
export const frameBuffers = (n: number): Frame => ({
  x: new Float32Array(n),
  y: new Float32Array(n),
  r: new Float32Array(n),
  g: new Float32Array(n),
  b: new Float32Array(n),
});

// Every grain's place and light at frame f.
export const evaluate = (sand: Sand, f: number, out: Frame) => {
  const A: Grain = { x: 0, y: 0, a: 1, c: 0 };
  const B: Grain = { x: 0, y: 0, a: 1, c: 0 };
  const seed = sand.seed;
  for (const b of sand.parts) {
    const bright = b.part.bright ?? 1;
    for (let k = 0; k < b.part.n; k++) {
      const gi = b.start + k;
      const sd = gi * SEED;
      let seg: Seg | null = null;
      let t = 1;
      for (const s of b.segs) {
        const begin = s.at + (s.lag ? s.lag[k] : 0) + s.spread * seed[sd];
        if (f >= begin) {
          seg = s;
          t = (f - begin) / s.len;
        }
      }
      let x: number, y: number, a: number, lr: number, lg: number, lb: number;
      if (!seg || t >= 1) {
        place(sand, b, k, seg ? seg.to : 0, f, A);
        [x, y, a] = [A.x, A.y, A.a];
        [lr, lg, lb] = LIGHT[A.c];
      } else {
        place(sand, b, k, seg.from, f, A);
        place(sand, b, k, seg.to, f, B);
        const e = seg.ease(Math.max(0, t));
        const dx = B.x - A.x;
        const dy = B.y - A.y;
        // Grains arc rather than slide, and bounce most as they set off.
        const swirl = seed[sd + 1] * 0.22 * (b.part.swirl ?? 1) * Math.sin(Math.PI * e);
        const jitter = 1.2 * Math.sin(Math.PI * Math.min(1, t * 1.6));
        x = A.x + dx * e - dy * swirl + jitter * Math.sin(f * 0.9 + seed[sd + 2]);
        y = A.y + dy * e + dx * swirl + jitter * Math.cos(f * 0.8 + seed[sd + 3]);
        a = A.a + (B.a - A.a) * e;
        const ca = LIGHT[A.c];
        const cb = LIGHT[B.c];
        lr = ca[0] + (cb[0] - ca[0]) * e;
        lg = ca[1] + (cb[1] - ca[1]) * e;
        lb = ca[2] + (cb[2] - ca[2]) * e;
      }
      const light = a * bright * seed[sd + 6] * (0.8 + 0.2 * sway(f, seed[sd + 5], seed[sd + 4]));
      out.x[gi] = x;
      out.y[gi] = y;
      out.r[gi] = lr * light;
      out.g[gi] = lg * light;
      out.b[gi] = lb * light;
    }
  }
};
