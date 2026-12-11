import { FLOOR, sway, tint, W, type Grain, type Scene } from "../../kit/dust";
import { SERIF } from "../../kit/fonts";
import { CUTS, FALL, FOLLOW, HEADLINE, LINE, POUR, TRACK, WAVE } from "./timeline";

// The dust of "First Film": one part of grains that goes cloud → line (which
// moves with the voice) → three words → a heap on the floor → an edit track →
// the last line. Plus a few loose motes drifting through the whole film.
// Painted states are drawn on a canvas and sampled; fields place each grain
// themselves on every frame. docs/LOOK.md explains both.

const TAU = Math.PI * 2;
export const CENTER = [960, 450];
export const LINE_Y = 470;
export const LINE_X = [560, 1360];
export const TRACK_Y = 500;
export const TRACK_X = [460, 1460];
const MARKS = [560, 720, 900, 1080, 1290];
const MARKS_AFTER = [600, 790, 960, 1150, 1340];
export const WORD = { size: 210, baseline: 545 };
export const LAST = { size: 150, baseline: 540, text: "Now make yours", period: 34 };

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How loud the narrator is on frame f, 0…1, from the words' own timings. */
export const voiceLevel = (f: number) => {
  let v = 0;
  WAVE.words.forEach((w, i) => {
    const on = smooth(w.at - 4, w.at + 3, f) * (1 - smooth(w.end, w.end + 8, f));
    v = Math.max(v, on * (0.6 + 0.4 * Math.abs(Math.sin(i * 2.3))));
  });
  return v;
};

// Text painted centred on x = 960, in the headline face.
const text = (s: string, size: number, baseline: number, shift = 0) => (ctx: CanvasRenderingContext2D) => {
  ctx.font = `400 ${size}px ${SERIF}`;
  ctx.letterSpacing = `${-0.025 * size}px`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.fillText(s, 960 + shift, baseline);
};

/** Where the last line starts and ends; the ember sits after it as its full stop. */
export const lastLine = () => {
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.font = `400 ${LAST.size}px ${SERIF}`;
  ctx.letterSpacing = `${-0.025 * LAST.size}px`;
  const w = ctx.measureText(LAST.text).width;
  // Text and full stop centred as one block.
  const left = 960 - (w + LAST.period) / 2;
  return { left, right: left + w, shift: -LAST.period / 2 };
};

// A soft band of dust: densest along its middle, thinning out over `half` px
// either side. A thin hard line packs too many grains into too few pixels
// and reads as a glowing tube instead of dust.
const line = (x0: number, x1: number, y: number, half = 22) => (ctx: CanvasRenderingContext2D) => {
  const g = ctx.createLinearGradient(0, y - half, 0, y + half);
  g.addColorStop(0, "rgba(200, 220, 255, 0)");
  g.addColorStop(0.5, "rgba(200, 220, 255, 0.9)");
  g.addColorStop(1, "rgba(200, 220, 255, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(x0, y - half, x1 - x0, half * 2);
};

const track = (marks: number[]) => (ctx: CanvasRenderingContext2D) => {
  line(TRACK_X[0], TRACK_X[1], TRACK_Y, 14)(ctx);
  for (const x of marks) {
    const g = ctx.createLinearGradient(x - 7, 0, x + 7, 0);
    g.addColorStop(0, "rgba(255, 255, 255, 0)");
    g.addColorStop(0.5, "rgba(255, 255, 255, 0.8)");
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 7, TRACK_Y - 44, 14, 88);
  }
};

// The cloud's lobes: centre offset and size, so it billows instead of being
// one even disc.
const LOBES = [
  [0, 0, 170, 85],
  [-175, 22, 115, 62],
  [165, -28, 125, 66],
  [70, 58, 105, 50],
  [-70, -62, 100, 52],
];

// Low mounds of dust on the floor: a wide one and two smaller ones on it.
const heap = (ctx: CanvasRenderingContext2D) => {
  for (const [cx, r, squash, a] of [
    [960, 380, 0.2, 0.5],
    [870, 170, 0.36, 0.35],
    [1070, 150, 0.32, 0.3],
  ]) {
    const g = ctx.createRadialGradient(cx, FLOOR, 0, cx, FLOOR, r);
    g.addColorStop(0, `rgba(255, 255, 255, ${a})`);
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.save();
    ctx.translate(cx, FLOOR - 2);
    ctx.scale(1, squash);
    ctx.translate(-cx, -(FLOOR - 2));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, FLOOR - 2, r, Math.PI, 0);
    ctx.fill();
    ctx.restore();
  }
};

export const scene = (): Scene => {
  const last = lastLine();
  return {
    parts: [
      {
        n: 60000,
        loose: 0.06,
        scatter: 16,
        pair: "x",
        states: [
          // 0. Unseen, gathered at the ember.
          {
            field: (k, _f, g, r) => {
              g.x = CENTER[0] + (r[k * 4] - 0.5) * 60;
              g.y = CENTER[1] + (r[k * 4 + 1] - 0.5) * 60;
              g.a = 0;
            },
          },
          // 1. A slow cloud of a few lobes that keeps turning, each grain a
          //    gaussian step from its lobe's centre, fainter further out.
          {
            alpha: 0.5,
            field: (k, f, g, r) => {
              const pick = r[k * 4 + 3] * LOBES.length;
              const [ox, oy, sx, sy] = LOBES[Math.floor(pick)];
              const rad = Math.min(2.6, Math.sqrt(-2 * Math.log(Math.max(1e-6, r[k * 4]))));
              const ang = r[k * 4 + 1] * TAU + f * 0.004 / (1 + rad);
              const p = r[k * 4 + 2] * TAU;
              g.x = CENTER[0] + ox + Math.cos(ang) * rad * sx * 0.55 + (6 + 6 * rad) * sway(f + oy, 190, p);
              g.y = CENTER[1] + oy + Math.sin(ang) * rad * sy * 0.55 + (5 + 4 * rad) * sway(f + ox, 230, p + 1.7);
              g.a = 0.35 + 0.65 * Math.exp(-rad * rad * 0.5);
              g.c = pick % 1 < 0.4 ? tint("ice") : tint("white");
            },
          },
          // 2. The line, moving with the voice once it speaks.
          {
            paint: line(LINE_X[0], LINE_X[1], LINE_Y),
            alpha: 0.35,
            live: (_k, f, g) => {
              if (f < WAVE.from - 10) return;
              const u = (g.x - LINE_X[0]) / (LINE_X[1] - LINE_X[0]);
              if (u < 0 || u > 1) return;
              const env = Math.sin(Math.PI * u) ** 1.2;
              const level = 0.12 + voiceLevel(f);
              g.y += env * level * (58 * Math.sin(u * TAU * 2.5 - f * 0.16) + 20 * Math.sin(u * TAU * 6.3 + f * 0.23));
            },
          },
          // 3–5. Each word as it's said.
          ...CUTS.map((c) => ({ paint: text(c.text, WORD.size, WORD.baseline), alpha: 0.65 })),
          // 6. Fallen to the floor.
          { paint: heap, alpha: 0.45 },
          // 7–8. The edit track, then its cut marks moved along.
          { paint: track(MARKS), alpha: 0.4 },
          { paint: track(MARKS_AFTER), alpha: 0.4 },
          // 9. The last line, with room for the ember as its full stop.
          { paint: text(LAST.text, LAST.size, LAST.baseline, last.shift) },
        ],
        moves: [
          { to: 1, ...POUR, lag: (x, y) => Math.hypot(x - CENTER[0], y - CENTER[1]) * 0.08 },
          { to: 2, ...LINE },
          ...CUTS.map((c, i) => ({ to: 3 + i, at: c.at, len: 20, spread: 6 })),
          { to: 6, ...FALL, ease: (t: number) => t * t },
          { to: 7, ...TRACK },
          { to: 8, at: FOLLOW.at, len: FOLLOW.len, lag: (x: number) => Math.max(0, x - TRACK_X[0]) * FOLLOW.ripple },
          { to: 9, ...HEADLINE },
        ],
      },
      {
        // Loose motes drifting up and right through the whole film, faint.
        n: 1400,
        states: [
          {
            alpha: 0.4,
            field: (k, f, g: Grain, r) => {
              const speed = 0.25 + 0.35 * r[k * 4 + 2];
              g.x = (((r[k * 4] * W + f * speed) % W) + W) % W;
              g.y = (((r[k * 4 + 1] * FLOOR - f * speed * 0.35) % FLOOR) + FLOOR) % FLOOR;
              g.a = Math.min(1, Math.max(0, (f - POUR.at) / 120)) * (0.3 + 0.7 * r[k * 4 + 3]);
              g.c = tint("ice");
            },
          },
        ],
      },
    ],
  };
};

