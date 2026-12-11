import { Easing, interpolate, spring } from "remotion";

// Small helpers for frame-driven motion. Everything takes the frame number:
// no CSS transitions, timers or requestAnimationFrame (they don't render
// deterministically).

export const FPS = 60;

export const expoOut = Easing.bezier(0.16, 1, 0.3, 1);
export const inOut = Easing.bezier(0.65, 0, 0.35, 1);
export const expoIn = Easing.bezier(0.7, 0, 0.84, 0);

/** 0 → 1 between frames a and b, clamped, with an optional easing. */
export const prog = (frame: number, a: number, b: number, easing: (t: number) => number = (t) => t) =>
  interpolate(frame, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A spring that starts at frame `at`. */
export const springAt = (frame: number, at: number, config: { damping?: number; stiffness?: number; mass?: number } = {}) =>
  spring({ frame: frame - at, fps: FPS, config: { damping: 14, stiffness: 170, ...config } });

/** A bump that rises and falls around frame `at` (gaussian, width in frames). */
export const bump = (frame: number, at: number, width: number) => Math.exp(-(((frame - at) / width) ** 2));
