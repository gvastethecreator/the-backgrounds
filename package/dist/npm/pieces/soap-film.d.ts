// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface SoapFilmControls {
  /** Thickness: 160 to 1100 nm. Without it, 420. */
  thickness?: number | undefined;
  /** Drain: 0 to 100 %. Without it, 45. */
  drain?: number | undefined;
  /** Swirl: 0 to 100 %. Without it, 56. */
  swirl?: number | undefined;
  /** Saturation: 0 to 100 %. Without it, 60. */
  saturation?: number | undefined;
  /** Dark film: 0 to 100 %. Without it, 15. */
  dark?: number | undefined;
  /** Scale: 50 to 150 %. Without it, 70. */
  scale?: number | undefined;
  /** Light: `[x, y]` in percent, from the lower left corner. Without it, [72,62]. */
  light?: Point | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type SoapFilmVariant = "draining" | "pearl" | "oil-night" | "thin-black" | "violet-drift";

/** The colors of a soap bubble from very near, black where it is thinnest, that run slowly. */
declare const piece: Piece<SoapFilmControls, SoapFilmVariant>;
export default piece;
