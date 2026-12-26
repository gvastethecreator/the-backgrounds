import { choice, count, defineBackground, main, number, palette, percent } from "../../engine/contract.js";
/**
 * How each cloth answers to the light. It gets `n`, the way it looks at; `lit`, the light on it, 0 to 1;
 * `deep`, how far down a fold it is; `along` and `across`, how far it is from mirroring the light, following
 * the thread and the other way; `thin`, how thin its shine is; and `yarn`, its threads. It says its `own`
 * color, how much of its `shine` covers it and its `opacity`. In the colors, 0 is the bottom of a fold, .4 the
 * cloth and .75 its shine.
 */
const CLOTHS = {
    satin: `
    // Threads run from one fold to the next, so the shine is long down each crest and thin across it.
    float wide = exp(-along * along / .16 - across * across / 1.6), band = sqrt(.012 / thin) * exp(-along * along / thin - across * across / .5);
    float tone = (.08 + .3 * lit * lit + (.08 + .4 * $sheen) * wide) * (1. - .85 * deep);
    own = $colors(min(tone, .6)) * (1. + .12 * yarn);
    shine = 1. - exp(-1.5 * $sheen * band * (1. + .6 * yarn) * (1. - .9 * deep));`,
    organza: `
    // Seen aside there is more thread in the way, and that is all that draws it.
    float band = sqrt(.012 / thin) * exp(-along * along / (.008 + thin) - across * across / .6), thick = 1. / max(n.z, .2) - 1.;
    own = $colors(.4 * exp(-1.6 * thick));
    shine = $sheen * band;
    opacity = 1. - exp(-.45 - 1.6 * thick - .5 * band);`,
    velvet: `
    // The pile hides the light that comes from the front and lets it out at the sides.
    float rim = pow(1. - n.z, 1.3), nap = .25 + .75 * lit;
    own = $colors(min((.07 + .3 * lit * lit + 1.7 * $sheen * rim * nap) * (1. - .7 * deep), .75)) * (1. + .22 * yarn);`,
};
/**
 * A cloth that fills the picture. It is a height with its exact slope: two far wider noises lead the folds
 * aside, and each fold leans over the next, which gives a soft side and a short one.
 */
export default defineBackground({
    label: "Silk",
    about: "Satin or velvet that fills the page with long soft folds and bands of shine.",
    family: "Matter",
    version: 1,
    loop: 40,
    still: 8,
    controls: {
        cloth: main(choice("Cloth", { satin: "Satin", organza: "Organza", velvet: "Velvet" }, "satin")),
        folds: main(count("Folds", 3, 1, 8)),
        depth: percent("Depth", 60),
        direction: number("Direction", { min: 0, max: 180, default: 65, unit: "°", step: 1 }),
        chaos: percent("Chaos", 45),
        sheen: main(percent("Sheen", 60)),
        shift: percent("Color shift", 25),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [
            [0, "#0a0c1c"],
            [0.4, "#2b3a86"],
            [0.75, "#c9d6ff"],
            [1, "#7a3fa0"],
        ]),
    },
    variants: {
        midnight: { label: "Midnight Satin", tone: "dark", seed: 2, values: {} },
        ivory: {
            label: "Ivory",
            tone: "light",
            seed: 5,
            values: { depth: 50, chaos: 30, direction: 115, colors: [[0, "#cbab90"], [0.4, "#f6eee3"], [0.75, "#fffbf2"], [1, "#e8b8a0"]] },
        },
        organza: {
            label: "Organza",
            tone: "light",
            seed: 2,
            values: { cloth: "organza", depth: 90, direction: 40, chaos: 60, colors: [[0, "#b06a86"], [0.4, "#f2d3da"], [0.75, "#fffaf8"], [1, "#e8a07c"]] },
        },
        velvet: {
            label: "Velvet",
            tone: "dark",
            seed: 3,
            values: { cloth: "velvet", sheen: 100, depth: 80, chaos: 60, direction: 150, colors: [[0, "#0c0206"], [0.4, "#a01236"], [0.75, "#ff9aa6"], [1, "#a03a8a"]] },
        },
        peacock: {
            label: "Peacock",
            tone: "dark",
            seed: 5,
            values: { shift: 90, direction: 20, colors: [[0, "#021214"], [0.4, "#0a6a6c"], [0.75, "#b8f0dc"], [1, "#d06a2c"]] },
        },
    },
    glsl: ({ cloth }) => `
  /** Pushes a coordinate, x, and its slope, yz, by a noise of two of them. */
  void $push(inout vec3 u, vec3 v, vec2 size, float much, uint seed, float turn) {
    vec3 n = noiseSlope(vec2(u.x, v.x) * size, seed, turn) * much;
    u += vec3(n.x, n.y * size.x * u.yz + n.z * size.y * v.yz);
  }

  /** Folds one after another along u: how high, and its slope. \`lean\` lays each one over the next. */
  vec3 $crest(vec3 u, float lean, float start) {
    float t = u.x + start, inner = t + lean * sin(t - 2.2);
    return vec3(sin(inner), cos(inner) * (1. + lean * cos(t - 2.2)) * u.yz) * detailFade(.6 * uTexel * length(u.yz));
  }

  /** A sheet of cloth at p, with its color and its opacity. */
  vec4 $sheet(vec2 p, uint layer) {
    float turn = 6.2831853 * uPhase, k = 6.2831853 * $folds / 1.7;
    float angle = $direction - .7 * float(layer);
    vec2 way = vec2(cos(angle), sin(angle));
    // In x the place in the cloth, across the folds and along them, and in yz its slope.
    vec3 u = vec3(dot(p, vec2(way.y, -way.x)), way.y, -way.x), v = vec3(dot(p, way) + .5 * uScroll, way);
    // They open as a fan: narrow where the cloth is held, and wide and calm at the other end.
    float fan = exp(.55 * v.x);
    u = vec3(u.x, u.yz + .55 * u.x * v.yz) * fan;
    layer *= 977u;
    $push(u, v, vec2(.7, .8), .3 + .8 * $chaos, $seed(1) + layer, turn);
    $push(v, u, vec2(.9, .8), .5 * $chaos, $seed(2) + layer, turn);
    $push(u, v, vec2(2.1, .9), .3 * $chaos, $seed(3) + layer, turn);
    vec3 dice = random3($seed(4) + layer) * 6.2831853;
    // Some folds die away and others are born between them.
    float some = .55 + .9 * noise2(vec2(u.x * 1.3, v.x * .9), $seed(5) + layer, turn).x;
    vec3 high = $crest(u * k * .62, .85, dice.x + .4 * sin(turn))
      + .6 * some * $crest(u * k * 1.13 + v * k * .12, .8, dice.y - .5 * sin(turn + 1.))
      + .15 * $crest(u * k * 2.3 - v * k * .3, .5, dice.z);
    vec3 n = normalize(vec3(-high.yz * $depth * .6 / k, 1.));

    vec2 aim = mix(vec2(-.55, .6), 1.6 * (uPointer.xy - .5), $pointer * uPointer.z);
    vec3 sun = normalize(vec3(aim, .8)), mid = normalize(sun + vec3(0., 0., 1.));
    // The thread goes across the folds, on the cloth.
    vec3 thread = normalize(cross(vec3(-u.z, u.y, 0.), n)), other = cross(n, thread);
    float facing = max(dot(mid, n), .05), along = dot(mid, thread) / facing, across = dot(mid, other) / facing;
    float lit = max(dot(n, sun), 0.), deep = ramp(high.x, -.1, -1.4) * min(1.6 * $depth, 1.), shine = 0., opacity = 1.;
    vec3 own;
    // How thin the shine is, and never less than what a pixel sees go by.
    float thin = .012 + dFdx(along) * dFdx(along) + dFdy(along) * dFdy(along);
    float yarn = noise2(vec2(v.x * 420., u.x * 26.), $seed(6), 0.).x * detailFade(420. * uTexel);
    ${CLOTHS[cloth]}
    // Shot silk: the threads of the other way are of another color, and one side of each fold shows them.
    vec3 weft = $colors(1.);
    own = mix(own, 1.5 * weft * luma(own) / max(luma(weft), .02), $shift * ramp(dot(n.xy, normalize(u.yz)), 0., .55));
    return vec4(mix(own, $colors(.75) * (1. + .35 * shine), shine), opacity);
  }

  vec4 $background(vec2 uv) {
    vec2 p = centered(uv);
    ${cloth === "organza"
        ? `vec4 far = $sheet(p, 1u), near = $sheet(p, 0u);
    vec3 light = mix(mix($colors(.75), far.rgb, far.a), near.rgb, near.a);`
        : "vec3 light = $sheet(p, 0u).rgb;"}
    return vec4(light, 1.);
  }`,
});
