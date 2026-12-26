// Written by `package/build.ts`.
import type { Effect, Point } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface VignetteControls {
  /** Amount: 0 to 1. Without it, 0.45. */
  amount?: number | undefined;
  /** Size: 0 to 100 %. Without it, 45. */
  size?: number | undefined;
  /** Softness: 5 to 100 %. Without it, 70. */
  softness?: number | undefined;
  /** Roundness: 0 to 1. Without it, 0.3. */
  roundness?: number | undefined;
  /** Center: `[x, y]` in percent, from the lower left corner. Without it, [50,50]. */
  center?: Point | undefined;
  /** Color: "#rrggbb". Without it, "#000000". */
  color?: string | undefined;
}

export type VignetteVariant = "lens" | "spotlight" | "white";

/** The edges fade to a color, so the eye stays in the middle. */
export default function Vignette(options?: VignetteControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: VignetteVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
