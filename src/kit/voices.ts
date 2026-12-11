// ElevenLabs voices, by the name scripts use. These are ElevenLabs' own
// premade/library voices; `pnpm doctor` checks that your account can use each
// one. Add your own: copy a voice's ID from elevenlabs.io (Voices → the voice
// → ID) and give it a short name. The narrator is picked when the voice
// script runs (--voice); a line in script.ts can name its own voice.
// No imports: Node runs this file directly.

export const VOICES = {
  river: "SAz9YHcvj6GT2YYXdXww", // relaxed, neutral: the default narrator
  alexandra: "kdmDKE6EkgrWrrykO9Qt", // conversational, real
  eric: "cjVigY5qzO86Huf0OWal", // smooth, trustworthy
  chris: "iP95p4xoKVk53GoZ742B", // charming, down-to-earth
} as const;

export type Voice = keyof typeof VOICES;
