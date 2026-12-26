// The formula: Henyey and Greenstein, "Diffuse radiation in the Galaxy", The Astrophysical Journal 93, 1941.
export const SCATTER = {
    /**
     * How much light air with dust, or a cloud, turns towards the eye, against one that spread it evenly.
     * `facing` is the cosine between the way of the light and the way to the eye: 1 looking at the sun, -1 with
     * it behind. `forward`, -1 to 1, is how much it keeps its way: some .5 for mist, .8 for a thin cloud, and
     * less than 0 for what goes back. A cloud needs two, one of each kind.
     */
    scatter: `float scatter(float facing, float forward) {
    float even = 1. + forward * (forward - 2. * facing);
    return (1. - forward * forward) / (even * sqrt(even));
  }`,
};
