// What "First Film" says: the whole pipeline, described by the film itself.
// Each line is spoken on its own, so its words get their own timings.
// Change a line, then run: pnpm voice first-film
// A line can take its own voice: { id: "x", text: "…", voice: "chris" }.
// No imports: Node runs this file directly.

export const LINES = [
  { id: "dust", text: "Every film here starts as dust." },
  { id: "voice", text: "You write a line, and a voice reads it." },
  { id: "word", text: "Each word has its own moment, so the picture can move right on it." },
  { id: "change", text: "Change the line, and the cuts follow." },
  { id: "yours", text: "Now make yours." },
] as const;

export type LineId = (typeof LINES)[number]["id"];
