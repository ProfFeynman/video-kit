// Voiceover for a narrated video: each line of src/videos/<video>/script.ts
// spoken on its own by ElevenLabs, with the time of every word, so the video
// can cut on words. A line may name its own voice; the rest use --voice.
// Run: pnpm voice <video> [--voice river|alexandra|eric|chris] [--force]
//
// Writes public/<video>/vo/<voice>/<line>.mp3 (cached: a line is only paid for
// again when its text changes, or with --force) and
// src/videos/<video>/vo.json, the timings the video reads.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { VOICES, type Voice } from "../src/kit/voices.ts";

type Line = { id: string; text: string; voice?: Voice };

const video = process.argv[2];
if (!video || video.startsWith("--")) throw new Error("Usage: pnpm voice <video> [--voice name] [--force]");
const { LINES } = (await import(`../src/videos/${video}/script.ts`)) as { LINES: readonly Line[] };

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const narrator = (arg("voice") ?? "river") as Voice;
const model = arg("model") ?? "eleven_v4";
const force = process.argv.includes("--force");
if (!VOICES[narrator]) throw new Error(`Unknown voice "${narrator}". Pick one of: ${Object.keys(VOICES).join(", ")}`);

if (!existsSync(".env")) throw new Error("No .env file. Copy .env.example to .env and paste your ElevenLabs key in it.");
const key = readFileSync(".env", "utf8").match(/^ELEVENLABS_API_KEY=(.+)$/m)?.[1].trim();
if (!key) throw new Error("ELEVENLABS_API_KEY is empty in .env");

type Word = { text: string; start: number; end: number };
type Alignment = { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };

// Characters → words, each from its first letter's start to its last letter's
// end, punctuation trimmed so the video can look a word up by its text.
const toWords = (a: Alignment): Word[] => {
  const words: Word[] = [];
  let cur: Word | null = null;
  a.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) {
      cur = null;
      return;
    }
    if (!cur) words.push((cur = { text: "", start: a.character_start_times_seconds[i], end: 0 }));
    cur.text += ch;
    if (/[\p{L}\p{N}]/u.test(ch)) cur.end = a.character_end_times_seconds[i];
  });
  return words.map((w) => ({ ...w, text: w.text.replace(/[^\p{L}\p{N}'’$-]/gu, "") })).filter((w) => w.text);
};

const speak = async ({ id, text, voice = narrator }: Line) => {
  const dir = `public/${video}/vo/${voice}`;
  mkdirSync(dir, { recursive: true });
  const meta = `${dir}/${id}.json`;
  if (!force && existsSync(meta) && existsSync(`${dir}/${id}.mp3`)) {
    const cached = JSON.parse(readFileSync(meta, "utf8"));
    if (cached.text === text && cached.model === model) return cached;
  }
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICES[voice]}/with-timestamps?output_format=mp3_44100_192`, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({
      text,
      model_id: model,
      voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true, speed: 0.95 },
    }),
  });
  if (!res.ok) throw new Error(`${id}: ${res.status} ${await res.text()}`);
  const body = (await res.json()) as { audio_base64: string; alignment: Alignment };
  writeFileSync(`${dir}/${id}.mp3`, Buffer.from(body.audio_base64, "base64"));
  const words = toWords(body.alignment);
  const out = { id, text, model, voice, file: `${video}/vo/${voice}/${id}.mp3`, words, end: words[words.length - 1].end };
  writeFileSync(meta, JSON.stringify(out, null, 2));
  console.log(`spoke ${id} (${voice}): ${out.end.toFixed(2)}s`);
  return out;
};

// One request at a time: ElevenLabs limits how many run at once per plan.
const lines = [];
for (const line of LINES) lines.push(await speak(line));
writeFileSync(`src/videos/${video}/vo.json`, JSON.stringify({ voice: narrator, model, lines }, null, 2) + "\n");
console.log(`vo.json → ${narrator}, ${lines.reduce((s, l) => s + l.end, 0).toFixed(1)}s of speech`);
