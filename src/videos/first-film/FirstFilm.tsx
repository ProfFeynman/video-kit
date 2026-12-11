import { useMemo } from "react";
import { AbsoluteFill, Audio, getStaticFiles, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { sway } from "../../kit/dust";
import { Dust } from "../../kit/DustLayer";
import { Ember } from "../../kit/Ember";
import { useFonts } from "../../kit/fonts";
import { bump, inOut, lerp, prog } from "../../kit/motion";
import { EFFECTS } from "../../kit/sfx";
import { Subtitles } from "../../kit/Subtitles";
import { CENTER, LAST, lastLine, LINE_X, LINE_Y, scene, TRACK_X, TRACK_Y, voiceLevel } from "./scene";
import {
  CAPTIONS,
  CUTS,
  DURATION,
  EMBER_ON,
  FADE,
  FOLLOW,
  HEADLINE,
  LAND,
  lineEnd,
  LINE,
  PERIOD,
  SOUNDS,
  TRACK,
  voLines,
} from "./timeline";

// "First Film": a ~22 s narrated dust film that shows the kit's whole
// pipeline by doing it. Read STORY.md next to this file for what each beat
// demonstrates and which file it lives in.

// Where the ember is on frame f, and how lit. Each step eases from wherever
// the last one left it, so the path reads top to bottom like the film.
const emberAt = (f: number, stop: [number, number]) => {
  let x = CENTER[0];
  let y = CENTER[1] + 3 * sway(f, 150);
  let a = 0.9 * prog(f, EMBER_ON[0], EMBER_ON[1], inOut);

  // To the line's left end, like a recorder's light; it flares with the voice.
  const toLine = prog(f, LINE.at, LINE.at + 40, inOut);
  x = lerp(x, LINE_X[0] - 26, toLine);
  y = lerp(y, LINE_Y, toLine);
  a += 0.45 * voiceLevel(f) * toLine;

  // Under the words, pulsing on each cut.
  const toWords = prog(f, CUTS[0].at - 30, CUTS[0].at + 4, inOut);
  x = lerp(x, 960, toWords);
  y = lerp(y, 640, toWords);
  for (const c of CUTS) a += 0.5 * bump(f, c.at + 6, 9);

  // To the track's start, then along it like a playhead.
  const toTrack = prog(f, TRACK.at, TRACK.at + 30, inOut);
  x = lerp(x, TRACK_X[0], toTrack);
  y = lerp(y, TRACK_Y, toTrack);
  const run = prog(f, FOLLOW.at, FOLLOW.at + FOLLOW.playhead, inOut);
  x = lerp(x, TRACK_X[1], run);

  // Up and over into the last line's full stop, landing on "yours".
  const toStop = prog(f, HEADLINE.at + 20, PERIOD + 24, inOut);
  x = lerp(x, stop[0], toStop);
  y = lerp(y, stop[1], toStop) - 60 * Math.sin(Math.PI * toStop);
  a += 0.6 * bump(f, LAND, 14);
  return { x, y, a: Math.min(1.4, a) };
};

const Film: React.FC<{ frame: number; captions: boolean }> = ({ frame, captions }) => {
  // The scene is built once (sampling the painted states), after the fonts
  // are in, because the words are painted in the headline face.
  const build = useMemo(() => scene, []);
  const stop = useMemo((): [number, number] => [lastLine().right + LAST.period / 2, LAST.baseline - 9], []);
  const ember = emberAt(frame, stop);
  const fade = 1 - prog(frame, FADE[0], FADE[1], inOut);
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <Dust scene={build} frame={frame} />
      <Ember frame={frame} x={ember.x} y={ember.y} a={ember.a} />
      {captions && <Subtitles frame={frame} cues={CAPTIONS} />}
    </AbsoluteFill>
  );
};

// Sound for the preview in the Studio. The finished film's sound is mixed
// offline (scripts/mix.ts, from mix.ts) so the voice leads; `pnpm make`
// renders this composition muted and lays that mix under it. Files that
// don't exist yet (before pnpm voice / pnpm sound) are skipped.
const Sound: React.FC<{ voiceover: boolean }> = ({ voiceover }) => {
  const files = getStaticFiles();
  const has = (name: string) => files.some((f) => f.name === name);
  const speaking = (f: number) =>
    voiceover ? Math.max(0, ...voLines.map((l) => prog(f, l.at - 12, l.at) * (1 - prog(f, lineEnd(l.id), lineEnd(l.id) + 20)))) : 0;
  const edges = (f: number) => interpolate(f, [0, 30, DURATION - 60, DURATION], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <>
      {has("first-film/music.mp3") && <Audio src={staticFile("first-film/music.mp3")} volume={(f) => 0.35 * (1 - 0.45 * speaking(f)) * edges(f)} />}
      {voiceover &&
        voLines
          .filter((l) => has(l.file))
          .map((l) => (
            <Sequence key={l.id} from={l.at} layout="none">
              <Audio src={staticFile(l.file)} />
            </Sequence>
          ))}
      {SOUNDS.filter((s) => has(`sfx/${EFFECTS[s.name].file}`)).map((s, i) => (
        <Sequence key={i} from={s.at} layout="none">
          <Audio src={staticFile(`sfx/${EFFECTS[s.name].file}`)} volume={Math.min(1, EFFECTS[s.name].gain * 10 ** ((s.level + 10) / 20))} />
        </Sequence>
      ))}
    </>
  );
};

// `voiceover` plays the narration in the preview; `captions` burns in the
// subtitles (pnpm make … --captions renders that version too).
export const FirstFilm: React.FC<{ voiceover: boolean; captions?: boolean }> = ({ voiceover, captions = false }) => {
  const frame = useCurrentFrame();
  const fontsReady = useFonts();
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      {fontsReady && <Film frame={frame} captions={captions} />}
      <Sound voiceover={voiceover} />
    </AbsoluteFill>
  );
};
