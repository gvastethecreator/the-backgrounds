// Written by `package/build.ts`.
import type { Piece, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface SilkControls {
  /** Cloth. Without it, "satin". */
  cloth?: "satin" | "organza" | "velvet" | undefined;
  /** Folds: 1 to 8. Without it, 3. */
  folds?: number | undefined;
  /** Depth: 0 to 100 %. Without it, 60. */
  depth?: number | undefined;
  /** Direction: 0 to 180 °. Without it, 65. */
  direction?: number | undefined;
  /** Chaos: 0 to 100 %. Without it, 45. */
  chaos?: number | undefined;
  /** Sheen: 0 to 100 %. Without it, 60. */
  sheen?: number | undefined;
  /** Color shift: 0 to 100 %. Without it, 25. */
  shift?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type SilkVariant = "midnight" | "ivory" | "organza" | "velvet" | "peacock";

/** Satin or velvet that fills the page with long soft folds and bands of shine. */
declare const piece: Piece<SilkControls, SilkVariant>;
export default piece;
