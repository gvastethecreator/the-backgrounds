// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface AftershiftControls {
  /** Place: `[x, y]` in percent, from the lower left corner. Without it, [60,50]. */
  place?: Point | undefined;
  /** Wave: 4 to 32 %. Without it, 19. */
  wave?: number | undefined;
  /** Wave height: 60 to 220 %. Without it, 100. */
  height?: number | undefined;
  /** Echoes: 1 to 12. Without it, 6. */
  echoes?: number | undefined;
  /** Spread: 1 to 16 %. Without it, 8. */
  spread?: number | undefined;
  /** Trail: 2 to 60 %. Without it, 17. */
  trail?: number | undefined;
  /** Line width: 0.8 to 6 px. Without it, 1.8. */
  width?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type AftershiftVariant = "ultraviolet" | "ember" | "tide" | "silver";

/** A glowing wave that rises over black and drags echoes and fine rows of light behind it. */
declare const piece: Piece<AftershiftControls, AftershiftVariant>;
export default piece;
