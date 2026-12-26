// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { GuillocheControls, GuillocheVariant } from "../pieces/guilloche.js";

export interface GuillocheProps extends PieceProps, GuillocheControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: GuillocheVariant | undefined;
}

/**
 * Very fine engraved lines woven into rosettes and borders, as on a banknote.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Guilloche: (props: GuillocheProps) => ReactElement;
