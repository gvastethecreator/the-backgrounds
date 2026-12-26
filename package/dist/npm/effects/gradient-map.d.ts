// Written by `package/build.ts`.
import type { Effect, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface GradientMapControls {
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
  /** Shift: -1 to 1. Without it, -0.3. */
  shift?: number | undefined;
  /** Contrast: 0.5 to 2. Without it, 1.6. */
  contrast?: number | undefined;
  /** Keep light: 0 to 1. Without it, 0. */
  keepLight?: number | undefined;
  /** Keep color: 0 to 1. Without it, 0. */
  keepColor?: number | undefined;
  /** Order. Without it, "forward". */
  order?: "forward" | "reverse" | undefined;
}

export type GradientMapVariant = "inks" | "ramp" | "tinted";

/** Repaints everything with the colors of a palette, from dark to light, as in a duotone. */
export default function GradientMap(options?: GradientMapControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: GradientMapVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
