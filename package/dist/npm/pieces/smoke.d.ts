// Written by `package/build.ts`.
import type { Piece, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface SmokeControls {
  /** Origin. Without it, "bottom". */
  origin?: "bottom" | "left" | "right" | "ground" | undefined;
  /** Amount: 10 to 100 %. Without it, 55. */
  amount?: number | undefined;
  /** Sheets: 1 to 5. Without it, 3. */
  sheets?: number | undefined;
  /** Curl: 0 to 100 %. Without it, 45. */
  curl?: number | undefined;
  /** Rise: 40 to 150 %. Without it, 95. */
  rise?: number | undefined;
  /** Softness: 0 to 100 %. Without it, 18. */
  softness?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type SmokeVariant = "wisps" | "low-fog" | "white-steam" | "incense" | "saffron";

/** A few thin sheets of smoke that rise, open and curl in the dark, or pale steam on white. */
declare const piece: Piece<SmokeControls, SmokeVariant>;
export default piece;
