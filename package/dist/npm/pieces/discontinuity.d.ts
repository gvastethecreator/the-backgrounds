// Written by `package/build.ts`.
import type { Piece, Point } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface DiscontinuityControls {
  /** Place: `[x, y]` in percent, from the lower left corner. Without it, [66,50]. */
  place?: Point | undefined;
  /** Slip: 0 to 200 %. Without it, 100. */
  slip?: number | undefined;
  /** Blade length: 50 to 200 %. Without it, 100. */
  reach?: number | undefined;
  /** Steps: 10 to 50. Without it, 30. */
  steps?: number | undefined;
  /** Tilt: -80 to 80 °. Without it, 22. */
  tilt?: number | undefined;
  /** Slide: 0 to 3 cycles per loop. Without it, 1. */
  slide?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Slipped left: "#rrggbb". Without it, "#9eff02". */
  left?: string | undefined;
  /** Slipped right: "#rrggbb". Without it, "#6608ff". */
  right?: string | undefined;
}

export type DiscontinuityVariant = "fault" | "ember" | "glacier" | "orchid";

/** A slanted crack of light broken into steps, with thin glowing blades in two colors that slide past each other. */
declare const piece: Piece<DiscontinuityControls, DiscontinuityVariant>;
export default piece;
