import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import { mulberry32 } from "./random";
import { build, evaluate, FLOOR, frameBuffers, H, sway, W, type Frame, type Sand, type Scene } from "./dust";

// Draws a scene's dust: the grains, a soft glow and bloom, and their
// reflection in a dark floor, over black with one faint cool haze. The stills
// a scene samples load before it is built.
//
// (Named DustLayer, not Dust, because macOS disks are case-insensitive and
// Dust.tsx would clash with dust.ts.)

// The tone curve tops out below white, so dense edges stay grains of light
// instead of clipping to a solid outline. Pushing it to 255 makes the dust
// read as blown-out white shapes; keep it.
const GAIN = 1.2;
const PEAK = 208;
const LIGHT = 1.15; // how much one grain adds
const STEPS = 1024; // tone curve entries per unit of light
const TONE = Uint8ClampedArray.from({ length: 4 * STEPS }, (_, i) => PEAK * (1 - Math.exp((-i / STEPS) * GAIN)));

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

const paintGround = (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  const haze = ctx.createRadialGradient(W * 0.42, 470, 0, W * 0.42, 470, 1100);
  haze.addColorStop(0, "rgba(34, 62, 112, 0.07)");
  haze.addColorStop(1, "rgba(34, 62, 112, 0)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, W, H);

  const floor = ctx.createLinearGradient(0, FLOOR - 30, 0, H);
  floor.addColorStop(0, "rgba(10, 12, 16, 0)");
  floor.addColorStop(0.14, "rgba(10, 12, 16, 1)");
  floor.addColorStop(1, "rgba(2, 3, 5, 1)");
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR - 30, W, H - FLOOR + 30);

  const rand = mulberry32(5);
  for (let i = 0; i < 3600; i++) {
    const y = FLOOR - 4 + (H - FLOOR + 4) * rand() ** 1.7;
    const x = rand() * W;
    ctx.fillStyle = `rgba(185, 205, 235, ${0.025 + 0.12 * rand()})`;
    const s = rand() < 0.1 ? 1.5 : 1;
    ctx.fillRect(x, y, s, s);
  }

  const vignette = ctx.createRadialGradient(W / 2, H * 0.45, 380, W / 2, H * 0.45, 1250);
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, "rgba(0, 0, 0, 0.65)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
};

const makeKit = () => {
  const sharp = canvas(W, H);
  const sctx = sharp.getContext("2d")!;
  const img = sctx.createImageData(W, H);
  for (let p = 3; p < img.data.length; p += 4) img.data[p] = 255;
  const ground = canvas(W, H);
  paintGround(ground.getContext("2d")!);
  return {
    sharp,
    sctx,
    img,
    acc: new Float32Array(W * H * 3),
    ground,
    glow: canvas(W / 4, H / 4),
    bloom: canvas(W / 2, H / 2),
    mirror: canvas(W / 2, H / 2),
  };
};
type Kit = ReturnType<typeof makeKit>;

// Each grain adds its light to the four pixels around it, so dense edges
// glow and moving grains slide smoothly between pixels.
const splat = (sand: Sand, out: Frame, acc: Float32Array) => {
  acc.fill(0);
  for (let i = 0; i < sand.n; i++) {
    if (out.r[i] + out.g[i] + out.b[i] < 0.004) continue;
    const x = out.x[i] - 0.5;
    const y = out.y[i] - 0.5;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    if (x0 < 4 || y0 < 4 || x0 > W - 5 || y0 > H - 5) continue;
    const fx = x - x0;
    const fy = y - y0;
    const s = (sand.sparkle[i] ? 1.8 : 1) * LIGHT;
    const r = out.r[i] * s;
    const g = out.g[i] * s;
    const b = out.b[i] * s;
    const p = (y0 * W + x0) * 3;
    const q = p + W * 3;
    let w = (1 - fx) * (1 - fy);
    acc[p] += r * w;
    acc[p + 1] += g * w;
    acc[p + 2] += b * w;
    w = fx * (1 - fy);
    acc[p + 3] += r * w;
    acc[p + 4] += g * w;
    acc[p + 5] += b * w;
    w = (1 - fx) * fy;
    acc[q] += r * w;
    acc[q + 1] += g * w;
    acc[q + 2] += b * w;
    w = fx * fy;
    acc[q + 3] += r * w;
    acc[q + 4] += g * w;
    acc[q + 5] += b * w;
    if (sand.sparkle[i]) {
      // A sparkle: a small cross around its brightest pixel.
      const c = (Math.round(y) * W + Math.round(x)) * 3;
      for (const o of [-3, 3, -W * 3, W * 3]) {
        acc[c + o] += r * 0.3;
        acc[c + o + 1] += g * 0.3;
        acc[c + o + 2] += b * 0.3;
      }
    }
  }
};

const draw = (ctx: CanvasRenderingContext2D, sand: Sand, out: Frame, k: Kit, f: number) => {
  evaluate(sand, f, out);
  splat(sand, out, k.acc);
  const d = k.img.data;
  const acc = k.acc;
  const top = 4 * STEPS - 1;
  for (let p = 0, q = 0; q < acc.length; p += 4, q += 3) {
    d[p] = TONE[Math.min(top, (acc[q] * STEPS) | 0)];
    d[p + 1] = TONE[Math.min(top, (acc[q + 1] * STEPS) | 0)];
    d[p + 2] = TONE[Math.min(top, (acc[q + 2] * STEPS) | 0)];
  }
  k.sctx.putImageData(k.img, 0, 0);

  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.drawImage(k.ground, 0, 0);
  ctx.globalCompositeOperation = "lighter";

  // The floor's reflection: the dust flipped about the floor line, softened,
  // fading with distance and smeared down a little.
  const m = k.mirror.getContext("2d")!;
  m.setTransform(1, 0, 0, 1, 0, 0);
  m.globalCompositeOperation = "source-over";
  m.fillStyle = "#000";
  m.fillRect(0, 0, W / 2, H / 2);
  m.setTransform(0.5, 0, 0, -0.5, 0, FLOOR);
  m.filter = "blur(1.5px)";
  m.drawImage(k.sharp, 0, 0);
  m.filter = "none";
  m.setTransform(1, 0, 0, 1, 0, 0);
  m.globalCompositeOperation = "multiply";
  const fade = m.createLinearGradient(0, FLOOR / 2, 0, (FLOOR + 200) / 2);
  fade.addColorStop(0, "rgb(150, 150, 150)");
  fade.addColorStop(1, "rgb(0, 0, 0)");
  m.fillStyle = "#000";
  m.fillRect(0, 0, W / 2, FLOOR / 2);
  m.fillStyle = fade;
  m.fillRect(0, FLOOR / 2, W / 2, H / 2 - FLOOR / 2);
  ctx.globalAlpha = 0.7;
  ctx.drawImage(k.mirror, 0, 0, W, H);
  ctx.globalAlpha = 0.2;
  ctx.drawImage(k.mirror, 0, 8, W, H);
  ctx.drawImage(k.mirror, 0, 18, W, H);

  // A wide cool glow that breathes, and a tight white bloom.
  const gw = k.glow.width;
  const gh = k.glow.height;
  const g = k.glow.getContext("2d")!;
  g.globalCompositeOperation = "source-over";
  g.fillStyle = "#000";
  g.fillRect(0, 0, gw, gh);
  g.filter = "blur(5px)";
  g.drawImage(k.sharp, 0, 0, gw, gh);
  g.filter = "none";
  g.globalCompositeOperation = "multiply";
  g.fillStyle = "rgb(130, 170, 235)";
  g.fillRect(0, 0, gw, gh);
  ctx.globalAlpha = 0.8 * (1 + 0.12 * sway(f, 360));
  ctx.drawImage(k.glow, 0, 0, W, H);

  const b = k.bloom.getContext("2d")!;
  b.fillStyle = "#000";
  b.fillRect(0, 0, W / 2, H / 2);
  b.filter = "blur(1.2px)";
  b.drawImage(k.sharp, 0, 0, W / 2, H / 2);
  b.filter = "none";
  ctx.globalAlpha = 0.3;
  ctx.drawImage(k.bloom, 0, 0, W, H);

  ctx.globalAlpha = 1;
  ctx.drawImage(k.sharp, 0, 0);
  ctx.globalCompositeOperation = "source-over";
};

/** Loads stills from public/ before anything is sampled from them. */
export const useStills = <K extends string>(files: Record<K, string>) => {
  const [imgs, setImgs] = useState<Record<K, HTMLImageElement> | null>(null);
  const [handle] = useState(() => delayRender("Loading stills"));
  useEffect(() => {
    const keys = Object.keys(files) as K[];
    Promise.all(
      keys.map(
        (key) =>
          new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error(`Couldn't load ${files[key]}`));
            img.src = staticFile(files[key]);
          }),
      ),
    )
      .then((loaded) => {
        setImgs(Object.fromEntries(keys.map((key, i) => [key, loaded[i]])) as Record<K, HTMLImageElement>);
        continueRender(handle);
      })
      .catch((err) => cancelRender(err));
    // The files are fixed for a video.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return imgs;
};

export const Dust: React.FC<{ scene: () => Scene; frame: number }> = ({ scene, frame }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const sand = useMemo(() => build(scene()), [scene]);
  const out = useMemo(() => frameBuffers(sand.n), [sand]);
  const kit = useMemo(makeKit, []);
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) draw(ctx, sand, out, kit, frame);
  }, [frame, sand, out, kit]);
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", inset: 0 }} />;
};
