// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { CuspLightControls, CuspLightVariant } from "../pieces/cusp-light.js";

export interface CuspLightProps extends PieceProps, CuspLightControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: CuspLightVariant | undefined;
}

/**
 * Light bent by a curved glass gathers into sharp white folds, over a deep cold glow with a warm edge.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const CuspLight: (props: CuspLightProps) => ReactElement;
