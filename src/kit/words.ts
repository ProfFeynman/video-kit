// Cutting on words. A video's timeline places each spoken line on a frame by
// hand (LINE_AT), and asks `word()` for the frame a word starts on. The times
// come from the voice's own vo.json, so a new take (another voice, a reworded
// line) moves every cut with the words.
// No imports: Node runs this file directly (scripts import the timeline).

export type Spoken = { text: string; start: number; end: number };
export type VoLine = { id: string; text: string; file: string; words: Spoken[]; end: number };

export const timing = <Id extends string>(vo: { lines: VoLine[] }, at: Record<Id, number>, fps: number) => {
  const line = (id: Id) => {
    const l = vo.lines.find((x) => x.id === id);
    if (!l) throw new Error(`vo.json has no line "${id}": run pnpm voice <video> after editing script.ts`);
    return l;
  };
  return {
    line,
    /** The frame a spoken word starts on (the `nth` time it's said in its line). */
    word: (id: Id, text: string, nth = 0) => {
      const hits = line(id).words.filter((w) => w.text === text);
      if (!hits[nth]) throw new Error(`"${text}" isn't spoken in line "${id}" (words are matched without punctuation)`);
      return at[id] + Math.round(hits[nth].start * fps);
    },
    /** The frame a line's last word ends on. */
    lineEnd: (id: Id) => at[id] + Math.ceil(line(id).end * fps),
    /** Every line with its audio file and start frame, for <Audio> and the mix. */
    voLines: vo.lines.map((l) => ({ id: l.id as Id, file: l.file, text: l.text, words: l.words, at: at[l.id as Id] })),
    /** A line's words on the timeline's frames. */
    wordsOf: (id: Id) => line(id).words.map((w) => ({ text: w.text, at: at[id] + Math.round(w.start * fps), end: at[id] + Math.round(w.end * fps) })),
  };
};
