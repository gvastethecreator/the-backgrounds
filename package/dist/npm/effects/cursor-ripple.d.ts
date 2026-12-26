// Written by `package/build.ts`.
import type { Effect } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface CursorRippleControls {
  /** Strength: 0 to 1. Without it, 0.5. */
  strength?: number | undefined;
  /** Size: 3 to 25 %. Without it, 8. */
  size?: number | undefined;
  /** Life: 0.3 to 3 s. Without it, 1.5. */
  life?: number | undefined;
  /** Thickness: 0 to 1. Without it, 0. */
  thickness?: number | undefined;
  /** Shine: 0 to 1. Without it, 0.3. */
  shine?: number | undefined;
  /** Drops: 0 to 120 per minute. Without it, 3. */
  drops?: number | undefined;
}

export type CursorRippleVariant = "pond" | "gel" | "drops";

/** Rings and waves of water follow the mouse or the finger, and drops fall by themselves. */
export default function CursorRipple(options?: CursorRippleControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: CursorRippleVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
