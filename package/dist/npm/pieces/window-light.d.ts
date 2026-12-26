// Written by `package/build.ts`.
import type { Piece, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface WindowLightControls {
  /** Window. Without it, "panes". */
  window?: "none" | "panes" | "blinds" | "arch" | "round" | undefined;
  /** Leaves. Without it, "laurel". */
  plant?: "laurel" | "palm" | "bamboo" | undefined;
  /** Leaf density: 0 to 100 %. Without it, 60. */
  density?: number | undefined;
  /** Sun angle: -50 to 50 °. Without it, 18. */
  angle?: number | undefined;
  /** Shadow softness: 0 to 100 %. Without it, 48. */
  softness?: number | undefined;
  /** Breeze: 0 to 100 %. Without it, 45. */
  breeze?: number | undefined;
  /** Wall texture: 0 to 100 %. Without it, 40. */
  texture?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type WindowLightVariant = "morning-plaster" | "blinds" | "palm" | "late-gold" | "moon-gate";

/** Sun through a window, with the shadows of leaves moving on the wall. */
declare const piece: Piece<WindowLightControls, WindowLightVariant>;
export default piece;
