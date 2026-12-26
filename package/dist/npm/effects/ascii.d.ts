// Written by `package/build.ts`.
import type { Effect, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface AsciiControls {
  /** Size: 8 to 48 px. Without it, 15. */
  size?: number | undefined;
  /** Characters. Without it, "classic". */
  characters?: "classic" | "blocks" | "lines" | undefined;
  /** Contrast: 0.5 to 2. Without it, 1. */
  contrast?: number | undefined;
  /** Edges: 0 to 1. Without it, 0.4. */
  edges?: number | undefined;
  /** Color. Without it, "picture". */
  paint?: "picture" | "palette" | undefined;
  /** Palette: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
  /** Paper: "#rrggbb". Without it, "#07080a". */
  paper?: string | undefined;
  /** Backdrop: 0 to 80 %. Without it, 20. */
  backdrop?: number | undefined;
}

export type AsciiVariant = "terminal" | "typewriter" | "blocks";

/** Writes the picture with letters, blocks or strokes, as an old terminal or a typewriter. */
export default function Ascii(options?: AsciiControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: AsciiVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
