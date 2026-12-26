/**
 * The part of the picture where an effect works: whole up to an edge, and from there less and less.
 *
 * All of it is measured in short sides, so what covers the left half of a wide screen covers the
 * width of a phone, as the text of a page does.
 */
export declare const AREA: {
    /** 1 up to the edge and 0 at `softness` past it. Both ends are too smooth for the eye to find them. */
    areaFade: string;
};
/** How far past the edge a place is, in short sides. A side is a little rounder than asked, so that it is not a band. */
declare const PAST: {
    full: string;
    left: string;
    right: string;
    top: string;
    bottom: string;
    page: string;
    center: string;
    edges: string;
};
export type Area = keyof typeof PAST;
/**
 * The GLSL of `float $here(vec2 uv)`, 0 to 1, for a piece with the controls `size` and `softness`,
 * and `center` if it offers the areas that have one.
 */
export declare const areaOf: (area: Area) => string;
export {};
