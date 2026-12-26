/**
 * Gradient noise, in [-1, 1] and mostly within ±0.5. Every random slope turns with `turn`, half of them
 * each way: whole turns per loop close the loop, and nothing slides.
 */
export const NOISE = {
    noiseCorner: `vec4 noiseCorner(vec2 cell, uint seed, float turn) {
    uint bits = hashCell(cell, seed);
    vec2 spin = vec2(cos(turn), (bits & 1u) == 0u ? sin(turn) : -sin(turn));
    vec4 lean = vec4(random2(bits), random2(hash(uvec2(bits, 7)))) * 2. - 1.;
    return vec4(
      lean.xy * spin.x + vec2(lean.y, -lean.x) * spin.y,
      lean.zw * spin.x + vec2(lean.w, -lean.z) * spin.y);
  }`,
    /** Two noises for the price of one. */
    noise2: `vec2 noise2(vec2 p, uint seed, float turn) {
    vec2 cell = floor(p), f = p - cell;
    vec2 u = f * f * f * (f * (f * 6. - 15.) + 10.);
    vec4 a = noiseCorner(cell, seed, turn), b = noiseCorner(cell + vec2(1, 0), seed, turn);
    vec4 c = noiseCorner(cell + vec2(0, 1), seed, turn), d = noiseCorner(cell + 1., seed, turn);
    vec2 g = f - vec2(1, 0), h = f - vec2(0, 1), i = f - 1.;
    return mix(
      mix(vec2(dot(a.xy, f), dot(a.zw, f)), vec2(dot(b.xy, g), dot(b.zw, g)), u.x),
      mix(vec2(dot(c.xy, h), dot(c.zw, h)), vec2(dot(d.xy, i), dot(d.zw, i)), u.x), u.y);
  }`,
    /** One noise in x, and its exact slope in y and z. */
    noiseSlope: `vec3 noiseSlope(vec2 p, uint seed, float turn) {
    vec2 cell = floor(p), f = p - cell;
    vec2 u = f * f * f * (f * (f * 6. - 15.) + 10.), du = 30. * f * f * (f * (f - 2.) + 1.);
    vec2 a = noiseCorner(cell, seed, turn).xy, b = noiseCorner(cell + vec2(1, 0), seed, turn).xy;
    vec2 c = noiseCorner(cell + vec2(0, 1), seed, turn).xy, d = noiseCorner(cell + 1., seed, turn).xy;
    float va = dot(a, f), vb = dot(b, f - vec2(1, 0)), vc = dot(c, f - vec2(0, 1)), vd = dot(d, f - 1.);
    float cross = va - vb - vc + vd;
    return vec3(
      va + u.x * (vb - va) + u.y * (vc - va) + u.x * u.y * cross,
      a + u.x * (b - a) + u.y * (c - a) + u.x * u.y * (a - b - c + d)
        + du * (u.yx * cross + vec2(vb, vc) - va));
  }`,
    /**
     * Two fractal noises. More octaves add detail, not contrast. Those finer than a pixel fade out:
     * `footprint` is the size of a pixel in units of `p`.
     */
    fbm2: `vec2 fbm2(vec2 p, int octaves, float gain, uint seed, float turn, float footprint) {
    vec2 sum = vec2(0.);
    float total = 0., weight = 1., size = 1.;
    for (int i = 0; i < octaves; i++) {
      float seen = detailFade(footprint * size);
      total += weight;
      if (seen > 0.) sum += noise2(p * size, seed + uint(i) * 7919u, turn) * weight * seen;
      weight *= gain;
      size *= 2.;
    }
    return sum / total;
  }`,
    /**
     * Moves `p` as whirls stir a liquid: colors stretch into threads and fold over, and never bunch up.
     * Two whirls of each size and then half as large. `amount` 0 to 2; around 1 the threads curl.
     */
    stir: `vec2 stir(vec2 p, float amount, int steps, uint seed, float turn, float footprint) {
    for (int i = 0; i < steps; i++) {
      float size = exp2(float(i / 2));
      vec2 slope = noiseSlope(p * size, seed + uint(i) * 7919u, turn).yz;
      p += vec2(slope.y, -slope.x) * amount * detailFade(footprint * size) / size;
    }
    return p;
  }`,
};
