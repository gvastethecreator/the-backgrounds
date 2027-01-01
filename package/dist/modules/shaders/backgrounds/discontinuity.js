import { color, count, cycles, defineBackground, main, number, percent, point } from "../../engine/contract.js";
/**
 * A cut across the picture, slipped into uneven steps. Each step has light on its lower edge, and the color
 * says to which side it has slipped.
 */
export default defineBackground({
    label: "Discontinuity",
    about: "A slanted crack of light broken into steps, with thin glowing blades in two colors that slide past each other.",
    family: "Line",
    version: 1,
    loop: 28,
    still: 1.4,
    controls: {
        place: point("Place", 66, 50),
        slip: main(percent("Slip", 100, 200)),
        reach: main(percent("Blade length", 100, 200, 50)),
        steps: count("Steps", 30, 10, 50),
        tilt: number("Tilt", { unit: "°", min: -80, max: 80, default: 22, step: 1 }),
        slide: cycles("Slide", 1, 3),
        pointer: percent("Pointer", 0),
        left: main(color("Slipped left", "#9eff02")),
        right: color("Slipped right", "#6608ff"),
    },
    variants: {
        fault: { label: "Fault Line", tone: "dark", values: {} },
        ember: {
            label: "Ember Vein",
            tone: "dark",
            seed: 3,
            values: { place: [70, 50], slip: 120, reach: 130, steps: 24, tilt: -40, left: "#ff1a2e", right: "#ff6200" },
        },
        glacier: {
            label: "Glacier",
            tone: "dark",
            seed: 5,
            values: { place: [60, 42], slip: 130, reach: 190, steps: 14, tilt: 8, left: "#7fe0ff", right: "#1a3cff" },
        },
        orchid: {
            label: "Orchid",
            tone: "dark",
            seed: 8,
            values: { place: [70, 50], slip: 160, reach: 130, steps: 22, tilt: 48, left: "#ff1f8a", right: "#00e0c8" },
        },
    },
    glsl: `
  // What each step gets by chance: how strong, how far it has slipped and how long. In four groups, chosen for seed 0.
  const vec4 $STRONG = vec4(15928488., 8916506., 16230551., 6748930.);
  const vec4 $SLIPPED = vec4(11604916., 6371731., 1830157., 417212.);
  const vec4 $LONG = vec4(329035., 11804949., 10018762., 1859647.);
  float $chance(float n, vec4 salt) {
    return random1(hashCell(vec2(n, salt[int(n) & 3]), $seed(1)));
  }

  // The light adds up as the eye counts it, which keeps the long tails of the blades, and ends in linear light.
  vec3 $seen(vec3 light) { return max(1.055 * pow(light, vec3(1. / 2.4)) - .055, 0.); }
  vec3 $linear(vec3 seen) { return mix(seen / 12.92, pow((seen + .055) / 1.055, vec3(2.4)), step(.04045, seen)); }

  vec4 $background(vec2 uv) {
    float turn = 6.2831853 * uPhase * $slide;
    mat2 lean = mat2(cos($tilt), sin($tilt), -sin($tilt), cos($tilt));
    vec2 p = lean * (centered(uv) - centered($place)), hand = lean * (centered(uPointer.xy) - centered($place));
    // Past the longest blade there is only the dark.
    if (abs(p.x) > max(.245 * $slip, .3 * $pointer) + .45 * $reach || abs(p.y) > 1.7) return vec4(0., 0., 0., 1.);
    vec3 left = $seen($left), right = $seen($right), light = vec3(0.);
    float here = floor(p.y * $steps), glow = min(5. * uPx, .14 / $steps);
    for (int i = -1; i < 3; i++) {
      float n = here + float(i), strong = $chance(n, $STRONG), far = $chance(n, $LONG);
      float low = (n + .42 * strong) / $steps, high = (n + 1. + .42 * $chance(n + 1., $STRONG)) / $steps, middle = .5 * (low + high);
      float slip = .12 * sin(5.6 * middle + turn) + .15 * ($chance(n, $SLIPPED) - .5) + .05 * sin(turn + 6.2831853 * strong);
      // A step goes from one color to the other through the dark: half way, both would make gray.
      float side = 2. * smoothstep(-.012, .05, slip) - 1., lit = abs(side);
      vec3 ink = side < 0. ? left : right;
      // The pointer draws the blades to it.
      float away = (middle - hand.y) / .16;
      slip = mix(slip * $slip, clamp(hand.x, -.3, .3), .75 * $pointer * uPointer.z * exp(-away * away));

      float u = p.x - slip, up = p.y - low, inside = edge(up, uTexel) * edge(high - p.y, uTexel);
      float reach = (.09 + .3 * far * far) * $reach * (.4 + .6 * lit), power = 3.4 * (.22 + 1.3 * strong * strong) * lit;
      float blade = max(1. - abs(u) / reach, 0.), rim = max(1. - abs(u) / (1.15 * reach), 0.);
      float thin = up / (1.1 * uPx), wide = up / glow, crack = u / (1.1 * uPx);
      light += ink * inside * blade * blade * exp(-2.2 * up / (high - low)) * power;
      light += (ink + .2) * (exp(-thin * thin) + .1 / (1. + wide * wide)) * rim * rim * power;
      light += ink * inside * exp(-crack * crack) * 1.1 * lit;
    }
    light = 1. - exp(-light * exp(-p.y * p.y / .3844));
    // Only the strongest light goes to white.
    float top = max(light.r, max(light.g, light.b));
    return vec4($linear(mix(light, vec3(top), .6 * ramp(top, .75, 1.))), 1.);
  }`,
});
