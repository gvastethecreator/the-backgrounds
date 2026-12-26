// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface VoronoiControls {
  /** Finish. Without it, "facets". */
  finish?: "facets" | "leaded" | "crystal" | "tiles" | "kintsugi" | undefined;
  /** Focus: `[x, y]` in percent, from the lower left corner. Without it, [76,54]. */
  focus?: Point | undefined;
  /** Piece size: 60 to 500 px. Without it, 300. */
  size?: number | undefined;
  /** Broken up: 0 to 100 %. Without it, 70. */
  variety?: number | undefined;
  /** Joint: 0 to 16 px. Without it, 0. */
  joint?: number | undefined;
  /** Tilt: 0 to 100 %. Without it, 55. */
  tilt?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type VoronoiVariant = "facets" | "leaded" | "crystal" | "tiles" | "kintsugi";

/** A mosaic of irregular pieces of glass or stone, each one leaning its own way under a moving light. */
declare const piece: Piece<VoronoiControls, VoronoiVariant>;
export default piece;
