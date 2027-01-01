import { count, cycles, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * Straight rays that all lean the same way around an axis: from the side, two cones of light that meet at a
 * narrow waist. Each place sees one ray of the front and one of the back, so there is nothing to search.
 */
export default defineBackground({
    label: "Shear Beam",
    about: "A cone of straight light rays crosses itself at one bright point over black.",
    family: "Light",
    version: 1,
    loop: 28,
    still: 0,
    controls: {
        place: main(point("Place", 66, 50)),
        open: main(number("Opening", { unit: "°", min: 8, max: 100, default: 32, step: 1 })),
        tilt: main(number("Tilt", { unit: "°", min: -90, max: 90, default: 35, step: 1 })),
        waist: number("Waist", { unit: "%", min: 0.4, max: 10, default: 1, step: 0.1 }),
        rays: count("Rays", 31, 8, 60),
        glow: percent("Glow", 40),
        turns: cycles("Turns", 1, 3),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [[0, "#000000"], [0.5, "#ff2a1d"], [0.7, "#ff8337"], [0.86, "#ffcda8"], [1, "#fffae0"]]),
    },
    variants: {
        ember: { label: "Ember", tone: "dark", values: {} },
        glacier: {
            label: "Glacier",
            tone: "dark",
            values: {
                place: [74, 50], open: 58, tilt: -12, waist: 5, rays: 24,
                colors: [[0, "#000000"], [0.5, "#1c6dff"], [0.7, "#4fb4ff"], [0.86, "#c9efff"], [1, "#f6feff"]],
            },
        },
        ultraviolet: {
            label: "Ultraviolet",
            tone: "dark",
            values: {
                place: [70, 8], open: 70, tilt: 2, rays: 44,
                colors: [[0, "#000000"], [0.5, "#8a14ff"], [0.7, "#d23cff"], [0.86, "#ffc2f4"], [1, "#fff4fd"]],
            },
        },
        silver: {
            label: "Silver",
            tone: "dark",
            values: {
                place: [80, 34], open: 20, tilt: 72, waist: 0.6, rays: 18, glow: 20,
                colors: [[0, "#000000"], [0.5, "#8c8f98"], [0.7, "#bcbfc6"], [0.86, "#eceae6"], [1, "#ffffff"]],
            },
        },
    },
    glsl: `
  /** How strong the ray at an angle around the axis is. What is finer than soft fades to its mean. */
  float $strand(float angle, float soft) {
    // Another seed moves the rays among them, and 0 leaves them as they are written here.
    vec3 dice = 6.2831853 * (random3($seed(1)) - random3(hash(uvec2(0, 1))));
    float r = angle + 6.2831853 * $turns * uPhase;
    float wide = .5 + .5 * sin(3. * r + 1.1 * sin(2. * r + dice.x));
    wide *= .55 + .45 * sin(8. * r + dice.y + 1.7 * sin(3. * r)) * ramp(soft, .4, .08);
    float fine = .5 * sin($rays * r + 2. * sin(5. * r + dice.z)) * ramp(soft * $rays, 3.1, .62);
    return .1 + 1.1 * wide + .55 * fine * (.4 + wide);
  }

  /** Adds light to what is behind: a little has the first color, and more goes through the others. */
  vec3 $shine(vec3 behind, float light) {
    float strong = light * light * light;
    return behind + (1. - behind) * $colors(.5 + .5 * strong / (strong + 5.)) * (1. - exp(-light));
  }

  vec4 $background(vec2 uv) {
    float c = cos($tilt), s = sin($tilt);
    mat2 turned = mat2(c, s, -s, c);
    vec2 p = turned * (centered(uv) - centered($place)), hand = turned * (centered(uPointer.xy) - centered($place));
    float open = tan(.5 * $open) * (1. + $pointer * uPointer.z * mix(-.2, .45, exp(-hand.x * hand.x / .09)));

    // Across the cone at this height, from -1 at one side to 1 at the other.
    float grown = p.y * open, wide = sqrt($waist * $waist + grown * grown), across = p.x / wide;
    float inner = 1. - across * across, soft = 2. * uTexel / wide, inside = ramp(inner, -soft, soft);
    float glow = .4 * $glow * (exp(-30. * max(abs(p.x) - wide, 0.) - 3. * abs(p.y)) + exp(-14. * length(p)));
    float thin = min(.01 / $waist, 1.);
    // The point itself: long in a narrow cone, and round and weaker in a wide one.
    glow += 5. * thin * thin * min(.3 / open, 1.) * exp(-(p.x * p.x + clamp(1.7 * open * open * open, .03, 1.) * p.y * p.y) / .0003);
    vec3 dark = $shine($colors(0.), glow);
    if (inside <= 0.) return vec4(dark, 1.);

    float lean = asin(clamp(across, -1., 1.)), twist = atan(grown, $waist);
    float front = lean - twist, back = 3.14159265 - lean - twist;
    // One side of the cone faces a lamp. The rays there cross the waist whole: that is the bright line.
    float lit = pow(.5 + .5 * cos(front), 6.), litBack = pow(.5 + .5 * cos(back), 6.);
    float blur = uTexel / wide * inversesqrt(max(inner, 0.) + soft);
    float near = $strand(front, blur), far = $strand(back, blur);
    float light = .3 * near + .2 * far + lit * (.9 + 1.9 * near) + litBack * (.3 + 1.1 * far);
    // Seen from the side, the air of a cone piles up at its borders.
    light *= inversesqrt(max(inner, 0.) + soft + .03) * exp(-1.1 * abs(p.y)) * .156 / (wide + .03);
    return vec4(mix(dark, $shine(dark, light), inside), 1.);
  }`,
});
