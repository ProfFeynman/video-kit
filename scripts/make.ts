// The whole finish in one command: render the picture (muted), mix the sound
// offline so the voice leads, print the balance table, put the two together,
// bring it to -16 LUFS, and write the subtitles.
// Run: pnpm make <video> <CompositionId> [--captions]
//   e.g. pnpm make first-film FirstFilm
// Writes out/<video>.mp4 and out/<video>.srt (and out/<video>-captions.mp4
// with --captions). Intermediate files go to out/raw/.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";

const [video, comp] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!video || !comp) throw new Error("Usage: pnpm make <video> <CompositionId> [--captions]");
const withCaptions = process.argv.includes("--captions");

const run = (cmd: string, args: string[]) => {
  console.log(`\n→ ${cmd} ${args.join(" ")}`);
  const r = spawnSync(cmd, args, { stdio: "inherit" });
  if (r.error) throw new Error(`${cmd} isn't installed (pnpm doctor says how to fix it)`);
  if (r.status !== 0) process.exit(r.status ?? 1);
};

const { MIX } = await import(`../src/videos/${video}/mix.ts`);
const needed: string[] = [MIX.music.file, ...MIX.voice.map((c: { file: string }) => c.file), ...(MIX.sfx ?? []).map((c: { file: string }) => c.file)];
const missing = needed.filter((f) => !existsSync(f));
if (missing.length) {
  console.error(`These sound files don't exist yet:\n  ${missing.join("\n  ")}\nMake them first:\n  pnpm voice ${video}\n  pnpm sound ${video}`);
  process.exit(1);
}

mkdirSync("out/raw", { recursive: true });
const wav = `out/raw/${video}.wav`;
run("node", ["scripts/mix.ts", video, wav]);
run("node", ["scripts/balance.ts", wav]);

const finish = (props: string | null, name: string) => {
  const picture = `out/raw/${name}-picture.mp4`;
  run("pnpm", ["exec", "remotion", "render", comp, picture, "--muted", ...(props ? [`--props=${props}`] : [])]);
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", picture, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "pcm_s24le", `out/raw/${name}.mov`]);
  run("sh", ["scripts/loudnorm.sh", `out/raw/${name}.mov`, `out/${name}.mp4`]);
};
finish(null, video);
if (withCaptions) finish('{"captions":true}', `${video}-captions`);
run("node", ["scripts/srt.ts", video, `out/${video}.srt`]);

console.log(`\nDone:\n  out/${video}.mp4${withCaptions ? `\n  out/${video}-captions.mp4` : ""}\n  out/${video}.srt`);
console.log(`Check it: pnpm sheet out/${video}.mp4   (and watch it: open out/${video}.mp4)`);
