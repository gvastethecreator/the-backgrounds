export declare const GROUND: {
    /**
     * A flat ground seen from a height of 1: in xy the place under the pixel, to the right and ahead of the
     * eye, and in zw how much of the ground a pixel covers, across and ahead. Far away it covers much more
     * ahead: what is finer than that must fade. Above the horizon, all of it is 0.
     *
     * `p` is in short sides, from the middle of the view. `tilt` is 0 for an eye that looks straight down. At
     * a quarter of a turn it looks ahead, the horizon is at `p.y` 0 and what is upright stays so: to move the
     * horizon, move `p`. `lens` is the distance to the picture, in short sides: 1.2 is the usual, and more
     * brings it closer.
     */
    ground: string;
};
