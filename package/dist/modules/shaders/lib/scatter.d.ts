export declare const SCATTER: {
    /**
     * How much light air with dust, or a cloud, turns towards the eye, against one that spread it evenly.
     * `facing` is the cosine between the way of the light and the way to the eye: 1 looking at the sun, -1 with
     * it behind. `forward`, -1 to 1, is how much it keeps its way: some .5 for mist, .8 for a thin cloud, and
     * less than 0 for what goes back. A cloud needs two, one of each kind.
     */
    scatter: string;
};
