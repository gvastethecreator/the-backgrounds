// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { IsochromeControls, IsochromeVariant } from "../pieces/isochrome.js";

export interface IsochromeProps extends PieceProps, IsochromeControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: IsochromeVariant | undefined;
}

/**
 * Wide bands of white, amber and blue light that bend slowly around the dark, as in pressed glass.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Isochrome: (props: IsochromeProps) => ReactElement;
