# Video Kit

Make short narrated films in code, with Claude doing most of the work. You write the lines; a voice reads them; the picture moves on the words. Everything is drawn in one look: fine dust on black, with one warm ember.

It's built on Remotion (videos as React code) and ElevenLabs (voice, music and sound effects). Open `out/first-film.mp4` after setup to see what it makes.

## Start here

You need a Mac, [Claude Code](https://claude.com/claude-code), and an [ElevenLabs](https://elevenlabs.io) account. Music generation needs a paid ElevenLabs plan; Creator is enough for everything here.

1. Get the kit and open it in Claude Code:
   ```bash
   git clone https://github.com/ProfFeynman/video-kit.git
   cd video-kit
   claude
   ```
2. Type **`/setup`**.

Claude checks and installs what's missing (Node, pnpm, ffmpeg, the packages), then has you paste your ElevenLabs key into a file. The key never goes through the chat. It checks everything works, installs Remotion's skills, and makes the example film, asking before it spends any credits. Set aside about 15 minutes and about 1 GB of disk.

## Make your own

Type **`/new-video`**. Claude works through four phases:

1. **Script.** You agree on one idea and write the lines together.
2. **Storyboard.** A sheet with one frame per beat. Nothing gets built until you say OK.
3. **Build.** The motion, the music and the mix.
4. **Check.** A finished MP4, a captioned MP4 and an .srt, with a contact sheet and a sound-balance table to check them.

Before your first one, fill in `taste/TASTE.md` with what you like and don't (or just tell Claude, and it will write it in). Claude reads it before designing anything.

## Commands, if you want them

```bash
pnpm studio                                 # live preview in the browser
pnpm doctor                                 # is everything set up?
pnpm voice first-film                       # the voice reads the script (credits)
pnpm sound first-film                       # music + effects (credits)
pnpm make first-film FirstFilm --captions   # the finished film → out/
pnpm sheet out/first-film.mp4               # a contact sheet to check it
```

## What's where

| | |
|---|---|
| `src/videos/` | One folder per film. `first-film/` is the example; its `STORY.md` explains every beat. |
| `src/kit/` | Shared pieces: the dust engine, the ember, subtitles, fonts, voices, effects. |
| `scripts/` | Voice, sound, mix, finish, contact sheets, the setup check. |
| `docs/LOOK.md` | The look, and how to draw with the dust. |
| `docs/SOUND.md` | How the sound is mixed so the voice always leads, and ElevenLabs' habits. |
| `taste/TASTE.md` | Your preferences. Yours to fill in. |
| `SKILLS.md` | Extra skills worth adding to Claude. |
| `out/` | Everything you render. Not saved to git. |

## Costs and licences

- **ElevenLabs** charges credits for each voice line, effect and music track. Everything is cached, so re-running only pays for what changed.
- **Remotion** is free for individuals and small companies; larger companies need a company licence. Check [remotion.dev/license](https://www.remotion.dev/license) for where the line is.
- **Fonts:** Geist and Source Serif 4 are open source (OFL), fine for commercial videos.
- **Your key** lives only in `.env`, which git ignores. Don't commit it or paste it anywhere.
