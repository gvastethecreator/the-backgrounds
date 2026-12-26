// Written by `package/build.ts`.
import type { Effect, Point } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface KaleidoscopeControls {
  /** Drawing. Without it, "tiles". */
  drawing?: "tiles" | "rosette" | "mirror" | undefined;
  /** Segments: 2 to 16. Without it, 3. */
  segments?: number | undefined;
  /** Rotation: -180 to 180 °. Without it, 0. */
  rotation?: number | undefined;
  /** Zoom: 0.5 to 3. Without it, 0.7. */
  zoom?: number | undefined;
  /** Center: `[x, y]` in percent, from the lower left corner. Without it, [66,42]. */
  center?: Point | undefined;
}

export type KaleidoscopeVariant = "tiles" | "rosette" | "half";

/** Mirrors that repeat a piece of the picture: as triangles, as a flower or as two equal halves. */
export default function Kaleidoscope(options?: KaleidoscopeControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: KaleidoscopeVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
