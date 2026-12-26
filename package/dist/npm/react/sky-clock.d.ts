// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { SkyClockControls, SkyClockVariant } from "../pieces/sky-clock.js";

export interface SkyClockProps extends PieceProps, SkyClockControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: SkyClockVariant | undefined;
}

/**
 * A clear sky for each hour, from dawn to a night with stars. It can follow the real time or the scroll.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const SkyClock: (props: SkyClockProps) => ReactElement;
