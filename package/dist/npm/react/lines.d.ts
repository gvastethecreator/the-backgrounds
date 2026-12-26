// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { LinesControls, LinesVariant } from "../pieces/lines.js";

export interface LinesProps extends PieceProps, LinesControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: LinesVariant | undefined;
}

/**
 * Fine threads that run side by side, bend together and catch the light.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Lines: (props: LinesProps) => ReactElement;
