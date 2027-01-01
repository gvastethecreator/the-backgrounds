import { cycles, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * A beam drawn in rows of short dashes. A beat goes down along it, and where it passes the rows lose their
 * place and light up.
 */
export default defineBackground({
    label: "Offbeat",
    about: "A leaning beam of thin horizontal dashes, with a different color on each side, that a slow pulse shakes apart.",
    family: "Line",
    version: 1,
    loop: 30,
    still: 0.6,
    controls: {
        place: point("Place", 67, 50),
        shake: main(percent("Shake", 50)),
        width: main(percent("Beam width", 50, 100, 10)),
        beats: cycles("Beats", 1, 3),
        tilt: number("Tilt", { unit: "°", min: -65, max: 65, default: 27.5, step: 0.5 }),
        row: number("Row height", { unit: "px", min: 2, max: 14, default: 4, step: 0.5 }),
        dash: percent("Dash length", 100, 200, 60),
        pointer: percent("Pointer", 0),
        colors: main(palette("Colors", [
            [0, "#ff6b03"], [0.37, "#ff2e1f"], [0.5, "#f21f99"], [0.75, "#4d0fff"], [1, "#005cff"],
        ])),
    },
    variants: {
        pulse: { label: "Pulse", tone: "dark", values: {} },
        ice: {
            label: "Cold Pulse",
            tone: "dark",
            values: {
                place: [60, 50], tilt: -38, width: 42, shake: 64, dash: 115, row: 4,
                colors: [[0, "#0a2bff"], [0.4, "#0fa3ff"], [0.5, "#30c8ff"], [0.75, "#19c2b0"], [1, "#04584f"]],
            },
        },
        acid: {
            label: "Acid Pulse",
            tone: "dark",
            values: {
                place: [64, 50], tilt: 50, width: 42, shake: 55, dash: 140, row: 5,
                colors: [[0, "#5b00d6"], [0.35, "#a812e0"], [0.55, "#c8ff2e"], [0.75, "#57d900"], [1, "#0b5a18"]],
            },
        },
    },
    glsl: `
  // The light adds up as the eye counts it, so that thin dashes hold on black, and ends in linear light.
  vec3 $seen(vec3 light) { return max(1.055 * pow(light, vec3(1. / 2.4)) - .055, 0.); }
  vec3 $linear(vec3 seen) { return mix(seen / 12.92, pow((seen + .055) / 1.055, vec3(2.4)), step(.04045, seen)); }

  vec4 $background(vec2 uv) {
    // The rows start at the lower side and not at the place, so that they always fall on whole pixels.
    float size = $row * uPx, at = uv.y * uFrame.y / size, row = floor(at), cover = edge(.38 - abs(at - row - .5), uTexel / size);
    vec2 middle = centered($place);
    float x = centered(uv).x - middle.x, s = (row + .5) * size - .5 * uFrame.y - middle.y;

    // It hits at once and takes long to leave. On a phone there is also only one at a time.
    float often = .9 / max(.55 * uFrame.y, 1.), since = (fract(often * s + $beats * uPhase + .5) - .5) / often;
    float late = since / (since < 0. ? .085 : .2), near = (s + middle.y - centered(uPointer.xy).y) / .1;
    float beat = max(exp(-late * late), $pointer * uPointer.z * exp(-near * near));
    float shake = 2. * $shake * beat, wide = .26 * $width + .1 * shake;
    float axis = tan($tilt) * s + .06 * sin(5. * s + 6.2831853 * $beats * uPhase);

    // Far from the beam there is only the dark.
    float far = wide + .17 * shake * beat + $dash * (.052 * $width + .004 + .07 * shake) + .08, off = abs(x - axis) / far;
    if (off > 1.) return vec4(0., 0., 0., 1.);

    // The air around it takes some light, more when the beat goes by.
    float air = (1. - off * off) * (1. - off * off);
    vec3 light = $seen($colors(.5 + .5 * clamp((x - axis) / wide, -1., 1.))) * air * air * (.05 + .3 * beat);
    light *= .35 + .65 * cover;
    for (int i = 0; i < 11; i++) {
      vec3 chance = random3(hashCell(vec2(row, i), $seed(1)));
      float loose = fract(chance.x * 97.) - .5;
      // Anywhere in its share of the beam, so that the colors run into each other.
      float u = (float(i) + chance.x) / 5.5 - 1., side = u < 0. ? -1. : 1.;
      // It swings back to its place, each at its own pace.
      float place = axis + u * wide + loose * .34 * shake * beat * cos((1.5 + 3. * chance.y) * max(late, 0.));
      float along = $dash * ((.03 + .022 * chance.y) * $width + (.004 + .07 * shake) * chance.y * chance.y * chance.y);
      float q = side * (x - place), d = abs(q) - along;
      // Bright at the side of the core, and it thins out to the other.
      float body = clamp(.5 - .5 * q / along, 0., 1.);
      float dash = ramp(d, uTexel, -uTexel) * (.2 + body * body) + .08 * exp(-max(d, 0.) / .012);
      float power = (.17 + 1.6 * exp(-3.2 * u * u)) * (.16 + 1.2 * pow(chance.z, 2. + 2. * abs(u))) * (1.05 + 1.7 * beat);
      light += ($seen($colors(.5 + .5 * u)) + (.05 + .2 * beat) * exp(-12. * u * u)) * dash * power * cover;
    }
    light = 1. - exp(-light);
    // Only the strongest light goes to white.
    float top = max(light.r, max(light.g, light.b));
    return vec4($linear(mix(light, vec3(top), .6 * ramp(top, .75, 1.))), 1.);
  }`,
});
