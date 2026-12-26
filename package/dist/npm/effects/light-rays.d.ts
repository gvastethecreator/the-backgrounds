// Written by `package/build.ts`.
import type { Effect, Point } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface LightRaysControls {
  /** Origin: `[x, y]` in percent, from the lower left corner. Without it, [85,100]. */
  origin?: Point | undefined;
  /** Length: 5 to 100 %. Without it, 60. */
  length?: number | undefined;
  /** Strength: 0 to 2. Without it, 0.8. */
  strength?: number | undefined;
  /** Threshold: 0 to 1. Without it, 0.6. */
  threshold?: number | undefined;
  /** Shafts: 0 to 100 %. Without it, 75. */
  shafts?: number | undefined;
  /** Tint: "#rrggbb". Without it, "#ffffff". */
  tint?: string | undefined;
  /** Tint amount: 0 to 1. Without it, 0. */
  tintAmount?: number | undefined;
}

export type LightRaysVariant = "through" | "halo" | "beam";

/** Beams of light stretch from the bright areas, as the sun through mist. */
export default function LightRays(options?: LightRaysControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: LightRaysVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
