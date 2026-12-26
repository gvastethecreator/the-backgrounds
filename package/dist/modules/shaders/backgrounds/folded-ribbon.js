import { choice, count, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
import { ribbon, shadowOf } from "../lib/ribbon.js";
/**
 * A strip that goes to and fro in depth as it advances, seen from a little above. Where it comes back it
 * shows its other face. It gets straight before it leaves the picture.
 */
const CLOTH = `
    float turn = 6.2831853 * uPhase;
    vec3 dice = random3($seed(1)), more = random3($seed(2));
    // Most of the places that are looked at fall on the folds.
    float x = s * (1.5 + 1.6 * s * s * s * s), k = 1.85 * $folds;
    float t = k * x + 6.28 * dice.x + .5 * sin(2. * x + 6.28 * dice.y) + .22 * sin(turn);
    float open = exp(-pow(x / 1.05, 4.)) * (1. - .6 * uScroll);
    float reach = min(1.15 / k, .42), deep = -open * reach * cos(t);
    float tip = .62 + .12 * sin(turn + 2.) + $twist * (1.5 * sin(1.6 * x + 6.28 * dice.z) + .5 * sin(t + 6.28 * more.x));
    float lean = $twist * .9 * sin(1.9 * x + 6.28 * more.y + .3 * sin(turn + 1.));
    vec2 way = vec2(cos($angle), sin($angle)), side = vec2(-way.y, way.x);
    float along = x + open * (.95 + .25 * more.z) / k * sin(2. * t);
    float aside = .1 * sin(1.8 * x + 6.28 * more.z + .25 * sin(turn)) - deep * sin(tip);
    middle = vec3(centered($place) + way * along + side * aside, deep * cos(tip) + .8 * reach + .3 * $width);
    across = .5 * $width * vec3(way * sin(lean) + side * cos(lean) * cos(tip), sin(tip));`;
/** Where the light is: how far aside for each step towards the eye. */
const SLANT = "vec2(-.45, .6)";
const SHADOW = shadowOf(CLOTH, SLANT);
/** The color of the sheet, `own`, out of the place in it, and how it shines. */
const MATERIALS = {
    paper: `
    own *= 1. + .05 * noise2(a.at * vec2(260., 90.), $seed(5), 0.).x;
    float gloss = .45 * pow(shine, 5.);`,
    striped: `
    float y = a.at.y * 3.5, wide = 3.5 * a.hem / max(1. - abs(a.at.y), 1e-3);
    if (face) own = mix($colors(.3), $colors(.6), edge(.25 - abs(y - floor(y) - .5), 3.5 * uTexel / max(wide / 3.5, 1e-3)));
    float gloss = .45 * pow(shine, 5.);`,
    satin: `
    // Threads run along it, so the shine spreads across the folds.
    float thread = noise2(vec2(a.at.x * 9., a.at.y * 130.), $seed(5), 0.).x;
    // It never lies flat: wide soft dents, that catch the light.
    shine = max(shine + .22 * noise2(vec2(a.at.x * 7. + a.at.y, a.at.y * 1.3), $seed(6), 6.2831853 * uPhase).x, 0.);
    float gloss = (.12 * pow(shine, 6.) + pow(shine, 30.)) * (1. + .4 * thread);
    shade *= shade * .75;`,
    sheer: `
    float gloss = .8 * pow(shine, 6.);`,
};
export default defineBackground({
    label: "Folded Ribbon",
    about: "One wide ribbon of cloth or paper that folds over itself on a plain wall.",
    family: "Matter",
    version: 1,
    loop: 30,
    still: 5,
    controls: {
        material: main(choice("Material", { paper: "Paper", striped: "Striped", satin: "Satin", sheer: "Sheer" }, "paper")),
        width: main(percent("Width", 42, 80, 5)),
        folds: main(count("Folds", 2, 1, 5)),
        twist: percent("Twist", 20),
        angle: number("Angle", { min: -90, max: 90, default: 50, unit: "°", step: 1 }),
        place: point("Center", 71, 45),
        sheen: percent("Sheen", 45),
        colors: palette("Colors", [
            [0, "#f3f0ea"],
            [0.3, "#ff5a36"],
            [0.6, "#ff9d3c"],
            [0.8, "#ffd27a"],
            [1, "#2b3fd0"],
        ]),
    },
    variants: {
        "bright-fold": { label: "Bright Fold", tone: "light", values: {} },
        "satin-night": {
            label: "Satin Night",
            tone: "dark",
            seed: 8,
            values: {
                material: "satin", twist: 35, width: 55, sheen: 70,
                colors: [[0, "#12090c"], [0.3, "#a3122f"], [0.6, "#c01a3c"], [0.8, "#8f1030"], [1, "#e0a24a"]],
            },
        },
        sheer: {
            label: "Sheer",
            tone: "light",
            seed: 2,
            values: {
                material: "sheer", width: 60, folds: 3, twist: 30,
                colors: [[0, "#f2f1ee"], [0.3, "#4a9ad4"], [0.6, "#58b8c4"], [0.8, "#7cc9a4"], [1, "#e88a9a"]],
            },
        },
        regatta: {
            label: "Regatta",
            tone: "light",
            values: {
                material: "striped", folds: 1, angle: 35, twist: 25, place: [62, 50],
                colors: [[0, "#dfe6e6"], [0.3, "#16305c"], [0.6, "#f7f3e8"], [0.8, "#f7f3e8"], [1, "#d8342a"]],
            },
        },
        clay: {
            label: "Clay",
            tone: "light",
            seed: 2,
            values: {
                folds: 5, angle: 90, width: 36, twist: 10,
                colors: [[0, "#d9a184"], [0.3, "#d28e6c"], [0.6, "#dc9f7e"], [0.8, "#e6b294"], [1, "#a85a3c"]],
            },
        },
    },
    passes: SHADOW.passes,
    reads: { near: "near", wide: "wide" },
    glsl: ({ material }) => `${ribbon(CLOTH)}
  ${SHADOW.glsl}

  vec3 $skin($Pass a, float lit) {
    bool face = a.normal.z > 0.;
    vec3 n = face ? a.normal : -a.normal, sun = normalize(vec3(${SLANT}, .9));
    vec3 own = $colors(face ? .3 + .5 * ramp(a.at.x, -.8, .8) : 1.);
    float shade = .46 + .66 * max(dot(n, sun), 0.) * lit, shine = max(dot(n, normalize(sun + vec3(0., 0., 1.))), 0.);
    ${MATERIALS[material]}
    // In the shade the light has already bounced on it, and its color gets deeper.
    own = pow(own, vec3(1. + .5 * max(1. - shade, 0.))) * shade;
    return own + mix(own, vec3(1.), ${material === "satin" ? ".18" : ".5"}) * $sheen * gloss * lit;
  }

  vec4 $background(vec2 uv) {
    vec2 p = centered(uv);
    $Pass[4] found;
    $passes(p, vec2(0.), found);
    vec3 light = $colors(0.) * (1. + .08 * p.y - .04 * p.x);
    float open = $lit(vec3(p, 0.));
    light = pow(light, vec3(1.25 - .25 * open)) * mix(.6, 1., open);
    for (int i = 3; i >= 0; i--) {
      $Pass a = found[i];
      if (a.cover <= 0.) continue;
      vec3 skin = $skin(a, $lit(vec3(p, a.z)));
      ${material === "sheer" ? "a.cover *= 1. - .5 * exp(1. - 1. / max(abs(a.normal.z), .1)) + .25 * edge(.004 - a.hem, uTexel);" : "skin *= 1. + .35 * edge(.0022 - a.hem, uTexel);"}
      light = mix(light, skin, min(a.cover, 1.));
    }
    return vec4(fineGrain(light, p, .1, $seed(9)), 1.);
  }`,
});
