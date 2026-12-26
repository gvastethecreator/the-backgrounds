// Written by `package/build.ts`.
import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { SoapFilmControls, SoapFilmVariant } from "../pieces/soap-film.js";

export interface SoapFilmProps extends PieceProps, SoapFilmControls {
  /** One of its ready-made looks. The other props go over it. */
  variant?: SoapFilmVariant | undefined;
}

/**
 * The colors of a soap bubble from very near, black where it is thinnest, that run slowly.
 *
 * It fills its parent, which needs `position: relative` and `isolation: isolate`.
 */
export declare const SoapFilm: (props: SoapFilmProps) => ReactElement;
