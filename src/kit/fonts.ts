import { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";

// Loads the fonts from public/fonts before anything is drawn, so canvas text
// (the dust samples it) and CSS text both get the real face. Geist for UI and
// small type, Source Serif 4 for headlines. Both are open source (OFL).
export const SANS = '"Geist Sans", system-ui, sans-serif';
export const MONO = '"Geist Mono", monospace';
export const SERIF = '"Source Serif 4", serif';

let loading: Promise<void> | null = null;
const load = () => {
  loading ??= Promise.all([
    new FontFace("Geist Sans", `url(${staticFile("fonts/Geist-Variable.woff2")})`, { weight: "100 900" }).load(),
    new FontFace("Geist Mono", `url(${staticFile("fonts/GeistMono-Variable.woff2")})`, { weight: "100 900" }).load(),
    ...[400, 500, 600].map((w) =>
      new FontFace("Source Serif 4", `url(${staticFile(`fonts/source-serif-4-latin-${w}-normal.woff2`)})`, { weight: String(w) }).load(),
    ),
    new FontFace("Source Serif 4", `url(${staticFile("fonts/source-serif-4-latin-400-italic.woff2")})`, { weight: "400", style: "italic" }).load(),
  ])
    .then((faces) => faces.forEach((f) => document.fonts.add(f)))
    .then(() => document.fonts.ready)
    .then(() => undefined);
  return loading;
};

/** True once the fonts are in; rendering waits for it. */
export const useFonts = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("Loading fonts"));
  useEffect(() => {
    load().then(() => {
      setReady(true);
      continueRender(handle);
    });
  }, [handle]);
  return ready;
};
