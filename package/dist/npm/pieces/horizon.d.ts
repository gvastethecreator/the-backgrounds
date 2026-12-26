// Written by `package/build.ts`.
import type { Piece, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface HorizonControls {
  /** Curve: 0 to 100 %. Without it, 35. */
  curve?: number | undefined;
  /** Height: 0 to 100 %. Without it, 30. */
  height?: number | undefined;
  /** Angle: -180 to 180 °. Without it, 0. */
  angle?: number | undefined;
  /** Light position: 0 to 100 %. Without it, 66. */
  light?: number | undefined;
  /** Glow: 0 to 100 %. Without it, 55. */
  glow?: number | undefined;
  /** Edge width: 0.5 to 8 px. Without it, 1.5. */
  width?: number | undefined;
  /** Haze: 0 to 100 %. Without it, 25. */
  haze?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type HorizonVariant = "orbit" | "coal-edge" | "white-arc" | "violet-limb" | "silver-line";

/** The thin line of light on the edge of a planet, just before the sun comes out. */
declare const piece: Piece<HorizonControls, HorizonVariant>;
export default piece;
