export const GRAIN = {
    /**
     * The grain of a print: soft, still, and as large on any screen, since it goes in CSS pixels. It is
     * added as the eye sees it, so that it shows alike on dark and light. `p` in short sides and
     * `amount` 0 to 1. Two noises, turned so that no row of theirs meets the ones of the screen.
     */
    fineGrain: `vec3 fineGrain(vec3 light, vec2 p, float amount, uint seed) {
    vec2 g = p / uPx + 4096.;
    float grain = noise2(mat2(.8, .6, -.6, .8) * g * .61, seed, 0.).x + .7 * noise2(mat2(.6, .8, -.8, .6) * g * .29, seed + 1u, 0.).x;
    vec3 seen = max(pow(light, vec3(1. / 3.)) + .11 * amount * grain * detailFade(.5 * uTexel / uPx), 0.);
    return seen * seen * seen;
  }`,
};
