// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface CausticsControls {
  /** Size: 10 to 80 %. Without it, 25. */
  size?: number | undefined;
  /** Focus: 0 to 100 %. Without it, 75. */
  focus?: number | undefined;
  /** Depth: 0 to 100 %. Without it, 62. */
  depth?: number | undefined;
  /** Color split: 0 to 100 %. Without it, 25. */
  split?: number | undefined;
  /** Falls on. Without it, "tiles". */
  floor?: "wall" | "sand" | "tiles" | undefined;
  /** Angle: 0 to 70 °. Without it, 48. */
  angle?: number | undefined;
  /** Light: `[x, y]` in percent, from the lower left corner. Without it, [68,60]. */
  light?: Point | undefined;
  /** Falloff: 0 to 100 %. Without it, 55. */
  falloff?: number | undefined;
  /** Shade to light: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type CausticsVariant = "pool" | "wall-light" | "shallow-sand" | "deep-water" | "amber";

/** Threads of sunlight that dance on the bottom of a pool, on sand or on a wall. */
declare const piece: Piece<CausticsControls, CausticsVariant>;
export default piece;
