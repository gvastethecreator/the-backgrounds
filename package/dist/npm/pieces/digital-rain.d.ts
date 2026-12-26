// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface DigitalRainControls {
  /** Characters. Without it, "signs". */
  characters?: "signs" | "digits" | "binary" | "lamps" | undefined;
  /** Focus: `[x, y]` in percent, from the lower left corner. Without it, [70,55]. */
  focus?: Point | undefined;
  /** Character size: 10 to 120 px. Without it, 28. */
  size?: number | undefined;
  /** Columns filled: 0 to 100 %. Without it, 75. */
  filled?: number | undefined;
  /** Trail: 2 to 40. Without it, 16. */
  trail?: number | undefined;
  /** Glow: 0 to 100 %. Without it, 60. */
  glow?: number | undefined;
  /** Depth: 0 to 100 %. Without it, 60. */
  depth?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type DigitalRainVariant = "cipher" | "phosphor" | "binary" | "paper" | "neon";

/** Columns of glowing signs, digits or ones and zeros that fall like code, near and far, with a soft focus. */
declare const piece: Piece<DigitalRainControls, DigitalRainVariant>;
export default piece;
