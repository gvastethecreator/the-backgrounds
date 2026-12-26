// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface OceanControls {
  /** Sea state: 0 to 100 %. Without it, 30. */
  state?: number | undefined;
  /** Swell length: 5 to 80 m. Without it, 26. */
  swell?: number | undefined;
  /** Ripples: 0 to 100 %. Without it, 45. */
  ripples?: number | undefined;
  /** Foam: 0 to 100 %. Without it, 8. */
  foam?: number | undefined;
  /** Horizon: 10 to 90 %. Without it, 44. */
  horizon?: number | undefined;
  /** Sun: `[x, y]` in percent, from the lower left corner. Without it, [68,50]. */
  sun?: Point | undefined;
  /** Haze: 0 to 100 %. Without it, 32. */
  haze?: number | undefined;
  /** Sky. Without it, "clear". */
  over?: "clear" | "overcast" | "moon" | undefined;
  /** Deep water, crest, air, light: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type OceanVariant = "golden-calm" | "overcast" | "moonlight" | "open-sea" | "last-light";

/** Open sea up to the horizon, with waves that come towards you and the sun broken into sparks on them. */
declare const piece: Piece<OceanControls, OceanVariant>;
export default piece;
