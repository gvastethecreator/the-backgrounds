// Written by `package/build.ts`.
import type { Effect } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface TrailsControls {
  /** Length: 0.02 to 2 s. Without it, 0.25. */
  length?: number | undefined;
  /** Zoom: -50 to 50 %/s. Without it, 8. */
  zoom?: number | undefined;
  /** Spin: -90 to 90 °/s. Without it, 0. */
  spin?: number | undefined;
  /** Softness: 0 to 1. Without it, 0.3. */
  softness?: number | undefined;
  /** Fade to. Without it, "dark". */
  fade?: "dark" | "light" | undefined;
}

export type TrailsVariant = "light" | "motion" | "tunnel" | "ink";

/** Whatever moves leaves an echo behind it that slowly fades. */
export default function Trails(options?: TrailsControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: TrailsVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
