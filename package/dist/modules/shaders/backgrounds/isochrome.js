import { count, defineBackground, main, palette, percent, point } from "../../engine/contract.js";
/**
 * The colors that show where two sheets of glass touch. Two places press them, beyond the side, and the
 * light cancels every so much pressure. Each of the three inks does it at its own pace, and that is what
 * splits a white band into colors.
 */
export default defineBackground({
    label: "Isochrome",
    about: "Wide bands of white, amber and blue light that bend slowly around the dark, as in pressed glass.",
    family: "Light",
    version: 1,
    loop: 20,
    still: 10,
    controls: {
        place: point("Place", 100, 50),
        pressure: main(percent("Pressure", 100, 170, 60)),
        bands: main(count("Bands", 4, 1, 9)),
        width: percent("Band width", 100, 200, 50),
        split: main(percent("Color split", 100, 180)),
        sweep: percent("Light sweep", 65),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [
            [0, "#000000"],
            [0.3, "#cc2900"],
            [0.65, "#339337"],
            [1, "#0029dc"],
        ]),
    },
    variants: {
        daylight: { label: "Daylight", tone: "dark", values: {} },
        rose: {
            label: "Rose",
            tone: "dark",
            values: {
                place: [100, 20], pressure: 118, bands: 3, width: 150, split: 150,
                colors: [[0, "#000000"], [0.3, "#e0301c"], [0.65, "#5a1a50"], [1, "#2a3ca0"]],
            },
        },
        lagoon: {
            label: "Lagoon",
            tone: "dark",
            values: {
                place: [100, 86], pressure: 92, bands: 7, width: 62, split: 70,
                colors: [[0, "#000000"], [0.3, "#0a5a8c"], [0.65, "#0c6e88"], [1, "#2a20d0"]],
            },
        },
        filament: {
            label: "Filament",
            tone: "dark",
            values: {
                pressure: 116, bands: 1, width: 70, split: 180,
                colors: [[0, "#000000"], [0.3, "#d83a00"], [0.65, "#6e3c10"], [1, "#6a1436"]],
            },
        },
    },
    glsl: `
  const float $TURN = 6.2831853;

  vec3 $seen(vec3 light) {
    return mix(light * 12.92, 1.055 * pow(light, vec3(1. / 2.4)) - .055, step(.0031308, light));
  }

  /** Light that piles up over a ground: it keeps its hue, and only turns white at the top. */
  vec3 $pile(vec3 light, vec3 ground) {
    vec3 seen = 1. - (1. - $seen(ground)) * exp(-light);
    float top = max(seen.r, max(seen.g, seen.b));
    seen = mix(seen, vec3(top), .6 * ramp(top, .75, 1.));
    return mix(seen / 12.92, pow((seen + .055) / 1.055, vec3(2.4)), step(.04045, seen));
  }

  /** One band: it starts sharp on the outside, and goes out slowly towards the inside. */
  vec3 $band(vec3 order) {
    vec3 at = fract(order);
    return .5 - .5 * cos($TURN * mix(.5 * at / .3, .5 + .5 * (at - .3) / .7, step(.3, at)));
  }

  vec4 $background(vec2 uv) {
    float turn = $TURN * uPhase;
    vec2 p = centered(uv) - centered($place), hand = centered(uv) - centered(uPointer.xy);
    // On a tall screen the bands stretch, and still go out by the top and the bottom.
    p.y /= max(uFrame.y / 1.3, 1.);
    vec2 a = p - vec2(.08 + .03 * cos(turn), .36 + .05 * sin(turn));
    vec2 b = p - vec2(.1 - .03 * sin(turn), .04 * cos(turn) - .6);
    float press = .5657 / max(length(a), 1e-3) + .3636 / max(length(b), 1e-3);
    // The pointer is a finger on the glass.
    press *= $pressure * (1. + .1 * $pointer * uPointer.z * exp(-dot(hand, hand) / .06));

    // Each band is a little narrower than the one before.
    float order = max(5.4 / $width * log(press), 0.);
    vec3 inks = order + $split * (.11 + .045 * order) * vec3(-1., 0., 1.1);
    vec3 fringe = $band(max(inks, 0.));
    float crest = $band(vec3(order)).g;

    float along = (p.y - .12 - .36 * sin(turn)) / .55;
    float lit = mix(1., exp(-along * along), $sweep);
    // Where the light is weaker, the colors are deeper.
    fringe = pow(fringe, vec3(3.4 - 1.4 * lit)) * mix(.12, 1., ramp(crest, 0., .4));
    mat3 colors = mat3($seen($colors(.3)), $seen($colors(.65)), $seen($colors(1.)));
    vec3 light = colors * fringe * 1.75, all = colors * vec3(1.);
    // The top of each band is almost white, with a little of what the inks make together.
    light += mix(vec3(1.), all / max(max(all.r, all.g), max(all.b, 1e-3)), .5) * pow(crest, 14.) * 2.6 * lit * exp(-.35 * order);
    lit *= 1.3 * exp(-.2 * order) * ramp(order, $bands, .675 * $bands) * ramp(order, 0., .12);
    return vec4($pile(lit * light, $colors(0.)), 1.);
  }`,
});
