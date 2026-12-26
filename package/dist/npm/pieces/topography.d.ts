// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface TopographyControls {
  /** Look. Without it, "map". */
  look?: "map" | "sheets" | "glow" | undefined;
  /** Summit: `[x, y]` in percent, from the lower left corner. Without it, [74,50]. */
  summit?: Point | undefined;
  /** Terrain size: 200 to 1600 px. Without it, 560. */
  size?: number | undefined;
  /** Contours: 6 to 40. Without it, 26. */
  contours?: number | undefined;
  /** Guide every: 0 to 10. Without it, 5. */
  guides?: number | undefined;
  /** Line width: 0.5 to 3 px. Without it, 1. */
  width?: number | undefined;
  /** Relief light: 0 to 100 %. Without it, 60. */
  relief?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type TopographyVariant = "survey-paper" | "night-lines" | "paper-layers" | "guide-glow";

/** Contour lines of slow hills, as on a printed map or in sheets of cut paper. */
declare const piece: Piece<TopographyControls, TopographyVariant>;
export default piece;
