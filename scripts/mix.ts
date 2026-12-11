// Mixes a video's sound outside Remotion, from its mix.ts (MIX), so the voice
// leads (docs/SOUND.md):
// - every voice line is brought to one loudness (REF);
// - the music and the effects are set in LU under it, and ducked by it with
//   sidechain compression: the music gently and slowly, the effects hard;
// - the music's speech band (around 3 kHz) is carved so words stay clear.
// Run: node scripts/mix.ts <video> <out.wav>   (pnpm make runs it for you)
// Each bus is its own pass and is kept next to the mix as it sits in it
// (<out>-voice.wav, -music.wav, -sfx.wav), for checking the balance.
// Needs ffmpeg on your PATH (brew install ffmpeg).

import { spawnSync } from "node:child_process";

const [video, out] = process.argv.slice(2);
if (!video || !out?.endsWith(".wav")) throw new Error("Usage: node scripts/mix.ts <video> <out.wav>");
const { MIX } = await import(`../src/videos/${video}/mix.ts`);

type Clip = { file: string; at: number; level?: number; until?: number };
const REF = -20; // LUFS for every voice line; everything else is set against it
const len = MIX.length as number;
const speed = (MIX.speed as number | undefined) ?? 1;
const stem = (name: string) => out.replace(/\.wav$/, `-${name}.wav`);

const ffmpeg = (a: string[]) => {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", ...a], { encoding: "utf8" });
  if (r.error) throw new Error("ffmpeg isn't installed: brew install ffmpeg");
  if (r.status !== 0) throw new Error(r.stderr.split("\n").slice(-12).join("\n"));
  return r.stderr;
};
const known = new Map<string, number>();
const lufs = (file: string) => {
  if (!known.has(file)) {
    const all = [...ffmpeg(["-i", file, "-af", "ebur128", "-f", "null", "-"]).matchAll(/I:\s+(-?[\d.]+) LUFS/g)];
    known.set(file, parseFloat(all.at(-1)![1]));
  }
  return known.get(file)!;
};

// One pass: files in, one filter graph ending in [out], a stereo 48 kHz file
// exactly the film's length out. Length comes from -t, never atrim: in
// ffmpeg 9 atrim drops the silence adelay puts in front of a clip.
const pass = (files: string[], graph: string[], file: string) => {
  ffmpeg(["-y", ...files.flatMap((f) => ["-i", f]), "-filter_complex", graph.join(";"), "-map", "[out]", "-ac", "2", "-ar", "48000", "-c:a", "pcm_s24le", "-t", String(len), file]);
  return file;
};

// Clips levelled, sped up to the film's pace, faded out by `until`, placed,
// and summed. asetpts renumbers each from zero after adelay, for the same
// reason as above.
const bus = (clips: Clip[], gain: (c: Clip) => number) => {
  const graph = clips.map((c, i) => {
    const fade = c.until === undefined ? "" : `,afade=t=out:st=${Math.max(0, c.until - c.at - 0.4).toFixed(3)}:d=0.4`;
    const tempo = speed === 1 ? "" : `atempo=${speed},`;
    const ms = Math.max(0, Math.round(c.at * 1000));
    return `[${i}:a]${tempo}volume=${gain(c).toFixed(2)}dB${fade},adelay=${ms}:all=1,asetpts=N/SR/TB[c${i}]`;
  });
  graph.push(`${clips.map((_, i) => `[c${i}]`).join("")}amix=inputs=${clips.length}:normalize=0,apad=whole_dur=${len}[sum]`);
  return graph;
};

// A piecewise-linear dB curve over the film, for ffmpeg's volume filter.
const curve = (points: number[][]) => {
  let e = `${points.at(-1)![1]}`;
  for (let i = points.length - 2; i >= 0; i--) {
    const [t0, d0] = points[i];
    const [t1, d1] = points[i + 1];
    e = `if(lt(t,${t1}),${d0}+(${d1 - d0})*(t-${t0})/${t1 - t0},${e})`;
  }
  return `if(lt(t,${points[0][0]}),${points[0][1]},${e})`;
};

// Voice: the reference, and the key that ducks everything else.
const voiceClips = MIX.voice as Clip[];
const voice = pass(
  voiceClips.map((c) => c.file),
  [...bus(voiceClips, (c) => REF - lufs(c.file)), "[sum]highpass=f=70[out]"],
  stem("voice"),
);
const key = (i: number) => `[${i}:a]asetpts=N/SR/TB[key]`;

// Music: under the voice by its level in the gaps, shaped over the film, the
// speech band carved, then ducked about 7 dB under each line. The slow
// release keeps it from pumping back up between words.
const music = MIX.music as { file: string; level: number; shape: number[][] };
pass(
  [music.file, voice],
  [
    `[0:a]asetpts=N/SR/TB,highpass=f=50,equalizer=f=2800:t=o:w=1.5:g=-4,volume=${(REF + music.level - lufs(music.file)).toFixed(2)}dB,` +
      `volume='pow(10,(${curve(music.shape)})/20)':eval=frame,apad=whole_dur=${len}[m]`,
    key(1),
    "[m][key]sidechaincompress=threshold=0.025:ratio=3:attack=15:release=600:knee=3[out]",
  ],
  stem("music"),
);

// Effects: each in LU under the voice, then ducked hard under any line, so a
// tail that runs into speech steps aside. Rumble and hiss trimmed, and the
// speech band dipped, so they sit beside the words rather than on them.
const sfxClips = (MIX.sfx ?? []) as Clip[];
if (!sfxClips.length) {
  // No effects: a silent stem, so the rest of the chain stays the same.
  ffmpeg(["-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", String(len), "-c:a", "pcm_s24le", stem("sfx")]);
} else {
  pass(
    [...sfxClips.map((c) => c.file), voice],
    [
      ...bus(sfxClips, (c) => REF + c.level! - lufs(c.file)),
      key(sfxClips.length),
      "[sum]highpass=f=80,lowpass=f=10000,equalizer=f=3000:t=o:w=1.5:g=-3[s]",
      "[s][key]sidechaincompress=threshold=0.01:ratio=10:attack=5:release=350[out]",
    ],
    stem("sfx"),
  );
}

// The three together, a fade on the last half second, and a limiter for peaks.
pass(
  [voice, stem("music"), stem("sfx")],
  [`[0:a][1:a][2:a]amix=inputs=3:normalize=0,afade=t=out:st=${(len - 0.5).toFixed(3)}:d=0.5,alimiter=limit=0.89:attack=5:release=60:level=false[out]`],
  out,
);
console.log([out, stem("voice"), stem("music"), stem("sfx")].join("\n"));
