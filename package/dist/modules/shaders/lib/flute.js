export const FLUTE = {
    /**
     * Fluted glass, with round ribs along y. In x how far to the side to look for what is behind, in the unit
     * of `x` and of `width`, the one of a rib; in y the light that the joints leave, and in z the glint.
     * It bends the light towards the axis of the rib and past it: Snell, glass of 1.5. `depth` is how far
     * behind the picture is, in ribs: from some 1 on, each rib shows it turned around.
     */
    flute: `vec3 flute(float x, float width, float depth) {
    x /= width;
    x = (x - floor(x)) * 2. - 1.;
    float joint = ramp(abs(x), .75, 1.);
    return vec3(tan(asin(.95 * x / 1.5) - asin(.95 * x)) * depth * width, 1. - .5 * joint * joint, exp(-69.444 * (x + .55) * (x + .55)));
  }`,
};
