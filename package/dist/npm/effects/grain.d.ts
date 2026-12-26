// Written by `package/build.ts`.
import type { Effect } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface GrainControls {
  /** Amount: 0 to 1. Without it, 0.3. */
  amount?: number | undefined;
  /** Size: 0.75 to 4 px. Without it, 1.25. */
  size?: number | undefined;
  /** Texture. Without it, "film". */
  texture?: "film" | "paper" | undefined;
  /** Tone: -1 to 1. Without it, 0. */
  tone?: number | undefined;
  /** Color: 0 to 1. Without it, 0. */
  color?: number | undefined;
  /** Rate: 0 to 24 Hz. Without it, 12. */
  rate?: number | undefined;
}

export type GrainVariant = "fine" | "coarse" | "paper";

/** The fine grain of a photo film, moving or still, or the fibers of a paper. */
export default function Grain(options?: GrainControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: GrainVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
