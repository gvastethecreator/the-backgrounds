// Written by `package/build.ts`.
import type { Effect } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface LiquidWarpControls {
  /** Flow. Without it, "swell". */
  flow?: "swell" | "heat" | "melt" | undefined;
  /** Amount: 0 to 40 %. Without it, 8. */
  amount?: number | undefined;
  /** Scale: 5 to 200 %. Without it, 70. */
  scale?: number | undefined;
  /** Speed: 0 to 4 cycles per loop. Without it, 1. */
  speed?: number | undefined;
  /** Detail: 1 to 3. Without it, 1. */
  detail?: number | undefined;
}

export type LiquidWarpVariant = "swell" | "heat" | "melt";

/** The picture moves as a liquid: a slow swell, the air over a hot road or paint that melts. */
export default function LiquidWarp(options?: LiquidWarpControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: LiquidWarpVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
