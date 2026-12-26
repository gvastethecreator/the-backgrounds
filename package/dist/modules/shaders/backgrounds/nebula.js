import { count, defineBackground, main, palette, percent, point } from "../../engine/contract.js";
/** Stars that hang still, and the few near ones, with the cross that a telescope draws on them. */
const STILL = `
    // They gather in clouds of their own.
    float crowd = 1. + 1.1 * fbm2(p * 1.3, 3, .5, $seed(12), 0., 0.).x;
    light += seen.a * stars(p * 1.15, $stars * crowd, $seed(9), turn, 1.15 * uTexel);
    // Other galaxies, so far that they are smudges.
    for (int i = 0; i < 7; i++) {
      vec3 a = random3(hashCell(vec2(i, 2), $seed(10))), b = random3(hashCell(vec2(i, 3), $seed(10)));
      vec2 off = p - (a.xy - .5) * uFrame, long1 = vec2(cos(6.28 * a.z), sin(6.28 * a.z));
      float size = .006 + .02 * b.x * b.x, disc = length(vec2(dot(off, long1), (off.x * long1.y - off.y * long1.x) * (1.3 + 3. * b.y))) / size;
      light += seen.a * $stars * $stars * mix(vec3(1., .66, .42), vec3(.5, .7, 1.), b.z) * (.5 * exp(-2. * disc) + 1.2 * exp(-9. * disc));
    }
    for (int i = 0; i < 9; i++) {
      vec3 a = random3(hashCell(vec2(i, 0), $seed(10))), b = random3(hashCell(vec2(i, 1), $seed(10)));
      // More of them around the light, and each one weaker than the one before.
      vec2 off = p - centered($core) - (a.xy - .5) * mix(.5, 1.9, b.x) * vec2(1., .8);
      float power = $stars * .8 * exp2(-.5 * float(i)) * (1. + .12 * sin(turn * 2. + 6.28 * a.z)), wide = .0011 + .0016 * power;
      float far = length(off);
      vec2 thin = exp(-off * off / (wide * wide * .3)), long1 = exp(-abs(off) / (.05 * power + .002));
      light += mix(vec3(1., .72, .5), vec3(.65, .8, 1.), b.y) * power
        * (3. * exp(-far * far / (wide * wide)) + .5 * dot(thin.yx, long1) + .05 * exp(-far / (.03 * power + .004)));
    }`;
/**
 * Stars that come: each one goes straight out from the core, slow far away and fast when it is near. What is
 * drawn is the way it makes in a moment, so the near ones are long lines. They are born and die out of sight.
 */
const TRAVEL = `
    vec2 off = p - centered($core);
    float far = length(off), angle = atan(off.y, off.x) / 6.2831853;
    for (int k = 0; k < 7; k++) {
      float many = 26. + 13. * float(k), at = angle * many;
      for (int j = -1; j < 2; j++) {
        float cell = floor(at) + float(j);
        uint bits = hashCell(vec2(cell - many * floor(cell / many), k), $seed(11));
        vec3 a = random3(bits), b = random3(hash(uvec2(bits, 5)));
        if (b.x >= $stars) continue;
        float near = a.x + $travel * uPhase, z = 1. - near + floor(near), aside = .05 + .3 * a.y;
        // From where it was to where it is.
        float from = aside / (z + .07 + .05 * $travel), to = aside / max(z, 1e-3);
        float way = (at - cell - .15 - .7 * a.z) / many * 6.2831853;
        float wide = max(.0006 + .0009 * min(.12 / z, 3.), .6 * uTexel);
        float line1 = exp(-far * far * sin(way) * sin(way) / (wide * wide)) * step(abs(way), 1.);
        float body = ramp(far, from, mix(from, to, .8)) * ramp(far, to + 2. * wide, to - 2. * wide);
        float power = ramp(z, 1., .55) * (.15 + b.y * b.y) * min(.25 / z, 2.2) * min(.0015 / wide, 1.);
        light += seen.a * 1.8 * line1 * body * body * power * mix($colors(.4 + .4 * b.z), vec3(1., .97, .95), ramp(far, from, to) * .8);
      }
    }`;
/**
 * Gas that shines by itself around a hot core and cools on its way out, dust in front that hides it and burns
 * on the side that looks at the core, and more than a third of black.
 *
 * The dust takes the blue first, and has a lit side.
 */
export default defineBackground({
    label: "Nebula",
    about: "A cloud of glowing gas in deep space, with a hot core, dark dust and stars of many colors.",
    family: "Sky and Water",
    version: 1,
    loop: 60,
    still: 12,
    controls: {
        core: main(point("Core", 70, 44)),
        gas: main(percent("Gas", 65)),
        dust: main(percent("Dust", 50)),
        swirl: percent("Swirl", 35),
        contrast: percent("Contrast", 60),
        stars: percent("Stars", 45),
        travel: count("Travel", 0, 0, 4),
        colors: palette("Cold to hot gas", [[0, "#0d2350"], [0.3, "#2b5d86"], [0.52, "#a13d4e"], [0.76, "#f08a4b"], [1, "#fff0d6"]]),
    },
    variants: {
        nursery: { label: "Stellar Nursery", tone: "dark", seed: 4, values: {} },
        threads: {
            label: "Cold Threads",
            seed: 4,
            tone: "dark",
            values: {
                core: [74, 58], gas: 60, dust: 10, swirl: 85, contrast: 45, stars: 30,
                colors: [[0, "#8a2333"], [0.22, "#5a3358"], [0.42, "#0f6483"], [0.75, "#4cc9c6"], [1, "#f2fff6"]],
            },
        },
        deep: {
            label: "Deep Field",
            tone: "dark",
            values: {
                core: [80, 70], gas: 14, dust: 20, stars: 95, swirl: 40, contrast: 30,
                colors: [[0, "#0b1430"], [0.4, "#2b3766"], [0.7, "#7a6f94"], [1, "#ffe9d0"]],
            },
        },
        hyperspace: {
            label: "Hyperspace",
            tone: "dark",
            values: {
                core: [62, 50], gas: 0, dust: 0, stars: 80, travel: 2, swirl: 30, contrast: 60,
                colors: [[0, "#050d24"], [0.4, "#1d3f86"], [0.7, "#6fa4ff"], [1, "#ffffff"]],
            },
        },
    },
    passes: [
        {
            name: "gas",
            size: 540,
            glsl: `
      /** How thick the dust is. It gathers in lanes, and the core has blown it away around itself. */
      float $thick(vec2 p, int octaves, vec2 off) {
        vec2 lump = fbm2(p * 1.5, octaves, .56, $seed(6), 6.2831853 * uPhase, 1.5 * uTexel);
        // One lane passes in front of the core.
        float lean = 6.2831853 * random1($seed(1)), across = dot(off, vec2(-sin(lean), cos(lean))) + .07 + .3 * lump.y;
        return .75 * $dust * exp(-90. * across * across) * exp(-2.5 * length(off)) + 1.5 * lump.x - .8 * abs(lump.y) + 1.1 * $dust - .55 + .1 * ramp(length(off), .0, .12);
      }

      vec4 $main(vec2 uv) {
        float turn = 6.2831853 * uPhase;
        vec2 p = centered(uv), off = p - centered($core);
        float far = length(off), lean = 6.2831853 * random1($seed(1));
        // The cloud is longer one way than the other, and the threads run along it.
        vec2 way = mat2(cos(lean), sin(lean), -sin(lean), cos(lean)) * off, along = way * vec2(.6, 1.25);
        way *= mix(vec2(1.15), vec2(.5, 1.9), $swirl);
        vec2 q = stir(way, .36 * $swirl, 4, $seed(2), turn, 0.);
        vec2 wide = fbm2(q * 1.4, 5, .55, $seed(3), turn, 1.6 * uTexel);
        vec2 fine = fbm2(mix(way, q, .3 + .6 * $swirl) * 4.3 + 1.8 * wide, 6, .64, $seed(4), turn, 5. * uTexel);
        float there = ramp($gas, 0., .12), apart = length(along + .3 * wide) / (.14 + 1.15 * $gas);

        float body = ramp(1.3 * wide.x + .3 * fine.x + .8 - apart, .0, 1.15) * there;
        // Where the gas piles up there are thin bright threads, and finer ones that grow on them.
        float web = 0., size = 1.7, tall = 1.;
        for (int i = 0; i < 5; i++) {
          float knot = noise2(q * size + .5 * wide.yx, $seed(20 + i), turn).x;
          tall *= exp(-mix(4., 13., $swirl) * abs(knot)) * detailFade(uTexel * 1.5 * size);
          web += tall;
          tall = min(1.7 * tall, 1.);
          size *= 1.9;
        }
        float front = web * web * .5 * ramp(wide.y + .5 * body, -.15, .5) * body;
        float power = body * body * (.7 + 2. * fine.x) * (1. - .9 * $swirl) + (.1 + 1.3 * $swirl) * front;
        power = max(power, 0.) * exp(-far * (.5 + 2. * $contrast)) * (.9 + 1.6 * $contrast);
        float heat = clamp(.95 - 1.45 * apart + 1.1 * wide.y + .5 * fine.x + .1 * front, 0., 1.);
        vec3 light = $colors(heat) * power;
        // The hot stars in the middle, behind the dust, and the air of the cloud that takes their color.
        light += ($colors(1.) * .8 * exp(-far / .03) + $colors(.8) * .3 * exp(-far / .09)) * there * (.6 + .8 * $gas);

        vec2 at = p + .16 * wide, to = off / (far + .02);
        float thick = $thick(at, 7, off), beyond = $thick(at - .02 * to, 6, off - .02 * to), deep = max(thick, 0.);
        float clear = exp(-8. * deep);
        // The side of the dust that looks at the core burns, as far as its light gets.
        float lit = ramp(thick - beyond, 0., .08) * ramp(thick, -.04, .05) * exp(-14. * deep) * (body + .25) / (1. + 18. * far * far) * there;
        light = light * pow(vec3(clear), vec3(.75, 1., 1.3)) + 1.5 * $colors(.68) * lit;
        return vec4(light, clear * (1. - .5 * body));
      }`,
        },
    ],
    reads: { cloud: "gas" },
    glsl: `vec4 $background(vec2 uv) {
    float turn = 6.2831853 * uPhase;
    vec2 p = centered(uv);
    vec4 seen = spread($cloud, uv);
    vec3 light = 1.6 * seen.rgb;
    if ($travel < .5) {${STILL}
    } else {${TRAVEL}
    }
    return vec4(vec3(.0012, .0014, .003) + 1. - exp(-light), 1.);
  }`,
});
