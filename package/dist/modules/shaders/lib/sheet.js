export const SHEET = {
    /**
     * A thin sheet folded in depth and seen on edge: in x how much of it falls on the pixel, and in y from
     * which part of it, -1 to 1. Where it folds back there is more, and that is all its light.
     *
     * How much is exact and not sampled. The sheet is a chain of parabolas, and each one says with a square
     * root between which places it crosses the pixel. So a fold is as bright and sharp as a real one, at any
     * size and with no noise.
     *
     * `at` is the place along the sheet and across it, where at rest it goes from -1 to 1, and `scale` how
     * much each of them grows per unit of `pixel`. Four waves push it: how `tall`, how many radians `along`
     * and `across` it, and with which `phase`, which moves them. `blur` is the width of its sharpest edge,
     * in units of `at.y`. `fibers` are three phases of the threads that fold with it, and how much they show.
     */
    foldedSheet: `vec2 foldedSheet(vec2 at, vec2 scale, vec4 tall, vec4 along, vec4 across, vec4 phase, float blur, float pixel, vec4 fibers) {
    // Along the sheet the waves step by a fixed angle, so only the first one costs a sine.
    float ds = 2. / 27.;
    phase += along * at.x - across;
    vec4 rise = sin(phase), run = cos(phase), stepRise = sin(across * ds), stepRun = cos(across * ds);
    float s = -1., q0 = 0., q1 = 0., sum = 0., from = 0.;
    for (int j = 0; j < 28; j++) {
      float q2 = s + dot(tall, rise) - at.y;
      if (j > 1) {
        // From one middle to the next, with the node as handle: lo + 2 B t + A t².
        float lo = .5 * (q0 + q1), hi = .5 * (q1 + q2), A = lo - 2. * q1 + hi, B = q1 - lo;
        if (abs(A) < 1e-4) { B -= .5 * (1e-4 - A); A = 1e-4; }
        float lean = dot(tall * along, run) * scale.x;
        float w = length(vec2(scale.y, lean)) * max(1.2 * pixel, blur / scale.y);
        // Where both ways of the parabola enter the pixel and leave it. Four widths make a soft pixel:
        // a single one draws a second line next to a blurred fold.
        vec4 reach = w * vec4(.25, .5, .75, 1.), above = B * B - A * (lo + reach), under = sqrt(max(above + 2. * A * reach, 0.));
        above = sqrt(max(above, 0.));
        vec4 t0 = clamp((above - B) / A, 0., 1.), t1 = clamp((under - B) / A, 0., 1.);
        vec4 t2 = clamp((-above - B) / A, 0., 1.), t3 = clamp((-under - B) / A, 0., 1.);
        vec2 much = abs(vec2(t0.w - t1.w, t2.w - t3.w)) * ds;
        vec2 where = s + (.5 * vec2(t0.w + t1.w, t2.w + t3.w) - 1.5) * ds;
        vec2 part = vec2(dot(abs(t0 - t1), vec4(1)), dot(abs(t2 - t3), vec4(1))) * .2 * ds / w;
        part *= (1. - where * where) * (1. - where * where);
        // They fade when the pixel holds more than one.
        float fine = 19.;
        for (int k = 0; k < 3; k++) {
          part *= 1. + fibers.w * cos(where * fine + fibers[k]) * exp(-.02 * much * much * fine * fine);
          fine *= 2.4622888;
        }
        sum += part.x + part.y;
        from += dot(part, where);
      }
      q0 = q1; q1 = q2; s += ds;
      vec4 last = rise;
      rise = rise * stepRun + run * stepRise;
      run = run * stepRun - last * stepRise;
    }
    return vec2(sum, from / max(sum, 1e-4));
  }`,
};
