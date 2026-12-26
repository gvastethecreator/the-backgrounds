// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { TopographyControls, TopographyVariant } from "../pieces/topography.js";

export interface TopographyProps extends PieceProps, TopographyControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: TopographyVariant | undefined;
}

/**
 * Contour lines of slow hills, as on a printed map or in sheets of cut paper.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Topography: (props: TopographyProps) => ReactElement;
