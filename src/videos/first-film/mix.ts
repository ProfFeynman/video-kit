import { EFFECTS } from "../../kit/sfx.ts";
import { DURATION, FPS, LAND, LINE_AT, SOUNDS, voLines } from "./timeline.ts";

// The finished film's sound, mixed offline by scripts/mix.ts so the voice
// leads (docs/SOUND.md). Levels are in LU against the voice: every line is
// brought to the same loudness, the music ducks under each line and lifts in
// the gaps, and the few effects sit in the gaps. pnpm make uses this.

const t = (frame: number) => frame / FPS;

export const MIX = {
  length: DURATION / FPS,
  speed: 1,
  voice: voLines.map((l) => ({ file: `public/${l.file}`, at: t(l.at) })),
  music: {
    file: "public/first-film/music.mp3",
    // In the gaps the music sits about 6 LU under the voice's level; under a
    // line the ducking takes it ~7 dB further down.
    level: -6,
    // A shape in dB over the film: [seconds, dB] points, joined by straight
    // lines. Measure your take first (docs/SOUND.md: sections come back about
    // equally loud), then shape it. This one eases in, and steps back 3 dB
    // under the last line, where the track swells, so "Now make yours" lands.
    // Points hang off the timeline, so a retime moves them too.
    shape: [
      [0, -6],
      [1.5, 0],
      [t(LINE_AT.yours) - 0.6, 0],
      [t(LINE_AT.yours), -3],
      [t(LAND) + 0.3, -3],
      [t(LAND) + 1, 0],
      [DURATION / FPS, 0],
    ],
  },
  sfx: SOUNDS.map((s) => ({
    file: `public/sfx/${EFFECTS[s.name].file}`,
    at: t(s.at),
    level: s.level,
    until: "until" in s ? t(s.until) : undefined,
  })),
};
