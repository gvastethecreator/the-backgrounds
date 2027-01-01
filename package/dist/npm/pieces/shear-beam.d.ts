// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface ShearBeamControls {
  /** Place: `[x, y]` in percent, from the lower left corner. Without it, [66,50]. */
  place?: Point | undefined;
  /** Opening: 8 to 100 °. Without it, 32. */
  open?: number | undefined;
  /** Tilt: -90 to 90 °. Without it, 35. */
  tilt?: number | undefined;
  /** Waist: 0.4 to 10 %. Without it, 1. */
  waist?: number | undefined;
  /** Rays: 8 to 60. Without it, 31. */
  rays?: number | undefined;
  /** Glow: 0 to 100 %. Without it, 40. */
  glow?: number | undefined;
  /** Turns: 0 to 3 cycles per loop. Without it, 1. */
  turns?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type ShearBeamVariant = "ember" | "glacier" | "ultraviolet" | "silver";

/** A cone of straight light rays crosses itself at one bright point over black. */
declare const piece: Piece<ShearBeamControls, ShearBeamVariant>;
export default piece;
