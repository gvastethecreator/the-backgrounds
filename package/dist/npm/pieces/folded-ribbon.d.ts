// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface FoldedRibbonControls {
  /** Material. Without it, "paper". */
  material?: "paper" | "striped" | "satin" | "sheer" | undefined;
  /** Width: 5 to 80 %. Without it, 42. */
  width?: number | undefined;
  /** Folds: 1 to 5. Without it, 2. */
  folds?: number | undefined;
  /** Twist: 0 to 100 %. Without it, 20. */
  twist?: number | undefined;
  /** Angle: -90 to 90 °. Without it, 50. */
  angle?: number | undefined;
  /** Center: `[x, y]` in percent, from the lower left corner. Without it, [71,45]. */
  place?: Point | undefined;
  /** Sheen: 0 to 100 %. Without it, 45. */
  sheen?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type FoldedRibbonVariant = "bright-fold" | "satin-night" | "sheer" | "regatta" | "clay";

/** One wide ribbon of cloth or paper that folds over itself on a plain wall. */
declare const piece: Piece<FoldedRibbonControls, FoldedRibbonVariant>;
export default piece;
