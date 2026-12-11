---
name: new-video
description: Make a new narrated dust video in this kit the way the example was made, in four phases: script, storyboard (stop for the user's OK), build, check. Use when the user types /new-video or asks to make a new video or film.
---

# Make a new video

Work in four phases, and stop for the user's OK after phase 2. Before anything, read `taste/TASTE.md`, `docs/LOOK.md`, `docs/SOUND.md` and `src/videos/first-film/STORY.md`. If TASTE.md is mostly blank, ask the three or four questions that matter for this film (how it should feel, how long, which voice) before writing anything, and write the answers into TASTE.md.

## Phase 1: Script

1. Agree on the one idea: one film, one idea. Ask who it's for. Aim for 30–60 s, which is about 2.5 spoken words a second.
2. Pick a folder name (kebab-case, e.g. `quiet-mornings`) and a composition id (PascalCase, e.g. `QuietMornings`).
3. Copy `src/videos/first-film/` to `src/videos/<folder>/`. Rename the component and file, replace the scene with a stub, and register the composition in `src/Root.tsx`.
4. Write `script.ts`: short lines, one thought each, and one line per beat, so cuts can land on words. A line can take its own voice.
5. Show the script and adjust it until they're happy. Then say what it costs (characters spoken) and run `pnpm voice <folder>`. It writes `vo.json`; until then the Studio throws for this video, because its timeline reads the old lines.

## Phase 2: Storyboard (stop here)

1. Place each line in `timeline.ts` (`LINE_AT`), from the word timings in `vo.json`. Leave about 2 s before the first line and 0.5–1 s between lines.
2. For each beat, decide what the dust becomes and on which word. Write each beat as a constant from `word()` and `lineEnd()`, so a new take keeps the cuts.
3. Build `scene.ts` roughly, just enough that every beat has a frame.
4. Run `pnpm sheet <Id> <frame> <frame> …`, one frame per beat. Read the sheet yourself first. The dust should be grains of light, not solid white shapes; nothing important near the edges; the ember the only colour.
5. Show the sheet with one line per beat: the spoken line, what the dust does, and on which word. Put open questions at the top, each with your recommendation and in plain words.
6. Wait for their OK before you polish or make sound.

## Phase 3: Build

1. Refine the motion: moves (`len`, `spread`, `lag`, `ease`), the ember's path, and the fades. Frame-driven only.
2. Music: write `music.ts` following docs/SOUND.md. Say what it costs, then run `pnpm sound <folder>`. Measure the take with ebur128 and set `shape` in `mix.ts` to match.
3. Effects: only for what the eye must catch, in the gaps. Set their levels in the timeline's `SOUNDS`.
4. Run `pnpm make <folder> <Id> --captions`. The balance table must show no flags.

## Phase 4: Check and deliver

1. Run `pnpm sheet out/<folder>.mp4` and look at it. It's pulled from the finished MP4, which catches bugs single stills hide.
2. `pnpm typecheck` must pass.
3. Deliver `out/<folder>.mp4`, `out/<folder>-captions.mp4` and `out/<folder>.srt`. Show the sheet, the balance table, and what changed from the storyboard and why.
4. Add anything you learned to docs/LOOK.md or docs/SOUND.md, and anything the user loved or hated to taste/TASTE.md.

## Rules

- Never print or ask for the ElevenLabs key.
- ElevenLabs calls go one at a time. Everything is cached, so a re-run only pays for what changed. Any change to a music plan's values, even `end`, makes a new take: once a take is good, leave the plan alone.
- Don't commit or push unless they ask.
