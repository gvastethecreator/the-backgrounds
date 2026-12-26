// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface ColorBandsControls {
  /** Shape. Without it, "waves". */
  shape?: "waves" | "arcs" | "layers" | undefined;
  /** Bands: 1 to 8. Without it, 3. */
  bands?: number | undefined;
  /** Paper: `[x, y]` in percent, from the lower left corner. Without it, [10,80]. */
  origin?: Point | undefined;
  /** Bend: 0 to 100 %. Without it, 38. */
  bend?: number | undefined;
  /** Edge softness: 0 to 100 %. Without it, 12. */
  edge?: number | undefined;
  /** Grain: 0 to 100 %. Without it, 50. */
  grain?: number | undefined;
  /** Flute width: 0 to 15 %. Without it, 0. */
  flutes?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type ColorBandsVariant = "airbrush" | "fluted" | "dusk" | "crescent" | "reeded-sun";

/** Wide bands of sprayed color, as on a printed poster, bare or behind fluted glass. */
declare const piece: Piece<ColorBandsControls, ColorBandsVariant>;
export default piece;
