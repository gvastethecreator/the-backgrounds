// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface LinesControls {
  /** Layout. Without it, "threads". */
  layout?: "threads" | "ridges" | "rings" | "signal" | undefined;
  /** Focus: `[x, y]` in percent, from the lower left corner. Without it, [66,48]. */
  focus?: Point | undefined;
  /** Spacing: 6 to 60 px. Without it, 14. */
  spacing?: number | undefined;
  /** Line width: 0.5 to 12 px. Without it, 1.3. */
  width?: number | undefined;
  /** Amplitude: 0 to 300 px. Without it, 130. */
  amplitude?: number | undefined;
  /** Wavelength: 200 to 2000 px. Without it, 700. */
  wavelength?: number | undefined;
  /** Light bands: 0 to 100 %. Without it, 90. */
  light?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type LinesVariant = "silk-threads" | "ridgelines" | "rings" | "signal" | "press";

/** Fine threads that run side by side, bend together and catch the light. */
declare const piece: Piece<LinesControls, LinesVariant>;
export default piece;
