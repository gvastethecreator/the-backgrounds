// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface DotFieldControls {
  /** Wave. Without it, "swell". */
  form?: "swell" | "hills" | "rings" | undefined;
  /** Focus: `[x, y]` in percent, from the lower left corner. Without it, [74,46]. */
  focus?: Point | undefined;
  /** Spacing: 6 to 60 px. Without it, 10. */
  spacing?: number | undefined;
  /** Dot size: 5 to 100 %. Without it, 64. */
  size?: number | undefined;
  /** Wave height: 0 to 100 %. Without it, 85. */
  height?: number | undefined;
  /** Wave scale: 20 to 200 %. Without it, 115. */
  scale?: number | undefined;
  /** Shape. Without it, "dot". */
  shape?: "dot" | "plus" | "dash" | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type DotFieldVariant = "night" | "paper" | "plus" | "reeds" | "drop";

/** A field of fine dots, crosses or dashes that swell and brighten as a slow wave lifts them. */
declare const piece: Piece<DotFieldControls, DotFieldVariant>;
export default piece;
