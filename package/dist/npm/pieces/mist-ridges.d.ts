// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface MistRidgesControls {
  /** Layers: 3 to 8. Without it, 5. */
  layers?: number | undefined;
  /** Ruggedness: 0 to 100 %. Without it, 45. */
  ruggedness?: number | undefined;
  /** Mist: 0 to 100 %. Without it, 60. */
  mist?: number | undefined;
  /** Horizon: 10 to 80 %. Without it, 40. */
  horizon?: number | undefined;
  /** Sun: `[x, y]` in percent, from the lower left corner. Without it, [65,58]. */
  sun?: Point | undefined;
  /** Sun size: 0 to 60 % of the short side. Without it, 9. */
  size?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Land. Without it, "bare". */
  land?: "bare" | "pines" | "ink" | undefined;
  /** Near to far, mist, sky, sun: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type MistRidgesVariant = "dawn" | "blue-hour" | "ink-wash" | "red-sun" | "pine-fog";

/** Mountains one behind another, lost in the morning mist. */
declare const piece: Piece<MistRidgesControls, MistRidgesVariant>;
export default piece;
