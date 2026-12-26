import { choice, count, defineBackground, main, palette, percent, point } from "../../engine/contract.js";
/** How much of a shape of radius `r` covers a place, out of focus by `blur`. */
const SHAPES = {
    circle: "softDisc(q, r, blur)",
    bar: "softBar(q, 1.9 * r * vec2(.42, .91), .42 * r, blur)",
    arch: "softArch(q, 3., .8 * r, blur)",
};
/**
 * Colored shapes behind a sheet of etched glass. What touches the glass is sharp and what is away from
 * it melts. Each shape leans, so that a side of it is nearer than the other. The glass may end before
 * the picture does, and there they are seen as they are.
 */
export default defineBackground({
    label: "Frost Pane",
    about: "Colored circles, bars or arches behind frosted glass, one of them sharp against it.",
    family: "Color",
    version: 1,
    loop: 36,
    still: 6,
    controls: {
        shape: main(choice("Shape", { circle: "Circle", bar: "Bar", arch: "Arch" }, "circle")),
        shapes: count("Shapes", 4, 2, 9),
        near: point("Nearest", 68, 42),
        spread: percent("Spread", 60),
        frost: main(percent("Frost", 65)),
        pane: main(percent("Glass", 66)),
        grain: percent("Grain", 25),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [
            [0, "#f1efea"],
            [0.35, "#f3b9a6"],
            [0.52, "#f4b93c"],
            [0.7, "#f24a27"],
            [0.82, "#f08a78"],
            [1, "#17705a"],
        ]),
    },
    variants: {
        milk: { label: "Milk", tone: "light", seed: 6, values: {} },
        "behind-dark": {
            label: "Behind Dark",
            tone: "dark",
            seed: 2,
            values: {
                pane: 74, near: [74, 34],
                colors: [[0, "#0b0d0f"], [0.35, "#1d3a3c"], [0.52, "#c9431f"], [0.7, "#e87524"], [0.82, "#f2a03d"], [1, "#f7dfb8"]],
            },
        },
        arches: {
            label: "Arches",
            tone: "light",
            seed: 3,
            values: {
                shape: "arch", shapes: 5, pane: 100,
                colors: [[0, "#efe4d3"], [0.35, "#e9b9a0"], [0.52, "#7c8a4e"], [0.7, "#b0452a"], [0.82, "#d98a68"], [1, "#d99a3a"]],
            },
        },
        lido: {
            label: "Lido",
            tone: "light",
            seed: 2,
            values: {
                shape: "bar", shapes: 5, pane: 64,
                colors: [[0, "#dfeaea"], [0.35, "#0f6f8f"], [0.52, "#f4a63c"], [0.7, "#14809e"], [0.82, "#ffffff"], [1, "#f0603c"]],
            },
        },
        stems: {
            label: "Stems",
            tone: "dark",
            seed: 2,
            values: {
                shape: "bar", shapes: 6, pane: 100,
                colors: [[0, "#0f1f1a"], [0.35, "#1f5a41"], [0.52, "#3f8a4c"], [0.7, "#b3bf5e"], [0.82, "#e8b85a"], [1, "#e4572e"]],
            },
        },
    },
    glsl: ({ shape }) => `
  float $cover(vec2 q, float r, float blur) { return ${SHAPES[shape]}; }

  vec4 $background(vec2 uv) {
    vec2 p = centered(uv), mouse = centered(uPointer.xy);
    float turn = 6.2831853 * uPhase, n = $shapes;
    // The glass ends along the short side of the screen: at the right, or below on a phone.
    float rest = uFrame.x > 1. ? ($pane - uv.x) * uFrame.x : ($pane - 1. + uv.y) * uFrame.y;
    bool behind = $pane > .995 || rest > 0.;
    // Its other face shows things a little out of place.
    if (behind) p += .012;

    vec3 light = $colors(0.) * (behind ? 1. + .1 * p.y : .82 + .2 * p.y);
    // Etched glass also catches the light of the room.
    vec3 veil = behind ? light + (.3 * light + .002) * (1. - luma(light)) : light;
    light = veil;
    float hush = $pointer * uPointer.z * exp(-5. * dot(p - mouse, p - mouse));
    for (int i = int(n) - 1; i >= 0; i--) {
      vec3 dice = random3(hashCell(vec2(i, 0), $seed(1))), more = random3(hashCell(vec2(i, 1), $seed(1)));
      float far = float(i) / (n - 1.), angle = 2.39996 * float(i) + 6.2831853 * random1($seed(2));
      vec2 at = centered($near) + $spread * sqrt(far) * vec2(cos(angle), sin(angle)) * (.35 + .4 * uFrame);
      at += .08 * vec2(sin(turn + 6.28 * dice.x), sin(turn + 6.28 * dice.y)) * (1. + far);
      at.y += .12 * uScroll * (1. - far);
      float r = i == 0 ? .29 : mix(.16, .4, more.x);
      vec2 q = p - at, lean = vec2(cos(6.28 * more.y), sin(6.28 * more.y));
      float deep = .04 + .9 * far + .16 * sin(turn + 6.28 * dice.z) * far + .22 * (dot(q, lean) / r + .8) * (i == 0 ? 1. : .5);
      deep = .5 * (deep + sqrt(deep * deep + .003)) * (1. - .8 * hush);
      float blur = behind ? .3 * $frost * deep : 0.;
      float tone = fract(.6 + .381966 * float(i)) * .75 + .25;
      float side = dot(q, vec2(-.5, .86)) / r;
      side /= sqrt(1. + side * side);
      vec3 own = $colors(clamp(tone + .03 * side, .12, 1.)) * (1. + .22 * side);
      own = mix(own, veil, behind ? .45 * (1. - exp(-1.6 * $frost * deep)) : 0.);
      light *= 1. - .35 * $cover(q + vec2(-.03, .05), r, blur + .05);
      light = mix(light, own, $cover(q, r, blur));
    }
    if ($pane < .995 && $pane > .005) {
      // The polished edge of the sheet: a dark line inside of a bright one.
      light *= 1. - .5 * exp(-max(rest, 0.) / .004) * float(behind) - .3 * exp(min(rest, 0.) / .02) * float(!behind);
      light = mix(light, light * .6 + $colors(0.) * .3 + .3, line(rest, .0035, uTexel));
    }
    return vec4(fineGrain(light, p, behind ? $grain : .4 * $grain, $seed(9)), 1.);
  }`,
});
