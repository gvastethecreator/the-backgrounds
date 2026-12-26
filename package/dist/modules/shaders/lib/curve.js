export const CURVE = {
    /**
     * Signed distance to the curve where a field is 0, from its value there and how steep it is. For
     * `line` and `edge`: the stroke is as wide everywhere. `bend` is about how fast the slope changes, and
     * keeps the tops and the saddles, where the ground is flat, from turning into stains.
     */
    curve: `float curve(float value, float steep, float bend) {
    return 2. * value / max(steep + sqrt(steep * steep + 2. * abs(value) * bend), 1e-6);
  }`,
};
