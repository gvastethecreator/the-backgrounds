// Written by `package/build.ts`.
import type { Effect } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface PixelateControls {
  /** Size: 4 to 64 px. Without it, 12. */
  size?: number | undefined;
  /** Shape. Without it, "square". */
  shape?: "square" | "circle" | "hexagon" | "glass" | undefined;
  /** Gap: 0 to 40 %. Without it, 0. */
  gap?: number | undefined;
  /** Relief: 0 to 1. Without it, 0. */
  relief?: number | undefined;
}

export type PixelateVariant = "clean" | "led" | "honeycomb" | "bricks";

/** A mosaic of large squares, circles, hexagons or glass bricks. */
export default function Pixelate(options?: PixelateControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: PixelateVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
