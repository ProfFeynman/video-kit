// A contact sheet: many frames in one PNG, to check a film at a glance.
//
//   pnpm sheet out/first-film.mp4            12 frames pulled evenly from a finished film
//   pnpm sheet FirstFilm 60 300 620 900      those frames rendered from a composition
//                                            (a storyboard, before anything is final)
//
// Writes out/sheets/<name>.png and prints the path. Check finished films from
// the MP4, not from single stills: some bugs only show in a full render.

import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";

const [target, ...rest] = process.argv.slice(2);
if (!target) throw new Error("Usage: pnpm sheet out/<video>.mp4   or   pnpm sheet <CompositionId> <frame> <frame> …");
mkdirSync("out/sheets", { recursive: true });

const ffmpeg = (args: string[]) => {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { encoding: "utf8" });
  if (r.error) throw new Error("ffmpeg isn't installed: brew install ffmpeg");
  if (r.status !== 0) throw new Error(r.stderr);
};

if (/\.(mp4|mov|webm)$/.test(target)) {
  const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", target], { encoding: "utf8" });
  const seconds = parseFloat(probe.stdout);
  if (!seconds) throw new Error(`Couldn't read ${target}`);
  const out = `out/sheets/${path.basename(target).replace(/\.\w+$/, "")}.png`;
  // 12 frames, evenly spaced, starting a little in (frame 0 is often black).
  const start = seconds / 24;
  ffmpeg(["-ss", String(start), "-i", target, "-vf", `fps=12/${seconds - start},scale=640:-1,tile=4x3:padding=6:margin=6`, "-frames:v", "1", out]);
  console.log(out);
} else {
  const frames = rest.map(Number).filter((n) => Number.isFinite(n));
  if (!frames.length) throw new Error("Give the frames to render, e.g. pnpm sheet FirstFilm 60 300 620");
  const { bundle } = await import("@remotion/bundler");
  const { openBrowser, renderStill, selectComposition } = await import("@remotion/renderer");
  const { enableTailwind } = await import("@remotion/tailwind-v4");
  console.log("bundling…");
  const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: enableTailwind });
  const browser = await openBrowser("chrome");
  const composition = await selectComposition({ serveUrl, id: target, puppeteerInstance: browser });
  const dir = `out/sheets/${target}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const [i, frame] of frames.entries()) {
    await renderStill({ composition, serveUrl, frame, output: `${dir}/${String(i).padStart(2, "0")}.png`, puppeteerInstance: browser });
    console.log(`frame ${frame}`);
  }
  await browser.close({ silent: true });
  const cols = Math.min(4, frames.length);
  const rows = Math.ceil(frames.length / cols);
  const out = `out/sheets/${target}-board.png`;
  ffmpeg(["-i", `${dir}/%02d.png`, "-vf", `scale=640:-1,tile=${cols}x${rows}:padding=6:margin=6`, "-frames:v", "1", out]);
  console.log(`${out}  (left to right, top to bottom: frames ${frames.join(", ")})`);
}
