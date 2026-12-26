// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface GodRaysControls {
  /** Comes through. Without it, "opening". */
  through?: "opening" | "lamp" | "water" | "trees" | undefined;
  /** Source: `[x, y]` in percent, from the lower left corner. Without it, [16,100]. */
  source?: Point | undefined;
  /** Beams: 1 to 24. Without it, 9. */
  beams?: number | undefined;
  /** Spread: 10 to 180 °. Without it, 85. */
  spread?: number | undefined;
  /** Softness: 0 to 100 %. Without it, 45. */
  softness?: number | undefined;
  /** Smoke: 0 to 100 %. Without it, 60. */
  haze?: number | undefined;
  /** Reach: 20 to 200 %. Without it, 110. */
  reach?: number | undefined;
  /** Dust: 0 to 100 %. Without it, 45. */
  dust?: number | undefined;
  /** Dark, air, light: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type GodRaysVariant = "attic" | "followspot" | "underwater" | "mist" | "projector";

/** Shafts of light come in from one side and fade in the dust, as the sun in an attic. */
declare const piece: Piece<GodRaysControls, GodRaysVariant>;
export default piece;
