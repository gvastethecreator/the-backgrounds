// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface LiquidMetalControls {
  /** Finish. Without it, "chrome". */
  finish?: "chrome" | "glass" | "wax" | undefined;
  /** Blobs: 2 to 12. Without it, 5. */
  blobs?: number | undefined;
  /** Coverage: 15 to 90 %. Without it, 45. */
  coverage?: number | undefined;
  /** Merge: 0 to 100 %. Without it, 55. */
  merge?: number | undefined;
  /** Center: `[x, y]` in percent, from the lower left corner. Without it, [71,50]. */
  place?: Point | undefined;
  /** Studio light: -180 to 180 °. Without it, 0. */
  studio?: number | undefined;
  /** Dispersion: 0 to 100 %. Without it, 15. */
  dispersion?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type LiquidMetalVariant = "chrome" | "mercury" | "clear-glass" | "warm-lamp" | "gilt";

/** A few drops of mercury, glass or lamp wax that join and part, with the lights of a photo studio on them. */
declare const piece: Piece<LiquidMetalControls, LiquidMetalVariant>;
export default piece;
