// Written by `package/build.ts`.
import type { Effect } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface GlitchControls {
  /** Damage. Without it, "signal". */
  damage?: "signal" | "data" | undefined;
  /** Amount: 0 to 1. Without it, 0.4. */
  amount?: number | undefined;
  /** Bursts: 0 to 60 per minute. Without it, 20. */
  bursts?: number | undefined;
  /** Idle damage: 0 to 1. Without it, 0.15. */
  idle?: number | undefined;
  /** Slice size: 0.5 to 20 %. Without it, 4. */
  slice?: number | undefined;
  /** Color split: 0 to 5 %. Without it, 1. */
  split?: number | undefined;
}

export type GlitchVariant = "signal" | "data" | "quiet";

/** The picture breaks for a moment, as a bad signal or a damaged file, and mends itself. */
export default function Glitch(options?: GlitchControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: GlitchVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
