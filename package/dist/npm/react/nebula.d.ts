// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { NebulaControls, NebulaVariant } from "../pieces/nebula.js";

export interface NebulaProps extends PieceProps, NebulaControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: NebulaVariant | undefined;
}

/**
 * A cloud of glowing gas in deep space, with a hot core, dark dust and stars of many colors.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Nebula: (props: NebulaProps) => ReactElement;
