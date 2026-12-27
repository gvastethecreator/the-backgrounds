// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface TunnelControls {
  /** Place. Without it, "passage". */
  place?: "passage" | "arcade" | "stairs" | "canyon" | undefined;
  /** Exit: `[x, y]` in percent, from the lower left corner. Without it, [32,42]. */
  exit?: Point | undefined;
  /** Bend: -100 to 100 %. Without it, 0. */
  bend?: number | undefined;
  /** Section length: 150 to 900 %. Without it, 320. */
  bay?: number | undefined;
  /** Haze: 0 to 100 %. Without it, 35. */
  haze?: number | undefined;
  /** Walk: 0 to 8 cycles per loop. Without it, 4. */
  walk?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Floor, walls, air, light: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type TunnelVariant = "passage" | "arcade" | "stairs" | "canyon";

/** A place you walk through: a long passage of stone, with the light that falls in from outside. */
declare const piece: Piece<TunnelControls, TunnelVariant>;
export default piece;
