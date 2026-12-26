export const SPECTRUM = {
    /**
     * How much a wavelength lights each color, from violet, at 0, to red, at 1. Add up reads with `at` spread
     * evenly, each one times its weight, and divide by the sum of the weights: what does not move stays white.
     */
    spectrum: `vec3 spectrum(float at) {
    vec3 d = vec3(at - .8, at - .5, at - .18);
    return exp(-d * d / vec3(.032, .022, .03)) + vec3(.22 * exp(-at * at / .012), 0., 0.);
  }`,
};
