export const STROKE = {
    /** Distance from `p` to the straight stroke between two points. */
    stroke: `float stroke(vec2 p, vec2 start, vec2 stop) {
    vec2 way = stop - start, from = p - start;
    return length(from - way * clamp(dot(from, way) / max(dot(way, way), 1e-9), 0., 1.));
  }`,
    /**
     * How much two thin things cover together, 0 to 1, one on top of the other. The largest of both would
     * lose light where they are thinner than a pixel.
     */
    over: `float over(float a, float b) { return a + b - a * b; }`,
};
