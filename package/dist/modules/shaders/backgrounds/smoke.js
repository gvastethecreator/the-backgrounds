import { choice, count, defineBackground, main, palette, percent } from "../../engine/contract.js";
/** From the picture to the smoke: `q.x` goes along its way, from 0 where it is born, and `q.y` across. */
const ORIGINS = {
    bottom: "vec2 q = vec2(p.y + .5 * uFrame.y, .2 * uFrame.x - p.x);",
    left: "vec2 q = vec2(p.x + .5 * uFrame.x, p.y + .1 * uFrame.y);",
    right: "vec2 q = vec2(.5 * uFrame.x - p.x, p.y + .1 * uFrame.y);",
    ground: "vec2 q = vec2(p.x, p.y + .5 * uFrame.y);",
};
/**
 * One thread that goes up, wavers and then opens. All the sheets come out of it. `place` is where a point falls
 * along the sheet and across it.
 */
const COLUMN = {
    up: "max(q.x, 0.) / $rise",
    wide: ".007 + .08 * up + .42 * up * up * (.6 + .8 * b.x)",
    place: `
    vec3 way = random3($seed(2));
    q.y += $curl * (.015 + .2 * up) * (sin(4.1 * q.x + 6.28 * way.x - turn) + .5 * sin(7.3 * q.x + 6.28 * way.y - 2. * turn));
    q += (stir(q * 1.2, .36 * $curl, 3, $seed(3), turn, 0.) / 1.2 - q) * ramp(up, .1, .8);
    q.y += (a.y - .5) * .8 * up * up;`,
    there: "ramp(at.x, -.03, .05) * ramp(up, 1.3, .3), open = ramp(up, 0., .6)",
    along: "vec4(2.6, -3.9, 5.6, 8.3)",
};
/** Sheets that lie one over another, as far as the picture goes. */
const BANK = {
    up: "max(q.y, 0.) / $rise",
    wide: ".3 * $rise * (.6 + .6 * b.x)",
    place: `
    q += stir(q * vec2(.7, 1.3) + 3. * float(i), .7 * $curl, 4, $seed(3), turn, 0.) / vec2(.7, 1.3) - q - 3. * float(i) / vec2(.7, 1.3);
    q.y -= $rise * (.06 + .13 * float(i)) + .08 * sin(1.3 * q.x + 6.28 * a.y + turn);`,
    there: "exp(-2.2 * up * up) * (.6 + .5 * a.z), open = 1.",
    along: "vec4(1.1, -1.7, 2.9, 4.7)",
};
/**
 * A few sheets of smoke in still air, thin as silk. They come out as one thread, open as they go and fold
 * over themselves, or lie on the ground. Each one is `foldedSheet`: all that is seen is how much of it
 * falls on a pixel. The smoke gives no light of its own, it only takes the color of the lamp or hides
 * what is behind.
 */
export default defineBackground({
    label: "Smoke",
    about: "A few thin sheets of smoke that rise, open and curl in the dark, or pale steam on white.",
    family: "Matter",
    version: 2,
    loop: 40,
    still: 12.9,
    controls: {
        origin: main(choice("Origin", { bottom: "Bottom", left: "Left", right: "Right", ground: "Ground" }, "bottom")),
        amount: main(percent("Amount", 55, 100, 10)),
        sheets: count("Sheets", 3, 1, 5),
        curl: main(percent("Curl", 60)),
        rise: percent("Rise", 95, 150, 40),
        softness: percent("Softness", 18),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [
            [0, "#0b0c0e"],
            [0.4, "#4d545c"],
            [0.75, "#a9adb0"],
            [1, "#f3efe6"],
        ]),
    },
    variants: {
        wisps: { label: "Wisps", tone: "dark", seed: 9, values: { curl: 45 } },
        "low-fog": {
            label: "Low Fog",
            tone: "dark",
            values: {
                origin: "ground", sheets: 4, amount: 85, rise: 55, softness: 60, curl: 70,
                colors: [[0, "#10161a"], [0.4, "#3f4d54"], [0.75, "#8b989b"], [1, "#e4e2d8"]],
            },
        },
        "white-steam": {
            label: "White Steam",
            tone: "light",
            seed: 5,
            values: {
                amount: 90, softness: 45,
                colors: [[0, "#cfd8de"], [0.4, "#e3e9ec"], [0.75, "#f7f9f9"], [1, "#ffffff"]],
            },
        },
        incense: {
            label: "Incense",
            tone: "dark",
            seed: 4,
            values: {
                sheets: 1, amount: 80, softness: 10, rise: 120, curl: 75,
                colors: [[0, "#140d0a"], [0.4, "#5a4034"], [0.75, "#c39a78"], [1, "#ffe9cc"]],
            },
        },
        saffron: {
            label: "Saffron",
            tone: "light",
            seed: 5,
            values: {
                origin: "right", sheets: 5, amount: 95, softness: 35, rise: 100,
                colors: [[0, "#efe6d6"], [0.4, "#f3b866"], [0.75, "#e2801f"], [1, "#a8430f"]],
            },
        },
    },
    glsl: ({ origin }) => {
        const { up, wide, place, there, along } = origin === "ground" ? BANK : COLUMN;
        return `
  vec2 $place(vec2 q, int i, vec3 a, vec3 b) {
    float turn = 6.2831853 * uPhase, up = ${up}, wide = ${wide};${place}
    return vec2(q.x, q.y / wide);
  }

  /** Sheet i: how much of it falls on the pixel, and from which part. */
  vec2 $sheet(vec2 q, int i) {
    float turn = 6.2831853 * uPhase;
    uint bits = hashCell(vec2(i, 0), $seed(1));
    vec3 a = random3(bits), b = random3(hash(uvec2(bits, 3)));
    vec2 at = $place(q, i, a, b);
    float up = ${up}, wide = ${wide}, there = ${there};
    vec4 along = ${along} * (.8 + .4 * vec4(b, a.z));
    vec4 across = vec4(2.2, 4.1, 6.3, 9.9) * (.85 + .3 * vec4(a, b.x)), tall = vec4(.95, .5, .28, .12) * 1.2 * $curl * open;
    vec4 phase = 6.2831853 * vec4(a.yz, b.xy) + turn * vec4(-1, 1, -2, -2);
    // The whirls have stretched it, here more and there less. Asked of each point: \`dFdx\` holds for four
    // pixels, and a narrow fold came out as a row of dashes.
    vec2 aside = $place(q + vec2(uTexel, 0.), i, a, b) - at, above = $place(q + vec2(0., uTexel), i, a, b) - at;
    vec2 scale = sqrt(aside * aside + above * above) / uTexel;
    // Where they fold the air over itself a sheet would have no width at all.
    scale = vec2(clamp(scale.x, .5, 2.), max(scale.y, .6 / wide));
    float blur = (.003 + .07 * $softness * $softness) * (1. + 2. * up) * min(scale.y, 1.5 / wide);
    vec2 seen = foldedSheet(at, scale, tall, along, across, phase, blur, uTexel, vec4(6.2831853 * b + turn, .3));
    return vec2(seen.x * there, seen.y);
  }

  vec4 $background(vec2 uv) {
    vec2 p = centered(uv), away = p - centered(uPointer.xy);
    // The hand pushes the air aside.
    p -= .22 * $pointer * uPointer.z * away * exp(-9. * dot(away, away)) / (length(away) + .08);
    ${ORIGINS[origin]}
    vec3 light = $colors(0.);
    for (int i = int($sheets) - 1; i >= 0; i--) {
      vec2 seen = $sheet(q, i);
      float cover = 1. - exp(-1.3 * $amount * $amount * seen.x);
      light = mix(light, $colors(clamp(.38 + .6 * cover + .12 * seen.y, .1, 1.)), cover);
    }
    return vec4(fineGrain(light, p, .08, $seed(9)), 1.);
  }`;
    },
});
