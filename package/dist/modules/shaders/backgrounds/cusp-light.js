import { defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * Light through a curved glass. A ray that enters at v lands at x, and where many land together there is a
 * bright edge. The glass is cut in strips and each one spreads its light where it lands, a little wider than
 * its distance to the next one, so that they join without a seam.
 */
export default defineBackground({
    label: "Cusp Light",
    about: "Light bent by a curved glass gathers into sharp white folds, over a deep cold glow with a warm edge.",
    family: "Light",
    version: 1,
    loop: 24,
    still: 6,
    controls: {
        place: main(point("Place", 63.5, 54)),
        tilt: number("Tilt", { unit: "°", min: -180, max: 180, default: 32, step: 1 }),
        focus: main(percent("Focus", 100, 170, 60)),
        ripple: main(percent("Ripple", 50)),
        split: percent("Color split", 35),
        drift: percent("Drift", 50),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [[0, "#ff7c27"], [0.33, "#d4ce8b"], [0.67, "#8bcece"], [1, "#388bff"]]),
    },
    variants: {
        crystal: { label: "Crystal", tone: "dark", values: {} },
        cusp: {
            label: "Single Cusp",
            tone: "dark",
            values: {
                place: [57, 57], tilt: 17, ripple: 0, split: 60,
                colors: [[0, "#ff2f6d"], [0.33, "#e0a8c8"], [0.67, "#8fd0d8"], [1, "#12c4d8"]],
            },
        },
        amber: {
            label: "Amber",
            tone: "dark",
            values: {
                place: [66, 52], tilt: -20, split: 45,
                colors: [[0, "#ffd070"], [0.33, "#ffa030"], [0.67, "#ff7414"], [1, "#ff4405"]],
            },
        },
        orchid: {
            label: "Orchid",
            tone: "dark",
            values: {
                place: [68, 62], tilt: -60, focus: 85, ripple: 85, split: 38,
                colors: [[0, "#ff2a86"], [0.33, "#e0b0b8"], [0.67, "#a4d0c8"], [1, "#4a3cff"]],
            },
        },
    },
    glsl: `
  vec4 $background(vec2 uv) {
    float c = cos($tilt), s = sin($tilt), turn = 6.2831853 * uPhase, drift = 2. * $drift;
    vec2 p = centered(uv), hand = p - centered(uPointer.xy);
    // The pointer is a lens over the glass: it opens the fold, and the colors with it.
    float near = $pointer * uPointer.z * exp(-dot(hand, hand) / .1);
    vec2 q = mat2(c, s, -s, c) * (p - .4 * near * hand - centered($place));
    float z = q.x + .035 * drift * sin(turn);
    float x = q.y - .22 * z * z + .05 * drift * (sin(3. * z + turn) - sin(turn));
    float focus = 1.15 * $focus * z, ripple = .2 * $ripple;
    // Another seed moves the ripple along the glass, and 0 leaves it as it is written here.
    float at = 2. * z - .12 + .25 * drift * sin(turn) + 6.2831853 * (random1($seed(1)) - random1(hash(uvec2(0, 1))));
    // Eight colors, each with its own focus. The last four are the first ones on the other side.
    float apart = .04 * $split * (1. + 1.5 * near);
    vec4 warm = apart * vec4(1.2, .857, .514, .171), cold = -warm.wzyx, first = vec4(0.), second = vec4(0.), last, end;
    const float strips = 96., step = 3.2 / strips;
    float least = max(1.5 * uTexel, .0014) + .001;
    for (float i = 0.; i <= strips; i++) {
      float v = i * step - 1.6, bend = v / (.45 + v * v), lands = v * (.3 * v * v - focus) + ripple * sin(4. * v + at);
      vec4 a = lands - warm * bend, b = lands - cold * bend;
      if (i > 0.) {
        float soft = 1.7 * (least + .36 * apart * sqrt(.06 + bend * bend));
        vec4 reach = soft + 2.2 * abs(a - last), wide = soft + 2.2 * abs(b - end);
        vec4 far = (x - .5 * (a + last)) / reach, off = (x - .5 * (b + end)) / wide;
        far = max(1. - far * far, 0.);
        off = max(1. - off * off, 0.);
        // The lamp goes from one side of the glass to the other, and lights one fold and then the next.
        v -= .5 * step + .22 * drift * cos(turn);
        float enters = exp(-1.1 * v * v);
        first += far * far * far / reach * enters;
        second += off * off * off / wide * enters;
      }
      last = a;
      end = b;
    }
    float fade = exp(-max(z, 0.) - 3. * max(-z, 0.));
    first = max(first * step * .118 - .12, 0.);
    second = max(second * step * .118 - .12, 0.);
    first *= sqrt(first) * fade;
    second *= sqrt(second) * fade;
    vec3 light = vec3(0.), all = vec3(1e-4);
    for (int i = 0; i < 4; i++) {
      vec3 one = $colors(float(i) / 7.), other = $colors(float(i + 4) / 7.);
      light += first[i] * one + second[i] * other;
      all += one + other;
    }
    // Where all the colors fall together they would be grey. With little light they take the cold one instead,
    // and only with much of it they turn white, with something of the tone that they have together.
    float same = min(light.r / all.r, min(light.g / all.g, light.b / all.b)), sum = dot(all, vec3(1.));
    vec3 rest = light - same * all, white = .35 + .35 * all / max(all.r, max(all.g, all.b));
    // A weak color over them goes with them too, so that no light is lost where one becomes the other.
    float extra = dot(rest, vec3(1.)) / sum, pure = ramp(extra / (same + 1e-4), .1, 1.2);
    same += extra * (1. - pure);
    light = 1. - exp(-.7 * pure * rest - 5. * same * mix(.62 * $colors(1.), white, ramp(same, .1, 1.)));
    float top = max(light.r, max(light.g, light.b));
    return vec4(mix(light, vec3(top), .4 * ramp(top, .85, 1.)), 1.);
  }`,
});
