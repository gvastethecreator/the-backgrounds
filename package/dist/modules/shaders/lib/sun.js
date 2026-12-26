/**
 * Shadows of the sun, exact. The sun is a disc, so an edge far from the wall hides it little by little:
 * the shadow takes a width `blur` and is whole outside of it, unlike the blur of `soft.ts`, which never
 * quite ends. It is also cheaper, for the leaves of a whole tree. All in the same unit of length.
 */
export const SUN = {
    /** How much of the sun shows `past` an edge: none half a blur before it and all of it half a blur after. */
    sunEdge: `float sunEdge(float past, float blur) { return ramp(past / blur, -.5, .5); }`,
    /** How much of the sun a strip hides. `away` is the distance to its middle, with or without sign. */
    sunStrip: `float sunStrip(float away, float radius, float blur) {
    return sunEdge(away + radius, blur) - sunEdge(away - radius, blur);
  }`,
    /** The sun between slats one unit apart, with a gap of `open`. Where the blur is large they melt together. */
    sunSlats: `float sunSlats(float at, float open, float blur) {
    vec2 ends = at + vec2(-.5, .5) * blur, whole = floor(ends);
    vec2 sum = whole * open + min(ends - whole, open);
    return (sum.y - sum.x) / blur;
  }`,
};
