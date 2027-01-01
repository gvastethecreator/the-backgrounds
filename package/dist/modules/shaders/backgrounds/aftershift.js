import { count, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * One edge that goes up the picture and leaves its past behind: copies of itself that fan out where it
 * travels and close where it turns, and a trail of light in thin rows.
 */
export default defineBackground({
    label: "Aftershift",
    about: "A glowing wave that rises over black and drags echoes and fine rows of light behind it.",
    family: "Line",
    version: 1,
    loop: 30,
    still: 7.5,
    controls: {
        place: point("Place", 60, 50),
        wave: main(percent("Wave", 19, 32, 4)),
        height: percent("Wave height", 100, 220, 60),
        echoes: count("Echoes", 6, 1, 12),
        spread: main(percent("Spread", 8, 16, 1)),
        trail: main(percent("Trail", 17, 60, 2)),
        width: number("Line width", { min: 0.8, max: 6, default: 1.8, unit: "px", step: 0.1 }),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [
            [0, "#000000"],
            [0.3, "#9e0dff"],
            [0.65, "#210aff"],
            [1, "#009eff"],
        ]),
    },
    variants: {
        ultraviolet: { label: "Ultraviolet", tone: "dark", values: {} },
        ember: {
            label: "Ember",
            tone: "dark",
            values: {
                place: [64, 38], wave: 26, height: 170, echoes: 4, spread: 12, trail: 30,
                colors: [[0, "#000000"], [0.3, "#ff4d08"], [0.65, "#e00a3c"], [1, "#6a0f6e"]],
            },
        },
        tide: {
            label: "Tide",
            tone: "dark",
            values: {
                place: [66, 50], wave: 11, height: 75, echoes: 11, spread: 4, trail: 5,
                colors: [[0, "#000000"], [0.3, "#14d8ff"], [0.65, "#0a6cff"], [1, "#3a18d8"]],
            },
        },
        silver: {
            label: "Silver",
            tone: "dark",
            values: {
                place: [54, 50], wave: 15, height: 140, echoes: 3, spread: 11, trail: 32,
                colors: [[0, "#000000"], [0.3, "#c4ccd8"], [0.65, "#5c6474"], [1, "#2a3040"]],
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

  vec4 $background(vec2 uv) {
    vec2 p = centered(uv) - centered($place), hand = centered(uPointer.xy) - centered($place);
    // One turn of the clock lifts it by one wave.
    float fast = $TURN / $height, s = fast * p.y - $TURN * uPhase;
    float front = $wave * (sin(s) + .24 * sin(2. * s + 1.2)) + .12 * p.y;
    float away = (p.y - hand.y) / .22, near = $pointer * uPointer.z * exp(-away * away);
    front += near * .05 * tanh((hand.x - front) / .12);
    float d = p.x - front, behind = max(d, 0.);

    // The echoes fan out where the edge travels, and close where it turns.
    float fan = .5 + .5 * cos(s + .35), open = fan * fan + .05;
    float gap = (.0035 + $spread * open) * (1. + .4 * near);
    // How much the edge leans, and how much more each echo does: a line is as wide on a slope.
    float lean = fast * $wave * (cos(s) + .48 * cos(2. * s + 1.2)) + .12;
    float leaning = -fast * $spread * fan * sin(s + .35);

    float past = behind / ($echoes * gap + .05);
    vec3 ink = $seen($colors(.3 + .35 * ramp(past, 0., .55) + .35 * ramp(past, .45, 1.05)));

    float at = p.y / (2.5 * uPx), row = floor(at), inRow = (at - row - .5) * 2.1;
    vec2 dice = random2(hashCell(vec2(row, 0.), $seed(1)));
    float reach = $trail * (.3 + open + (.24 + .6 * open) * dice.x * dice.x * dice.x) * (1. + .4 * near);
    float trail = exp(-behind / reach - inRow * inRow) * ramp(d, -uTexel, uTexel);
    vec3 light = ink * trail * (.4 + 4. * dice.y * dice.y * dice.y) * (.55 + 1.1 * open);

    float wide = max(.6 * $width * uPx, .55 * uTexel);
    for (float i = 0.; i < $echoes; i++) {
      float slope = lean + i * leaning, q = (d - i * gap) / (wide * sqrt(1. + slope * slope));
      light += (ink + .22) * (exp(-q * q) + .09 / (1. + .025 * q * q)) * exp2(-.22 * i) * 2.3;
    }
    return vec4($pile(light, $colors(0.)), 1.);
  }`,
});
