// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface StillWaterControls {
  /** Drops: 0 to 6. Without it, 2. */
  drops?: number | undefined;
  /** Ring size: 10 to 100 %. Without it, 35. */
  ring?: number | undefined;
  /** Ripple height: 0 to 100 %. Without it, 40. */
  ripple?: number | undefined;
  /** Reflection: 0 to 100 %. Without it, 85. */
  reflection?: number | undefined;
  /** View tilt: 0 to 60 °. Without it, 50. */
  tilt?: number | undefined;
  /** Breeze: 0 to 100 %. Without it, 10. */
  breeze?: number | undefined;
  /** Over it. Without it, "sky". */
  over?: "sky" | "moon" | "clouds" | "reeds" | undefined;
  /** Light: `[x, y]` in percent, from the lower left corner. Without it, [72,74]. */
  light?: Point | undefined;
  /** Water, sky, light: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type StillWaterVariant = "pale-pond" | "moon-pool" | "copper-dusk" | "reeds" | "first-drop";

/** A calm pond that reflects the sky. Now and then a drop opens a ring that fades away. */
declare const piece: Piece<StillWaterControls, StillWaterVariant>;
export default piece;
