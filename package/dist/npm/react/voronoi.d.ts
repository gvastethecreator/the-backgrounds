// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { VoronoiControls, VoronoiVariant } from "../pieces/voronoi.js";

export interface VoronoiProps extends PieceProps, VoronoiControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: VoronoiVariant | undefined;
}

/**
 * A mosaic of irregular pieces of glass or stone, each one leaning its own way under a moving light.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const Voronoi: (props: VoronoiProps) => ReactElement;
