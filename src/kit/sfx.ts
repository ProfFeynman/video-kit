// Sound effects every video can use, in public/sfx/. `pnpm sound <video>`
// asks ElevenLabs for any that are missing, from `text`, and keeps them: an
// effect is only paid for again when its text or length changes. `gain` evens
// out how loud each one is. Add one by giving it a name, a file, a length and
// a description; end the description with "no music".
// No imports: Node runs this file directly.

type Effect = { file: string; gain: number; text?: string; seconds?: number };

export const EFFECTS = {
  pour: { file: "pour.mp3", gain: 1, seconds: 2, text: "fine dry sand pouring and sifting softly, gentle granular hiss, close and clean, no music" },
  wind: { file: "wind.mp3", gain: 0.37, seconds: 3, text: "soft breeze carrying fine sand away, airy granular whoosh fading into the distance, no music" },
  gather: { file: "gather.mp3", gain: 0.18, seconds: 1.8, text: "fine sand swirling back together, soft rising granular whoosh that settles, no music" },
  blur: { file: "blur.mp3", gain: 0.34, seconds: 0.6, text: "very soft airy whoosh, subtle clean user interface transition, short" },
  tick: { file: "tick.mp3", gain: 0.9, seconds: 0.5, text: "soft muted user interface tick, tiny and gentle, minimal" },
  done: { file: "done.mp3", gain: 0.23, seconds: 0.6, text: "tiny soft glassy confirmation tone, minimal user interface, pleasant" },
  typing: { file: "typing.mp3", gain: 1, seconds: 2.4, text: "very soft quiet laptop keyboard typing, quick and light, distant, no music" },
  chime: { file: "chime.mp3", gain: 0.43, seconds: 2.6, text: "warm soft low bell tone with a gentle shimmer tail, calm resolve, minimal" },
  pencil: { file: "pencil.mp3", gain: 1, seconds: 1, text: "a few quick soft pencil strokes sketching on paper, close and dry, no music" },
  pop: { file: "pop.mp3", gain: 1, seconds: 0.5, text: "soft playful wooden pop, small and friendly, minimal, no music" },
} satisfies Record<string, Effect>;

export type EffectName = keyof typeof EFFECTS;
