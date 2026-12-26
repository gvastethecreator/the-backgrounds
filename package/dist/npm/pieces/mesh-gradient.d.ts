// Written by `package/build.ts`.
import type { Piece, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface MeshGradientControls {
  /** Arrangement. Without it, "scattered". */
  arrangement?: "scattered" | "corner" | "horizon" | undefined;
  /** Points: 3 to 8. Without it, 5. */
  points?: number | undefined;
  /** Softness: 0 to 100 %. Without it, 60. */
  softness?: number | undefined;
  /** Swirl: 0 to 100 %. Without it, 54. */
  swirl?: number | undefined;
  /** Drift: 0 to 40 %. Without it, 15. */
  drift?: number | undefined;
  /** Size variety: 0 to 100 %. Without it, 50. */
  variety?: number | undefined;
  /** Grain: 0 to 100 %. Without it, 20. */
  grain?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type MeshGradientVariant = "sunset" | "sorbet" | "deep" | "afterglow" | "moss";

/** Large soft areas of color that melt into each other and drift, like a blurred sunset. */
declare const piece: Piece<MeshGradientControls, MeshGradientVariant>;
export default piece;
