# Skills

Skills teach Claude Code a craft. This kit already brings two of its own (`/setup` and `/new-video`, in `.claude/skills/`). Add these on top. `/setup` installs the first one for you.

## Install this one

**Remotion's official skills.** Best practices for writing Remotion code, from the people who make Remotion.

```bash
pnpm exec remotion skills add
```

Run it in this folder. It installs into `.claude/skills/`. Docs: https://www.remotion.dev/docs/ai/skills

## Optional

**Emil Kowalski's motion skills.** Taste for motion and polish: easing, timing, what should and shouldn't move. They're written for web UI, so Claude should take their taste and still animate from the frame here (CLAUDE.md says so).

```bash
npx skills@latest add emilkowalski/skills
```

Repo: https://github.com/emilkowalski/skills

**video-use, by browser-use.** For editing real footage by conversation (talking heads, montages: cutting, colour, subtitles), as opposed to building films from code like this kit does. It has its own setup; follow its README.

Repo: https://github.com/browser-use/video-use
