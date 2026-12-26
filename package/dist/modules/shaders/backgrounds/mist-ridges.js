import { choice, count, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * Mountains one behind another. They are drawn from the nearest to the farthest, and the first one that
 * fills the pixel ends the work, so many of them cost little more than one.
 *
 * The colors are places and not amounts of light: nearest ridge, farthest ridge, mist, sky and sun.
 */
export default defineBackground({
    label: "Mist Ridges",
    about: "Mountains one behind another, lost in the morning mist.",
    family: "Sky and Water",
    version: 1,
    loop: 40,
    still: 10,
    controls: {
        layers: count("Layers", 5, 3, 8),
        ruggedness: main(percent("Ruggedness", 45)),
        mist: main(percent("Mist", 60)),
        horizon: percent("Horizon", 40, 80, 10),
        sun: main(point("Sun", 65, 58)),
        size: number("Sun size", { unit: "% of the short side", min: 0, max: 60, default: 9 }),
        pointer: percent("Pointer", 0),
        land: choice("Land", { bare: "Bare", pines: "Pines", ink: "Painted with ink" }, "bare"),
        colors: palette("Near to far, mist, sky, sun", [[0, "#5d4a63"], [0.35, "#c9a3b0"], [0.6, "#f7dcd2"], [0.8, "#d5d3e6"], [1, "#fff8ea"]]),
    },
    variants: {
        dawn: { label: "Dawn", tone: "light", seed: 7, values: {} },
        "blue-hour": {
            label: "Blue Hour",
            tone: "dark",
            seed: 6,
            values: {
                layers: 6, ruggedness: 75, mist: 45, horizon: 44, sun: [30, 76], size: 7,
                colors: [[0, "#03060d"], [0.35, "#1c3358"], [0.6, "#4a6d9c"], [0.8, "#0d1a38"], [1, "#e8eefc"]],
            },
        },
        "ink-wash": {
            label: "Ink Wash",
            tone: "light",
            seed: 1,
            values: {
                layers: 4, ruggedness: 70, mist: 85, horizon: 42, sun: [72, 72], size: 17, land: "ink",
                colors: [[0, "#23262b"], [0.35, "#8f9596"], [0.6, "#f1ede3"], [0.8, "#f1ede3"], [1, "#cf4a2f"]],
            },
        },
        "red-sun": {
            label: "Red Sun",
            tone: "dark",
            seed: 6,
            values: {
                layers: 5, ruggedness: 25, mist: 50, horizon: 36, sun: [62, 44], size: 36,
                colors: [[0, "#12050a"], [0.35, "#6d1a22"], [0.6, "#d9532c"], [0.8, "#4a1226"], [1, "#ffd08a"]],
            },
        },
        "pine-fog": {
            label: "Pine Fog",
            tone: "light",
            seed: 1,
            values: {
                layers: 5, ruggedness: 40, mist: 80, horizon: 46, sun: [34, 82], size: 10, land: "pines",
                colors: [[0, "#1c2b2c"], [0.35, "#8fa5a4"], [0.6, "#d9e1de"], [0.8, "#cdd8d8"], [1, "#fbfcf6"]],
            },
        },
    },
    glsl: ({ land }) => `
  /** Noise carried by the wind: a copy leaves while the next one arrives, so the loop closes at any speed. */
  float $wind(vec2 p, float way, uint seed) {
    float part = ramp(uPhase, 0., 1.);
    return mix(fbm2(p - vec2(way * uPhase, 0.), 4, .55, seed, 0., uTexel * 6.).x,
      fbm2(p - vec2(way * (uPhase - 1.), 0.), 4, .55, seed, 0., uTexel * 6.).x, part) / length(vec2(part, 1. - part));
  }

  /** The height of a ridge, around 0 to 1. Detail grows on the peaks and dies in the valleys, as if worn by water. */
  float $ridge(float x, uint seed, float footprint) {
    float massif = .35 + 1.3 * ramp(noise2(vec2(x * .45, .3), seed + 1u, 0.).x, -.35, .35);
    x += .16 * noise2(vec2(x * 1.7, .3), seed + 2u, 0.).x;
    float sum = -.3, weight = 1., size = 1.;
    for (int i = 0; i < 8; i++) {
      float seen = detailFade(footprint * size);
      if (seen <= 0.) break;
      float n = noise2(vec2(x * size, .37), seed + uint(i) * 7919u, 0.).x;
      float value = mix(.5 + n, 1. - 2.6 * abs(n), ramp($ruggedness, .1, .8));
      sum += seen * weight * (value - (i > 0 ? .35 : 0.));
      weight *= clamp(.25 + 1.1 * value, 0., 1.) * mix(.28, .5, $ruggedness);
      size *= 2.1;
    }
    return sum * massif;
  }

  /** How far inside of a fir the point is. at.y goes down from the tip, in heights of a tree. */
  float $fir(vec2 at) {
    float bough = at.y * 9. + (at.x > 0. ? .4 : 0.), part = bough - floor(bough);
    return min(at.y, .2 * at.y * (.55 + .6 * part) + .012 - abs(at.x));
  }

  vec4 $background(vec2 uv) {
    float turn = 6.2831853 * uPhase;
    vec2 p = centered(uv), sun = centered($sun);
    float far = ($horizon - .5) * uFrame.y, low = -.5 * uFrame.y;
    float beside = exp(-2.2 * (p.x - sun.x) * (p.x - sun.x));

    // The sky is mist below and clear above.
    vec3 mist = $colors(.6), light = mix(mist, $colors(.8), ramp(p.y, far - .02, far + .75));
    float aside = length(p - sun), radius = .5 * $size;
    ${land === "ink" ? `
    light = mix(light, $colors(1.), .9 * edge(radius - aside, .004) * (.86 + .5 * noise2(p * 9., $seed(8), 0.).x));` : `
    // The glare only adds light, so a dark sky stays dark.
    float glare = max(aside - radius, 0.);
    light += (1. - light) * (.4 * mist * exp(-3. * glare) + .4 * $colors(1.) * exp(-14. * glare)) * min(8. * $size, 1.);
    mist = mix(mist * (1. + .3 * beside), $colors(1.), .3 * beside * luma(mist));
    light = mix(light, max(light, $colors(1.)), edge(radius - aside, max(uTexel, .002)) * mix(.55, 1., ramp(p.y - far, 0., .3)));`}

    float through = 1.;
    vec3 sum = vec3(0.);
    int all = int($layers);
    for (int i = 0; i < all; i++) {
      // 0 is the nearest and 1 the farthest.
      float away = float(i) / float(all - 1), close = 1. - away;
      uint own = $seed(20 + i);
      float base = mix(far, low + .1, pow(close, 1.25)) - .3 * uScroll * close
        - $pointer * uPointer.z * (uPointer.y - .5) * .05 * close;
      float tall = mix(.1, .24, close) * (.55 + .9 * $ruggedness), size = mix(3.6, 1.3, close);
      float x = p.x + (.012 + .06 * close) * sin(turn) + $pointer * uPointer.z * (uPointer.x - .5) * (.015 + .11 * close * close);

      // A bank of mist in front of it.
      float gap = (far - low) / float(all), above = (p.y - base + .25 * gap) / (.55 * gap);
      if (i > 0 && above < 2.5) {
        float wisp = $wind(vec2(x * 1.6, p.y * 6.), .8 + 1.2 * close, own + 5u);
        float bank = $mist * exp(-above * abs(above)) * clamp(.62 + 1.5 * wisp, 0., 1.);
        bank = min(bank, .96);
        sum += through * bank * mist;
        through *= 1. - bank;
      }
      if (p.y > base + 1.5 * tall + .1) continue;

      float top = base + tall * $ridge(x * size, own, uTexel * size), inside = top - p.y, depth = inside;
      ${land === "pines" ? `
      float grown = mix(.018, .15, close * close), apart = grown * .27;
      if (inside > -grown) {
        // Woods with clearings.
        grown *= clamp(.75 + 1.3 * noise2(vec2(x / grown * .3, .6), own + 3u, 0.).x, .3, 1.);
        for (int j = 0; j < 6; j++) {
          float cell = floor(x / apart) + float(j) - 2.5;
          vec2 dice = random2(hashCell(vec2(cell, 3), own));
          float high = grown * (.4 + .6 * dice.x);
          vec2 at = vec2(x - (cell + .5 + .8 * (dice.y - .5)) * apart, top + high - p.y) / high;
          inside = max(inside, $fir(at) * high);
        }
        depth += grown;
      }` : ""}
      float cover = edge(inside, uTexel);
      if (cover <= 0.) continue;

      depth = max(depth, 0.);
      vec3 face = $colors(.35 * pow(away, .7));
      // Spurs come down from the peaks, with one side to the light.
      float spur = noise2(vec2((x + .35 * depth) * size * 5., depth * size * 2.6), own + 9u, 0.).x;
      ${land === "ink" ? `
      // Ink gathers on the edge of the stroke and thins out with water.
      float paper = fbm2(p * 38., 4, .7, $seed(9), 0., uTexel * 38.).x;
      face = mix(face, $colors(0.), .35 * exp(-depth / .006));
      float fog = clamp(ramp(depth, -.02, .55 * tall + .12) * (.6 + .6 * $mist) + .5 * spur + .35 * paper, 0., 1.);` : `
      face = mix(face, mist, .11 * close * clamp(.5 + 1.4 * spur, 0., 1.) + .16 * beside * exp(-depth / .02));
      float fog = $mist * ramp(p.y, min(base + .35 * tall, top), min(base, top) - .7 * gap);`}
      face = mix(face, mist, fog);
      sum += through * cover * face;
      through *= 1. - cover;
      if (through < .003) break;
    }
    return vec4(sum + through * light, 1.);
  }`,
});
