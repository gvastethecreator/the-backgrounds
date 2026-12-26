/**
 * Waves on water: sines of many sizes that add up, each with its own way and speed. All that is said of
 * the surface is exact, so light can bend and shine on it. Longer ones run faster, as in deep water, and
 * each one gives whole turns per loop.
 */
export const WAVES = {
    /**
     * Wave `i` of a train of `count`: in xy its radians per unit of length, towards where it runs, and in z
     * its phase now, so its height is the sine of `dot(wave.xy, p) + wave.z`. `sizes` are the longest and
     * the shortest. They run towards the angle `way`, up to `spread` radians to each side. `pace` is the
     * turns per loop of one of length 1.
     */
    waveOf: `vec3 waveOf(int i, int count, vec2 sizes, float way, float spread, float pace, uint seed) {
    vec3 dice = random3(hashCell(vec2(i, 11), seed));
    float size = sizes.x * pow(sizes.y / sizes.x, (float(i) + dice.x) / float(count));
    // Golden steps share out the ways, and the dice only loosen them.
    float share = float(i) * .618034;
    float angle = way + spread * (1.7 * (share - floor(share)) - 1. + .3 * dice.y);
    return vec3(6.2831853 / size * vec2(cos(angle), sin(angle)), 6.2831853 * (dice.z - uPhase * max(round(pace / sqrt(size)), 1.)));
  }`,
    /**
     * The whole train at `p`: in x its height and in yz its slope, of 1 in root mean square. Waves finer than
     * the pixel do not sparkle: they go, and w says how much of the square of the slope went with them, 0 to
     * 1, for a wider and paler shine. `right` and `up` are how far `p` moves from a pixel to the next.
     */
    waves: `vec4 waves(vec2 p, int count, vec2 sizes, float way, float spread, float pace, uint seed, vec2 right, vec2 up) {
    vec4 sum = vec4(0.);
    float steep = sqrt(2. / float(count));
    for (int i = 0; i < count; i++) {
      vec3 wave = waveOf(i, count, sizes, way, spread, pace, seed);
      vec2 by = vec2(dot(wave.xy, right), dot(wave.xy, up));
      float at = dot(wave.xy, p) + wave.z, k = length(wave.xy), seen = exp(-.25 * dot(by, by));
      sum += vec4(sin(at) * seen / k, cos(at) * seen * wave.xy / k, .5 * steep * (1. - seen * seen)) * steep;
    }
    return sum;
  }`,
};
