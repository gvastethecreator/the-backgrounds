// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface IsochromeControls {
  /** Place: `[x, y]` in percent, from the lower left corner. Without it, [100,50]. */
  place?: Point | undefined;
  /** Pressure: 60 to 170 %. Without it, 100. */
  pressure?: number | undefined;
  /** Bands: 1 to 9. Without it, 4. */
  bands?: number | undefined;
  /** Band width: 50 to 200 %. Without it, 100. */
  width?: number | undefined;
  /** Color split: 0 to 180 %. Without it, 100. */
  split?: number | undefined;
  /** Light sweep: 0 to 100 %. Without it, 65. */
  sweep?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type IsochromeVariant = "daylight" | "rose" | "lagoon" | "filament";

/** Wide bands of white, amber and blue light that bend slowly around the dark, as in pressed glass. */
declare const piece: Piece<IsochromeControls, IsochromeVariant>;
export default piece;
