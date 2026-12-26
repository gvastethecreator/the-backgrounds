/** Stars of three sizes, with their light shared between pixels. */
export const STARS = {
    /**
     * The light of a sky full of stars: many faint, few bright, each with the color of its heat. One finer
     * than a pixel spreads its light over it, so the sky is as bright at any size and nothing sparkles.
     *
     * `p` is in short sides. `amount`, 0 to 1, may change from place to place. `turn` makes them twinkle:
     * whole turns per loop. `footprint` is the size of a pixel in units of `p`.
     */
    stars: `vec3 stars(vec2 p, float amount, uint seed, float turn, float footprint) {
    vec3 light = vec3(0.);
    for (int i = 0; i < 3; i++) {
      float size = 5. * exp2(1.35 * float(i)), print = footprint * size;
      vec2 at = p * size, corner = floor(at - .5);
      for (int j = 0; j < 4; j++) {
        vec2 cell = corner + vec2(j & 1, j >> 1);
        uint bits = hashCell(cell, seed + uint(i) * 131u), more = hash(uvec2(bits, 5));
        vec3 dice = random3(bits), other = random3(more);
        vec2 off = at - cell - random2(hash(uvec2(more, 3)));
        // For each bright one there are many faint ones.
        float bright = .02 + pow(dice.y, 8.);
        float wide = (.0045 + .0105 * sqrt(bright)) * exp2(.7 * float(i)), drawn = max(wide, .75 * print);
        float spot = exp(-dot(off, off) / (drawn * drawn)) * wide * wide / (drawn * drawn);
        float twinkle = 1. + .35 * sin(turn * (1. + floor(3. * other.y)) + 6.2831853 * other.x);
        vec3 heat = mix(mix(vec3(1., .62, .36), vec3(1., .95, .9), min(2. * other.z, 1.)), vec3(.62, .76, 1.), max(2. * other.z - 1., 0.));
        light += heat * spot * bright * twinkle * ramp(amount * 1.05, dice.x, dice.x + .02);
      }
    }
    return 10. * light;
  }`,
};
