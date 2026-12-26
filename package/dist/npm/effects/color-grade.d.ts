// Written by `package/build.ts`.
import type { Effect } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface ColorGradeControls {
  /** Exposure: -2 to 2 stops. Without it, 0.2. */
  exposure?: number | undefined;
  /** Contrast: 0.5 to 2. Without it, 1.1. */
  contrast?: number | undefined;
  /** Saturation: 0 to 2. Without it, 1.05. */
  saturation?: number | undefined;
  /** Temperature: -1 to 1. Without it, 0.3. */
  temperature?: number | undefined;
  /** Hue: -180 to 180 °. Without it, 0. */
  hue?: number | undefined;
}

export type ColorGradeVariant = "warm" | "cool" | "faded";

/** Exposure, contrast, saturation, warmth and hue, as when developing a photo. */
export default function ColorGrade(options?: ColorGradeControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: ColorGradeVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
