import { choice, cycles, defineBackground, main, number, palette, percent } from "../../engine/contract.js";
/**
 * Waves `size` apart that climb towards `way`: in x the place in the wave, 0 to 1, in yz how fast it changes, and in w 0
 * where a crest ends and 1 a little away. `bend` is how far the crests are carried away, and its slope. `walk` is how many
 * waves go by in a loop, and the part of it that has passed.
 *
 * Here and there a crest is one too many, or one is missing: around each end the place in the wave gives a whole turn, so
 * all the others make room for it with no cut. Those ends go with the waves. In a loop each pair is born together, moves
 * apart and meets again, and then it can start over behind without a jump.
 *
 * That a pattern of waves is its phase, and that crests end where the phase turns around a point: Tricard et al.,
 * "Procedural Phasor Noise", ACM Transactions on Graphics 38 (4), 2019. Here the points are placed, not found.
 */
const TRAIN = `
  const float $TAU = 6.2831853, $CREST = .7, $TILT = 1.13, $LENS = 1.41;

  vec4 $train(vec2 at, vec2 way, float size, vec3 bend, vec2 walk, uint seed) {
    const vec2 WIDE = vec2(30., 5.);
    const float LONG = .35;
    mat2 spin = mat2(way.y, way.x, -way.x, way.y);
    vec2 q = (spin * at + vec2(0., bend.x)) / size, base = floor(q / WIDE), slope = vec2(0., 1.);
    float part = q.y - walk.x * walk.y, near = 1., calm = 1.;
    for (int i = 0; i < 15; i++) {
      vec2 cell = base + vec2(i % 3 - 1, i / 3 - 2);
      uint bits = hashCell(cell, seed);
      vec3 dice = random3(bits);
      if (dice.z >= $forks) continue;
      vec2 more = random2(hash(uvec2(bits, 5)));
      float life = walk.y * min(walk.x, 1.) + more.y, side = (bits & 1u) == 0u ? 1. : -1.;
      life -= floor(life);
      float open = walk.x > 0. ? sin(3.1415927 * life) : 1.;
      float reach = 8. + 5. * more.x;
      if (walk.x > 0.) reach *= max(open - .16, 0.) / .84;
      vec2 to = (cell + .5 + vec2(.5, .8) * (dice.xy - .5)) * WIDE;
      // A crest splits in two at one of the ends, and at the other one just stops.
      to.y = floor(to.y + walk.x * (more.y - .5)) + $CREST + walk.x * (life - more.y);
      to -= q;
      vec2 a = vec2(LONG * (to.x - reach), to.y), b = vec2(LONG * (to.x + reach), to.y + .5 * min(reach, 1.));
      float fade = side * ramp(length(vec2(LONG * max(abs(to.x) - reach, 0.), max(abs(to.y + .25) - .3, 0.))), 3.2, 0.);
      float aa = dot(a, a) + 1e-4, bb = dot(b, b) + 1e-4;
      part += fade * atan(a.x * b.y - a.y * b.x, dot(a, b)) / $TAU;
      slope += fade * (vec2(LONG * b.y, -b.x) / bb - vec2(LONG * a.y, -a.x) / aa) / $TAU;
      near = min(near, max(min(aa, bb), 1. - reach));
      // Smooth the sand before the two ends part, then let the new crest rise.
      calm *= 1. - ramp(open, 0., .16) * ramp(open, .58, .24) * ramp(min(aa, bb), 3., .12);
    }
    slope *= min(1., 2. / max(length(slope), 1e-4));
    return vec4(part - floor(part), (slope * spin + slope.y * bend.yz) / size, calm * sqrt(near / (near + .06)));
  }

  /** Slow noise that carries the crests, \`much\` far. */
  vec3 $carry(vec2 q, float often, float much, uint seed) { return noiseSlope(q * often, seed, 0.) * vec3(1., often, often) * much; }

  /** Height of a ripple and its slope: a long back and a short fall, with a sharp crest. */
  vec2 $ripple(float part) {
    part -= floor(part);
    float at = part < $CREST ? part / $CREST : (1. - part) / (1. - $CREST);
    return vec2(at * at * (1.9 - .9 * at), at * (3.8 - 2.7 * at) / (part < $CREST ? $CREST : $CREST - 1.));
  }

  /** From \`uv\` to heights of the picture, 0 in the middle. A narrow one shows what is around \`focus\`. */
  vec2 $spot(vec2 uv, float focus) {
    vec2 frame = uFrame / uFrame.y;
    return (uv - .5) * frame + vec2(focus * ramp(frame.x, 1.6, .5), 0.);
  }`;
const SUN = `
  vec2 $walk() { return vec2($travel, uPhase); }

  /** The way to the sun, which goes a little around and up and comes back. */
  vec3 $sunAt() {
    float turn = $TAU * uPhase, from = $from + .16 * sin(turn), up = $sun * (1. + .1 * cos(turn));
    return vec3(cos(up) * vec2(cos(from), sin(from)), sin(up));
  }

  /** The unevenness of the grains, which shows where the sun skims over them. */
  vec2 $grains(vec2 uv) {
    vec2 g = uv * uFrame / uPx;
    return $grain * (noise2(g * .7, $seed(3), 0.) + .6 * noise2(g * .23, $seed(4), 0.));
  }`;
const LIGHT = `${SUN}
  /**
   * What sand that climbs by \`land\`, with ripples \`high\`, gets from the sun, from the sky and from the sand in front, and
   * its height. \`rough\` leans it without a shadow, and \`wide\` is how much of a wave the pixel covers.
   */
  vec4 $light(vec4 wave, float high, vec2 land, vec2 rough, float wide) {
    const float STEPS = 9.;
    wide = clamp(wide, .02, 1.) / STEPS;
    high *= wave.w;
    vec3 sun = $sunAt();
    float level = length(sun.xy);
    vec2 to = sun.xy / level;
    float pass = dot(wave.yz, to), rise = sun.z / level - dot(land, to), steep = min(5. * high * length(wave.yz), 1.);
    vec4 sum = vec4(0.);
    for (float i = .5; i < STEPS; i++) {
      float part = wave.x + (i - .5 * STEPS) * wide;
      vec2 here = $ripple(part);
      // The mean slope of this share of the pixel, so that a crest never jumps from one to the next.
      here.y = ($ripple(part + .5 * wide).x - $ripple(part - .5 * wide).x) / wide;
      vec2 slope = land + rough + high * here.y * wave.yz;
      // How far the crest is that could hide the sun, and how high the sun passes over it.
      float gap = pass > 0. ? $CREST - part : part - $CREST;
      gap = (gap - floor(gap)) / max(abs(pass), .05);
      float over = gap * rise - high * (1. - here.x), soft = .05 * gap + .02 * high + wide * (abs(rise) / max(abs(pass), .05) + high * abs(here.y));
      float seen = clamp(.5 + over / soft, 0., 1.) * ramp(rise, 0., .03);
      vec3 n = normalize(vec3(-slope, 1.));
      sum += vec4(max(dot(n, sun), 0.) * seen, (.6 + .4 * n.z) * (1. - .5 * steep * (1. - here.x)), clamp(dot(slope, to), 0., 1.), here.x);
    }
    // As a camera does, more sun is less exposure.
    return sum / STEPS * vec4(.42 / (.6 * sun.z + .25), 1., 1., 1.);
  }`;
/** Ground that climbs by `$land(q)`, seen by an eye that leans by `tilt` with a lens `lens` long. No part is higher than `high`. */
const GROUNDS = {
    dune: {
        view: "$spot(uv, .24), .8, 2.4",
        high: 0.4,
        land: `
  /** The great crest, and the one that leaves it to the right. */
  float $crestAt(float y) { return .2 + .2 * sin(1.7 * y + .4) + .04 * sin(4.3 * y + 1.); }
  float $land(vec2 q) {
    float s = (q.x - $crestAt(q.y)) * .93;
    if (s > 0.) return .34 - (.37 + .06 * sin(2.6 * q.y + 2.)) * s + .3 * s * s;
    float face = .34 + s * (.62 + .3 * s), low = .02 * sin(3. * q.x + 1.3 * q.y), h = max(.12 - abs(face - low), 0.);
    return max(face, low) + h * h * 2.;
  }`,
    },
    drift: {
        view: "$spot(uv, .2), .95, 2.2",
        high: 0.16,
        land: `
  /** How far a place is behind the lip that the wind cut. */
  float $lip(vec2 q) { return q.y - .02 - .2 * q.x - .1 * sin(2.6 * q.x + .6) - .018 * sin(9. * q.x + 2.); }
  float $land(vec2 q) {
    float s = $lip(q), high = .13 * ramp(q.x, -.75, .35) * ramp(q.x, 1.5, .5), soft = .03 * noise2(q * 1.6 + 3., $seed(6), 0.).x * ramp(abs(s), 0., .3);
    if (s > 0.) return high * (1. - .35 * s) + soft;
    // Under it, the layers of other storms.
    float fall = high * exp(s * 13.), layer = 95. * fall;
    return fall + soft + .5 * (ramp(layer - floor(layer), .0, .5) - layer + floor(layer)) / 95. * ramp(fall, .0, .03) * (1. - ramp(high, .065, .11) * ramp(-s, .012, 0.));
  }`,
    },
};
const RAY = `
  vec2 $at(vec4 g, float tilt, float lens, float h) { return g.xy * (lens * cos(tilt) - h) - vec2(0., lens * sin(tilt)); }`;
/** Goes down each look until it meets the ground: its height. */
const march = ({ view, high, land }) => `${land}${RAY}
  float $meet(vec2 p, float tilt, float lens) {
    vec4 g = ground(p, tilt, lens);
    float step = ${(high + 0.06) / 96}, h = ${high}, over = 1.;
    for (int i = 0; i < 96; i++) {
      float gap = h - $land($at(g, tilt, lens, h));
      if (gap < 0.) return h + step * gap / (gap - over);
      over = gap;
      h -= step;
    }
    return h;
  }
  vec4 $main(vec2 uv) { return vec4($meet(${view}), 0., 0., 1.); }`;
/** The place that is seen, its slope, how much of it a pixel covers, and whether the ground around lets the sun get there. */
const STAND = `${RAY}
  vec2 $q, $slope, $print;
  float $h, $lit;
  void $stand(float h, vec2 p, float tilt, float lens) {
    vec4 g = ground(p, tilt, lens);
    float last = 0.;
    for (float i = 0.; i < 4.; i++) {
      // Back and forth by a hair, to know where the look goes in.
      float gap = h - $land($at(g, tilt, lens, h));
      if (mod(i, 2.) == 0.) { last = gap; h += 5e-4; }
      else h -= clamp(5e-4 * gap / max(gap - last, 1e-5), -.004, .004);
    }
    $h = h;
    $q = $at(g, tilt, lens, h);
    $print = g.zw / uFrame.y * (lens * cos(tilt) - h);
    // An edge is as wide as a pixel, or it would have teeth.
    float wide = max(length($print) * .5, .001);
    $slope = vec2(0.);
    for (int i = 0; i < 4; i++) {
      vec2 way = (i < 2 ? vec2(1., 0.) : vec2(0., 1.)) * (i % 2 == 0 ? 1. : -1.);
      $slope += way * $land($q + way * wide) / (2. * wide);
    }
    vec3 sun = $sunAt();
    float level = length(sun.xy);
    $lit = 1.;
    for (float far = .012; far < .9; far *= 1.22) $lit = min($lit, .5 + ($h + far * sun.z / level - $land($q + far * sun.xy / level)) / (.07 * far + wide));
    $lit = clamp($lit, 0., 1.);
  }`;
const PLACES = {
    dune: `${LIGHT}${GROUNDS.dune.land}${STAND}
  vec4 $background(vec2 uv) {
    $stand(texture($map, uv).x, ${GROUNDS.dune.view});
    vec2 q = $q;
    float side = q.x - $crestAt(q.y), close = .06 * exp(-max(side, 0.) / .15);
    vec3 carry = $carry(q, 1.1, .3, $seed(1)) + $carry(q, .3 / $size, .16 * $size, $seed(5)) + vec3($h, $slope) * .5 + close * vec3(1., -6.2, 0.);
    vec4 wave = $train(q, vec2(-.8, .6), $size, carry, $walk(), $seed(2));
    float high = .2 * $relief * $size * (ramp(side, .0, .3) + .35 * ramp(side, -.62, -.95)) * (1. + 1.2 * noise2(q * 3.1, $seed(7), 0.).x);
    // Tongues of sand that slid down the steep face.
    float slid = noise2(vec2(q.y * 8. + 3. * side, side * 2.), $seed(6), 0.).x * ramp(side, 0., -.05) * ramp(side, -.75, -.4);
    float tip = ramp(wave.w, .9, .0);
    vec4 light = $light(wave, high * (1. + .45 * tip), $slope, .12 * (1. - tip) * $grains(uv) + vec2(.12, .3) * slid, length(wave.yz * $print));
    // As film does: more sun gives less and less.
    float sun = 1. - exp(-2.2 * light.x * $lit);
    vec3 shade = $colors(0.) * light.y * (1. + .5 * ramp(side, .5, .0) * step(0., side));
    return vec4(shade * (1. - .8 * sun) + mix($colors(.5), $colors(1.), sun * sun) * (sun + light.z * .3 * $colors(.5)), 1.);
  }`,
    tide: `${SUN}
  /** The evening above: blue, then salmon, and gold low where the sun went down. */
  vec3 $sky(vec3 way, float soft) {
    float up = max(way.z, 0.), near = .5 + .4999 * dot(way.xy / max(length(way.xy), 1e-3), vec2(cos($from), sin($from)));
    float tall = .12 + 1.3 * $sun;
    vec3 light = mix($colors(.4), $colors(.7), exp(-up * up / tall / tall) * (.3 + .7 * near * near));
    light = mix(light, 1.5 * $colors(1.), exp(-up / (.4 * tall)) * pow(near, 10.));
    // Long banks of cloud, lit from below.
    float bank = fbm2(way.xy / (up + .2) * vec2(.45, 1.3), 4, .5, $seed(6), $TAU * uPhase, soft).x;
    return mix(light, $colors(.7) * (.5 + near * near), .6 * ramp(bank, .0, .4) * exp(-up * 1.5));
  }
  vec4 $background(vec2 uv) {
    const float STEPS = 10.;
    vec2 p = $spot(uv, -.35), stain = texture($map, uv).xy;
    vec4 g = ground(p, $TILT, $LENS) * .42;
    g.zw /= uFrame.y;
    vec2 q = g.xy;
    vec3 look = normalize(vec3(p.x, p.y * cos($TILT) + $LENS * sin($TILT), p.y * sin($TILT) - $LENS * cos($TILT)));
    vec2 slow = noise2(q * vec2(1.5, 1.1), $seed(1), 0.);
    vec4 wave = $train(q, vec2(.2, .98), $size, $carry(q, 1.4, .3, $seed(5)), $walk(), $seed(2));
    float high = .2 * $relief * $size, wide = length(wave.yz * g.zw), down = length(look.xy) / -look.z;
    // Ripples of two or three pixels would beat with them: they blend a little before.
    wide = min(wide + wide * ramp(wide, .12, .4), 1.) / STEPS;
    // Where the water stands, in heights of a ripple. It breathes. Far away it covers everything.
    float pool = ramp(p.x + .35 * p.y + .5 * slow.y, .1, -.5);
    float level = .4 + .9 * slow.x + pool + 1.3 * ramp(q.y, 1.1, 2.6) + .07 * sin($TAU * uPhase) + .12 * stain.y;
    float pass = dot(wave.yz, normalize(look.xy)) * high * down;
    // A breath of air on the water.
    vec2 air = .012 * noiseSlope(q * vec2(5., 11.), $seed(7), $TAU * 5. * uPhase).yz * vec2(.4, 1.) * detailFade(g.w * 8.);
    vec3 back = reflect(look, normalize(vec3(-air, 1.)));
    vec3 pond = $sky(back, 2. * g.w) * (.17 + .88 * pow(1. - max(back.z, 0.), 3.)), sum = vec3(0.);
    float wet = clamp(.45 + 2.6 * slow.y + 1.8 * stain.x, 0., 1.2);
    vec2 grit = .4 * $relief * $grains(uv);
    vec3 above = .5 * ($sky(vec3(0., .5, .8), 1.) + $colors(.4));
    for (float i = .5; i < STEPS; i++) {
      float part = wave.x + (i - .5 * STEPS) * wide, z = 1., over = 0.;
      for (int j = 0; j < 12; j++) {
        float gap = z - max($ripple(part - pass * z).x * wave.w, level);
        if (gap < 0.) { z += gap / (gap - over) / 12.; break; }
        over = gap;
        z -= 1. / 12.;
      }
      vec2 here = $ripple(part - pass * z);
      here.x *= wave.w;
      vec3 n = normalize(vec3(grit - high * here.y * wave.w * wave.yz, 1.)), off = reflect(look, n);
      // Wet sand is a dull mirror, which only wakes up where it turns away from the eye and towards the glow.
      float shy = 1. - max(dot(-look, n), 0.), damp = ramp(here.x - level, .5, .0);
      float to = ramp(n.y, -.03, .12), edge = .03 + wide * abs(here.y);
      vec3 sand = $colors(0.) * above * (.5 + .5 * n.z) * (.45 + .55 * here.x) * max(1.3 + 2.4 * stain.x, .3) * (1. - .4 * damp) * (1. - .85 * to);
      vec3 gleam = mix($colors(.7), $sky(vec3(off.xy, abs(off.z)), 1.), min(wet, 1.) * .8) * to * (.1 + shy * shy * wet * 1.6);
      sum += mix(sand + gleam, pond + sand * .3 + gleam * .1, ramp(level - here.x, -edge, edge));
    }
    return vec4(sum / STEPS, 1.);
  }`,
    macro: `${LIGHT}
  /** How far out of focus it is there: only a narrow strip is sharp. */
  float $blur(vec2 q) {
    float off = max(abs(q.y + .12 * q.x + .03) - .05, 0.);
    return .11 * off * (1. + 2. * off);
  }
  // From above, what goes ahead looks shorter. In these lengths a round grain is round.
  const vec2 $LEAN = vec2(1., .54);
  vec2 $flat(vec2 p) { return (ground(p, 1., 1.8).xy * .9725 - vec2(0., 1.5146)) * $LEAN; }
  vec4 $background(vec2 uv) {
    vec2 p = $spot(uv, .1), q = $flat(p);
    vec4 g = ground(p, 1., 1.8) * .9725;
    float pixel = g.z / uFrame.y, blur = $blur(q);
    // The highest grain here, of three sizes: the way it looks, its height, and its middle.
    vec4 grain = vec4(0., 0., 1., 0.);
    vec2 middle = q;
    uint who = 0u;
    for (int i = 0; i < 27; i++) {
      float size = .034 * pow(.55, float(i / 9));
      vec2 cell = floor(q / size) + vec2(i % 3, i / 3 % 3) - 1.;
      uint bits = hashCell(cell, $seed(20 + i / 9));
      vec3 dice = random3(bits);
      vec2 to = q / size - cell - .5 - .7 * (dice.xy - .5);
      // None is quite round: longer to one side, and with corners.
      float spin = $TAU * dice.x, wide = .4 + .28 * dice.z * dice.z, side = atan(to.y, to.x);
      vec2 turned = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * to * vec2(1., 1.15 + .5 * dice.y);
      to *= length(turned) / max(length(to), 1e-4) * (1. + .07 * sin(3. * side + 9. * dice.y) + .05 * sin(5. * side + 9. * dice.z));
      float up = wide * wide - dot(to, to);
      if (i < 9 && random1(hash(uvec2(bits, 3))) > .45) continue;
      if (up < 0. || (sqrt(up) + .1) * size < grain.w) continue;
      grain = vec4(to / wide, sqrt(up) / wide, (sqrt(up) + .1) * size);
      middle = q - to * size;
      who = bits;
    }
    float clear = detailFade((pixel + blur) * 45.);
    vec2 at = mix(q, middle, clear) / $LEAN;
    vec3 slow = noiseSlope(at * 1.1, $seed(1), 0.);
    vec4 wave = $train(at, vec2(.2, .98), $size, $carry(at, 1., .3, $seed(5)), $walk(), $seed(2));
    // A whole grain has the sun or does not: that is how a crest is made of them.
    vec4 light = $light(wave, .2 * $relief * $size, .25 * slow.yz, vec2(0.), max(length(wave.yz * (g.zw / uFrame.y + blur)), .1));
    vec3 dice = random3(who), sun = normalize(vec3($sunAt().xy, .35));
    vec2 skin = noise2(q * 420. + random2(who) * 9., $seed(28), 0.) * detailFade(420. * pixel);
    float rim = pow(max(dot(normalize(grain.xyz + vec3(.7 * skin, 0.)), sun), 0.), 1.6), dark = .12 + .5 * dice.x * dice.x + .7 * step(.94, dice.y);
    // Some have a flat side that mirrors the moon.
    vec3 facet = normalize(vec3(dice.yz - .5, .55));
    float glint = pow(max(dot(facet, normalize(sun + vec3(0., 0., 1.))), 0.), 90.) * ramp(length(grain.xy), .9, .3);
    // The moon only gets to a part of it.
    float lit = (1. - exp(-5.6 * light.x)) * exp(-18. * blur - 1.5 * max(q.x - .35, 0.));
    float body = mix(.05 * (1. + 1.3 * noise2(p * 34., $seed(29), 0.).x * detailFade(30. * blur) + .7 * noise2(p * 13., $seed(29), 0.).y), rim * dark, clear * min(2. * $grain, 1.));
    vec3 color = $colors(0.) * .16 * light.y * exp(-12. * blur) * mix(.6, grain.z * (.4 + dice.x), clear) + mix($colors(.5), $colors(1.), body) * body * lit * 2.1 + $colors(1.) * glint * lit * 3. * clear * $grain;
    // Out of focus, those mirrors open into discs.
    for (int i = 0; i < 18; i++) {
      float size = i < 9 ? .1 : .034;
      vec2 cell = floor(p / size) + vec2(i % 3, i / 3 % 3) - 1.;
      uint bits = hashCell(cell, $seed(24 + i / 9));
      vec3 dice = random3(bits);
      vec2 at = (cell + dice.xy) * size;
      float open = $blur($flat(at)), wide = max(open * (.8 + .4 * dice.z), .0015), luck = random1(hash(uvec2(bits, 9)));
      if (wide > size || luck < .72) continue;
      color += mix($colors(.5), $colors(1.), dice.z) * $grain * bokeh(length(p - at) / wide, clamp(.12 + .5 * pixel / wide, 0., 1.), .12) * lit * min(.00025 * pow(luck - .7, 1.5) / (wide * wide), 1.) * 4. * ramp(open, .001, .006);
    }
    return vec4(color, 1.);
  }`,
    drift: `${LIGHT}${GROUNDS.drift.land}${STAND}
  vec4 $snow(vec2 uv) {
    $stand(texture($map, uv).x, ${GROUNDS.drift.view});
    vec2 q = $q;
    vec4 wave = $train(q, vec2(-.3, .954), $size, $carry(q, 1.3, .3, $seed(7)), $walk(), $seed(2));
    float s = $lip(q), high = .09 * $relief * $size * (ramp(s, -.1, -.35) + .4 * ramp(s, .15, .5));
    vec4 light = $light(wave, high, $slope, .07 * $grains(uv), max(length(wave.yz * $print), .12));
    float sun = 1. - exp(-3. * light.x * $lit), deep = exp(-max(-s, 0.) * 9.) * edge(-s, length($print));
    vec3 shade = mix($colors(0.), $colors(.5), clamp(.75 - .7 * deep + 1.1 * dot($slope, vec2(-.3, -.6)) * (1. - deep) + .6 * (light.y - .8), 0., 1.));
    return vec4(shade * (1. - .55 * sun) + $colors(1.) * sun, 1.);
  }
  vec4 $background(vec2 uv) {
    // At the lip a single pixel can see both the sunlit top and the blue face.
    vec4 color = vec4(0.);
    int count = 1;
    for (int i = 0; i < count; i++) {
      float offset = float((i + 1) / 2) * (i % 2 == 0 ? .24 : -.24);
      color += $snow(uv + vec2(0., offset / uSize.y));
      if (i == 0 && abs($lip($q)) < 2. * length($print)) count = 5;
    }
    return color / float(count);
  }`,
};
const LANDS = {
    dune: march(GROUNDS.dune),
    drift: march(GROUNDS.drift),
    // Stains and grit on the wet sand.
    tide: `
  vec4 $main(vec2 uv) {
    vec4 g = ground($spot(uv, -.35), $TILT, $LENS) * .42;
    return vec4(fbm2(g.xy * vec2(6., 9.), 8, .66, $seed(9), 0., 9. * g.w / uFrame.y), 0., 1.);
  }`,
    macro: "vec4 $main(vec2 uv) { return vec4(0.); }",
};
export default defineBackground({
    label: "Flow Stripes",
    about: "Sand that the wind has combed into long ripples, with a low sun that draws every crest.",
    family: "Line",
    version: 2,
    loop: 40,
    still: 0,
    controls: {
        place: main(choice("Place", { dune: "Dune", tide: "Low tide", macro: "Up close", drift: "Snow" }, "dune")),
        size: main(number("Ripple size", { min: 2, max: 60, default: 3.2, unit: "%", step: 0.1 })),
        forks: percent("Forks", 45),
        relief: percent("Relief", 50, 100, 10),
        sun: main(number("Sun height", { min: 3, max: 60, default: 16, unit: "°", step: 1 })),
        from: number("Sun from", { min: 0, max: 360, default: 170, unit: "°", step: 1 }),
        grain: percent("Grain", 50),
        travel: cycles("Travel", 1, 6),
        colors: palette("Shade, sand, light", [[0, "#77707c"], [0.5, "#d6a57c"], [1, "#fff1de"]]),
    },
    variants: {
        dune: { label: "Dune Light", tone: "light", values: {} },
        tide: {
            label: "Low Tide",
            tone: "dark",
            values: { place: "tide", size: 7, sun: 16, from: 74, travel: 0, colors: [[0, "#6a5a5c"], [0.4, "#4a78b0"], [0.7, "#ff9d72"], [1, "#fff0c8"]] },
        },
        macro: {
            label: "Black Sand",
            tone: "dark",
            values: { place: "macro", size: 40, sun: 8, from: 80, travel: 0, colors: [[0, "#16243c"], [0.5, "#6a7688"], [1, "#f2f6ff"]] },
        },
        drift: {
            label: "First Snow",
            tone: "light",
            values: { place: "drift", size: 5, sun: 11, from: 118, colors: [[0, "#6f93c6"], [0.5, "#b9cde8"], [1, "#ffd6bd"]] },
        },
    },
    passes: [
        {
            // The shape of the ground, which stands still.
            name: "land",
            once: true,
            glsl: ({ place }) => TRAIN + LANDS[place],
        },
    ],
    reads: { map: "land" },
    glsl: ({ place }) => TRAIN + PLACES[place],
});
