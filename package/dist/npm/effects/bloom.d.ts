// Written by `package/build.ts`.
import type { Effect } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface BloomControls {
  /** Strength: 0 to 3. Without it, 0.8. */
  strength?: number | undefined;
  /** Size: 0 to 1. Without it, 0.6. */
  size?: number | undefined;
  /** Threshold: 0 to 1. Without it, 0.5. */
  threshold?: number | undefined;
  /** Softness: 0 to 1. Without it, 0.5. */
  softness?: number | undefined;
  /** Tint: "#rrggbb". Without it, "#ffffff". */
  tint?: string | undefined;
  /** Tint amount: 0 to 1. Without it, 0. */
  tintAmount?: number | undefined;
}

export type BloomVariant = "soft" | "neon" | "halation";

/** Bright areas glow and spill their light around them. */
export default function Bloom(options?: BloomControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: BloomVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
