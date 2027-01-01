// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface OffbeatControls {
  /** Place: `[x, y]` in percent, from the lower left corner. Without it, [67,50]. */
  place?: Point | undefined;
  /** Shake: 0 to 100 %. Without it, 50. */
  shake?: number | undefined;
  /** Beam width: 10 to 100 %. Without it, 50. */
  width?: number | undefined;
  /** Beats: 0 to 3 cycles per loop. Without it, 1. */
  beats?: number | undefined;
  /** Tilt: -65 to 65 °. Without it, 27.5. */
  tilt?: number | undefined;
  /** Row height: 2 to 14 px. Without it, 4. */
  row?: number | undefined;
  /** Dash length: 60 to 200 %. Without it, 100. */
  dash?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type OffbeatVariant = "pulse" | "ice" | "acid";

/** A leaning beam of thin horizontal dashes, with a different color on each side, that a slow pulse shakes apart. */
declare const piece: Piece<OffbeatControls, OffbeatVariant>;
export default piece;
