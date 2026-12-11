// A video's subtitles, cut from the voice's own word timings: each spoken
// line breaks into phrases at its sentences, and a sentence too long for one
// row splits at the comma (or space) nearest its middle. A phrase shows from
// its first word to just after its last. Plain data with no imports, so Node
// writes the same cues out as an .srt (scripts/srt.ts) as the film burns in.

export type Caption = { from: number; to: number; text: string };
type Line = { at: number; text: string; words: { start: number; end: number }[] };

const MAX = 52; // characters in one row

/** Token ranges [a, b] for one line, each short enough for a row. */
const phrases = (tokens: string[]) => {
  const out: [number, number][] = [];
  const split = (a: number, b: number) => {
    const text = tokens.slice(a, b + 1).join(" ");
    if (text.length <= MAX || a === b) return void out.push([a, b]);
    const middle = text.length / 2;
    let best = -1;
    let bestScore = Infinity;
    let at = 0;
    for (let i = a; i < b; i++) {
      at += tokens[i].length + 1;
      // Commas win over bare spaces unless they're far off the middle.
      const score = Math.abs(at - middle) + (tokens[i].endsWith(",") ? 0 : 14);
      if (score < bestScore) [best, bestScore] = [i, score];
    }
    split(a, best);
    split(best + 1, b);
  };
  let first = 0;
  tokens.forEach((t, i) => {
    if (/[.?!]$/.test(t) || i === tokens.length - 1) {
      split(first, i);
      first = i + 1;
    }
  });
  return out;
};

export const captions = (lines: Line[], fps: number): Caption[] => {
  const cues: Caption[] = [];
  for (const line of lines) {
    const tokens = line.text.split(" ");
    if (tokens.length !== line.words.length) throw new Error(`"${line.text}" doesn't match its word timings`);
    for (const [a, b] of phrases(tokens)) {
      cues.push({
        from: line.at + Math.round(line.words[a].start * fps) - 3,
        to: line.at + Math.round(line.words[b].end * fps) + 14,
        text: tokens.slice(a, b + 1).join(" "),
      });
    }
  }
  cues.sort((x, y) => x.from - y.from);
  // Close short gaps so a sentence doesn't blink between its phrases.
  cues.forEach((c, i) => {
    const next = cues[i + 1];
    if (next && next.from - c.to < 24) c.to = next.from;
  });
  return cues;
};

/** The cues as an .srt, in seconds of the finished film. */
export const srt = (cues: Caption[], fps: number, speed = 1) => {
  const stamp = (frame: number) => {
    const ms = Math.max(0, Math.round((frame / fps / speed) * 1000));
    const pad = (n: number, w = 2) => String(n).padStart(w, "0");
    return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
  };
  return cues.map((c, i) => `${i + 1}\n${stamp(c.from)} --> ${stamp(c.to)}\n${c.text}\n`).join("\n");
};
