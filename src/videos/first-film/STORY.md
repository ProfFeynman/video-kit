# First Film

A 22-second narrated dust film that shows the kit's whole pipeline by doing it. River reads five lines; the dust does what each line says, on its words. Copy this folder to start your own video (`/new-video` does it with you).

## The beats

| When | Spoken | What the dust does | What it shows you | Where |
|---|---|---|---|---|
| 0–2 s | — | The ember lights in the dark, then dust pours out of it into a slow, billowing cloud. | A **field** state (the cloud places every grain itself, each frame), and a move with `lag` so the edge arrives last. The opening effect sits here, before the first word. | `scene.ts` states 0–1, `timeline.ts` `POUR` |
| 2–5 s | "Every film here starts as dust." | The cloud keeps turning. | A field that moves on its own over time. | `scene.ts` state 1 |
| 5–8 s | "You write a line, and a voice reads it." | On **line**, the cloud draws itself into a line, and the ember moves to its left end like a recorder light. From **voice** on, the line waves with the spoken words. | A **painted** state, a cut on a word (`word("voice", "line")`), and `live`, which moves painted grains, driven by the narrator's own word timings (`voiceLevel`). | `scene.ts` state 2, `voiceLevel` |
| 9–13 s | "Each word has its own moment, so the picture can move right on it." | The dust becomes **word**, **moment**, **move**, each exactly as it's said. The ember pulses on each cut. | Painted text, and three quick moves (`len: 20`) that land on their words. | `timeline.ts` `CUTS` |
| 14–16 s | "Change the line, and the cuts follow." | On **Change** the word falls to the floor; on **cuts** it rises into an edit track with cut marks; on **follow** the marks ripple along and the ember runs the track like a playhead. | An `ease` (falling accelerates), and a `lag` by x for a left-to-right ripple. | `timeline.ts` `FALL`, `TRACK`, `FOLLOW` |
| 16–18 s | — | In the gap, the dust pours into the last line. | An effect in a gap, where effects get to lead. | `timeline.ts` `HEADLINE`, `SOUNDS` |
| 18–22 s | "Now make yours." | The ember arcs over and lands as the line's full stop; a chime, a hold, and a fade. | The ember as the one colour, used for the one thing to follow. | `FirstFilm.tsx` `emberAt` |

## The files

- `script.ts`: the five lines. Change one and run `pnpm voice first-film`.
- `vo.json`: every word's start and end, written by the voice script. The film reads it, so cuts follow a new take. It ships with the kit's own take, so the Studio works before you've made any sound; your first `pnpm voice` replaces it.
- `timeline.ts`: where each line starts (`LINE_AT`), and every beat as a frame, mostly from `word()`. Retime the film here.
- `scene.ts`: the dust: its states and the moves between them.
- `FirstFilm.tsx`: puts it together: the dust, the ember's path, subtitles, and a rough sound mix for the Studio preview.
- `music.ts`: the music plan for ElevenLabs.
- `mix.ts`: the finished film's sound levels, for `pnpm make`.

## Making it

```bash
pnpm voice first-film               # River reads the script
pnpm sound first-film               # music + effects
pnpm make first-film FirstFilm      # → out/first-film.mp4 and .srt
pnpm sheet out/first-film.mp4       # a contact sheet to check it
```

A new music take sounds different from the one this was tuned on. Read the balance table `pnpm make` prints, then adjust `level` and `shape` in `mix.ts` until nothing is flagged.
