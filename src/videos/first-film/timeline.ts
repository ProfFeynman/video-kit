import { captions } from "../../kit/captions.ts";
import { timing } from "../../kit/words.ts";
import type { LineId } from "./script";
import vo from "./vo.json" with { type: "json" };

// Every timed moment in "First Film", in frames at 60 fps. Each spoken line is
// placed by hand (LINE_AT); anything that lands on a word asks word(), which
// reads the voice's own timings from vo.json, so a new take keeps the cuts on
// the words. To retime the film, move a LINE_AT value: everything after it
// that hangs off words follows.
// Node reads this file too (mix, subtitles), so it imports only .ts and JSON,
// never React or Remotion.

export const FPS = 60;

export const LINE_AT: Record<LineId, number> = {
  dust: 130,
  voice: 320,
  word: 520,
  change: 840,
  yours: 1100,
};

export const { word, lineEnd, voLines, wordsOf } = timing(vo, LINE_AT, FPS);

// The ember lights in the dark before anything else.
export const EMBER_ON = [10, 60];

// The dust pours out of the dark into a slow cloud, before the first word
// (the opening effect's moment), and turns while "Every film here starts as
// dust." is said.
export const POUR = { at: 40, len: 90, spread: 60 };

// "You write a line…": on "line" the cloud draws itself into a line, and the
// ember moves to its left end, like a recorder's light. "…and a voice reads
// it.": from "voice" on, the line moves with the spoken words.
export const LINE = { at: word("voice", "line") - 4, len: 34, spread: 14 };
export const WAVE = { from: word("voice", "voice") - 4, words: wordsOf("voice").filter((w) => w.at >= word("voice", "voice") - 4) };

// "Each word has its own moment, so the picture can move right on it.":
// the dust becomes each of those words exactly as it's said.
export const CUTS = [
  { text: "word", at: word("word", "word") - 3 },
  { text: "moment", at: word("word", "moment") - 3 },
  { text: "move", at: word("word", "move") - 3 },
];
export const CUT_LEN = 20;

// "Change the line, and the cuts follow.": on "Change" the word falls to the
// floor; on "cuts" it rises into an edit track with its cut marks; on
// "follow" the marks slide along, and the ember runs the track like a playhead.
export const FALL = { at: word("change", "Change"), len: 46, spread: 26 };
export const TRACK = { at: word("change", "cuts") - 8, len: 34, spread: 16 };
export const FOLLOW = { at: word("change", "follow"), len: 26, ripple: 0.03, playhead: 80 };

// In the gap, the dust pours into the last line; the ember lands as its full
// stop on "yours".
export const HEADLINE = { at: lineEnd("change") + 24, len: 60, spread: 40 };
export const PERIOD = word("yours", "yours");
export const LAND = lineEnd("yours");

// Hold, then fade to black.
export const DURATION = LAND + 180;
export const FADE = [DURATION - 60, DURATION];

// Subtitles for every line (burned in with the `captions` prop; pnpm make
// also writes them as an .srt).
export const CAPTIONS = captions(
  voLines.map((l) => ({ at: l.at, text: l.text, words: l.words })),
  FPS,
);

// Effects, in LU under the voice (docs/SOUND.md): only what the eye must
// catch, and in the gaps. `until` fades one out before the next line.
export const SOUNDS = [
  { name: "gather", at: POUR.at, level: -10, until: LINE_AT.dust },
  { name: "pour", at: HEADLINE.at, level: -8, until: LINE_AT.yours - 10 },
  // The chime waits half a second after the last word, so it rings in the clear.
  { name: "chime", at: LAND + 30, level: -8 },
] as const;
