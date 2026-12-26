// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface PlasmaControls {
  /** Form. Without it, "stream". */
  form?: "stream" | "flame" | "corona" | undefined;
  /** Core: `[x, y]` in percent, from the lower left corner. Without it, [68,52]. */
  core?: Point | undefined;
  /** Reach: 10 to 150 %. Without it, 85. */
  reach?: number | undefined;
  /** Veils: 1 to 6. Without it, 3. */
  veils?: number | undefined;
  /** Curl: 0 to 100 %. Without it, 60. */
  curl?: number | undefined;
  /** Edge: 0 to 100 %. Without it, 65. */
  edge?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type PlasmaVariant = "cold-veil" | "corona" | "ember" | "whisper" | "paper";

/** Thin veils of light that fold into a stream, a flame or a corona. */
declare const piece: Piece<PlasmaControls, PlasmaVariant>;
export default piece;
