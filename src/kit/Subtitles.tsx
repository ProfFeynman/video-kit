import { expoOut, inOut, prog } from "./motion";
import type { Caption } from "./captions";

// Burned-in subtitles, for feeds that play muted: one row low in the frame,
// under the floor line, in the UI face, so the dust stays the subject. Each
// phrase eases in and is gone by the time the next one starts.

export const Subtitles: React.FC<{ frame: number; cues: Caption[] }> = ({ frame, cues }) => (
  <>
    {cues.map((c, i) => {
      if (frame < c.from || frame > c.to) return null;
      const a = prog(frame, c.from, c.from + 8, expoOut) * (1 - prog(frame, c.to - 6, c.to, inOut));
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 952,
            textAlign: "center",
            fontFamily: '"Geist Sans", sans-serif',
            fontSize: 36,
            fontWeight: 450,
            letterSpacing: "-0.005em",
            color: "#e4e8ee",
            opacity: a,
            textShadow: "0 2px 16px rgba(0, 0, 0, 0.95), 0 0 4px rgba(0, 0, 0, 0.8)",
          }}
        >
          {c.text}
        </div>
      );
    })}
  </>
);
