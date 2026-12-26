// `footprint` is the size of a pixel in the units of the measured distance: in short sides, `uTexel`.
export const EDGE = {
    /** Smooth change from 0 at `start` to 1 at `stop`, which may be the smaller one. */
    ramp: `float ramp(float value, float start, float stop) {
    float at = clamp((value - start) / (stop - start), 0., 1.);
    return at * at * (3. - 2. * at);
  }`,
    /** 0 where a signed distance is negative and 1 where it is positive, one pixel wide. */
    edge: `float edge(float distance, float footprint) {
    return clamp(distance / footprint + .5, 0., 1.);
  }`,
    /** A line around distance 0. Thinner than a pixel, it fades instead of breaking up. */
    line: `float line(float distance, float width, float footprint) {
    float drawn = max(width, footprint);
    return edge(drawn * .5 - abs(distance), footprint) * min(width / drawn, 1.);
  }`,
    /** 1 while a detail of size 1 can be seen and 0 when the pixel swallows it. */
    detailFade: `float detailFade(float footprint) { return ramp(footprint, .75, .35); }`,
};
