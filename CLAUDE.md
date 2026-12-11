# CLAUDE.md

Guidance for Claude Code in this repo: narrated motion videos written as React components and rendered to MP4 with Remotion 4, voiced and scored with ElevenLabs, in one look (fine dust on black, one warm ember).

## First time here?

If `node_modules/` or `.env` is missing, or `pnpm doctor` fails, run the `/setup` skill before anything else.

## Commands

```bash
pnpm studio                                  # live preview in the browser (localhost:3000)
pnpm doctor                                  # checks Node, pnpm, ffmpeg, packages, the key and voices
pnpm voice <video> [--voice river]           # ElevenLabs voiceover + word timings → src/videos/<video>/vo.json   (spends credits)
pnpm sound <video>                           # ElevenLabs music (music.ts) + missing shared effects (sfx.ts)      (spends credits)
pnpm make <video> <CompositionId> [--captions]  # mix, balance table, muted render, mux, −16 LUFS, .srt → out/
pnpm sheet out/<video>.mp4                   # 12-frame contact sheet of a finished film
pnpm sheet <CompositionId> <frame> …         # a storyboard: those frames rendered from the composition
pnpm still <CompositionId> out/x.png --frame=60  # one frame
pnpm render <CompositionId> out/x.mp4        # a plain render with the preview's in-composition sound
pnpm typecheck                               # tsc --noEmit; there are no tests or linter
```

ElevenLabs calls go one at a time, and everything is cached: re-running only pays for what changed. Any change to a music plan's values (even `end`) makes a new take. `pnpm voice` and `pnpm sound` spend the user's credits, so say what a run will cost before starting one.

## Layout

- `src/Root.tsx` registers every video as a `<Composition>`. A new video = a folder in `src/videos/` + an entry there.
- `src/videos/<video>/` is one narrated film: `script.ts` (spoken lines; a line can name its voice) → `vo.json` (every word's time, written by `pnpm voice`) → `timeline.ts` (each line placed by hand in `LINE_AT`; beats cut on words with `word(line, "text")`, so a new take keeps the cuts) → `scene.ts` (the dust) → `<Name>.tsx` (the composition) + `music.ts` (the ElevenLabs plan) + `mix.ts` (the offline mix). `first-film/` is the worked example; its STORY.md maps each beat to the code.
- `src/kit/`: shared pieces. `dust.ts` and `DustLayer.tsx` are the dust engine and renderer, `Ember.tsx` the one warm light, `captions.ts`/`Subtitles.tsx` the subtitles, `words.ts` cutting on words, `fonts.ts` Geist + Source Serif 4, `motion.ts` frame helpers, `voices.ts` the ElevenLabs voice IDs, `sfx.ts` the shared effects, `music.ts` the plan builder.
- `scripts/` run under Node directly (TypeScript type stripping, Node ≥ 22.18). Files Node runs, and the modules they import (`script.ts`, `timeline.ts`, `music.ts`, `mix.ts`, `kit/words.ts`, `kit/captions.ts`, `kit/sfx.ts`, `kit/music.ts`, `kit/voices.ts`), use `.ts` extensions on relative imports and must never import React or Remotion.
- `docs/LOOK.md`: the look and how the dust engine works. `docs/SOUND.md`: how the sound is mixed and checked, with what ElevenLabs Music does. `taste/TASTE.md`: the user's own preferences.
- Output goes to `out/` (git-ignored); intermediates to `out/raw/`. Source footage goes in `footage/` (git-ignored).

## How to work here

- **Read `taste/TASTE.md` before designing anything.** Where it's blank, ask rather than guess, and write the answer in.
- **New videos go script → storyboard → build → check** (the `/new-video` skill). Show a storyboard sheet and wait for the user's OK before polishing or making sound.
- **Animation is frame-driven only.** Derive everything from `useCurrentFrame()` with `interpolate`, `spring` and `kit/motion.ts`. No CSS transitions, timers or `requestAnimationFrame`, and no `Math.random()` (use `mulberry32`). Web-UI motion skills talk in CSS transitions: take their taste, not their CSS.
- **Keep the dust grains of light.** Don't raise the tone curve's `PEAK` in DustLayer. If a shape reads as a solid white tube or blob, lower its `alpha` or paint it wider and softer.
- **Voice first, then music, then effects.** Effects only for what the eye must catch, in the gaps. `pnpm make` prints a balance table: fix the levels until nothing is flagged.
- **Check finished films from the MP4** (`pnpm sheet out/<video>.mp4`), not only from stills: `pnpm still` mounts everything fresh and hides some bugs.
- **Never print, read or ask for the ElevenLabs key.** It lives in `.env` (git-ignored); the user pastes it there themselves.
- Don't commit or push unless the user asks.
