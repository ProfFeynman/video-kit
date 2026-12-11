---
name: setup
description: First-time setup of this video kit on a new Mac. Checks and installs Node, pnpm, ffmpeg and the packages, gets the ElevenLabs key into .env without it passing through the chat, installs Remotion's agent skills, and makes the example film. Use when the user types /setup, says "set me up", or a command fails because something isn't installed.
---

# Set up the video kit

You're setting this kit up for someone using it for the first time. Work through the steps in order. Keep them posted with one short line per step ("Node is fine. Installing packages…"). If something fails, say what failed in plain words and the fix. Never skip a step silently.

## 1. Tools

1. `node -v`: needs 22.18 or newer (the scripts run TypeScript directly). If it's missing or older and `brew` exists, say you're running `brew install node` (or `brew upgrade node`) and run it. With no brew, send them to https://nodejs.org (the LTS download) and wait.
2. `pnpm -v`: if missing, `npm install -g pnpm`.
3. `ffmpeg -version`: if missing, `brew install ffmpeg` (a few minutes). With no brew, send them to https://brew.sh first.
4. `pnpm install`.

## 2. The ElevenLabs key

The key must never pass through this chat. Don't ask for it, don't read `.env`, and don't print it.

1. If `.env` doesn't exist: `cp .env.example .env`.
2. Tell them, as three short steps:
   1. Make an account at elevenlabs.io. Voice and effects work on any plan; music needs a paid one (Creator covered everything this kit was built with).
   2. Go to Developers → API Keys → Create key. Allow Text to Speech, Sound Effects, Music and Voices (read). User (read) is optional; it lets the check show their credits.
   3. Open `.env` in this folder (`open -e .env` opens it in TextEdit), paste the key after `ELEVENLABS_API_KEY=`, and save.
3. Wait for them to say it's done.

## 3. Check

Run `pnpm doctor`. Everything must show ✓ before you go on. Fix each ✗ using the hint under it, then run it again. A "voice isn't available" note only matters for `river`, the default narrator.

## 4. Skills

1. Run `pnpm exec remotion skills add`. It installs Remotion's official agent skills into `.claude/skills/`. If it stops to ask questions, don't answer for them: ask them to run that command in their own Terminal window, in this folder, and tell you when it's done.
2. Point them to `SKILLS.md` for the optional extras, one line each. Install only the ones they pick.

## 5. The first film

1. Say what the example costs before spending anything: River reads five short lines (about 190 characters), plus ten short effects and about 24 seconds of music. Ask to go ahead.
2. `pnpm voice first-film`, then `pnpm sound first-film`.
3. `pnpm make first-film FirstFilm`. The first render downloads a headless browser (about 90 MB), and the whole thing takes a few minutes.
4. `pnpm sheet out/first-film.mp4`, then read the sheet image yourself, then `open out/first-film.mp4` for them.
5. Show them the balance table from the make output, and say whether anything was flagged. Their music take is new, so its loudness may want shaping. Offer to measure it and set `shape` in `src/videos/first-film/mix.ts` (docs/SOUND.md says how).

## 6. Hand over

Tell them, briefly:

- Fill in `taste/TASTE.md`, or just tell you what they like and you'll write it in.
- `/new-video` starts their own film.
- `src/videos/first-film/STORY.md` shows how the example is built, beat by beat.
- `pnpm studio` previews any video live in the browser.

Don't commit or push anything: it's their repo.
