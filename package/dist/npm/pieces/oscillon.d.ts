// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface OscillonControls {
  /** Place: `[x, y]` in percent, from the lower left corner. Without it, [70,50]. */
  place?: Point | undefined;
  /** Size: 40 to 130 %. Without it, 88. */
  size?: number | undefined;
  /** Tilt: -90 to 90 °. Without it, -24. */
  tilt?: number | undefined;
  /** Loops: 1 to 5. Without it, 3. */
  loops?: number | undefined;
  /** Trail: 6 to 30 %. Without it, 16. */
  trail?: number | undefined;
  /** Threads: 8 to 48. Without it, 36. */
  threads?: number | undefined;
  /** Line width: 0.6 to 2 px. Without it, 1. */
  width?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type OscillonVariant = "cobalt" | "copper" | "phosphor" | "graphite";

/** A white-hot line draws a slow knot and leaves a woven sheet of deep blue light that shines in its folds. */
declare const piece: Piece<OscillonControls, OscillonVariant>;
export default piece;
