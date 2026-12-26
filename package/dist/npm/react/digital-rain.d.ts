// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { DigitalRainControls, DigitalRainVariant } from "../pieces/digital-rain.js";

export interface DigitalRainProps extends PieceProps, DigitalRainControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: DigitalRainVariant | undefined;
}

/**
 * Columns of glowing signs, digits or ones and zeros that fall like code, near and far, with a soft focus.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const DigitalRain: (props: DigitalRainProps) => ReactElement;
