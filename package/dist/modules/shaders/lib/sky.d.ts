/**
 * The color of clear air, worked out from how sunlight scatters in it: blue by day, orange under a low sun,
 * and after sunset the shadow of the Earth with the pink belt over it. Ozone keeps the twilight blue and
 * what lies between it and the orange clean, without green.
 *
 * Directions have length 1 and `y` up. `sun.y` is the sine of its height, negative at night. `air` is the
 * color by day of a deep sky, in linear light; that of the Earth is `vec3(.17, .41, 1.)`. `haze`, 0 to 1,
 * is dust: a pale horizon and a wide glow around the sun.
 *
 * Scattering by air and dust: Nishita et al., "Display of The Earth Taking into Account Atmospheric
 * Scattering", SIGGRAPH 1993. The way of light through air is the approximation of Christian Schüler,
 * "An Approximation to the Chapman Grazing-Incidence Function for Atmospheric Scattering", GPU Pro 3, 2012.
 * Written from the formulas.
 */
export declare const SKY: {
    /**
     * How much air there is from a point to space, against looking straight up. `level` is how far the
     * point is from the center of the Earth, in heights at which that air thins out, and `rise` the sine
     * of the direction.
     */
    airPath: string;
    /** What is left of the sunlight after going through the air: white by day and red on the horizon. */
    sunlight: string;
    /** The light that comes from there, up to 1, as eyes used to that hour see it. Without the sun itself. */
    sky: string;
};
