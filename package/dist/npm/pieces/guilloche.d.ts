// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface GuillocheControls {
  /** Place: `[x, y]` in percent, from the lower left corner. Without it, [76,48]. */
  place?: Point | undefined;
  /** Rosettes: 0 to 3. Without it, 1. */
  rosettes?: number | undefined;
  /** Lines: 8 to 60. Without it, 28. */
  lines?: number | undefined;
  /** Line width: 0.5 to 3 px. Without it, 1. */
  width?: number | undefined;
  /** Weave: 0 to 100 %. Without it, 55. */
  weave?: number | undefined;
  /** Tint shift: 0 to 100 %. Without it, 30. */
  tint?: number | undefined;
  /** Breath: 0 to 100 %. Without it, 15. */
  breath?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type GuillocheVariant = "banknote" | "vault" | "certificate" | "passport" | "night-bond";

/** Very fine engraved lines woven into rosettes and borders, as on a banknote. */
declare const piece: Piece<GuillocheControls, GuillocheVariant>;
export default piece;
