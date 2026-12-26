import { choice, defineBackground, main, number, palette, percent } from "../../engine/contract.js";
/**
 * What the slab is made of. `stone` draws it once: the color in rgb, and in a what the light needs of it.
 * `lit` puts the light on it, and is all that moves.
 */
const STONES = {
    veined: {
        stone: `
    float feather = fbm2(b * vec2(1.1, 5.) + tear, 8, .64, $seed(3), 0., 6. * unit).x;
    // Where the slab is broken, and where it is whole.
    float strong = ramp(cloud.x + .35 * feather + .7 * $veins - .2, -.12, .3);
    // The sheets cut the slab at a slant: sharp on the side where they come out, and fading on the one where they go under.
    vec3 large = $cracks(b, vec2(.42, 1.1), .4, $seed(4), tear);
    float width = .07 * $veins * strong * strong * max(.3 + 2.2 * tear.y + feather, .04);
    float core = line(large.x, width, unit) * ramp(strong, .0, .25);
    float dive = large.x > 0. ? exp(-large.x / (.01 + .16 * strong)) : exp(large.x / (.003 + .02 * strong));
    dive *= strong * clamp(.6 + 1.6 * feather, 0., 1.);
    // Others that never get to the surface.
    vec3 under = $cracks(b + 3.7, vec2(.8, 2.), .5, $seed(5), tear.yx);
    float deep = exp(-abs(under.x) / .03) * ramp(cloud.y + .3 * feather, -.05, .4);
    vec3 fine = $cracks(b, vec2(1.8, 4.4), .5, $seed(6), tear);
    float thin = line(fine.x, .0025 * clamp(.5 + 3. * feather, .2, 1.4), unit) * ramp(strong * .5 + fine.z * .5 + .5 * $veins + feather, .55, 1.);
    float smoke = ramp(.9 * cloud.x + .8 * feather, -.2, .6);
    float body = .6 - .22 * smoke - .14 * deep - .42 * dive + .06 * grain;
    vec3 color = mix($colors(clamp(body, 0., .6)), $colors(.8), .75 * thin);
    color = mix(color, mix($colors(1.), $colors(.8), clamp(.3 + 2. * grain + feather, 0., 1.)), .92 * core);
    return vec4(color, max(core, .5 * thin));`,
        lit: `
    vec3 light = stone.rgb * (.66 + .12 * near) + gleam * (.018 + .43 * luma(stone.rgb)) * (.7 * seen.x + .5 * seen.y);`,
    },
    metal: {
        stone: `
    float lumps = fbm2(b * 5., 7, .62, $seed(3), 0., 7. * unit).x, feather = fbm2(b * vec2(1.1, 5.) + tear, 8, .64, $seed(10), 0., 6. * unit).x;
    float strong = ramp(cloud.x + .3 * feather + .7 * $veins - .2, -.12, .34);
    vec3 large = $cracks(b, vec2(.42, 1.1), .4, $seed(4), tear);
    // The metal swells into nodules and nearly breaks between them.
    float width = .24 * $veins * strong * strong * max(.22 + 2.2 * lumps + tear.y, .02);
    float core = line(large.x, width, unit) * ramp(strong, 0., .2);
    vec3 fine = $cracks(b, vec2(1.8, 4.4), .5, $seed(6), tear);
    float near = exp(-abs(large.x) / .09) * strong;
    float thin = line(fine.x, .0035 * max(.4 + 2. * lumps, .2), unit) * ramp(fine.z * .4 + near + .35 * $veins + feather, .5, 1.);
    // Older veins, seen through the dark stone.
    vec3 under = $cracks(b + 3.7, vec2(.8, 2.), .5, $seed(5), tear.yx);
    float deep = exp(-abs(under.x) / .022) * ramp(cloud.y + .5 * feather, -.1, .45);
    float smoke = ramp(.8 * cloud.x + .9 * feather, -.15, .6), dive = exp(-max(large.x, -6. * large.x) / (.02 + .13 * strong)) * strong;
    vec3 color = $colors(clamp(.45 * smoke * smoke + .4 * deep + .4 * dive + .05 * grain, 0., .6));
    color = mix(color, $colors(.8), .55 * thin * (1. - near));
    float metal = max(core, thin * near);
    // From red to pale, as the ore was purer or not.
    color = mix(color, $colors(1.) * (.75 + .9 * lumps + .35 * grain), metal);
    float swell = sqrt(max(1. - 2. * abs(large.x) / max(width, 1e-4), 0.));
    return vec4(color, metal * (.45 + .4 * swell + .35 * lumps + .15 * grain));`,
        lit: `
    float metal = min(2.2 * stone.a, 1.);
    vec3 shine = studioLight(reflect(vec3(0., 0., -1.), normalize(vec3(n.xy / n.z + vec2(-.25, .2) - .006 * slope / uTexel, 1.))), 0., .25);
    vec3 light = stone.rgb * mix(.45 + .55 * near, .12 + .8 * shine.x + 1.7 * shine.y + shine.z, metal)
      + gleam * (1. - .8 * metal) * (.045 * seen.x + .04 * seen.y);`,
    },
    onyx: {
        stone: `
    // Layers of mineral that grew one over another around the holes that they filled.
    float milk = fbm2(b * vec2(1.6, 3.), 7, .6, $seed(3), 0., 3. * unit).x;
    float grown = 7. * noise2(b * vec2(.7, 1.1), $seed(10), 0.).x + 3. * cloud.x + 1.2 * tear.x * (.4 + $veins);
    float layer = floor(grown), part = grown - layer;
    vec2 low = random2(hashCell(vec2(layer - 1., 0.), $seed(11))), own = random2(hashCell(vec2(layer, 0.), $seed(11)));
    float side = ramp(part, 0., .12 + 6. * unit);
    float threads = fbm2(vec2(grown * 5., .6 * b.x), 5, .7, $seed(12), 0., 60. * unit).x;
    float tone = mix(low.x + .3 * low.y, own.x + .3 * (own.y - .5) * part, side);
    tone = .15 + .5 * tone + 1.1 * $veins * threads + .5 * milk + .05 * grain;
    // Rust that seeped in through the cracks.
    vec3 large = $cracks(b, vec2(.5, 1.2), .45, $seed(4), tear);
    float seep = ramp(cloud.y + .4 * milk + .6 * $veins, .1, .5), vein = line(large.x, .012 * $veins * max(.3 + 3. * milk, .1), unit) * seep;
    vec3 color = $colors(clamp(tone, 0., .8));
    color = mix(color, $colors(1.), clamp(.75 * vein + .45 * seep * exp(-abs(large.x) / .03), 0., 1.));
    return vec4(color, clamp(.25 + tone + .6 * milk - .5 * vein, 0., 1.));`,
        lit: `
    // A lamp behind the slab: what is thin lets it through, and takes its color twice.
    vec2 away = p - .5 * uFrame * vec2(.45, -.1) - .16 * vec2(cos(turn), .6 * sin(turn));
    float behind = 1. / (1. + 4.2 * dot(away, away));
    vec3 light = stone.rgb * (.05 + .1 * near) + stone.rgb * mix(stone.rgb, vec3(1.), .55) * 1.35 * behind * behind * (.25 + stone.a)
      + gleam * (.06 * seen.x + .05 * seen.y);`,
    },
};
/**
 * A polished slab. The stone is drawn only once, with all the detail that the screen can show, and stands
 * still: what moves is the light of a photo studio on its polish.
 *
 * The healed cracks are the borders of long blocks, torn at every size on a folded bed.
 */
export default defineBackground({
    label: "Marble",
    about: "A slab of polished stone with a few large veins, and the soft lights of a studio that slide over it.",
    family: "Matter",
    version: 1,
    loop: 30,
    still: 23,
    controls: {
        stone: main(choice("Stone", { veined: "Veined", metal: "Metal veins", onyx: "Onyx" }, "veined")),
        size: main(percent("Size", 90, 200, 30)),
        veins: main(percent("Veins", 45)),
        fold: percent("Fold", 50),
        direction: number("Direction", { min: 0, max: 180, default: 35, unit: "°", step: 1 }),
        polish: percent("Polish", 65),
        pointer: percent("Pointer", 0),
        colors: palette("Body, thin and thick veins", [
            [0, "#7d8288"],
            [0.3, "#b9bcbf"],
            [0.6, "#eceae6"],
            [0.8, "#8d9195"],
            [1, "#4d5258"],
        ]),
    },
    variants: {
        carrara: { label: "Carrara", tone: "light", seed: 7, values: { fold: 30 } },
        "black-gold": {
            label: "Black and Gold",
            tone: "dark",
            seed: 6,
            values: { stone: "metal", fold: 40, colors: [[0, "#060606"], [0.3, "#1d1b1a"], [0.6, "#4c4743"], [0.8, "#a59b8e"], [1, "#d9a24a"]] },
        },
        onyx: {
            label: "Onyx",
            tone: "dark",
            seed: 5,
            values: { stone: "onyx", fold: 60, colors: [[0, "#6b2c0c"], [0.2, "#c0762c"], [0.42, "#e8b061"], [0.62, "#f7e3b4"], [0.8, "#c9c79a"], [1, "#5a1f0a"]] },
        },
        calacatta: {
            label: "Calacatta",
            tone: "light",
            seed: 11,
            values: { size: 130, veins: 75, fold: 22, direction: 48, colors: [[0, "#a08a6c"], [0.3, "#d9ccb6"], [0.6, "#f8f5f0"], [0.8, "#a58f70"], [1, "#6a5a48"]] },
        },
        verde: {
            label: "Verde",
            tone: "dark",
            seed: 8,
            values: { fold: 45, veins: 60, direction: 130, colors: [[0, "#3f7a5f"], [0.3, "#164534"], [0.6, "#061a14"], [0.8, "#6f9c86"], [1, "#d5dfcb"]] },
        },
    },
    passes: [
        {
            name: "stone",
            once: true,
            glsl: ({ stone }) => `
      /** The nearest crack: in x how far, less than 0 on one of its sides, in y the block and in z its chance. */
      vec3 $cracks(vec2 b, vec2 times, float torn, uint seed, vec2 tear) {
        vec2 q = b * times + torn * tear, id = mosaicPiece(q, seed, 1., vec4(0));
        vec4 cut = mosaicBorder(q, id, seed, 1., vec4(0), 0.);
        uint own = mosaicBits(id, seed), other = mosaicBits(cut.zw, seed);
        float far = cut.x / length(times * vec2(cos(cut.y), sin(cut.y)));
        return vec3(own < other ? far : -far, random1(own), random1(own ^ other));
      }
      vec2 $bed(vec2 p, float unit) {
        p = mat2(cos($direction), -sin($direction), sin($direction), cos($direction)) * p;
        return stir(p * vec2(.7, 1.), .6 * $fold, 4, $seed(1), 0., unit);
      }
      vec4 $main(vec2 uv) {
        vec2 p = centered(uv) / $size;
        float unit = uTexel / $size;
        vec2 b = $bed(p, unit);
        // The folds stretch it, here more and there less, and a thin vein has to know how much.
        unit = max(length($bed(p + vec2(unit, 0.), unit) - b), length($bed(p + vec2(0., unit), unit) - b));
        vec2 tear = fbm2(b * 2., 8, .56, $seed(2), 0., 2. * unit), cloud = fbm2(b * vec2(.8, 1.6), 5, .5, $seed(7), 0., 2. * unit);
        float grain = fbm2(p * 60., 4, .8, $seed(8), 0., 60. * uTexel / $size).x;
        ${STONES[stone].stone}
      }`,
        },
    ],
    reads: { slab: "stone" },
    glsl: ({ stone }) => `vec4 $background(vec2 uv) {
    vec2 p = centered(uv);
    float turn = 6.2831853 * uPhase;
    vec4 stone = texture($slab, uv);
    ${stone === "metal" ? `// How the metal swells: the mirror breaks up on it.
    vec2 x = vec2(1., 0.) / uSize, y = vec2(0., 1.) / uSize;
    vec2 slope = vec2(texture($slab, uv + x).a - texture($slab, uv - x).a, texture($slab, uv + y).a - texture($slab, uv - y).a);` : ""}
    // The slab is flat to the hand, not to a lamp.
    vec2 wave = .02 * noiseSlope(p * 1.7, $seed(9), 0.).yz;
    vec2 lean = .2 * vec2(sin(turn), .5 * cos(turn));
    lean = mix(lean, .35 * centered(uPointer.xy), $pointer * uPointer.z);
    vec3 n = normalize(vec3(lean + .3 * p + wave, 1.));
    float rough = mix(.3, .01, sqrt($polish)) + .25 * stone.a, gleam = mix(.3, 1., $polish);
    // Two long lamps side by side, at a slant.
    vec3 way = reflect(vec3(0., 0., -1.), n);
    way.xy = mat2(.906, -.423, .423, .906) * way.xy;
    float fall = ramp(way.y, -1.1, .55);
    vec2 seen = vec2(softBox(way, vec3(-.3, 0., .954), vec2(.17, 1.3), rough), softBox(way, vec3(.12, 0., .993), vec2(.035, 1.1), rough)) * fall * fall;
    float near = exp(-1.6 * dot(way.xy + vec2(.35, -.3), way.xy + vec2(.35, -.3)));
    ${STONES[stone].lit}
    return vec4(light, 1.);
  }`,
});
