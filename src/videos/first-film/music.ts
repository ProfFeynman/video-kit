import { musicPlan } from "../../kit/music.ts";
import { DURATION, FALL, LINE_AT } from "./timeline.ts";

// One continuous piece: felt piano over soft strings, calm and gently
// uplifting, in three sections that turn where the film does. Sections must
// be at least 3 s. The plan runs 2 s past the end and the last section asks
// for "no ending", because the model otherwise fades out early (docs/SOUND.md).
// Make it with: pnpm sound first-film

export const MUSIC = musicPlan({
  global: [
    "cinematic and gently uplifting, restrained",
    "felt piano over a soft, warm string ensemble",
    "one continuous flowing piece, seamless",
    "hopeful, human, intimate",
    "close and clean, like a documentary score",
    "instrumental",
    "72 bpm",
    "D major",
  ],
  avoid: ["vocals", "drums", "percussion hits", "epic trailer", "brass", "synth", "electronic beats", "sudden changes", "loud climax"],
  sections: [
    {
      name: "Dust",
      from: 0,
      positive: ["a few soft high piano notes", "a quiet warm string pad fading in", "lots of air"],
      negative: ["melody", "rhythm"],
    },
    {
      name: "Words",
      from: LINE_AT.voice - 30,
      positive: ["a gentle, curious piano motif over the sustained strings", "light forward motion", "steady and patient"],
      negative: ["percussion", "swell"],
    },
    {
      name: "Yours",
      from: FALL.at,
      positive: ["the motif returns warm and whole", "the strings swell gently", "uplifting but restrained", "still playing at the very end"],
      negative: ["percussion", "big crescendo", "fade out", "ending", "final chord", "ritardando"],
    },
  ],
  end: DURATION + 120,
});
