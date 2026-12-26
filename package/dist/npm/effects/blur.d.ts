// Written by `package/build.ts`.
import type { Effect, Point } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface BlurControls {
  /** Mode. Without it, "soft". */
  mode?: "soft" | "lens" | "line" | "zoom" | "spin" | undefined;
  /** Radius: 0 to 12 %. Without it, 4. */
  radius?: number | undefined;
  /** Angle: 0 to 180 °. Without it, 0. */
  angle?: number | undefined;
  /** Area. Without it, "full". */
  area?: "full" | "left" | "right" | "top" | "bottom" | "center" | "edges" | undefined;
  /** Center: `[x, y]` in percent, from the lower left corner. Without it, [50,50]. */
  center?: Point | undefined;
  /** Area size: 0 to 200 %. Without it, 60. */
  size?: number | undefined;
  /** Area softness: 5 to 200 %. Without it, 80. */
  softness?: number | undefined;
}

export type BlurVariant = "frosted" | "side" | "bokeh" | "rush" | "drift";

/** Puts the picture out of focus, all of it or only one side, or smears it as if it moved. */
export default function Blur(options?: BlurControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: BlurVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
