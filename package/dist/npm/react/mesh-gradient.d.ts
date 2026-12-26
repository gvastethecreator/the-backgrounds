// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { MeshGradientControls, MeshGradientVariant } from "../pieces/mesh-gradient.js";

export interface MeshGradientProps extends PieceProps, MeshGradientControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: MeshGradientVariant | undefined;
}

/**
 * Large soft areas of color that melt into each other and drift, like a blurred sunset.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const MeshGradient: (props: MeshGradientProps) => ReactElement;
