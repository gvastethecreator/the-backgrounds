// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { WindowLightControls, WindowLightVariant } from "../pieces/window-light.js";

export interface WindowLightProps extends PieceProps, WindowLightControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: WindowLightVariant | undefined;
}

/**
 * Sun through a window, with the shadows of leaves moving on the wall.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const WindowLight: (props: WindowLightProps) => ReactElement;
