// Written by `package/build.ts`.
import type { Piece, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface MarbleControls {
  /** Stone. Without it, "veined". */
  stone?: "veined" | "metal" | "onyx" | undefined;
  /** Size: 30 to 200 %. Without it, 90. */
  size?: number | undefined;
  /** Veins: 0 to 100 %. Without it, 45. */
  veins?: number | undefined;
  /** Fold: 0 to 100 %. Without it, 30. */
  fold?: number | undefined;
  /** Direction: 0 to 180 °. Without it, 35. */
  direction?: number | undefined;
  /** Polish: 0 to 100 %. Without it, 65. */
  polish?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Body, thin and thick veins: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type MarbleVariant = "carrara" | "black-gold" | "onyx" | "calacatta" | "verde";

/** A slab of polished stone with a few large veins, and the soft lights of a studio that slide over it. */
declare const piece: Piece<MarbleControls, MarbleVariant>;
export default piece;
