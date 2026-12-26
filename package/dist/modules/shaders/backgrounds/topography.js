import { choice, count, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
const LOOKS = {
    // Ink on paper. Only the guides are strong.
    map: `
    float own = floor(land.x + .5), away = curve(land.x - own, steep, bend);
    bool guide = $guides > .5 && mod(own, max($guides, 1.)) < .5;
    // Where there is no room for all of them, the thin ones leave.
    float cover = guide ? line(away, 1.9 * $width * uPx, uTexel) : .6 * line(away, $width * uPx, uTexel) * ramp(steep * uPx, .5, .22);
    // The hills are painted by their height, and shaded as if the sun came from the upper left.
    float slope = dot(land.yz, vec2(-.64, .77)) * size / $contours;
    vec3 ground = $colors(.85 * high) * (1. - $relief * clamp(-.17 * slope, -.3, .4));
    return vec4(mix(ground, $colors(1.), cover * calm), 1.);`,
    // Only the guides, as tubes of light. The rest of the curves are barely there.
    glow: `
    float every = max($guides, 1.), own = floor(land.x + .5);
    vec3 light = $colors(0.);
    light += $colors(.3 + .7 * high) * .16 * calm * line(curve(land.x - own, steep, bend), .8 * $width * uPx, uTexel) * ramp(steep * uPx, .5, .22);
    float low = floor(land.x / every);
    for (float i = 0.; i < 2.; i++) {
      float guide = (low + i) * every, away = curve(land.x - guide, steep, bend) / uPx;
      vec3 ink = $colors(.3 + .7 * clamp(guide / $contours, 0., 1.));
      // The light on the wall ends before the next tube, so no crease shows between two.
      float part = 1. - abs(land.x - guide) / every, wide = $width * 6.;
      float haze = part * part * (3. - 2. * part) * (.5 / (1. + away * away / (wide * wide)) + .1 / (1. + away * away / (wide * wide * 25.)));
      float tube = line(away * uPx, 1.8 * $width * uPx, uTexel);
      light += ink * haze * $relief * calm * calm;
      light = mix(light, mix(ink, vec3(1.), .55 * $relief), tube * calm);
    }
    return vec4(light, 1.);`,
    // Sheets of cut paper. Each one throws its shadow on those below.
    sheets: `
    // The table is sheet 0, and nothing is lower.
    float top = max(floor(land.x + .5), 0.), away = top < .5 ? size : curve(land.x - top, steep, bend);
    // Seen from this place towards the light, one, two and three sheets higher.
    vec2 toLight = vec2(-.5, .87) * size * .05;
    vec3 near = $land(p + toLight, size), mid = $land(p + 2. * toLight, size), far = $land(p + 3.2 * toLight, size);
    vec2 shade = vec2(1.);
    for (float i = 0.; i < 2.; i++) {
      // Of the sheet that ends here, and of the one under it.
      vec3 above = vec3(near.x, mid.x, far.x) - (top - i) - vec3(1., 2., 3.);
      vec3 much = vec3(length(near.yz), length(mid.yz), length(far.yz));
      // It starts at the very edge: a hill that does not reach a height has no sheet there to throw it.
      vec3 blocks = vec3(
        ramp(curve(above.x, much.x, bend), 0., .02),
        ramp(curve(above.y, much.y, bend), 0., .034),
        ramp(curve(above.z, much.z, bend), 0., .052));
      float dark = 1. - (1. - .6 * blocks.x) * (1. - .4 * blocks.y) * (1. - .3 * blocks.z);
      if (i < .5) shade.x = 1. - $relief * dark; else shade.y = 1. - $relief * dark;
    }
    vec3 upper = $colors(clamp(top / (1.1 * $contours), 0., 1.)) * shade.x, lower = $colors(clamp((top - 1.) / (1.1 * $contours), 0., 1.)) * shade.y;
    // The cut shows its thickness where it looks at the light.
    float lit = dot(land.yz, vec2(.5, -.87)) / max(steep, 1e-4);
    float rim = line(away - .5 * $width * uPx, $width * uPx, uTexel);
    upper *= 1. + rim * (.28 * max(lit, 0.) - .1 * max(-lit, 0.));
    vec2 pulp = noise2(p / uPx * .31, $seed(5), 0.) + .8 * noise2(p / uPx * mat2(.05, .02, -.012, .03), $seed(6), 0.);
    return vec4(mix(lower, upper, edge(away, uTexel)) * (1. + .05 * pulp.x), 1.);`,
};
/**
 * A land of slow hills, cut in even heights. The curves are as wide everywhere because each place knows
 * the height of the land and its exact slope.
 *
 * The valleys are where a noise crosses 0.
 */
export default defineBackground({
    label: "Topography",
    about: "Contour lines of slow hills, as on a printed map or in sheets of cut paper.",
    family: "Line",
    version: 1,
    loop: 60,
    still: 10,
    controls: {
        look: main(choice("Look", { map: "Printed map", sheets: "Cut paper", glow: "Glow" }, "map")),
        summit: point("Summit", 74, 50),
        size: main(number("Terrain size", { min: 200, max: 1600, default: 560, unit: "px", step: 10 })),
        contours: main(count("Contours", 26, 6, 40)),
        guides: count("Guide every", 5, 0, 10),
        width: number("Line width", { min: 0.5, max: 3, default: 1, unit: "px", step: 0.1 }),
        relief: percent("Relief light", 60),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [
            [0, "#f6f1e6"],
            [0.35, "#f1e4cd"],
            [0.75, "#e6b98f"],
            [1, "#6b2c17"],
        ]),
    },
    variants: {
        "survey-paper": { label: "Survey Paper", tone: "light", seed: 22, values: {} },
        "night-lines": {
            label: "Night Lines",
            tone: "dark",
            seed: 23,
            values: {
                summit: [84, 20], size: 440, contours: 30, relief: 40,
                colors: [[0, "#080b0f"], [0.3, "#0b151b"], [0.8, "#123440"], [1, "#a9e3da"]],
            },
        },
        "paper-layers": {
            label: "Paper Layers",
            tone: "light",
            seed: 26,
            values: {
                look: "sheets", contours: 8, size: 640, width: 1.5, relief: 75,
                colors: [[0, "#f6efe2"], [0.3, "#f3cfa8"], [0.55, "#ea8a5a"], [0.8, "#b23a48"], [1, "#4a1838"]],
            },
        },
        "guide-glow": {
            label: "Guide Glow",
            tone: "dark",
            seed: 28,
            values: {
                look: "glow", summit: [76, 20], contours: 24, guides: 4, width: 1.4, size: 820, relief: 80,
                colors: [[0, "#07060c"], [0.35, "#5a2bd6"], [0.7, "#ff4f6d"], [1, "#ffb06a"]],
            },
        },
    },
    glsl: ({ look }) => `
  /** Height of the land in curves, and its slope for each short side. */
  vec3 $land(vec2 p, float size) {
    float turn = 6.2831853 * uPhase;
    vec2 q = p / size, from = p - centered($summit), hand = p - centered(uPointer.xy);
    // Each size is turned: all in one grid, the curves would run along it and draw boxes.
    const mat2 lean = mat2(.8, .6, -.6, .8);
    vec3 broad = noiseSlope(q + 3., $seed(1), turn), fold = noiseSlope(lean * q * 1.9 + 7., $seed(2), turn);
    vec3 fine = noiseSlope(q * lean * 4.3 + 1., $seed(3), turn);
    fold.yz = fold.yz * lean;
    fine.yz = lean * fine.yz;
    // Valleys as if water had cut them: there the curves make a V.
    float valley = sqrt(fold.x * fold.x + .012);
    vec3 land = vec3(.62 * broad.x + .62 * valley + .05 * fine.x, (.62 * broad.yz + 1.18 * fold.yz * fold.x / valley + .215 * fine.yz) / size);
    // One mountain. Away from it the land gets flat, and its curves few.
    float near = exp(-dot(from, from) / .3), wild = .3 + .7 * near;
    land = land * wild + vec3(.05 + .62 * near, -(.7 * land.x + .62) * near * from / .15);
    float lift = .3 * $pointer * uPointer.z * exp(-dot(hand, hand) / .03);
    land += lift * vec3(1., -hand / .015);
    land.x += .1 * uScroll;
    return land * $contours;
  }

  vec4 $background(vec2 uv) {
    vec2 p = centered(uv), from = p - centered($summit);
    float size = $size * uPx;
    vec3 land = $land(p, size);
    // How fast the slope turns: that is how far from a curve its distance can be trusted.
    float steep = length(land.yz), bend = 12. * $contours / (size * size), high = clamp(land.x / $contours, 0., 1.);
    float calm = .35 + .65 * exp(-1.2 * dot(from, from));
    ${LOOKS[look]}
  }`,
});
