// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { AuroraControls, AuroraVariant } from "../pieces/aurora.js";

export interface AuroraProps extends PieceProps, AuroraControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: AuroraVariant | undefined;
}

/**
 * Northern lights: folded curtains of green and pink rays over a sky with stars.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Aurora: (props: AuroraProps) => ReactElement;
