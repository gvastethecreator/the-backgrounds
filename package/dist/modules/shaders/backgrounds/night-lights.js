import { choice, count, cycles, defineBackground, main, palette, percent } from "../../engine/contract.js";
/**
 * Where light `i` of `n` is, `at`, in short sides from the middle, how `near`, 1 for a close one, its
 * `tone` in the palette and its `power`. `dice` and `more` are its own random numbers.
 */
const SCENES = {
    // A road that bends away between lamps, with cars that come and go and windows far behind.
    road: `
    vec2 end = vec2(0., .02);
    float part = float(i) / n, bend, hand = (i & 1) == 0 ? 1. : -1.;
    if (part < .42) {
      // Even steps along the road: seen from here each one is closer to the one before.
      near = 1.15 / (1. + .5 * float(i / 2) + (hand < 0. ? 1.3 : 0.));
      at = vec2(hand > 0. ? .8 : -.66, .5);
      tone = dice.x < .75 ? .7 : .9;
      power = .8;
    } else if (part < .74) {
      vec3 car = random3(hashCell(vec2(i / 2, 2), $seed(1)));
      bool comes = car.z < .5;
      near = mix(.14, .95, fract(.618 * float(i / 2) + car.x * .3 + random1($seed(2))));
      at = vec2((comes ? -.3 : .4) + .1 * hand, -.4);
      tone = comes ? 1. : .25;
      power = comes ? .8 : .9;
    } else {
      near = .13 + .12 * dice.z;
      at = vec2((dice.x - .4) * 4., .1 + 2.2 * dice.y * dice.y);
      tone = more.x < .25 ? .45 : .7 + .3 * more.y;
      power = .4;
    }
    at = end + at * near + vec2(.3 * (1. - near) * (1. - near), 0.);`,
    // The other shore of a bay: a low line of lights, a hill with more of them, and all of it in the water.
    bay: `
    float x = (float(i) + .5 + .8 * (dice.x - .5)) / n - .5;
    float hill = exp(-30. * pow(x - shift.x / uFrame.x, 2.)) * (i % 3 == 0 ? 0. : dice.z);
    near = .2 + .35 * dice.y * dice.y * dice.y * (1. - hill);
    at = vec2(x * 1.15 * uFrame.x - shift.x, -.08 + .03 * more.z + .2 * hill);
    tone = .25 + .75 * more.x;
    power = mix(1., .45, hill);`,
    // Strings of bulbs that cross overhead, one behind another.
    strings: `
    int row = i % 3;
    float across = (float(i / 3) + .5 + .33 * float(row)) / ceil(n / 3.) * 2. - 1.;
    vec2 slope = row == 0 ? vec2(-.2, .3) : row == 1 ? vec2(.16, .2) : vec2(-.07, .11);
    near = row == 0 ? 1. : row == 1 ? .56 : .32;
    at = vec2(across * (.5 * uFrame.x + .15) - .65 * shift.x, (row == 0 ? .3 : row == 1 ? .14 : .04) + slope.x * across + slope.y * across * across);
    tone = .62 + .38 * more.x;
    power = .8;`,
};
/**
 * Lamps at night through an open lens. Each one is a disc by formula, with no blur pass: its rim is
 * brighter, the barrel of the lens cuts it near the corners and the same dust shows in all of them.
 */
export default defineBackground({
    label: "Night Lights",
    about: "City lamps out of focus at night: a road, a far shore or strings of bulbs, as glowing discs.",
    family: "Light",
    version: 1,
    loop: 24,
    still: 5,
    controls: {
        scene: main(choice("Scene", { road: "Road", bay: "Bay", strings: "Strings" }, "road")),
        lens: main(choice("Lens", { round: "Round", blades: "Blades", anamorphic: "Anamorphic" }, "round")),
        lights: count("Lights", 38, 5, 60),
        size: main(percent("Size", 10, 30, 2)),
        depth: percent("Depth", 90),
        side: percent("Side", 75),
        twinkle: cycles("Twinkle", 1),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [
            [0, "#090d18"],
            [0.25, "#e02c18"],
            [0.45, "#2fa58c"],
            [0.7, "#ff9a35"],
            [1, "#fff0d6"],
        ]),
    },
    variants: {
        city: { label: "City", tone: "dark", seed: 10, values: {} },
        anamorphic: {
            label: "Anamorphic",
            tone: "dark",
            seed: 2,
            values: {
                lens: "anamorphic", lights: 20, size: 9, depth: 65,
                colors: [[0, "#03050a"], [0.25, "#2f6fe0"], [0.45, "#4fa8d8"], [0.7, "#8fbcff"], [1, "#ffe9cf"]],
            },
        },
        distant: {
            label: "Distant",
            tone: "dark",
            values: {
                scene: "bay", lights: 60, size: 5, depth: 65,
                colors: [[0, "#0a1426"], [0.25, "#ff6a3a"], [0.5, "#ffb765"], [0.8, "#ffe2b0"], [1, "#a9d4ff"]],
            },
        },
        festoon: {
            label: "Festoon",
            tone: "dark",
            values: {
                scene: "strings", lights: 24, size: 12, depth: 75,
                colors: [[0, "#120a06"], [0.3, "#a8481a"], [0.62, "#ff9340"], [0.8, "#ffbe72"], [1, "#fff0d2"]],
            },
        },
        "red-light": {
            label: "Red Light",
            tone: "dark",
            seed: 7,
            values: {
                lens: "blades", lights: 16, size: 16, depth: 75,
                colors: [[0, "#120708"], [0.25, "#ff2f1c"], [0.45, "#ff8a4a"], [0.7, "#ee3f24"], [1, "#ffd9bd"]],
            },
        },
    },
    glsl: ({ scene, lens }) => `
  vec4 $background(vec2 uv) {
    vec2 p = centered(uv);
    float turn = 6.2831853 * uPhase, n = $lights;
    // Where they weigh: to the sides, or up and down on a phone.
    vec2 shift = ($side - .5) * vec2(1.4, .5) * max(uFrame - 1., 0.);
    vec3 light = $colors(0.) * (.55 + ${scene === "bay" ? "1.6 * exp(-6. * abs(p.y - shift.y + .08))" : ".9 * ramp(p.y, .5, -.6)"});
    ${scene === "bay" ? `
    // Below the shore, the water: it pulls each light down and breaks it.
    float under = -.09 + shift.y - p.y;
    vec2 wave = noise2(vec2(p.x * 3., log(max(under, 0.) + .03) * 9.), $seed(4), turn);` : ""}
    for (int i = 0; i < int($lights); i++) {
      uint bits = hashCell(vec2(i, 0), $seed(1));
      vec3 dice = random3(bits), more = random3(hash(uvec2(bits, 1)));
      vec2 at;
      float near, tone, power;
      ${SCENES[scene]}
      at += shift + near * (.035 * vec2(sin(turn + 6.28 * more.x), cos(turn + 6.28 * more.y))
        + .12 * $pointer * uPointer.z * (.5 - uPointer.xy) + vec2(0., .2 * uScroll));
      power *= mix(.45, 1.15, more.y) * (1. + .5 * sin(turn * $twinkle + 6.28 * more.z)) * mix(1.1, .3, clamp(near, 0., 1.));
      float radius = $size * mix(1., 1.6 * near, $depth);
      vec2 d = p - at;
      vec3 own = $colors(tone) * power;
      ${lens === "anamorphic" ? `
      // The lens squeezes the picture: ovals, and a streak from side to side.
      float thin = .0012 + .003 * near, wide = max(thin, .6 * uTexel), reach = abs(d.x) / (.25 + .6 * near);
      light += mix(own, $colors(.25) * power, .6) * exp(-d.y * d.y / (wide * wide)) * thin / wide * exp(-3. * reach) * 1.5;
      light += $colors(.25) * power * .1 * exp(-abs(d.y) * 30. - 3. * reach);
      d.x *= 1.9;` : ""}
      ${scene === "bay" ? `
      if (under > 0.) {
        float w = (d.x + wave.x * .25 * under) / (.6 * radius + .06 * under);
        light += own * .5 * exp(-w * w - 6. * under) * (1. + 1.3 * wave.y);
      }` : ""}
      ${scene === "road" ? `
      // The road is damp: a long pale stain under each one.
      float under = shift.y + .02 - .5 * near - p.y, w = (p.x - at.x) / (.9 * radius);
      light += own * .16 * exp(-w * w - 5. * max(under, 0.)) * ramp(under, -.1 * near, .16 * near);` : ""}
      float q = length(d) / radius;
      light += own * (.05 * exp(-1.1 * q * q) + .012 * exp(-.12 * q * q));
      if (q > 1.2) continue;
      ${lens === "blades" ? `
      float sector = 6.2831853 / 7., angle = atan(d.y, d.x) + .3;
      angle -= sector * floor(angle / sector + .5);
      q *= mix(1., cos(angle) / cos(.5 * sector), .8);` : ""}
      q = max(q, length(d / radius + .8 * at / length(uFrame)) / 1.12);
      float dust = noise2(d / radius * 4. + 32., $seed(5), 0.).x, blur = .025 + uTexel / radius;
      // Each color focuses at its own distance: red outside, blue inside.
      light += own * (1. - .14 * ramp(dust, -.1, .5)) * vec3(bokeh(q / 1.012, blur, .4), bokeh(q, blur, .4), bokeh(q / .985, blur, .4));
    }
    // Many lights in one place get brighter more and more slowly, as on film.
    float most = max(max(light.r, light.g), max(light.b, 1e-4));
    light *= 1.15 * (1. - exp(-most)) / most;
    return vec4(fineGrain(light, p, .12, $seed(9)), 1.);
  }`,
});
