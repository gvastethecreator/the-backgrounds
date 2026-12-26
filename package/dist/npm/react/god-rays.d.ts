// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { GodRaysControls, GodRaysVariant } from "../pieces/god-rays.js";

export interface GodRaysProps extends PieceProps, GodRaysControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: GodRaysVariant | undefined;
}

/**
 * Shafts of light come in from one side and fade in the dust, as the sun in an attic.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const GodRays: (props: GodRaysProps) => ReactElement;
