// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface InkControls {
  /** Scene. Without it, "box". */
  scene?: "box" | "side" | "paper" | undefined;
  /** First drop: `[x, y]` in percent, from the lower left corner. Without it, [89,99]. */
  first?: Point | undefined;
  /** Second drop: `[x, y]` in percent, from the lower left corner. Without it, [84,100]. */
  second?: Point | undefined;
  /** Size: 5 to 60 %. Without it, 24. */
  size?: number | undefined;
  /** Strength: 5 to 100 %. Without it, 38. */
  strength?: number | undefined;
  /** Fingers: 0 to 100 %. Without it, 50. */
  fingers?: number | undefined;
  /** Softness: 0 to 100 %. Without it, 12. */
  softness?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 40. */
  pointer?: number | undefined;
  /** Water, then inks: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type InkVariant = "india" | "dyes" | "white" | "paper" | "cream";

/** Drops of ink that open slowly in clear water, in fingers and folds as thin as a veil, or run into wet paper. */
declare const piece: Piece<InkControls, InkVariant>;
export default piece;
