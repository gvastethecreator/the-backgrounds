// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { HexGridControls, HexGridVariant } from "../pieces/hex-grid.js";

export interface HexGridProps extends PieceProps, HexGridControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: HexGridVariant | undefined;
}

/**
 * Hexagonal plates that rise in groups, with waves of light running through the gaps like an energy shield.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const HexGrid: (props: HexGridProps) => ReactElement;
