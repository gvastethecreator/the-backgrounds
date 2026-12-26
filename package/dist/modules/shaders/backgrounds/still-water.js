import { choice, count, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/** What the water has over it, besides the color of the sky. Each one adds itself to `light` at `q`. */
const OVER = {
    sky: `
    light = mix(light, $colors(1.), exp(-3.2 * dot(off * vec2(.75, 1.3), off * vec2(.75, 1.3))));`,
    moon: `
    light += $colors(1.) * (softDisc(off, .085, max(.004, soft)) * (.92 + .5 * noise2(off * 16., $seed(5), 0.).x) + .1 * exp(-7. * length(off)) + .03 * exp(-2. * length(off)));`,
    clouds: `
    vec2 cloud = fbm2(vec2(q.x * .9, q.y * 3.4) + .5 * noise2(q * 1.3, $seed(6), turn).x, 5, .5, $seed(4), turn, 0.);
    float near = exp(-1.6 * dot(off * vec2(.6, 1.5), off * vec2(.6, 1.5)));
    light = mix(light, $colors(1.), near * (.35 + .65 * ramp(cloud.x, -.22, .2)));
    light = mix(light, $colors(.3), .75 * ramp(cloud.x, .0, .3) * (1. - .5 * near));`,
    reeds: `
    light = mix(light, $colors(1.), .8 * exp(-2.4 * dot(off * vec2(.7, 1.2), off * vec2(.7, 1.2))));
    // They grow on the far bank, so here they hang from above. The farther ones are lost in the mist.
    for (int i = 2; i >= 0; i--) {
      float apart = .042 + .014 * float(i), foot = q.x + .5 * uFrame.x, cover = 0.;
      for (int j = -3; j < 4; j++) {
        float cell = floor(foot / apart) + float(j);
        vec3 dice = random3(hashCell(vec2(cell, i), $seed(7)));
        float there = ramp(cell * apart / uFrame.x + .1 * noise2(vec2(cell * apart * 6., i), $seed(8), 0.).x, .5, .95);
        float tall = (.2 + .6 * dice.y) * there;
        if (tall < .05) continue;
        float down = (.5 * uFrame.y - q.y) / max(tall, .01), lean = (dice.z - .5) * .3 + .02 * sin(turn + 6.28 * dice.x);
        float middle = (cell + dice.x) * apart + lean * tall * down * down;
        cover = max(cover, softBand(foot - middle, .0055 * (1.05 - down * down), max(.0012 + .002 * float(i), soft)) * step(down, 1.));
        // A few carry a dark head.
        if (dice.x > .72 && tall > .35) cover = max(cover, softBar(vec2(foot - middle, (down - .82) * tall), vec2(0., .03), .0075, max(.002, soft)));
      }
      light = mix(light, $colors(0.), cover * (.85 - .27 * float(i)));
    }`,
};
/**
 * Water so still that it is a mirror. What is seen is the sky, and it only moves where a drop opens a ring:
 * the slope of the water, exact, says from which other place of the sky the light comes.
 *
 * The colors are places: deep water, the sky from low to high, and the light in it.
 */
export default defineBackground({
    label: "Still Water",
    about: "A calm pond that reflects the sky. Now and then a drop opens a ring that fades away.",
    family: "Sky and Water",
    version: 1,
    loop: 40,
    still: 11,
    controls: {
        drops: main(count("Drops", 2, 0, 6)),
        ring: main(percent("Ring size", 35, 100, 10)),
        ripple: percent("Ripple height", 40),
        reflection: percent("Reflection", 85),
        tilt: number("View tilt", { unit: "°", min: 0, max: 60, default: 50, step: 1 }),
        breeze: main(percent("Breeze", 10)),
        over: choice("Over it", { sky: "A glow", moon: "The moon", clouds: "Clouds", reeds: "Reeds" }, "sky"),
        light: point("Light", 72, 74),
        colors: palette("Water, sky, light", [[0, "#6d99a4"], [0.3, "#a3c4ce"], [0.85, "#f7f3ea"], [1, "#fffaf0"]]),
    },
    variants: {
        "pale-pond": { label: "Pale Pond", tone: "light", seed: 6, values: {} },
        "moon-pool": {
            label: "Moon Pool",
            tone: "dark",
            seed: 3,
            values: {
                over: "moon", light: [70, 66], ring: 32, ripple: 30, breeze: 5,
                colors: [[0, "#010306"], [0.3, "#0b1a2a"], [0.85, "#03070f"], [1, "#e9eef5"]],
            },
        },
        "copper-dusk": {
            label: "Copper Dusk",
            tone: "dark",
            seed: 2,
            values: {
                over: "clouds", light: [66, 80], ripple: 28,
                colors: [[0, "#120a10"], [0.3, "#3b1d2b"], [0.85, "#9c4a32"], [1, "#ffbe78"]],
            },
        },
        reeds: {
            label: "Reed Bank",
            tone: "light",
            seed: 2,
            values: {
                over: "reeds", light: [40, 62], ripple: 30, breeze: 9,
                colors: [[0, "#33403a"], [0.3, "#b9c4b4"], [0.85, "#e6e4d2"], [1, "#fff6df"]],
            },
        },
        "first-drop": {
            label: "First Drop",
            tone: "light",
            seed: 3,
            values: {
                drops: 1, ring: 70, ripple: 60, tilt: 0, breeze: 0, light: [100, 100],
                colors: [[0, "#c96a5c"], [0.3, "#f2b8a4"], [0.85, "#e58d7c"], [1, "#ffe9d8"]],
            },
        },
    },
    glsl: ({ over }) => `
  /** What a flat water shows at q, in short sides from the middle: it is upside down, with the horizon above. */
  vec3 $above(vec2 q, float turn) {
    // A ring squeezes what it shows, and then it cannot be as sharp.
    float soft = .6 * length(vec4(dFdx(q), dFdy(q)));
    vec2 off = q - centered($light);
    vec3 light = $colors(mix(.85, .3, ramp(q.y / uFrame.y, -.55, .6)));${OVER[over]}
    return light;
  }

  /** The slope that a ring leaves at a distance. It opens to a size and is gone before it gets there. */
  float $ringSlope(float far, float age, float size) {
    float front = size * (1. - (1. - age) * (1. - age)) * .9, wide = .05 + .12 * size * age, off = (far - front) / wide;
    // The short ripples run ahead of the long ones.
    float wave = 1. + .35 * clamp(off, -1.5, 1.5);
    return cos(6. * off * wave) * exp(-off * off) * ramp(age, 0., .06) * (1. - age) * (1. - age) * far / (far + .02);
  }

  vec4 $background(vec2 uv) {
    float turn = 6.2831853 * uPhase, lens = 1.2 * uFrame.y;
    vec2 p = centered(uv);
    vec4 at = ground(p, $tilt, lens);
    // Lengths of the short side in the middle of the picture.
    float unit = lens * cos($tilt) * cos($tilt);
    vec2 q = at.xy * unit - vec2(0., lens * sin($tilt) * cos($tilt)), slope = vec2(0.);

    for (int i = 0; i < int($drops); i++) {
      vec3 dice = random3(hashCell(vec2(i, 1), $seed(1)));
      float age = uPhase - float(i) / $drops - .08 - .1 * dice.z;
      age = (age - floor(age)) * uLoop / 17.;
      if (age >= 1.) continue;
      vec2 away = q - mix(vec2(-.02, -.3), vec2(.26, .04), dice.xy) * uFrame;
      float far = length(away);
      slope += away / max(far, 1e-4) * $ringSlope(far, age, 1.4 * $ring);
    }
    slope *= .8 * $ripple;

    if ($breeze > 0.) {
      float gust = ramp(noise2(q * vec2(.8, 1.6), $seed(3), turn).x, -.3, .4);
      slope += .03 * $breeze * (.25 + gust) * waves(q, 10, vec2(.5, .05), 1.2, 1.1, 8., $seed(2), vec2(at.z * unit, 0.), vec2(0., at.w * unit)).yz;
    }

    // From straight above little comes back, and more the lower one looks.
    float facing = 1. / length(vec3(at.xy, 1.));
    facing = clamp(facing + dot(slope, at.xy) * facing, 0., 1.);
    float back = $reflection * mix(1., .35 + 1.3 * pow(1. - facing, 1.5), .6);
    return vec4(mix($colors(0.), $above(p + 2.4 * slope, turn), clamp(back, 0., 1.)), 1.);
  }`,
});
