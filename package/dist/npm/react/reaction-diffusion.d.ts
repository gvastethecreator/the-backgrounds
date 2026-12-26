// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { ReactionDiffusionControls, ReactionDiffusionVariant } from "../pieces/reaction-diffusion.js";

export interface ReactionDiffusionProps extends PieceProps, ReactionDiffusionControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: ReactionDiffusionVariant | undefined;
}

/**
 * A relief that grows by itself and closes into mazes, coral or spots, under a light from the side.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const ReactionDiffusion: (props: ReactionDiffusionProps) => ReactElement;
