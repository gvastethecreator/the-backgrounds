// Written by `package/build.ts`.
import type { Piece, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface NightLightsControls {
  /** Scene. Without it, "road". */
  scene?: "road" | "bay" | "strings" | undefined;
  /** Lens. Without it, "round". */
  lens?: "round" | "blades" | "anamorphic" | undefined;
  /** Lights: 5 to 60. Without it, 38. */
  lights?: number | undefined;
  /** Size: 2 to 30 %. Without it, 10. */
  size?: number | undefined;
  /** Depth: 0 to 100 %. Without it, 90. */
  depth?: number | undefined;
  /** Side: 0 to 100 %. Without it, 75. */
  side?: number | undefined;
  /** Twinkle: 0 to 4 cycles per loop. Without it, 1. */
  twinkle?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Colors: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type NightLightsVariant = "city" | "anamorphic" | "distant" | "festoon" | "red-light";

/** City lamps out of focus at night: a road, a far shore or strings of bulbs, as glowing discs. */
declare const piece: Piece<NightLightsControls, NightLightsVariant>;
export default piece;
