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
export const SKY = {
    /**
     * How much air there is from a point to space, against looking straight up. `level` is how far the
     * point is from the center of the Earth, in heights at which that air thins out, and `rise` the sine
     * of the direction.
     */
    airPath: `float airPath(float level, float rise) {
    float wide = sqrt(1.5707963 * level), up = wide / ((wide - 1.) * abs(rise) + 1.);
    if (rise >= 0.) return up;
    float lowest = max(level * sqrt(1. - rise * rise), 1.);
    return 2. * sqrt(1.5707963 * lowest) * exp(min(level - lowest, 50.)) - up;
  }`,
    /** What is left of the sunlight after going through the air: white by day and red on the horizon. */
    sunlight: `vec3 sunlight(float rise, vec3 air, float haze) {
    vec3 thin = .42 * air / (air.r + air.g + air.b);
    return exp(-thin * airPath(795., rise) - (.005 + .06 * haze * haze) * airPath(5300., rise)
      - vec3(.012, .034, .0015) / sqrt(rise * rise + .008));
  }`,
    /** The light that comes from there, up to 1, as eyes used to that hour see it. Without the sun itself. */
    sky: `vec3 sky(vec3 look, vec3 sun, vec3 air, float haze) {
    const float R = 6360.;
    const vec3 OZONE = vec3(.00078, .00226, .0001);
    vec3 thin = .0524 * air / (air.r + air.g + air.b), light = vec3(0.), lost = light;
    float dust = .004 + .05 * haze * haze, y = max(look.y, 0.), facing = dot(look, sun);
    float far = sqrt(R * R * y * y + 766800.) - R * y, low = min(sun.y, 0.), high = max(sun.y, 0.);
    // How much of it turns this way: air spreads it almost evenly, and dust sends it forward.
    float even = .0597 * (1. + facing * facing);
    float halo = .0195 * (1. + facing * facing) / pow(1.5776 - 1.52 * facing, 1.5);
    halo *= 1. + ramp(sun.y, .1, .4);
    // The light that has already bounced. It comes from high up, and turns blue when the sun goes down.
    vec3 around = (.025 + .04 * ramp(high, 0., .35)) * exp2(57. * low) * exp(-.24 * thin * airPath(795., high)
      - OZONE * 15. * (1. - low) / sqrt(high * high + .008));
    around *= pow(air / max(air.r, max(air.g, air.b)), vec3(.5 * ramp(sun.y, .03, -.1)));
    // The last red fades before the shadow of the Earth leaves only a thin slice of it.
    float last = ramp(sun.y, -.24, -.165);
    for (int i = 0; i < 16; i++) {
      float at = (float(i) + .5) / 16., way = far * at * at, run = far * at / 8.;
      float r = sqrt(way * way + 2. * R * way * y + R * R);
      float h = way * (way + 2. * R * y) / (r + R), rise = (R * sun.y + way * facing) / r;
      vec2 mass = exp(-h / vec2(8., 1.2));
      float above = ramp(h, 40., 10.);
      if (rise < 0.) above = 2. * ramp(h - .5 * R * rise * rise, 40., 10.) - above;
      vec3 taken = .5 * run * (thin * mass.x + dust * mass.y + OZONE * max(1. - abs(h - 25.) / 15., 0.));
      vec3 before = thin * 8. * mass.x * airPath((R + h) / 8., rise)
        + dust * 1.2 * mass.y * airPath((R + h) / 1.2, rise) + OZONE * 15. * above / sqrt(rise * rise + .008);
      lost += taken;
      light += exp(-lost) * run * (last * exp(-before) * (thin * mass.x * even + dust * mass.y * halo)
        + around * (thin * mass.x + dust * mass.y));
      lost += taken;
    }
    light *= 12. * exp2(1.6 * ramp(sun.y, .3, 0.) - 51.6 * max(low, -.22));
    light = pow(1. - exp(-light), vec3(1.2));
    light = max(mix(vec3(luma(light)), light, 1.5), 0.);
    // What would be lemon is gold.
    light.g *= 1. - .16 * max(light.r - light.b, 0.);
    return light
      + vec3(.0028, .0078, .029) * ramp(sun.y, .02, -.3) * (1. + vec3(2.6, 2.6, 1.8) * exp(-6. * y));
  }`,
};
