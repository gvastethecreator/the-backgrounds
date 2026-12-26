import { choice, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
import { shrinking, SIX, SOFTENED } from "../lib/pyramid.js";
/**
 * The alphabets, drawn for this background. A sign is up to five straight strokes between the points of a grid of
 * 5 x 7, from 00, the lower left one, to 46; one with no length is a dot. The digit after `o` is a round, of `$round`.
 */
const SIGNS = `
2420 0040 o1; 2226 0444 o3; 2426 2220 0303 4343 o2; 0006 0646 4640 2222; 0646 2622 0040; 0644 4402 0240;
0600 0040 4043 4646; 0646 0333 4343 0040; 0044 4004 0646; 2620 0220 2042 0646; 0326 2643 0343 2320; 2426 o4;
2220 0040 o5; 0603 0343 4346 2620; 0626 2623 2343 4340 0000; 2643 4320 2003 0326 2323; 0006 2125 4046;
0024 2440 2626; 4606 0600 0040 3333; 0623 4623 2320 0040; 0400 0040 4046 4626; 0646 2424 2222 0040;
0006 0343 4346 4040; 2026 0204 4244`;
const DIGITS = `
o6; 2026 2604 0040; 0646 4643 4303 0300 0040; 0646 4640 4000 1343; 4046 4602 0242; 4606 0603 0343 4340 4000;
0226 2636 o4; 0646 4610; o7; 4420 2010 o5`;
/** Three numbers of 32 bits for a sign: two strokes in each, and the round at the end. */
const bitsOf = (sign) => {
    const strokes = sign.match(/\b\d{4}\b/g) ?? ["9999"];
    const bits = Array.from({ length: 5 }, (_, i) => {
        const [a, b, c, d] = [...(strokes[i] ?? strokes[0])].map(Number);
        // Out of the grid there is nothing to see: that is where a sign without strokes has them.
        return a > 4 ? 63 | (63 << 6) : a + 5 * b | (c + 5 * d) << 6;
    });
    const round = Number(/o(\d)/.exec(sign)?.[1] ?? 0);
    return `uvec3(${bits[0] | bits[1] << 12}u,${bits[2] | bits[3] << 12}u,${bits[4] | round << 12}u)`;
};
/** \`$ink\`: distance from a place of the grid to the sign that \`bits\` choose. */
const drawn = (text) => {
    const signs = text.split(";").map(bitsOf);
    return `
  float $round(vec2 p, uint kind) {
    if (kind == 0u) return 9.;
    if (kind == 7u) return p.y > 3.2 ? abs(length(p - vec2(2., 4.6)) - 1.4) : abs(length(p - vec2(2., 1.6)) - 1.6);
    if (kind < 4u) return abs(length(p - vec2(2., 7. - 2. * float(kind))) - 1.);
    return abs(stroke(p, vec2(2., kind == 5u ? 4. : 2.), vec2(2., kind == 4u ? 2. : 4.)) - 2.);
  }
  float $ink(vec2 p, uint bits) {
    const uvec3 signs[${signs.length}] = uvec3[${signs.length}](${signs.join()});
    uvec3 sign = signs[int(bits % ${signs.length}u)];
    float away = $round(p, sign.z >> 12);
    for (int i = 0; i < 5; i++) {
      uint two = sign[i / 2] >> (i % 2 * 12);
      vec2 a = vec2(two % 64u % 5u, two % 64u / 5u), b = vec2((two >> 6) % 64u % 5u, (two >> 6) % 64u / 5u);
      away = min(away, stroke(p, a, b));
    }
    return away - .4;
  }`;
};
const ALPHABETS = {
    signs: drawn(SIGNS),
    digits: drawn(DIGITS),
    binary: drawn(DIGITS.split(";").slice(0, 2).join(";")),
    // Lamps in a grid, with the same on both sides: that is enough to make each one look like a sign.
    lamps: `float $ink(vec2 p, uint bits) {
    vec2 cell = clamp(floor(p + .5), vec2(0.), vec2(4., 6.));
    int i = int(abs(cell.x - 2.) + 3. * cell.y);
    return ((bits >> i) & 1u) == 0u ? 9. : length(p - cell) - .43;
  }`,
};
const controls = {
    characters: main(choice("Characters", { signs: "Signs", digits: "Digits", binary: "Binary", lamps: "Lamps" }, "signs")),
    focus: point("Focus", 70, 55),
    size: main(number("Character size", { min: 10, max: 120, default: 28, unit: "px", step: 1 })),
    filled: percent("Columns filled", 75),
    trail: number("Trail", { min: 2, max: 40, default: 16, unit: "", step: 1 }),
    glow: percent("Glow", 60),
    depth: main(percent("Depth", 60)),
    pointer: percent("Pointer", 0),
    colors: palette("Colors", [[0, "#04060b"], [0.32, "#17426b"], [0.72, "#86ccf7"], [1, "#f6fcff"]]),
};
/**
 * Columns of signs that fall at three distances, seen through a lens with little depth of field. All the light goes
 * to one picture, a color channel for each distance, and the last step blurs each one as much as it is out of focus.
 */
export default defineBackground({
    label: "Digital Rain",
    about: "Columns of glowing signs, digits or ones and zeros that fall like code, near and far, with a soft focus.",
    family: "Light",
    version: 1,
    loop: 24,
    still: 9,
    controls,
    variants: {
        cipher: { label: "Night Cipher", tone: "dark", values: {} },
        phosphor: {
            label: "Phosphor Tube",
            tone: "dark",
            values: {
                characters: "lamps", size: 34, trail: 12, glow: 55, depth: 35,
                colors: [[0, "#020c0c"], [0.3, "#0b5a52"], [0.7, "#2fdcbc"], [1, "#eafff4"]],
            },
        },
        binary: {
            label: "Binary Drift",
            tone: "dark",
            values: {
                characters: "binary", size: 64, filled: 60, trail: 8, glow: 40, depth: 100,
                colors: [[0, "#0d0a09"], [0.35, "#33251e"], [0.75, "#a87a58"], [1, "#f3dcc0"]],
            },
        },
        paper: {
            label: "Paper Feed",
            tone: "light",
            values: {
                characters: "digits", size: 22, filled: 55, trail: 18, glow: 0, depth: 30,
                colors: [[0, "#f3f1ec"], [0.35, "#bdb8ae"], [0.75, "#57534c"], [1, "#0c0c0e"]],
            },
        },
        neon: {
            label: "Neon Script",
            tone: "dark",
            values: {
                size: 46, filled: 85, trail: 9, glow: 75, depth: 80,
                colors: [[0, "#0b0416"], [0.35, "#4a1259"], [0.75, "#ff4f8b"], [1, "#ffeedd"]],
            },
        },
    },
    passes: [
        {
            name: "rain",
            glsl: ({ characters }) => `
      ${ALPHABETS[characters]}

      /** The light of the signs of one distance, and in y only that of the first one of each drop. \`cell\` is how tall the place of a sign is. */
      vec2 $fall(vec2 p, float cell, uint layer) {
        vec2 grid = cell * vec2(.76, 1.), at = vec2(p.x, .5 * uFrame.y - p.y) / grid, own = floor(at);
        uint bits = hashCell(vec2(own.x, layer), $seed(1));
        vec3 dice = random3(bits), more = random3(hash(uvec2(bits, 3)));
        // Few columns and weak ones far from the focus.
        float side = ((own.x + .5) * grid.x - centered($focus).x) / .62, near = exp(-side * side);
        near = max(near, .9 * $pointer * uPointer.z * exp(-pow(((own.x + .5) * grid.x - centered(uPointer.xy).x) / .16, 2.)));
        float awake = ramp($filled * mix(.4, 1., near) - dice.x, 0., .05);
        if (awake == 0.) return vec2(0.);

        // One or two drops go down the column, a whole number of times.
        float rows = ceil(uFrame.y / cell) + $trail + 2. + floor(12. * more.x);
        float head = rows * fract(uPhase * (dice.y < .7 ? 1. : 2.) + .4 * uScroll + dice.z) - own.y;
        float behind = mod(head, rows);
        if (more.y < .6) behind = min(behind, mod(head + rows * (.35 + .3 * more.z), rows));
        float tail = max(1. - max(behind - 1., 0.) / $trail, 0.);
        // The first sign hands its light over to the next one.
        float first = ramp(behind, 0., .5) * ramp(behind, 1.5, 1.), light = max(first, .8 * ramp(behind, 0., .5) * pow(tail, 1.5));
        if (light < .004) return vec2(0.);

        // A sign becomes another one from time to time, and goes out for a moment as it does.
        uint mine = hashCell(own, $seed(2) + layer);
        vec2 beat = random2(mine);
        float turns = 3. + floor(14. * beat.x * beat.x), step = turns * uPhase + beat.y, part = fract(step);
        uint sign = hash(uvec2(mine, uint(mod(floor(step), turns))));
        light *= ramp(min(part, 1. - part), 0., .07) * (.8 + .2 * beat.y);

        vec2 place = (vec2(at.x - own.x, 1. - at.y + own.y) - .5) * vec2(6.46, 8.5) + vec2(2., 3.);
        return vec2(light, light * first) * awake * mix(.5, 1., near) * edge(-$ink(place, sign), 8.5 * uTexel / cell);
      }

      vec4 $main(vec2 uv) {
        vec2 p = centered(uv);
        float cell = $size * uPx * 1.35;
        vec2 middle = $fall(p, cell, 0u);
        return vec4(middle.x, $fall(p + .13, .55 * cell, 1u).x, $fall(p + .37, 2.4 * cell, 2u).x, middle.y);
      }`,
        },
        ...shrinking({ levels: 6, first: "vec4 $main(vec2 uv) { return shrink($picture, uv); }" }).map((pass, i) => i ? pass : { ...pass, reads: { picture: "rain" } }),
    ],
    reads: { rain: "rain", ...SIX },
    glsl: `
  ${SOFTENED}
  vec4 $background(vec2 uv) {
    vec2 p = centered(uv), hand = p - centered(uPointer.xy);
    float push = $pointer * uPointer.z * exp(-dot(hand, hand) / .05);
    // The lens is a bit turned: it is sharp at the focus, and away from it for what is nearer or farther.
    float turned = dot(p - centered($focus), vec2(1.1, -.6));
    vec3 off = .03 * $depth * (1. - push) * abs(vec3(0., -.55, 1.) + turned);
    vec4 sharp = texture($rain, uv);
    vec3 light;
    for (int i = 0; i < 3; i++) {
      float seen = ramp(off[i], .0005, .004);
      // Out of focus a stroke spreads its light. The eye still expects to see it.
      light[i] = mix(sharp[i], seen > 0. ? (1. + 60. * off[i]) * $softened(uv, max(off[i], .004))[i] : 0., seen);
    }
    light *= vec3(1. + push, .5, .5);
    // The first sign of a drop is the one that lights the air around it.
    float spill = $glow * dot($softened(uv, .013).ra + 2.5 * $softened(uv, .05).ra, vec2(.8, 2.6)) * (1. + push);
    float tone = 1. - (1. - min(light.x, 1.)) * (1. - min(light.y, 1.)) * (1. - min(light.z, 1.)) * exp(-spill);
    return vec4($colors(tone), 1.);
  }`,
});
