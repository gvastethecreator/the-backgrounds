// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { LouvresControls, LouvresVariant } from "../pieces/louvres.js";

export interface LouvresProps extends PieceProps, LouvresControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: LouvresVariant | undefined;
}

/**
 * A wall of slats that slowly turn in a wave and let the light through.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Louvres: (props: LouvresProps) => ReactElement;
