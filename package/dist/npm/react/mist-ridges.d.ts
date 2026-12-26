// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { MistRidgesControls, MistRidgesVariant } from "../pieces/mist-ridges.js";

export interface MistRidgesProps extends PieceProps, MistRidgesControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: MistRidgesVariant | undefined;
}

/**
 * Mountains one behind another, lost in the morning mist.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const MistRidges: (props: MistRidgesProps) => ReactElement;
