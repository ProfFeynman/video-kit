import { AbsoluteFill } from "remotion";
import { sway } from "./dust";

// The ember: one tiny warm point of light, like a recorder's LED. It is the
// only colour on screen, so use it for the one thing the eye should follow.
// `a` is how lit it is (0…1, more flares).

export const EMBER = "#ffb070";

export const Ember: React.FC<{ frame: number; x: number; y: number; a: number }> = ({ frame, x, y, a }) => {
  if (a <= 0.002) return null;
  const lit = a * (0.93 + 0.07 * sway(frame, 23) * sway(frame, 41, 1.3));
  const glow = (size: number, rgba: string) => (
    <div
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${rgba} 0%, rgba(255, 120, 40, 0) 70%)`,
      }}
    />
  );
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
      {glow(320, `rgba(255, 120, 40, ${(0.09 * lit).toFixed(3)})`)}
      {glow(84, `rgba(255, 140, 60, ${(0.5 * lit).toFixed(3)})`)}
      {glow(26, `rgba(255, 190, 120, ${Math.min(1, 0.95 * lit).toFixed(3)})`)}
      <div
        style={{
          position: "absolute",
          left: x - 4,
          top: y - 4,
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: `rgba(255, 244, 228, ${Math.min(1, lit * 1.1).toFixed(3)})`,
        }}
      />
    </AbsoluteFill>
  );
};
