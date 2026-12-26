// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { PointTerrainControls, PointTerrainVariant } from "../pieces/point-terrain.js";

export interface PointTerrainProps extends PieceProps, Omit<PointTerrainControls, "style"> {
  /** One of its ready-made looks. The other props go over it. */
  variant?: PointTerrainVariant | undefined;
  /** The control `style`, with another name because React has that one. */
  pieceStyle?: PointTerrainControls["style"];
}

/**
 * Slow hills made of points or of a fine net, seen in perspective until they melt into the haze.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const PointTerrain: (props: PointTerrainProps) => ReactElement;
