// Written by `package/build.ts`.
import type { Effect } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface PainterlyControls {
  /** Brush size: 0.6 to 5 %. Without it, 1.5. */
  size?: number | undefined;
  /** Follow shapes: 0 to 1. Without it, 0.7. */
  follow?: number | undefined;
  /** Stroke length: 0.6 to 3.2. Without it, 1.1. */
  stretch?: number | undefined;
  /** Sharpness: 0 to 1. Without it, 0.5. */
  sharpness?: number | undefined;
  /** Color variety: 0 to 1. Without it, 0.18. */
  variety?: number | undefined;
  /** Dry brush: 0 to 1. Without it, 0.5. */
  dry?: number | undefined;
  /** Relief: 0 to 1. Without it, 0.08. */
  relief?: number | undefined;
  /** Few colors: 0 to 1. Without it, 1. */
  flat?: number | undefined;
  /** Ground: "#rrggbb". Without it, "#96684c". */
  ground?: string | undefined;
  /** Bare ground: 0 to 70 %. Without it, 0. */
  bare?: number | undefined;
  /** Paint rate: 0 to 12 per second. Without it, 0. */
  rate?: number | undefined;
}

export type PainterlyVariant = "gouache" | "long" | "sketch";

/** Paints the picture by hand, with brush strokes that follow its shapes, as gouache or oil. */
export default function Painterly(options?: PainterlyControls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: PainterlyVariant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;
