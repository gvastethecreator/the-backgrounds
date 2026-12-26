// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface NebulaControls {
  /** Core: `[x, y]` in percent, from the lower left corner. Without it, [70,44]. */
  core?: Point | undefined;
  /** Gas: 0 to 100 %. Without it, 65. */
  gas?: number | undefined;
  /** Dust: 0 to 100 %. Without it, 50. */
  dust?: number | undefined;
  /** Swirl: 0 to 100 %. Without it, 35. */
  swirl?: number | undefined;
  /** Contrast: 0 to 100 %. Without it, 60. */
  contrast?: number | undefined;
  /** Stars: 0 to 100 %. Without it, 45. */
  stars?: number | undefined;
  /** Travel: 0 to 4. Without it, 0. */
  travel?: number | undefined;
  /** Cold to hot gas: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type NebulaVariant = "nursery" | "threads" | "deep" | "hyperspace";

/** A cloud of glowing gas in deep space, with a hot core, dark dust and stars of many colors. */
declare const piece: Piece<NebulaControls, NebulaVariant>;
export default piece;
