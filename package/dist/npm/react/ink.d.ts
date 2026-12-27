// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { InkControls, InkVariant } from "../pieces/ink.js";

export interface InkProps extends PieceProps, InkControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: InkVariant | undefined;
}

/**
 * Drops of ink that open slowly in clear water, in fingers and folds as thin as a veil, or run into wet paper.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Ink: (props: InkProps) => ReactElement;
