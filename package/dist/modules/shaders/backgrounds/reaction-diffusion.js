import { choice, defineBackground, main, palette, percent, point } from "../../engine/contract.js";
/** How much of the first substance comes in and how much of the second goes away: that alone decides what grows. */
const PATTERNS = {
    maze: ".029, .0572",
    coral: ".0545, .0622",
    spots: ".035, .0645",
    holes: ".039, .0583",
};
const RATE = 240;
/** Steps in which it grows over everything, and then those in which the calm part empties. */
const GROWN = 1500;
const WARMUP = 2100;
/**
 * Two substances that spread at different speeds and eat each other: Gray and Scott's model, with the weights and
 * the values of Karl Sims's tutorial, https://www.karlsims.com/rd.html. The code is written from the equations.
 *
 * It starts grown. What it was then stays in zw: it pulls a little on whatever grows again there, and at the end of
 * each turn on everything, so that it is back where it was and the loop closes. In x goes what is missing of the
 * first substance: near 0 a 16-bit number is finer than near 1.
 */
export default defineBackground({
    label: "Reaction Diffusion",
    about: "A relief that grows by itself and closes into mazes, coral or spots, under a light from the side.",
    family: "Matter",
    version: 1,
    loop: 40,
    still: 0,
    controls: {
        pattern: main(choice("Pattern", { maze: "Maze", coral: "Coral", spots: "Spots", holes: "Holes" }, "maze")),
        size: main(percent("Size", 6, 14, 3)),
        density: main(percent("Density", 55)),
        place: point("Place", 80, 45),
        relief: percent("Relief", 55),
        activity: percent("Activity", 30),
        gloss: percent("Gloss", 25),
        pointer: percent("Pointer", 0),
        colors: palette("Low to high", [
            [0, "#a9a49d"],
            [0.5, "#e6e2dc"],
            [1, "#ffffff"],
        ]),
    },
    variants: {
        porcelain: { label: "Porcelain", tone: "light", values: {} },
        "living-coral": {
            label: "Living Coral",
            tone: "dark",
            values: { pattern: "coral", size: 7, density: 48, place: [86, 26], gloss: 15, relief: 65, colors: [[0, "#1d0509"], [0.3, "#7c1f22"], [0.6, "#e8604a"], [1, "#ffd9bd"]] },
        },
        leopard: {
            label: "Leopard",
            tone: "light",
            values: { pattern: "spots", size: 8, relief: 10, gloss: 0, density: 64, place: [82, 70], colors: [[0, "#efdcba"], [0.3, "#e0b67c"], [0.55, "#2e1a10"], [0.8, "#3a2214"], [1, "#b57b45"]] },
        },
        lacquer: {
            label: "Black Lacquer",
            tone: "dark",
            values: { size: 11, density: 58, place: [76, 80], gloss: 100, relief: 60, colors: [[0, "#020203"], [0.5, "#0a0b0e"], [1, "#1d2026"]] },
        },
        lichen: {
            label: "Lichen",
            tone: "dark",
            values: { pattern: "holes", size: 5, density: 52, place: [92, 60], gloss: 5, relief: 70, colors: [[0, "#0c1412"], [0.35, "#2f4a3c"], [0.65, "#8fa877"], [1, "#e6e6b8"]] },
        },
    },
    passes: [
        {
            name: "state",
            size: 256,
            memory: { rate: RATE, warmup: WARMUP },
            reads: { state: "state" },
            glsl: ({ pattern }) => `
      vec4 $at(ivec2 cell) {
        return texelFetch($state, clamp(cell, ivec2(0), ivec2(uSize) - 1), 0);
      }
      vec4 $main(vec2 uv) {
        ivec2 cell = ivec2(gl_FragCoord.xy);
        // Small patterns spread less in each step, and for large ones only the middle is shown.
        float wide = $size / .052, spreads = min(wide * wide, 1.), zoom = max(wide, 1.) * .98;
        vec2 p = centered(uv) * zoom;
        if (uStep < .5) {
          float start = ramp(fbm2(centered(uv) * 26. / sqrt(spreads), 2, .5, $seed(1), 0., 0.).x, -.02, .2);
          return vec4(.6 * start, .3 * start, 0., 0.);
        }
        vec4 now = $at(cell);
        vec2 s = now.xy;
        ivec2 x = ivec2(1, 0), y = ivec2(0, 1);
        vec2 away = p - centered($place);
        // Coarse in the middle and finer the further it goes.
        spreads *= mix(1., .38, ramp(length(away), .25, 1.1));
        vec2 near = .2 * ($at(cell + x) + $at(cell - x) + $at(cell + y) + $at(cell - y)).xy
          + .05 * ($at(cell + x + y) + $at(cell - x - y) + $at(cell + x - y) + $at(cell - x + y)).xy - s;

        // The clock is the count of steps: many can be done in one frame.
        float count = max(1., round(${RATE}. * uLoop)), part = floor(mod(max(uStep + 1.5 - ${WARMUP}., 0.), count)) / count, turn = 6.2831853 * part;
        away *= vec2(.75, .9);
        float reach = 1.9 * $density - length(away) - .15 + (1. - $density) * .9 * noise2(p * 1.4, $seed(2), 0.).x
          + 1.1 * $activity * noise2(p * 1.9, $seed(3), turn).x;
        reach = max(reach, .3 - 1.2 * length(p - centered(uPointer.xy)) - 2. * (1. - $pointer * uPointer.z));
        float bare = uStep < ${GROWN}. ? 0. : ramp(reach, .16, -.1);

        vec2 rate = vec2(${PATTERNS[pattern]});
        rate.y += .012 * bare;
        float eaten = (1. - s.x) * s.y * s.y;
        s += vec2(spreads * near.x + eaten - rate.x * s.x, .5 * spreads * near.y + eaten - (rate.x + rate.y) * s.y);
        if (uStep < ${WARMUP}.) return vec4(clamp(s, 0., 1.), s);
        // The last step of a turn is the first picture again. The pull before it leaves nothing to jump.
        if (part == 0.) return now.zwzw;
        s += (.004 * ramp(min(s.y, now.w), .03, .12) + .12 * ramp(part, .8, .95)) * (now.zw - s);
        return vec4(clamp(s, 0., 1.), now.zw);
      }`,
        },
    ],
    reads: { state: "state" },
    glsl: `
  /** The height in x and its slope in yz, as smooth as if there were no cells: sixteen of them, each with its weight. */
  vec3 $relief3(vec2 at) {
    vec2 size = vec2(textureSize($state, 0)), q = at * size - .5, cell = floor(q), f = q - cell, g = 1. - f;
    mat4x2 w = mat4x2(g * g * g, 4. - 3. * f * f * (2. - f), 4. - 3. * g * g * (2. - g), f * f * f) / 6.;
    mat4x2 d = mat4x2(-.5 * g * g, .5 * f * (3. * f - 4.), -.5 * g * (3. * g - 4.), .5 * f * f);
    vec3 sum = vec3(0.);
    for (int i = 0; i < 16; i++) {
      int x = i & 3, y = i >> 2;
      float v = texelFetch($state, clamp(ivec2(cell) + ivec2(x, y) - 1, ivec2(0), ivec2(size) - 1), 0).y;
      sum += v * vec3(w[x].x * w[y].y, d[x].x * w[y].y, w[x].x * d[y].y);
    }
    return sum;
  }
  vec4 $background(vec2 uv) {
    float turn = 6.2831853 * uPhase, zoom = max($size / .052, 1.) * .98;
    vec2 p = centered(uv), at = (uv - .5) / zoom + .5;
    vec3 v = $relief3(at);
    float t = clamp((v.x - .03) / .27, 0., 1.), high = t * t * (3. - 2. * t);
    // In widths of a ridge.
    vec2 slope = 6. * t * (1. - t) / .27 * v.yz * 256. / zoom * $size * .55 * $relief;
    vec3 n = normalize(vec3(-slope, 1.)), sun = normalize(vec3(-.62 + .12 * sin(turn), .55 + .1 * cos(turn), .5));
    // What stands between here and the light.
    float shade = 0.;
    for (int i = 1; i < 7; i++) {
      float far = float(i) / 6.;
      float there = ramp(texture($state, at + sun.xy * far * $size * .8 / zoom / uFrame).y, .03, .3);
      shade = max(shade, there - high - far * .85);
    }
    shade = 1. - .75 * ramp(shade * $relief * 2., 0., .7);
    float lit = max(dot(n, sun), 0.) / sun.z * shade;
    // What it is seen by: the light on it or, without relief, how high it is.
    float tone = mix(high, .02 + .27 * high + .12 * n.y + .34 * lit, min(.3 + $relief, 1.));
    vec2 away = p - centered($place) - vec2(-.25, .3);
    tone *= .72 + .36 * exp(-.9 * dot(away, away));
    vec3 seen = studioLight(reflect(vec3(0., 0., -1.), normalize(vec3(n.xy + .12 * p, n.z))), .25 * sin(turn), .22 - .19 * $gloss + length(fwidth(n)));
    float back = .015 + .6 * pow(1. - n.z, 3.);
    vec3 light = $colors(clamp(tone, 0., 1.)) + $gloss * mix(.5, 1., shade) * (back * seen.x + .36 * seen.y + .3 * seen.z);
    return vec4(light, 1.);
  }`,
});
