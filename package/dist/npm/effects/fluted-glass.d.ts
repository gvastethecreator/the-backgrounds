// Written by `package/build.ts`.
import type { Effect } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface FlutedGlassControls {
  /** Rib width: 8 to 160 px. Without it, 32. */
  rib?: number | undefined;
  /** Refraction: 0 to 1. Without it, 0.5. */
  refraction?: number | undefined;
  /** Frost: 0 to 100 %. Without it, 0. */
  frost?: number | undefined;
  /** Angle: -90 to 90 °. Without it, 0. */
  angle?: number | undefined;
  /** Highlight: 0 to 1. Without it, 0.4. */
  highlight?: number | undefined;
}

export type FlutedGlassVariant = "reeded" | "wide" | "frosted";

/** A pane of ribbed glass in front: each rib bends another piece of the picture and catches the light. */
export default function FlutedGlass(options?: FlutedGlassControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: FlutedGlassVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
