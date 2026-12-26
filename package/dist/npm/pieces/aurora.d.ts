// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface AuroraControls {
  /** Curtains: 1 to 4. Without it, 2. */
  curtains?: number | undefined;
  /** Folds: 0 to 100 %. Without it, 60. */
  folds?: number | undefined;
  /** Height: 20 to 100 %. Without it, 55. */
  height?: number | undefined;
  /** Rays: 0 to 100 %. Without it, 60. */
  rays?: number | undefined;
  /** Nearest end: `[x, y]` in percent, from the lower left corner. Without it, [100,100]. */
  near?: Point | undefined;
  /** Fringe: 0 to 100 %. Without it, 75. */
  fringe?: number | undefined;
  /** Stars: 0 to 100 %. Without it, 45. */
  stars?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type AuroraVariant = "arctic-green" | "solar-storm" | "pale-veil" | "quiet-arc" | "first-light";

/** Northern lights: folded curtains of green and pink rays over a sky with stars. */
declare const piece: Piece<AuroraControls, AuroraVariant>;
export default piece;
