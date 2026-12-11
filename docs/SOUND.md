# Sound

How a narrated film sounds, and how to check it. The short version: **voice first, then music, then effects.**

## First principles

1. **The voice is the film.** Every other sound exists to help the line land. If something competes with a word, it's wrong, however good it sounds alone.
2. **Music carries the feeling between the words.** One continuous piece, never stopping and starting. It steps back under each line and breathes in the pauses.
3. **An effect marks something the eye must catch.** A sound for every motion is clutter. If the voice already explains a moment, that moment doesn't need a sound.
4. **Silence is where effects get to lead.** Put effects in the gaps between lines. One that peaks under a line gets ducked away and disappears.
5. **Measure, don't guess.** Loudness in LU against the voice, checked line by line (`node scripts/balance.ts`, which `pnpm make` runs for you).

## The numbers

Levels are in LU against the voice. Every voice line is brought to −20 LUFS before mixing, and the finished film is set to −16 LUFS, −1.5 dBTP.

| Layer | While someone speaks | In the gaps | How (scripts/mix.ts) |
|---|---|---|---|
| **Voice** | the reference; every line within ~1 LU of the others | — | each clip normalised; high-pass at 70 Hz |
| **Music** | **14–18 under** | **7–11 under** | ducked by the voice (3:1, 600 ms release, ≈7 dB); −4 dB at 2.8 kHz so words stay clear; a `shape` curve over the film |
| **Effects** | **15+ under** (texture like typing: 18+) | about 10 under; up to 4–5 under when nothing else is happening | ducked hard by the voice (10:1); 80 Hz–10 kHz; tails faded before the next line (`until`) |

A good default: the opening effect (before the first word) at −10, other gap effects at −7 to −8, the closing chime at −8.

## Music (ElevenLabs Music)

- Write one continuous piece. A family that works for calm dust films: **felt piano over a soft, warm string ensemble, 72 bpm, D major**, gently uplifting and restrained. No drums, brass, synths or a big climax.
- Use few sections (three to six), each **at least 3 s** (shorter is rejected), turning where the story turns.
- **It ends early if you ask for an ending.** "Fade out", "final chord", "ease onto a held chord" or "ritardando" in the last section can kill the track seconds before the plan's end. Ask the last section for "still playing at the very end", put the ending words in its negatives, and run the plan 2 s past the film.
- **It makes every section about as loud as the last.** "Pianissimo" and "almost silence" are ignored; a "quiet" section can come back the loudest. Make quiet in the mix with the `shape` curve, not in the prompt.
- **Hits land loosely.** A change asked for at a section start can land a couple of seconds early or late. Measure the take, fit the timeline to it, and then don't change the plan's values: any change, even `end`, makes a new take on the next `pnpm sound`.
- Check a take without listening: `ffmpeg -i public/<video>/music.mp3 -af ebur128=framelog=verbose -f null -` gives short-term loudness per 100 ms. The shape of that is what you correct.

## Effects (ElevenLabs Sound Effects)

- They live in `src/kit/sfx.ts` and are shared by every video. Add one only if nothing there fits.
- Describe one sound, close and clean, and end the description with "no music".
- `gain` evens out how loud each file is; the mix then sets its level in LU.

## How to make and check a film's sound

1. `pnpm voice <video>` speaks the script (cached per line).
2. `pnpm sound <video>` makes the music and any missing effects (cached).
3. Set levels in `src/videos/<video>/mix.ts`: the voice clips, the music's `level` and `shape`, and each effect's `level` and `until`.
4. `pnpm make <video> <CompositionId>` mixes, prints the balance table, renders the picture muted, puts them together and brings the result to −16 LUFS.
5. Read the balance table. It flags music closer than 14 LU to a line, or an effect closer than 12. Fix the shape or levels, then `pnpm make` again.

Studio's preview plays a rough in-composition mix. The offline mix is what ships.
