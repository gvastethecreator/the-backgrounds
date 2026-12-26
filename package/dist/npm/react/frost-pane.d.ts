// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { FrostPaneControls, FrostPaneVariant } from "../pieces/frost-pane.js";

export interface FrostPaneProps extends PieceProps, FrostPaneControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: FrostPaneVariant | undefined;
}

/**
 * Colored circles, bars or arches behind frosted glass, one of them sharp against it.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const FrostPane: (props: FrostPaneProps) => ReactElement;
