import { count, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * A ribbon of lines that twists through one crossing and comes apart on one side. The dust is made of the
 * lines themselves: each grain is born on one, leaves along a slanted row and goes out.
 */
export default defineBackground({
    label: "Swerve",
    about: "A ribbon of fine white lines that twists over black and breaks into glowing dust on one side.",
    family: "Line",
    version: 1,
    loop: 24,
    still: 18,
    controls: {
        place: point("Place", 70, 50),
        lines: count("Lines", 15, 5, 24),
        open: percent("Ribbon width", 62, 110, 15),
        twist: main(percent("Twist", 100, 200, 30)),
        dust: main(percent("Dust", 50, 85, 0)),
        scatter: main(percent("Scatter", 31, 60, 5)),
        width: number("Line width", { min: 0.8, max: 5, default: 1.8, unit: "px", step: 0.1 }),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [
            [0, "#000000"],
            [0.5, "#80ff02"],
            [1, "#edffe0"],
        ]),
    },
    variants: {
        lime: { label: "Lime", tone: "dark", values: {} },
        cinder: {
            label: "Cinder",
            tone: "dark",
            values: {
                place: [76, 58], lines: 13, open: 90, twist: 70, dust: 56, scatter: 38,
                colors: [[0, "#000000"], [0.5, "#ff3d0a"], [1, "#ffe9d2"]],
            },
        },
        abyss: {
            label: "Abyss",
            tone: "dark",
            values: {
                place: [70, 46], lines: 24, open: 46, twist: 150, dust: 52, scatter: 24,
                colors: [[0, "#000000"], [0.5, "#1450ff"], [1, "#d8f2ff"]],
            },
        },
        ash: {
            label: "Ash",
            tone: "dark",
            values: {
                place: [70, 50], lines: 19, open: 96, twist: 45, dust: 44, scatter: 22,
                colors: [[0, "#000000"], [0.5, "#8c95a8"], [1, "#ffffff"]],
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
    float turn = $TURN * uPhase, sway = sin(turn);
    vec2 p = centered(uv) - centered($place), hand = centered(uv) - centered(uPointer.xy);
    // 1 where the lines are whole, and 0 where all of them are dust.
    float near = $pointer * uPointer.z * exp(-dot(hand, hand) / .06);
    float border = p.x + .1 * sin(3. * p.y + 1. + .3 * sway) - 1.88 * $dust + .9;
    // On a tall screen it breaks in one place only.
    border += 1.6 * max(abs(p.y) - .56, 0.);
    float whole = ramp(border, -.24, .1) * (1. - .9 * near);
    // The dust is thick at the break, and thins out as it goes away.
    float thick = (1. - whole) * mix(.6, 1., ramp(border, -.6, -.1));

    float fast = 3.1 * $twist, angle = fast * p.y + .55 + .25 * sway;
    float open = $open * cos(angle), opening = -$open * fast * sin(angle);
    vec3 glow = $seen($colors(.5)), white = $seen($colors(1.));
    vec3 ink = mix(glow, white, ramp(whole, .35, .95));
    float wide = max(.6 * $width * uPx, .55 * uTexel);
    // The dust leaves in a curve, as smoke does.
    float slant = (p.y - .36 * p.x + .025 * sin(5. * p.x + 2. * p.y)) / (3.2 * uPx);
    // The light spreads from the lines, most of all where they break.
    vec3 halo = mix(.022 * mix(white, glow, .4), .05 * glow, 4. * whole * (1. - whole));
    vec3 light = vec3(0.);
    for (float i = 0.; i < $lines; i++) {
      float h = i / ($lines - 1.) - .5, a = 4.6 * p.y - 2.2 * h + .4 * sway;
      // Where the line passes at this height, and how much it leans there.
      float x = .18 * sin(a) + h * open + .16 * p.y, slope = .83 * cos(a) + h * opening + .16;
      float side = p.x - x, d = side / sqrt(1. + slope * slope);
      // Half of the ribbon turns towards the eye, and the other half away.
      float front = .5 + h * sin(angle), q = d / (wide * mix(.75, 1.25, front));
      float shine = .5 + .5 * sin(3.4 * h + 2.6 * p.y - turn);
      shine = mix(.22, .75, front) + 2. * pow(shine, 6.);
      light += (ink * exp(-q * q) + halo / (1. + 9000. * d * d)) * ramp(whole, 0., .5) * shine * 2.2;

      if (whole > .999 || side > .03 || side < -$scatter - .06) continue;
      // The finest dust, too small to see one by one.
      light += glow * .026 * thick * exp(-abs(side) / (.22 * $scatter + .01)) * ramp(side, .03, 0.) * (.4 + shine);
      // One grain in each row. Every line has its rows a little higher than the last, so that they do not show.
      float at = slant + .618 * i, row = floor(at), inRow = 2. * (at - row) - 1.;
      uint bits = hashCell(vec2(row, i), $seed(1));
      vec2 dice = random2(bits);
      float few = random1(hash(uvec2(bits, 1)));
      if (few > thick) continue;
      // Most of the dust is dim. A few grains are long, white sparks.
      float age = fract(dice.x + 2. * uPhase), rare = pow(dice.y, 12.), left = 1. - age;
      float gone = $scatter * age * (.25 + .95 * fract(13. * few));
      float along = side + gone;
      // A sharp head, and a tail towards the line it left.
      along /= along < 0. ? 1.8 * uPx : (2.5 + 3. * dice.y + 16. * rare) * uPx;
      float thin = 1. - inRow * inRow, grain = thin * thin * thin * exp(-along * along) * left * left * ramp(age, 0., .04);
      grain *= .1 + .3 * dice.y + 1.2 * rare + .6 * shine * left * left;
      light += mix(glow, white, rare) * grain * ramp(thick - few, 0., .1) * 6.5;
    }
    return vec4($pile(light, $colors(0.)), 1.);
  }`,
});
