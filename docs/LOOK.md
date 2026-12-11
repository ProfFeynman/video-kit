# The dust look

Every film in this kit is drawn in one world: fine dust on black, calm, with lots of empty space. Things are made of grains of light that pour from one shape into the next. One tiny warm ember is the only colour.

`src/videos/first-film/` is the worked example. Its `STORY.md` maps each beat to the code.

## The rules

1. **Black ground, a faint floor.** `DustLayer` draws it: black, one cool haze, a dark floor at `FLOOR` (y = 840) with a soft reflection of the dust.
2. **Dust is grains of light, never solid white.** The tone curve stops below white (`PEAK = 208` in `DustLayer.tsx`) so dense parts stay grainy. Don't raise it. If a shape still looks like a glowing tube or a white blob, it has too many grains in too few pixels: lower that state's `alpha`, or paint it wider and softer (see `line()` in the example's `scene.ts`).
3. **One colour.** The ember (`Ember.tsx`) is the only warm thing on screen. Use it for the one thing the eye should follow: a recorder light, a playhead, a full stop.
4. **Calm.** Shapes settle rather than snap, except when a cut lands on a spoken word. Leave space around things.
5. **Type.** Headlines in Source Serif 4 (`SERIF`), small and UI text in Geist (`SANS`). Words drawn in dust use the serif.

## How the dust engine works

`src/kit/dust.ts` holds the engine and `src/kit/DustLayer.tsx` the renderer (`<Dust scene={…} frame={frame} />`).

- A **scene** is a list of **parts**. A part is `n` grains.
- A part has **states**, and **moves** between them: `{ to, at, len, spread, lag?, ease? }`. Grains leave at `at + lag(x, y) + up to spread` frames and take `len` frames to arrive, arcing on the way.
- A state is either:
  - **Painted:** `{ paint: (ctx) => …, alpha?, live? }`. You draw on a 1920×1080 canvas, and grains land where the paint is, more where it's more opaque. The paint colour picks each grain's tint (`ice`, `white`, `ash`, `amber`). `live` moves grains after they're placed; the example uses it to make a line wave with the voice.
  - **A field:** `{ field: (k, f, g, r) => …, alpha? }`. You place grain `k` yourself on every frame `f`, using its four fixed randoms `r[k*4 … k*4+3]`. Good for clouds, drifting motes, anything that moves on its own.
- `pair: "x"` on a part keeps neighbours together when it moves into a painted shape: grains are handed over in left-to-right order. Use `"y"` or `"angle"` when those fit the shape better.
- `loose` and `scatter` throw a share of grains off the shape as a drifting halo.

### Images as dust

`still(img, { s, dx, dy, keep })` paints a picture into a state: bright pixels become dense dust, and black stays empty. Load pictures with `useStills({ name: "folder/file.png" })` from `public/`.

- Best sources are particle-style images on pure black: a figure, an object, a place. Any image generator works; ask for "made of fine glowing white dust particles on a pure black background".
- Measure the picture and place it in code (`s` scale, `dx`/`dy` offset). Never trust a generated image's scale. Keep a figure the same size across shots.
- `keep(x, y)` masks in the picture's own pixels, to lift one thing out of a busier image.

## Gotchas that cost time before

- **Frame-driven only.** Derive everything from the frame (`useCurrentFrame`, `interpolate`, `spring`, the helpers in `kit/motion.ts`). CSS transitions, timers and `requestAnimationFrame` don't render deterministically. Web-UI motion skills will suggest CSS transitions: take their taste, not their CSS.
- **Use `mulberry32(seed)`, never `Math.random()`.** Every frame and every render must agree.
- **A canvas painted once on mount goes blank in a full render.** `pnpm still` mounts everything fresh for each frame, so it hides the bug. Repaint on every frame (as `Dust` does) or use a callback ref, and check finished films with `pnpm sheet out/<video>.mp4`.
- **Fonts before painting.** Painted text samples whatever font is loaded. The example builds its scene only after `useFonts()` says ready.
- **macOS disks are case-insensitive.** `Dust.tsx` and `dust.ts` would clash, which is why the renderer is `DustLayer.tsx`.
