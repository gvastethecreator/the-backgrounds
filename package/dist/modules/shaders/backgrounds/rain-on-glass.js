import { choice, count, defineBackground, main, palette, percent } from "../../engine/contract.js";
/**
 * A wet window. The street behind it is drawn twice, small: out of focus for the glass and sharp for
 * the drops, each of which is a lens with the whole street in it, upside down.
 *
 * Drops join, the ones that run leave a clean path, and each place knows when one passed by.
 */
/** Lights as discs, all as wide as the blur: `p` in short sides, 0 in the middle. */
const DISC = `
vec3 $disc(vec2 d, float radius, float soft, float tone, float power) {
  float q = length(d) / radius;
  if (q > 1. + soft) return vec3(0.);
  return $colors(tone) * power * sqrt(.04 / max(radius, .04)) * ramp(q, 1. + soft, 1. - soft) * mix(.7, 1.05, ramp(q, .2, .95));
}`;
/** A wet avenue that goes away to the right, with lamps, traffic and lit windows. */
const CITY = `${DISC}
vec3 $view(vec2 p, float blur, float soft) {
  vec2 far = vec2(.17 * uFrame.x, -.06);
  float up = p.y - far.y;
  vec3 light = $colors(.3 * ramp(up, .75, 0.) * ramp(up, -.7, 0.) * ramp(abs(p.x - far.x), 1.5, 0.));
  // Buildings against the glow of the sky.
  float wall = 0.;
  for (int i = -2; i < 3; i++) {
    float column = floor(p.x * 7.) + float(i);
    float tall = .06 + .42 * random1(hashCell(vec2(column, 0), $seed(1))) * ramp(abs(column / 7. - far.x), 0., .8);
    wall += ramp(abs(p.x - (column + .5) / 7.), .071 + blur, .071 - blur) * ramp(up - tall, blur, -blur);
  }
  light *= 1. - .7 * wall * ramp(up, -.02 - blur, .02 + blur);
  for (int i = 0; i < 48; i++) {
    uint bits = hashCell(vec2(i, 1), $seed(1));
    vec3 dice = random3(bits);
    float side = (i & 1) == 0 ? -1. : 1., near = 1., tone, power;
    vec2 at;
    if (i < 14) {
      near = 1. / (1. + .8 * float(i / 2));
      at = vec2(side < 0. ? -1.1 : .72, .42) * near;
      tone = .78 + .1 * dice.x;
      power = .75;
    } else if (i < 26) {
      // Pairs of lights that come, white, or go, red.
      vec3 pair = random3(hashCell(vec2(i / 2, 2), $seed(1)));
      bool comes = (i & 2) == 0;
      float way = fract(uPhase + pair.x);
      power = ramp(way, 0., .15) * ramp(way, 1., .85) * (comes ? .6 : .8);
      way = comes ? way : 1. - way;
      near = .1 + 1.1 * way * way;
      at = vec2((comes ? -.36 : .3) + .07 * side, -.3) * near;
      tone = comes ? 1. : .55;
    } else {
      at = vec2(2.8 * dice.x - 1.5 - far.x, .03 + .4 * dice.y * dice.y);
      tone = .6 + .4 * dice.z;
      near = .3;
      power = .3;
    }
    vec2 d = p - far - at;
    float radius = blur * (.7 + .4 * near) + .004;
    light += $disc(d, radius, soft, tone, power);
    // On the wet ground, longer and weaker.
    if (i < 26) light += $disc(vec2(d.x, (up + abs(at.y) * 1.15 + .02) * .4), radius, .8, tone, .16 * power);
  }
  return light;
}`;
/** Trees under a pale sky, with light between the leaves. */
const GARDEN = `${DISC}
vec3 $view(vec2 p, float blur, float soft) {
  float turn = 6.2831853 * uPhase;
  float tone = .86 + .14 * ramp(p.y, -.2, .5);
  for (int i = 0; i < 3; i++) {
    float far = float(i), size = 2. + far;
    vec2 n = fbm2(vec2(p.x * size, 7. * far), 3, .55, $seed(3 + i), turn, 0.);
    vec2 leaves = fbm2(p * (4. + 2. * far), 3, .6, $seed(6 + i), turn, 0.);
    float top = .12 - .16 * far + .4 * n.x + .5 * ramp(p.x, -.1, 1.) * (1. - .2 * far) + .12 * leaves.y;
    tone = mix(tone, .62 - .24 * far + .3 * leaves.x, ramp(p.y - top, .02 + blur, -.02 - blur));
  }
  vec3 light = $colors(mix(tone, .6, .8 * ramp(p.y, -.26, -.5)));
  for (int i = 0; i < 26; i++) {
    vec3 dice = random3(hashCell(vec2(i, 1), $seed(1)));
    vec2 at = vec2(2.1 * dice.x - .8, .75 * dice.y - .35 + .25 * dice.x);
    light += $disc(p - at, blur * (.5 + .5 * dice.z) + .004, soft, .9, .22 * dice.z);
  }
  return light;
}`;
/** The drops that run. Lengths in short sides. */
const RUNS = `
/** Where stop \`j\` of \`stops\` falls, 0 to 1. */
float $stop(float j, float stops, int run) {
  return (j + .7 * random1(hashCell(vec2(mod(j, stops), run), $seed(11)))) / stops;
}
/**
 * How far to the side of the drop and above it the point is, the part of a loop since it passed here, and its radius.
 * It rests at each stop and slips to the next, so the way back from a place to its moment is exact.
 */
vec4 $run(int i, vec2 p) {
  uint bits = hashCell(vec2(i, 0), $seed(10));
  vec3 dice = random3(bits), more = random3(hash(uvec2(bits, 1)));
  float radius = $size * (.55 + .3 * dice.y), margin = 4. * $size;
  float place = (float(i) + .5 + .6 * (dice.x - .5)) / $runs;
  float x = (mix(place, sqrt(place), .5) - .5) * uFrame.x
    + .012 * sin(p.y * 9. + 40. * more.x) + .005 * sin(p.y * 23. + 40. * more.y);
  float all = uFrame.y + 2. * margin, down = (.5 * uFrame.y + margin - p.y) / all;
  float stops = floor((4. + 3. * more.z) * sqrt(uFrame.y)), rest = .3 + .3 * dice.z;
  float now = fract(uPhase + .618 * float(i) + .3 * dice.x);

  float j = floor(now * stops), slip = clamp((now * stops - j - rest) / (1. - rest), 0., 1.);
  float head = mix($stop(j, stops, i), $stop(j + 1., stops, i), slip * slip * (3. - 2. * slip));

  float k = floor(down * stops);
  if (down < $stop(k, stops, i)) k -= 1.;
  float from = $stop(k, stops, i), part = clamp((down - from) / ($stop(k + 1., stops, i) - from), 0., 1.);
  float passed = (k + rest + (1. - rest) * (.5 - sin(asin(1. - 2. * part) / 3.))) / stops;
  return vec4(p.x - x, (head - down) * all, max(fract(now - passed) - rest * ramp(part, .5, 1.) / stops, 0.), radius * (.85 + .3 * head));
}`;
export default defineBackground({
    label: "Rain on Glass",
    about: "Drops running down a wet window, with a blurred street or garden behind.",
    family: "Sky and Water",
    version: 1,
    loop: 18,
    still: 6,
    controls: {
        rain: main(percent("Rain", 50)),
        size: main(percent("Drop size", 6, 12, 1)),
        runs: count("Runs", 4, 0, 12),
        fog: main(percent("Fog", 45)),
        blur: percent("Blur", 4, 10),
        scene: choice("Scene", { city: "City", garden: "Garden" }, "city"),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [
            [0, "#04070d"],
            [0.3, "#1b2b45"],
            [0.55, "#c8321c"],
            [0.78, "#ff9a3c"],
            [1, "#fff1d0"],
        ]),
    },
    variants: {
        night: { label: "Night Window", tone: "dark", values: {} },
        morning: {
            label: "Grey Morning",
            tone: "light",
            values: {
                scene: "garden",
                fog: 60,
                rain: 45,
                colors: [
                    [0, "#3d5747"],
                    [0.35, "#7c9a84"],
                    [0.62, "#b3c7b7"],
                    [0.86, "#d9e2df"],
                    [1, "#f6f8f7"],
                ],
            },
        },
        golden: {
            label: "Golden Hour",
            tone: "light",
            values: {
                scene: "garden",
                rain: 45,
                size: 12,
                runs: 2,
                fog: 20,
                blur: 10,
                colors: [
                    [0, "#6b4517"],
                    [0.35, "#b9812f"],
                    [0.62, "#e6b060"],
                    [0.86, "#f6d79a"],
                    [1, "#fff6e0"],
                ],
            },
        },
        condensation: {
            label: "Condensation",
            tone: "dark",
            values: {
                rain: 45,
                size: 3,
                runs: 1,
                fog: 100,
                blur: 7,
                colors: [
                    [0, "#0b1a24"],
                    [0.3, "#3a5e70"],
                    [0.55, "#c77f4e"],
                    [0.78, "#f0b98a"],
                    [1, "#e9f4f4"],
                ],
            },
        },
        neon: {
            label: "Neon Street",
            tone: "dark",
            values: {
                blur: 9,
                size: 9,
                runs: 3,
                fog: 25,
                rain: 35,
                colors: [
                    [0, "#07040f"],
                    [0.3, "#2a1650"],
                    [0.55, "#ff2e88"],
                    [0.78, "#19d3d0"],
                    [1, "#f3e6ff"],
                ],
            },
        },
    },
    passes: [
        {
            name: "street",
            size: 270,
            glsl: ({ scene }) => `${scene === "city" ? CITY : GARDEN}
      vec4 $main(vec2 uv) {
        float zoom = mix(1., uFrame.y, .35);
        return vec4($view((centered(uv) - vec2(0., .2 * uScroll)) / zoom, (.01 + $blur) / zoom, .1), 1.);
      }`,
        },
        {
            // More of the street than fits in the picture: a drop sees it all.
            name: "inside",
            size: 150,
            glsl: ({ scene }) => `${scene === "city" ? CITY : GARDEN}
      vec4 $main(vec2 uv) {
        return vec4($view(centered(uv) * 1.6 - vec2(0., .2 * uScroll), .042, .4), 1.);
      }`,
        },
        {
            name: "mist",
            size: 36,
            reads: { street: "street" },
            glsl: `vec4 $main(vec2 uv) {
        vec4 sum = vec4(0.);
        // Along a spiral: in rows, the lamps would leave a weave.
        for (int i = 0; i < 160; i++) {
          float far = (float(i) + .5) / 160., turn = 2.39996 * float(i);
          vec2 at = 1.3 * sqrt(far) * vec2(cos(turn), sin(turn));
          float weight = exp(-3.4 * far);
          sum += vec4(texture($street, uv + .2 * at / uFrame).rgb, 1.) * weight;
        }
        return sum / sum.a;
      }`,
        },
        {
            // What the pointer has wiped, and where it was the last time.
            name: "touch",
            size: 135,
            memory: "frame",
            reads: { touch: "touch" },
            glsl: `vec4 $main(vec2 uv) {
        vec4 past = texture($touch, uv);
        vec2 from = past.w > .05 ? past.yz : uPointer.xy;
        vec2 way = (uPointer.xy - from) * uFrame, p = (uv - from) * uFrame;
        p -= way * clamp(dot(p, way) / max(dot(way, way), 1e-6), 0., 1.);
        float wiped = ramp(length(p), .1, .05) * uPointer.z * $pointer;
        return vec4(max(past.x * exp2(-$touchAge / 2.5), wiped), uPointer);
      }`,
        },
        {
            // What a drop needs to know of the place where it is: the run that passes nearest and the pointer.
            name: "track",
            size: 270,
            reads: { touch: "touch" },
            glsl: `${RUNS}
      vec4 $main(vec2 uv) {
        vec3 nearest = vec3(1e3, 1., -1e3);
        for (int i = 0; i < int($runs); i++) {
          vec4 run = $run(i, centered(uv));
          float across = abs(run.x) / run.w;
          if (across < nearest.x) nearest = vec3(across, run.z, run.y / run.w);
        }
        return vec4(nearest, texture($touch, uv).x);
      }`,
        },
    ],
    reads: { street: "street", inside: "inside", mist: "mist", track: "track", touch: "touch" },
    glsl: `${RUNS}
  /** Wide uneven patches, -1 to 1. */
  float $patches(vec2 p, float turn) {
    return sin(7. * p.x + 3. * sin(5. * p.y + turn)) * sin(6. * p.y + 2. * p.x - turn);
  }

  /** Drops that stay, up to \`size\` in radius. */
  void $still(inout mat2x3 sum, vec2 p, float size, float share, uint seed, float join, float calm) {
    float cell = 2.6 * size;
    vec2 first = floor(p / cell) - 1.;
    for (int i = 0; i < 9; i++) {
      vec2 id = first + vec2(i % 3, i / 3);
      uint bits = hashCell(id, seed);
      vec3 dice = random3(bits);
      vec2 at = (id + .15 + .7 * random2(hash(uvec2(bits, 1)))) * cell;
      // They gather here and leave gaps there, and few of the large ones go where a title does.
      float title = calm * ramp(length((at / uFrame + vec2(.2, -.06)) / vec2(.42, .36)), 1., .5);
      if (dice.y > share * (1. - title) * (1. + .7 * $patches(at, 0.))) continue;
      float radius = size * mix(.28, 1., dice.x * dice.x);
      vec4 track = texelFetch($track, ivec2(clamp(at / uFrame + .5, 0., .999) * vec2(textureSize($track, 0))), 0);
      // The one that runs takes it, and it grows again.
      float taken = ramp(track.x, 1. + radius / $size, .8);
      float grown = track.z < 0. ? ramp(track.z, -1., -1.9) : ramp(track.y, .25, .85);
      radius *= (1. - taken * (1. - grown)) * (1. - track.w);
      vec2 s = (p - at) / max(radius, 1e-5);
      if (dot(s, s) > 5.) continue;
      // Each one leans its own way, the large ones more.
      vec2 lean = (random2(hash(uvec2(bits, 2))) - .5) * radius / $size;
      s = vec2(s.x * (1. + .1 * s.y) + .6 * lean.x * s.y, s.y * (.96 + .5 * lean.y));
      mergeAdd(sum, s, radius, join);
    }
  }

  vec4 $background(vec2 uv) {
    vec2 p = centered(uv);
    float join = .45 * $size, clean = 0.;
    mat2x3 large = mergeNone();
    $still(large, p, $size, $rain, $seed(20), join, .85);

    for (int i = 0; i < int($runs); i++) {
      vec4 run = $run(i, p);
      float radius = run.w;
      if (abs(run.x) > 2. * radius) continue;
      float tail = ramp(run.y, 0., 2.4 * radius);
      float drawn = run.y > 0. ? .55 : 1.;
      mergeAdd(large, vec2(run.x / (1. - .35 * tail), run.y * drawn) / radius, radius, join);
      clean = max(clean, ramp(abs(run.x), .85 * radius, .65 * radius) * ramp(run.z, .8, .2));
      // What it leaves behind.
      float gap = 1.1 * radius, row = floor(p.y / gap);
      for (int j = -1; j < 2; j++) {
        vec3 dice = random3(hashCell(vec2(row + float(j), i), $seed(12)));
        if (dice.z < .4) continue;
        float at = (row + float(j) + .3 + .4 * dice.y) * gap;
        float above = run.y + at - p.y;
        float own = radius * (.1 + .25 * dice.x) * (above < 0. ? ramp(above, -radius, -1.5 * radius) : ramp(above, radius, 2.5 * radius));
        mergeAdd(large, vec2(run.x + .5 * radius * (dice.y - .5), p.y - at) / max(own, 1e-5), own, .4 * join);
      }
    }
    mat2x3 drop = mergeOver(mergeNone(), large, join), sum = mergeNone();
    $still(sum, p, .4 * $size, $rain * .85, $seed(21), .4 * join, .7);
    drop = mergeOver(drop, sum, .4 * join);
    sum = mergeNone();
    $still(sum, p, .16 * $size + .001, $rain * .75, $seed(22), .16 * join, .3);
    drop = mergeOver(drop, sum, .16 * join);

    vec3 mist = texture($mist, uv).rgb;
    float fog = clamp($fog * (1. + .2 * $patches(p * .7, 6.2831853 * uPhase)), 0., 1.) * (1. - .9 * clean) * (1. - texture($touch, uv).x);
    vec3 glass = mix(texture($street, uv).rgb, mist + .35 * $colors(.3) * (1. - luma(mist)), .9 * fog);

    vec2 s = drop[0].xy;
    float radius = max(drop[1].x, .001), height = drop[1].z / radius, far = dot(s, s);
    glass *= 1. - .4 * ramp(height, -.6, 0.);
    vec2 look = .25 * p - s * (.45 + .3 * far);
    // A small drop has the whole street in a few pixels: four looks keep it from sparkling.
    vec2 seen = look / (1.6 * uFrame) + .5, apart = .3 * uTexel / radius * vec2(1., .4);
    vec2 a = apart / uFrame, b = vec2(-apart.y, apart.x) / uFrame;
    vec3 lens = .25 * (texture($inside, seen + a).rgb + texture($inside, seen - a).rgb
      + texture($inside, seen + b).rgb + texture($inside, seen - b).rgb);
    // Where two drops meet, the whole street goes by in a few pixels.
    lens = mix(lens, .5 * texture($mist, .5 * look / uFrame + .5).rgb, ramp(drop[0].z - far, .02, .3));
    lens = (1.7 * lens + .3 * mist) * mix(.15, 1., ramp(height, 0., .3));
    lens += $colors(1.) * .5 * ramp(length((s - vec2(-.36, .5)) * vec2(1., 1.4)), .2, .06) * ramp(height, .25, .5);
    // One that is born thinner than a pixel fades in.
    return vec4(mix(glass, lens, edge(.5 * drop[1].z, uTexel) * ramp(drop[1].x, .3 * uTexel, 1.8 * uTexel)), 1.);
  }`,
});
