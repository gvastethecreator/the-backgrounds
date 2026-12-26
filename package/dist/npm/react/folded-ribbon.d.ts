// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { FoldedRibbonControls, FoldedRibbonVariant } from "../pieces/folded-ribbon.js";

export interface FoldedRibbonProps extends PieceProps, FoldedRibbonControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: FoldedRibbonVariant | undefined;
}

/**
 * One wide ribbon of cloth or paper that folds over itself on a plain wall.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const FoldedRibbon: (props: FoldedRibbonProps) => ReactElement;
