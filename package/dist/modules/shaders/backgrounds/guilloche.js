import { count, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * What an engraving lathe draws: families of waves that cross each other between two borders. All the
 * lines of a family are the same wave, each one a little later, so an arc cosine says which ones pass
 * by a place, going up and going down. There is nothing to search, however many lines there are.
 */
export default defineBackground({
    label: "Guilloche",
    about: "Very fine engraved lines woven into rosettes and borders, as on a banknote.",
    family: "Line",
    version: 1,
    loop: 40,
    still: 6,
    controls: {
        place: point("Place", 76, 48),
        rosettes: main(count("Rosettes", 1, 0, 3)),
        lines: main(count("Lines", 28, 8, 60)),
        width: number("Line width", { min: 0.5, max: 3, default: 1, unit: "px", step: 0.1 }),
        weave: main(percent("Weave", 55)),
        tint: percent("Tint shift", 30),
        breath: percent("Breath", 15),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [
            [0, "#eef1e8"],
            [0.35, "#8fae98"],
            [0.7, "#3f7568"],
            [1, "#1d4350"],
        ]),
    },
    variants: {
        banknote: { label: "Banknote", tone: "light", seed: 2, values: {} },
        vault: {
            label: "Vault",
            tone: "dark",
            seed: 5,
            values: {
                place: [82, 40], lines: 36, weave: 80,
                colors: [[0, "#0b0a08"], [0.35, "#5a4218"], [0.7, "#c79a3e"], [1, "#ffe9ae"]],
            },
        },
        certificate: {
            label: "Certificate",
            tone: "light",
            seed: 2,
            values: {
                place: [50, 24], rosettes: 0, lines: 26, tint: 45,
                colors: [[0, "#f7f0e1"], [0.35, "#d0a873"], [0.7, "#a65a35"], [1, "#4f2418"]],
            },
        },
        passport: {
            label: "Passport",
            tone: "light",
            seed: 2,
            values: {
                place: [74, 50], rosettes: 3, tint: 100, lines: 22,
                colors: [[0, "#f4f0f2"], [0.35, "#e8708f"], [0.7, "#7a62c9"], [1, "#1f8fa8"]],
            },
        },
        "night-bond": {
            label: "Night Bond",
            tone: "dark",
            seed: 3,
            values: {
                place: [50, 28], rosettes: 0, lines: 40, weave: 90, tint: 100, width: 1.2,
                colors: [[0, "#080b18"], [0.35, "#2b3fae"], [0.7, "#e0568a"], [1, "#ffd9b0"]],
            },
        },
    },
    glsl: `
  /**
   * How much the lines of a family cover. at.x goes along it and at.y across. They go up and down amp
   * around middle; bend is how fast those two change along x, and far how long a unit of x is here. There
   * are many lines, and in a loop each one moves some steps, to the place of another: so it closes.
   */
  float $family(vec2 at, float middle, float amp, vec2 bend, float waves, float many, float steps, float far) {
    float away = at.y - middle;
    if (abs(away) > amp + 4. * uPx) return 0.;
    float up = acos(clamp(away / amp, -1., 1.)), gap = 6.2831853 / many, late = steps * gap * uPhase, cover = 0.;
    for (float side = -1.; side < 2.; side += 2.) {
      float first = floor((side * up - waves * at.x - late) / gap);
      for (float i = 0.; i < 2.; i++) {
        float angle = waves * at.x + late + (first + i) * gap;
        float slope = (bend.x + bend.y * cos(angle) - amp * waves * sin(angle)) / far, straight = sqrt(1. + slope * slope);
        // Close lines get thinner and pale, before they turn into a stain.
        float space = amp * gap / straight, room = ramp(space / uPx, 1., 4.);
        cover = max(cover, line((away - amp * cos(angle)) / straight, min($width * uPx, .4 * space), uTexel) * mix(.4, 1., room));
      }
    }
    return cover;
  }

  /** Ink from light to strong. It changes from one place to the next, as in a rainbow print. */
  vec3 $ink(float tone, vec2 uv) {
    vec2 hand = centered(uv) - centered(uPointer.xy);
    float shift = 1.6 * $tint * (uv.x + .35 * uv.y - .75 + .06 * sin(6.2831853 * uPhase))
      + .8 * $pointer * uPointer.z * exp(-dot(hand, hand) / .06);
    // Folded at both ends, so that it never jumps.
    return $colors(.35 + .65 * (1. - abs(1. - mod(tone + shift, 2.))));
  }

  /**
   * One ring of a rosette, from low to high. Its border has some lobes, and is deep where deep is 1.
   * More weave makes the ring wider, over its neighbors.
   */
  float $ring(vec2 at, float low, float high, float lobes, float deep, float waves, float many, float steps) {
    float wide = .5 * (high - low) * (.75 + .6 * $weave), lift = deep * 1.1 * high / lobes;
    vec2 lobe = vec2(cos(lobes * at.x), -lobes * sin(lobes * at.x));
    return $family(at, .5 * (low + high) + .6 * lift * lobe.x, wide + .4 * lift * lobe.x, vec2(.6, .4) * lift * lobe.y, waves, many, steps, max(at.y, .01));
  }

  vec3 $rosette(vec3 light, vec2 uv, vec2 p, float size, float own) {
    float far = length(p) / size, breath = .12 * $breath * sin(6.2831853 * uPhase);
    if (far > 1.25) return light;
    vec2 at = vec2(atan(p.y, p.x), far * size);
    vec3 dice = random3(hashCell(vec2(own, 0.), $seed(1)));
    float lobes = 7. + floor(6. * dice.x), waves = 3. + floor(4. * dice.y);
    // Bare paper under it, up to its border, so that what is behind does not cross it.
    float border = .87 + .5 * breath + (.13 - .5 * breath) * (.75 + .6 * $weave) + .55 / lobes * cos(2. * lobes * at.x);
    light = mix(light, $colors(0.), edge(border - far, uTexel / size));
    light = mix(light, $ink(.1, uv), .75 * $ring(at, (.74 + breath) * size, size, 2. * lobes, 1., 2. * waves + 1., $lines, 3.));
    light = mix(light, $ink(.45, uv), .85 * $ring(at, .44 * size, (.76 + breath) * size, lobes, .7, waves + 2., $lines, -3.));
    light = mix(light, $ink(.8, uv), .9 * $ring(at, (.39 - breath) * size, .47 * size, 3. * lobes, .8, 2. * lobes, ceil(.35 * $lines), 1.));
    return mix(light, $ink(1., uv), .9 * $ring(at, .05 * size, (.36 - breath) * size, lobes, .9, waves, $lines, 2.));
  }

  /** A strand that runs from side to side and swings around y = 0 as far as swing. */
  float $strand(vec2 p, float tall, float swing, float beads, float waves, float many, float steps) {
    vec2 wave = vec2(sin(beads * p.x), beads * cos(beads * p.x));
    // It gets thinner where it turns back.
    float thin = .25 * tall * $weave;
    return $family(p, swing * wave.x, tall - thin * wave.x * wave.x, vec2(swing * wave.y, -2. * thin * wave.x * wave.y), waves, many, steps, 1.);
  }

  vec4 $background(vec2 uv) {
    vec2 p = centered(uv) - centered($place);
    float breath = 1. + .4 * $breath * sin(6.2831853 * uPhase);
    vec3 light = $colors(0.);
    if ($rosettes < .5) {
      vec3 dice = random3($seed(2));
      float beads = 2.6 + 1.6 * dice.x, swing = (.1 + .12 * $weave) * breath;
      p.x += dice.y * 6.;
      light = mix(light, $ink(0., uv), .6 * $strand(p, .27 * breath, .05, .5 * beads, .5 * beads, $lines, 2.));
      light = mix(light, $ink(.35, uv), .8 * $strand(p, .11, swing, beads, 1.5 * beads, $lines, -2.));
      light = mix(light, $ink(.7, uv), .8 * $strand(p, .11, -swing, beads, 1.5 * beads, $lines, 2.));
      return vec4(mix(light, $ink(1., uv), .9 * $strand(p, .035, .6 * swing, 2. * beads, 4. * beads, ceil(.5 * $lines), -2.)), 1.);
    }
    // It is lost on its way to the text.
    light = mix(light, $ink(0., uv), .5 * exp(-2.2 * p.x * p.x) * $strand(p, .16 * breath, .03, 2.2, 3.3, $lines, 2.));
    // The others stand on both sides of the first one, and it is over them.
    if ($rosettes > 1.5) light = $rosette(light, uv, p - vec2(-.1, .5), .3, 1.);
    if ($rosettes > 2.5) light = $rosette(light, uv, p + vec2(.1, .5), .3, 1.);
    return vec4($rosette(light, uv, p, $rosettes > 1.5 ? .4 : .58, 0.), 1.);
  }`,
});
