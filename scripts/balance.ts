// How a mix from scripts/mix.ts sits: for every spoken stretch and every gap,
// the voice's loudness, the music's (and how far under the voice it is), and
// the loudest effect. The voice stem marks the stretches, so it works for any
// video. Targets are in docs/SOUND.md. pnpm make runs it for you.
// Run: node scripts/balance.ts out/raw/<video>.wav   (reads its -voice/-music/-sfx stems)

import { spawnSync } from "node:child_process";

const mix = process.argv[2];
if (!mix?.endsWith(".wav")) throw new Error("Usage: node scripts/balance.ts <mix.wav>");
const stem = (name: string) => mix.replace(/\.wav$/, `-${name}.wav`);
const REF = -20; // the voice's loudness in scripts/mix.ts

const run = (file: string, af: string) => spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", af, "-f", "null", "-"], { encoding: "utf8" }).stderr;
// Momentary loudness every 100 ms.
const series = (file: string) =>
  [...run(file, "ebur128=framelog=info").matchAll(/t:\s*([\d.]+).*?M:\s*(-?[\d.]+|-inf)/g)].map((m) => [parseFloat(m[1]), m[2] === "-inf" ? -120 : parseFloat(m[2])]);
const [V, M, X] = ["voice", "music", "sfx"].map((s) => series(stem(s)));
const length = V.at(-1)![0];

// Speech: wherever the voice stem isn't silent for long.
const marks = [...run(stem("voice"), "silencedetect=n=-45dB:d=0.35").matchAll(/silence_(start|end): ([\d.]+)/g)].map((m) => parseFloat(m[2]));
const silences: [number, number][] = [];
for (let i = 0; i < marks.length; i += 2) silences.push([marks[i], marks[i + 1] ?? length]);
const spans: [number, number, boolean][] = [];
let at = 0;
for (const [a, b] of silences) {
  if (a > at) spans.push([at, a, true]);
  spans.push([a, b, false]);
  at = b;
}
if (at < length) spans.push([at, length, true]);

const within = (s: number[][], a: number, b: number) => s.filter(([t]) => t >= a + 0.4 && t < b + 0.4).map(([, y]) => y);
const power = (a: number[]) => (a.length ? 10 * Math.log10(a.reduce((p, y) => p + 10 ** (y / 10), 0) / a.length) : -120);
const peak = (a: number[]) => (a.length ? Math.max(...a) : -120);
const fmt = (n: number) => (n < -90 ? "    —" : n.toFixed(1).padStart(5));

console.log("           span   voice   music (vs voice)   loudest effect (vs voice)");
for (const [a, b, speech] of spans) {
  if (b - a < 0.3) continue;
  const v = power(within(V, a, b));
  const ref = speech ? v : REF;
  const m = power(within(M, a, b));
  const x = peak(within(X, a, b));
  const flag = speech ? (m - ref > -14 ? "  ← music close to the voice" : x - ref > -12 ? "  ← effect on the voice" : "") : "";
  console.log(
    `${speech ? "speech" : "   gap"} ${a.toFixed(1).padStart(5)}–${b.toFixed(1).padEnd(5)} ${speech ? fmt(v) : "    —"}   ${fmt(m)} (${fmt(m - ref)})      ${fmt(x)} (${fmt(x - ref)})${flag}`,
  );
}
