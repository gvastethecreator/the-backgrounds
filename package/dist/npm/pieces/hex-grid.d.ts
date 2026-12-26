// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface HexGridControls {
  /** Focus: `[x, y]` in percent, from the lower left corner. Without it, [76,50]. */
  focus?: Point | undefined;
  /** Cell size: 24 to 240 px. Without it, 92. */
  size?: number | undefined;
  /** Gap: 0 to 20 px. Without it, 4. */
  gap?: number | undefined;
  /** Relief: 0 to 100 %. Without it, 45. */
  relief?: number | undefined;
  /** Joint light: 0 to 100 %. Without it, 100. */
  wave?: number | undefined;
  /** Lit cells: 0 to 100 %. Without it, 0. */
  active?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type HexGridVariant = "shield" | "relief" | "outline" | "signal" | "basalt";

/** Hexagonal plates that rise in groups, with waves of light running through the gaps like an energy shield. */
declare const piece: Piece<HexGridControls, HexGridVariant>;
export default piece;
