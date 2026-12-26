// Written by `package/build.ts`.
import type { Piece, Point, Stop } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface ReactionDiffusionControls {
  /** Pattern. Without it, "maze". */
  pattern?: "maze" | "coral" | "spots" | "holes" | undefined;
  /** Size: 3 to 14 %. Without it, 6. */
  size?: number | undefined;
  /** Density: 0 to 100 %. Without it, 55. */
  density?: number | undefined;
  /** Place: `[x, y]` in percent, from the lower left corner. Without it, [80,45]. */
  place?: Point | undefined;
  /** Relief: 0 to 100 %. Without it, 55. */
  relief?: number | undefined;
  /** Activity: 0 to 100 %. Without it, 30. */
  activity?: number | undefined;
  /** Gloss: 0 to 100 %. Without it, 25. */
  gloss?: number | undefined;
  /** Pointer: 0 to 100 %. Without it, 0. */
  pointer?: number | undefined;
  /** Low to high: two or more stops, each `[place from 0 to 1, "#rrggbb"]`. */
  colors?: readonly Stop[] | undefined;
}

export type ReactionDiffusionVariant = "porcelain" | "living-coral" | "leopard" | "lacquer" | "lichen";

/** A relief that grows by itself and closes into mazes, coral or spots, under a light from the side. */
declare const piece: Piece<ReactionDiffusionControls, ReactionDiffusionVariant>;
export default piece;
