/**
 * Shadows of the sun, exact. The sun is a disc, so an edge far from the wall hides it little by little:
 * the shadow takes a width `blur` and is whole outside of it, unlike the blur of `soft.ts`, which never
 * quite ends. It is also cheaper, for the leaves of a whole tree. All in the same unit of length.
 */
export declare const SUN: {
    /** How much of the sun shows `past` an edge: none half a blur before it and all of it half a blur after. */
    sunEdge: string;
    /** How much of the sun a strip hides. `away` is the distance to its middle, with or without sign. */
    sunStrip: string;
    /** The sun between slats one unit apart, with a gap of `open`. Where the blur is large they melt together. */
    sunSlats: string;
};
