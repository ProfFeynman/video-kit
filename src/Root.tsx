import "./styles.css";
import { Composition } from "remotion";
import { FirstFilm } from "./videos/first-film/FirstFilm";
import { DURATION as FIRST_FILM_FRAMES } from "./videos/first-film/timeline";

// Every video is registered here: an id (what pnpm render / pnpm make take),
// its size, frame rate, length in frames and default props. A new video = a
// folder in src/videos/ plus an entry here.

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="FirstFilm"
      component={FirstFilm}
      width={1920}
      height={1080}
      fps={60}
      durationInFrames={FIRST_FILM_FRAMES}
      defaultProps={{ voiceover: true, captions: false }}
    />
  </>
);
