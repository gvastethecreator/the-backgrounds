import { choice, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * Four ways to lay a bundle of strands. `q.x` goes along it and `q.y` across, from its middle. It is `full`
 * wide to each side, times `thick`, and four waves bend it. `lag` is how much each wave is late from one
 * side of the bundle to the other: that is what turns it. The names in -ing are how fast something
 * changes along `q.x`. `hand` is the way from the pointer.
 */
const FAMILIES = {
    // Drawn tight at the focus, and open on both sides.
    threads: `
    const float full = .48;
    const mat2 lean = mat2(.94, -.34, .34, .94);
    q = lean * q;
    hand = lean * hand;
    float far = q.x / reach, near = exp(-far * far), thick = 1. - .45 * near, thickening = .9 * near * far / reach;
    vec4 lag = vec4(.5, -1.4, 2.3, -3.1), rate = vec4(.55, 1., 1.6, 2.7) * 6.2831853 / reach;
    vec4 swell = tall * vec4(1., .35, .13, .035), swelling = vec4(0.), start = turn * vec4(1, -1, 1, -1);`,
    // Straight, until something shakes them at the focus.
    signal: `
    const float full = .32;
    float far = q.x / (.85 * reach), near = exp(-far * far), fall = -2. * near * far / (.85 * reach);
    float thick = .62 + .38 * near, thickening = .38 * fall;
    vec4 lag = vec4(.9, -1.3, 1.9, 2.6), rate = vec4(1., 1.7, 2.6, 4.3) * 6.2831853 / reach;
    vec4 swell = tall * vec4(.7, .5, .25, .08), swelling = swell * fall, start = -turn * vec4(1, 2, 2, 3);
    swell *= near;`,
    // It bites its tail: along it is the angle.
    rings: `
    const float full = .3;
    float far = max(length(q), .02), thick = 1., thickening = 0.;
    vec4 lag = vec4(.7, -1.5, 2.2, -3.), rate = vec4(1, 2, 3, 5);
    // However strong, the waves never reach the middle: the inner ring would fold there.
    vec4 swell = .105 * tall / (tall + .1) * vec4(.9, .4, .15, .03), swelling = vec4(0.), start = turn * vec4(1, -1, 1, -1);
    hand = vec2(q.x * hand.y - q.y * hand.x, dot(q, hand)) / far;
    q = vec2(atan(q.y, q.x), far - .5);`,
};
const bundle = (family) => `
    // The pointer parts the strands as a finger does.
    vec2 hand = centered(uv) - centered(uPointer.xy);
    float part = .65 * $pointer * uPointer.z * exp(-dot(hand, hand) / .03);
    vec2 q = p - hand * part;
    ${FAMILIES[family]}
    start += 6.2831853 * vec4(random2($seed(1)), random2($seed(2)));
    // The strand of this place is \`t\`, -1 to 1. With this little lag they never cross, so there is only one.
    lag *= min(1., .5 * full / max(dot(swell, abs(lag)), 1e-4)) * thick;
    float wide = full * thick, t = clamp(q.y / wide, -1.4, 1.4), across;
    vec4 angle;
    for (int i = 0; i < 7; i++) {
      angle = rate * q.x + lag * t + start;
      across = wide * (.75 + .75 * t * t) + dot(swell * cos(angle), lag);
      if (i < 6) t = clamp(t - (wide * (.75 + .25 * t * t) * t + dot(swell, sin(angle)) - q.y) / across, -1.6, 1.6);
    }
    float along = full * thickening * (.75 + .25 * t * t) * t + dot(swelling, sin(angle))
      + dot(swell * cos(angle), rate + lag * thickening / thick * t);
    ${family === "rings" ? "along /= far;" : ""}
    vec2 normal = vec2(-along, 1.) / sqrt(1. + along * along);
    float stretch = length(normal * (1. - part) + hand * dot(hand, normal) * part / .015);
    float many = floor(full / space), own = clamp(floor(t * many + .5), -many, many);
    float gap = across * normal.y / (many * stretch);
    vec2 dice = random2(hashCell(vec2(own, 1.), $seed(3)));

    // Silk shines only where it runs in the way that sends the light to the eye.
    float glint = 2. * atan(along) ${family === "rings" ? "+ 2. * q.x + 2.2 + .5 * sin(turn)" : "- .7 * sin(turn) - 1.2"};
    float focus = exp(-.7 * dot(p, p)), shine = pow(.5 + .5 * cos(glint), 6.) * mix(.15, 1., ramp(focus, .35, .8));
    float tone = mix(.62, ${family === "signal" ? ".68 + .32 * own / many" : ".38 + .62 * shine * (.7 + .3 * dice.x)"}, $light);
    // A thick strand gets thinner where it is squeezed, so that there is always air between two.
    float cover = line((t * many - own) * gap, min($width * uPx, .62 * gap), uTexel);
    // Where there is no room for all of them, one in two leaves.
    if (mod(own, 2.) > .5) cover *= ramp(gap, 2. * uPx, 4.5 * uPx);
    ${family === "signal"
    ? "cover *= .7 + .3 * dice.y;"
    : `cover *= mix((.6 + .4 * dice.y) * mix(.45, 1., focus), 1., .8 * shine * $light);
    // What shines also lights the haze around it.
    light = mix(light, $colors(.55), ${family === "rings" ? ".07" : ".13"} * $light * shine * shine * ramp(abs(t), 1.05, .6));`}
    return vec4(mix(light, $colors(tone), cover), 1.);`;
/** Rows of land, the near ones first. Each one hides what is behind it. */
const RIDGES = `
    // Rows get closer with the distance, down to three pixels. The last one passes by the focus.
    float last = sqrt(min(3. * uPx / space, .5)), deep = (.5 * uFrame.y + centered($focus).y + .04) / (1. - last);
    float stride = space / deep, rows = floor((1. / last - 1.) / stride);
    // No taller than the rows that are tried.
    float top = min(tall, 34. * space * last);
    if (p.y > top) return vec4(light, 1.);
    float first = max(ceil(((deep - top) / max(deep * last - p.y, 1e-3) - 1.) / stride), 0.);
    vec3 sum = vec3(0.);
    float seen = 1.;
    for (float row = first; row < first + 36.; row++) {
      float size = 1. / (1. + row * stride), base = deep * (last - size);
      if (row > rows || seen < .01 || base > p.y + 3. * uPx) break;
      vec2 at = vec2(p.x, 1.1 * (1. - size)) / (size * reach);
      vec2 broad = noiseSlope(at * 1.6, $seed(1), turn).xy, fine = noiseSlope(at * 4.1 + 7., $seed(2), turn).xy;
      vec2 tiny = noiseSlope(at * 9.7 + 3., $seed(4), turn).xy;
      // Height, and how fast it changes along the row. The land is flat far from the focus.
      vec2 rise = vec2(.42, 0.) + broad * vec2(1., 1.6) + fine * vec2(.32, 1.3) + tiny * vec2(.1, .97);
      rise = rise.x < 0. ? vec2(0.) : rise / vec2(1., reach * size);
      float hill = top * size * exp(-1.8 * p.x * p.x), low = exp(-1.7 * rise.x * rise.x);
      vec2 land = hill * vec2(1. - low, 3.4 * rise.x * rise.y * low - 3.6 * p.x * (1. - low));
      vec2 away = centered(uv) - centered(uPointer.xy);
      away.y -= p.y - base;
      float lift = .5 * $pointer * uPointer.z * top * size * exp(-dot(away, away) / .02);
      land += lift * vec2(1., -away.x / .01);

      float above = (p.y - base - land.x) / sqrt(1. + land.y * land.y);
      float shine = ramp(land.y, .5, -1.1), tall = exp(-1.8 * p.x * p.x);
      vec3 ink = $colors(mix(.62, .3 + .7 * shine, $light));
      float cover = line(above, $width * uPx, uTexel) * mix(.35, 1., tall) * (1. - .45 * row / rows);
      sum += seen * cover * ink;
      seen *= 1. - cover;
      // Below its line, the land takes some of the light.
      float hidden = edge(-above, uTexel);
      sum += seen * hidden * mix(light, ink, .14 * $light * tall * shine * exp(min(above, 0.) / (.35 * space * size)));
      seen *= 1. - hidden;
    }
    return vec4(sum + seen * light, 1.);`;
/**
 * One family of thin lines, almost parallel. Each one knows its distance from the value and the slope of
 * the family, so all of them are as wide everywhere.
 */
export default defineBackground({
    label: "Lines",
    about: "Fine threads that run side by side, bend together and catch the light.",
    family: "Line",
    version: 1,
    loop: 45,
    still: 13.5,
    controls: {
        layout: main(choice("Layout", { threads: "Threads", ridges: "Ridges", rings: "Rings", signal: "Signal" }, "threads")),
        focus: point("Focus", 66, 48),
        spacing: main(number("Spacing", { min: 6, max: 60, default: 14, unit: "px", step: 1 })),
        width: number("Line width", { min: 0.5, max: 12, default: 1.3, unit: "px", step: 0.1 }),
        amplitude: main(number("Amplitude", { min: 0, max: 300, default: 130, unit: "px", step: 1 })),
        wavelength: number("Wavelength", { min: 200, max: 2000, default: 700, unit: "px", step: 10 }),
        light: percent("Light bands", 90),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [
            [0, "#0b090d"],
            [0.35, "#5b2a4a"],
            [0.7, "#e8835f"],
            [1, "#fff0d8"],
        ]),
    },
    variants: {
        "silk-threads": { label: "Silk Threads", tone: "dark", values: {} },
        ridgelines: {
            label: "Ridgelines",
            tone: "dark",
            values: {
                layout: "ridges", focus: [70, 50], amplitude: 260, wavelength: 640, width: 1.2,
                colors: [[0, "#080b12"], [0.35, "#26395c"], [0.7, "#8fb2d9"], [1, "#fff7e8"]],
            },
        },
        rings: {
            label: "Ripple Rings",
            tone: "dark",
            seed: 1,
            values: {
                layout: "rings", focus: [74, 46], amplitude: 110, spacing: 12,
                colors: [[0, "#070c0a"], [0.35, "#1d5146"], [0.7, "#b6d94c"], [1, "#fcffdc"]],
            },
        },
        signal: {
            label: "Signal",
            tone: "light",
            values: {
                layout: "signal", focus: [68, 25], amplitude: 100, spacing: 13, width: 1.4, wavelength: 460,
                colors: [[0, "#f3efe6"], [0.35, "#e2603a"], [0.7, "#7b2a5e"], [1, "#1c1f4a"]],
            },
        },
        press: {
            label: "Poster Press",
            tone: "dark",
            seed: 7,
            values: {
                focus: [56, 56], spacing: 24, width: 9, amplitude: 180, wavelength: 900,
                colors: [[0, "#1a2bc4"], [0.35, "#3a55ff"], [0.7, "#ff8f6b"], [1, "#ffe9d6"]],
            },
        },
    },
    glsl: ({ layout }) => `
  vec4 $background(vec2 uv) {
    float turn = 6.2831853 * uPhase, space = $spacing * uPx, reach = $wavelength * uPx;
    float tall = $amplitude * uPx * (1. + .5 * uScroll);
    vec2 p = centered(uv) - centered($focus);
    vec3 light = $colors(0.);
    ${layout === "ridges" ? RIDGES : bundle(layout)}
  }`,
});
