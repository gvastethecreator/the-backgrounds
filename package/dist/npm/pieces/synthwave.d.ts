// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface SynthwaveControls {
  /** Horizon: `[x, y]` in percent, from the lower left corner. Without it, [50,42]. */
  horizon?: Point | undefined;
  /** Grid: 4 to 40. Without it, 16. */
  grid?: number | undefined;
  /** Line width: 0.5 to 8 %. Without it, 2.4. */
  width?: number | undefined;
  /** Peaks: 0 to 100 %. Without it, 45. */
  peaks?: number | undefined;
  /** Sun: 0 to 80 %. Without it, 46. */
  sun?: number | undefined;
  /** Stripes: 0 to 10. Without it, 6. */
  stripes?: number | undefined;
  /** Glow: 0 to 100 %. Without it, 50. */
  glow?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Ground, sky, haze, lines, sun: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type SynthwaveVariant = "outrun" | "night-grid" | "daylight-grid" | "neon-peaks" | "red-sun";

/** A valley of glowing lines between sharp peaks, with a low sun at its end, and you glide along it. */
declare const piece: Piece<SynthwaveControls, SynthwaveVariant>;
export default piece;
