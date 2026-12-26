// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface LouvresControls {
  /** Finish. Without it, "painted". */
  finish?: "painted" | "metal" | "backlit" | "two-sided" | undefined;
  /** Focus: `[x, y]` in percent, from the lower left corner. Without it, [72,50]. */
  focus?: Point | undefined;
  /** Slat width: 16 to 200 px. Without it, 116. */
  width?: number | undefined;
  /** Rotation: 0 to 180 °. Without it, 70. */
  rotation?: number | undefined;
  /** Wave: 0 to 100 %. Without it, 80. */
  wave?: number | undefined;
  /** Direction: -90 to 90 °. Without it, 14. */
  direction?: number | undefined;
  /** Light: -75 to 75 °. Without it, -48. */
  light?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type LouvresVariant = "architect" | "bronze" | "backlit" | "awning" | "flip";

/** A wall of slats that slowly turn in a wave and let the light through. */
declare const piece: Piece<LouvresControls, LouvresVariant>;
export default piece;
