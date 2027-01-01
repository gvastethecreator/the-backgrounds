// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface CuspLightControls {
  /** Place: `[x, y]` in percent, from the lower left corner. Without it, [63.5,54]. */
  place?: Point | undefined;
  /** Tilt: -180 to 180 °. Without it, 32. */
  tilt?: number | undefined;
  /** Focus: 60 to 170 %. Without it, 100. */
  focus?: number | undefined;
  /** Ripple: 0 to 100 %. Without it, 50. */
  ripple?: number | undefined;
  /** Color split: 0 to 100 %. Without it, 35. */
  split?: number | undefined;
  /** Drift: 0 to 100 %. Without it, 50. */
  drift?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type CuspLightVariant = "crystal" | "cusp" | "amber" | "orchid";

/** Light bent by a curved glass gathers into sharp white folds, over a deep cold glow with a warm edge. */
declare const piece: Piece<CuspLightControls, CuspLightVariant>;
export default piece;
