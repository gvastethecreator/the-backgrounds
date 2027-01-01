// Written by `package/build.ts`.
import type { Piece, Point } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface DarkFieldControls {
  /** Place: `[x, y]` in percent, from the lower left corner. Without it, [37,70]. */
  place?: Point | undefined;
  /** Beam width: 10 to 100 %. Without it, 50. */
  width?: number | undefined;
  /** Spacing: 60 to 300 %. Without it, 100. */
  spacing?: number | undefined;
  /** Length: 0 to 100 %. Without it, 20. */
  length?: number | undefined;
  /** Tilt: -180 to 180 °. Without it, 0. */
  tilt?: number | undefined;
  /** Flow: 0 to 3 cycles per loop. Without it, 1. */
  flow?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Threads: "#rrggbb". Without it, "#fffbf6". */
  thread?: string | undefined;
  /** Bend: "#rrggbb". Without it, "#ff5219". */
  bend?: string | undefined;
}

export type DarkFieldVariant = "ember" | "flood" | "glacier" | "aurum";

/** Thin white threads of light run side by side in the dark, fold over like a hairpin and glow red where they bend. */
declare const piece: Piece<DarkFieldControls, DarkFieldVariant>;
export default piece;
