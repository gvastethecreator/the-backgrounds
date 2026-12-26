// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { CausticsControls, CausticsVariant } from "../pieces/caustics.js";

export interface CausticsProps extends PieceProps, CausticsControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: CausticsVariant | undefined;
}

/**
 * Threads of sunlight that dance on the bottom of a pool, on sand or on a wall.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Caustics: (props: CausticsProps) => ReactElement;
