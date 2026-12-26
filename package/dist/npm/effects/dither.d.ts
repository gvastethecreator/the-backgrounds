// Written by `package/build.ts`.
import type { Effect, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface DitherControls {
  /** Pattern. Without it, "bayer". */
  pattern?: "bayer" | "blue" | "lines" | "none" | undefined;
  /** Pixel: 1 to 12 px. Without it, 3. */
  pixel?: number | undefined;
  /** Levels: 2 to 8. Without it, 5. */
  levels?: number | undefined;
  /** Color. Without it, "palette". */
  paint?: "palette" | "picture" | undefined;
  /** Palette: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
  /** Strength: 0 to 1. Without it, 1. */
  strength?: number | undefined;
}

export type DitherVariant = "retro" | "newsprint" | "poster";

/** Few colors and a pattern of dots between them, as in old games and newsprint, or flat as a poster. */
export default function Dither(options?: DitherControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: DitherVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
