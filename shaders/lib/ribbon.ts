/**
 * A ribbon in space seen from the front: a band of cloth or paper that folds, twists and passes over
 * itself. Every point knows the times that it passes there, so each one has its face, its back and its light,
 * with clean edges and no steps. `shadowOf` adds the shadow that it casts, on itself and on a wall.
 *
 * Each point asks which parts of the cloth pass in front of it. The ribbon goes anywhere, since it is a line that
 * carries a straight stick across.
 *
 * Whoever uses it writes `cloth`, the body of `void $cloth(float s, out vec3 middle, out vec3 across)`:
 * where the middle of the ribbon is at `s`, from -1 to 1, with z towards the eye, and the stick, from the
 * middle to the edge. `nodes` is how many places of it are looked at: a fold needs some ten.
 */
export const ribbon = (cloth: string, nodes = 48) => `
  void $cloth(float s, out vec3 middle, out vec3 across) {${cloth}}
  void $seen(float s, vec2 slant, out vec3 middle, out vec3 across) {
    $cloth(s, middle, across);
    middle.xy -= middle.z * slant;
    across.xy -= across.z * slant;
  }

  /** 0 on the line of a stick, and its sign says on which side. */
  float $aside(vec2 d, vec2 stick) { return d.x * stick.y - d.y * stick.x; }

  /**
   * A pass of the ribbon: how much of the pixel it covers, its place along and across, both -1 to 1, its
   * height, how far its edge is and its normal, which looks away from the eye when what is seen is the back.
   */
  struct $Pass { float cover; vec2 at; float z; float hem; vec3 normal; };

  /**
   * The four nearest passes in front of a place, from the nearest one. \`slant\` is how far whoever looks moves
   * aside for each step towards the eye: 0 for the picture, and that of the light for what the light sees.
   */
  void $passes(vec2 p, vec2 slant, out $Pass[4] found) {
    for (int k = 0; k < 4; k++) found[k] = $Pass(0., vec2(0.), -1e3, 0., vec3(0., 0., 1.));
    const float ds = 2. / float(${nodes - 1});
    float q0 = 0., q1 = 0.;
    vec3 m, r;
    for (int j = 0; j < ${nodes}; j++) {
      float s = ds * float(j) - 1.;
      $seen(s, slant, m, r);
      float q2 = $aside(p - m.xy, r.xy);
      // From one middle to the next it goes as a parabola, lo + 2 B t + A t², so the folds come out round.
      float lo = .5 * (q0 + q1), A = lo - 2. * q1 + .5 * (q1 + q2), B = q1 - lo;
      if (abs(A) < 1e-6) A = 1e-6;
      float turns = B * B - A * lo;
      if (j > 1 && turns > 0.) {
        // Written so that no digits are lost when it is almost straight.
        float far = -(B + (B < 0. ? -1. : 1.) * sqrt(turns));
        vec2 t = vec2(far / A, lo / far);
        for (int k = 0; k < 2; k++) {
          if (t[k] < 0. || t[k] >= 1.) continue;
          float here = s + (t[k] - 1.5) * ds;
          vec3 m2, r2;
          $seen(here + .02 * ds, slant, m2, r2);
          $seen(here, slant, m, r);
          float size = length(r.xy), v = dot(p - m.xy, r.xy) / (size * size);
          vec3 way = m2 - m + v * (r2 - r);
          // To the edge of the ribbon, and to where it turns back.
          float hem = (1. - abs(v)) * max(abs($aside(r.xy, way.xy)) / max(length(way.xy), 1e-9), .2 * size);
          float cover = edge(hem, uTexel) * min(turns / (abs(A) * size * uTexel), 1.);
          if (cover <= 0.) continue;
          $Pass one = $Pass(cover, vec2(here, v), m.z + v * r.z, hem, normalize(cross(way, r)));
          for (int i = 0; i < 4; i++) {
            if (one.z <= found[i].z) continue;
            $Pass other = found[i];
            found[i] = one;
            one = other;
          }
        }
      }
      q0 = q1; q1 = q2;
    }
  }`;

/**
 * The passes that a piece needs for the shadow of its ribbon, to read `near` and `wide`. A small picture of
 * what the light sees keeps the mean height there and that of its square, blurred little and much. From
 * them comes how much light gets to any height (variance shadow maps, William Donnelly and Andrew Lauritzen,
 * 2006): it is soft, it melts away from what casts it, and it costs two reads.
 *
 * `slant` is GLSL. The wall is at height 0, and all of the ribbon has to be over it.
 */
export const shadowOf = (cloth: string, slant: string) => {
  const blur = (from: string, reads: number, reach: number) => `vec4 $main(vec2 uv) {
    vec4 sum = vec4(0.);
    for (int i = 0; i < ${reads}; i++) {
      float far = (float(i) + .5) / ${reads}., turn = 2.39996 * float(i);
      sum += vec4(texture($${from}, uv + ${reach} * sqrt(far) * vec2(cos(turn), sin(turn)) / uFrame).xy, 0., 1.) * exp(-2.5 * far);
    }
    return sum / sum.w;
  }`;
  const passes: { name: string; size: number; glsl: string; reads?: Record<string, string> }[] = [
    {
      name: "lit",
      size: 320,
      glsl: `${ribbon(cloth)}
      vec4 $main(vec2 uv) {
        $Pass[4] found;
        $passes(1.5 * centered(uv), ${slant}, found);
        float z = found[0].cover > .01 ? found[0].z : 0.;
        return vec4(z, z * z, 0., 1.);
      }`,
    },
    { name: "near", size: 240, reads: { lit: "lit" }, glsl: blur("lit", 24, 0.018) },
    { name: "wide", size: 120, reads: { near: "near" }, glsl: blur("near", 48, 0.11) },
  ];
  return {
    passes,
    glsl: `
    /** How much light gets to a place, 0 to 1. */
    float $lit(vec3 at) {
      vec2 uv = (at.xy - at.z * ${slant}) / (1.5 * uFrame) + .5;
      vec2 near = texture($near, uv).xy, wide = texture($wide, uv).xy;
      // The higher what casts it, the softer. With the wall at 0, this is its height and not a mean with the wall.
      vec2 seen = mix(near, wide, ramp(wide.y / max(wide.x, 1e-3) - at.z, .05, .5));
      float above = max(seen.x - at.z - .04, 0.), spread = max(seen.y - seen.x * seen.x, .001);
      return ramp(spread / (spread + above * above), .12, 1.);
    }`,
  };
};
