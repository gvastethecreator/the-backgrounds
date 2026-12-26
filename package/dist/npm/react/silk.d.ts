// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { SilkControls, SilkVariant } from "../pieces/silk.js";

export interface SilkProps extends PieceProps, SilkControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: SilkVariant | undefined;
}

/**
 * Satin or velvet that fills the page with long soft folds and bands of shine.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Silk: (props: SilkProps) => ReactElement;
