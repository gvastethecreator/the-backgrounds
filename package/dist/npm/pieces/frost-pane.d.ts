// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface FrostPaneControls {
  /** Shape. Without it, "circle". */
  shape?: "circle" | "bar" | "arch" | undefined;
  /** Shapes: 2 to 9. Without it, 4. */
  shapes?: number | undefined;
  /** Nearest: `[x, y]` in percent, from the lower left corner. Without it, [68,42]. */
  near?: Point | undefined;
  /** Spread: 0 to 100 %. Without it, 60. */
  spread?: number | undefined;
  /** Frost: 0 to 100 %. Without it, 65. */
  frost?: number | undefined;
  /** Glass: 0 to 100 %. Without it, 66. */
  pane?: number | undefined;
  /** Grain: 0 to 100 %. Without it, 25. */
  grain?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type FrostPaneVariant = "milk" | "behind-dark" | "arches" | "lido" | "stems";

/** Colored circles, bars or arches behind frosted glass, one of them sharp against it. */
declare const piece: Piece<FrostPaneControls, FrostPaneVariant>;
export default piece;
