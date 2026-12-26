import { choice, count, defineBackground, main, palette, percent, point } from "../../engine/contract.js";
// Straight away from the paper, and how long the picture is that way.
const AWAY = `vec2 way = dot(from, from) < 1e-5 ? vec2(0., 1.) : -normalize(from);
    float span = length(from) + dot(abs(way), .5 * uFrame);`;
/**
 * How far a place is into the bands: the whole part says in which one, and the rest how much of it is
 * behind. 0 and less is bare paper. `s` goes from 0 at the origin to 1 at the farthest corner.
 */
const SHAPES = {
    waves: `
    ${AWAY}
    // Most of the bend stays, so that the paper is always on its side.
    float bent = noise2(p * .9 + 7., $seed(1), 0.).x + .45 * noise2(p * .9 + 7., $seed(8), turn).x;
    float s = (dot(p - from, way) + thrown + 1.6 * $bend * bent) / span;
    return $spread(s, turn);`,
    // Circles inside circles that lean to one side: crescents. They grow away from the corner opposite to the paper.
    arcs: `
    float span = length(abs(from) + .5 * uFrame), lean = .75 * $bend;
    float angle = atan(from.y, from.x + 1e-5) + 1.9 + .22 * sin(turn);
    vec2 q = p + from;
    float along = lean * dot(q, vec2(cos(angle), sin(angle))), rest = 1. - lean * lean;
    float far = (sqrt(along * along + rest * dot(q, q)) - along) / rest * (1. - .55 * lean);
    float s = 1. - (far + thrown + .06 * noise2(p * 1.2, $seed(1), turn).x) / span;
    return $spread(s, turn);`,
    // Each one has an edge of its own and covers those behind it.
    layers: `
    ${AWAY}
    float s = (dot(p - from, way) + thrown) / span, side = dot(p, vec2(way.y, -way.x));
    for (float i = $bands; i > .5; i--) {
      vec3 own = random3(hashCell(vec2(i, 9.), $seed(3)));
      float wave = noise2(vec2(side * .75 + 9. * own.x, i * 5.3), $seed(1), turn).x + (own.y - .5) * side * .7;
      float top = pow((i - .5) / $bands, .8) + 1.3 * $bend * wave / span;
      if (s > top) return i + min((s - top) * .7 * $bands, .999);
    }
    return 0.;`,
};
/**
 * Paint blown on paper in wide bands, each with one crisp edge and one that fades.
 */
export default defineBackground({
    label: "Color Bands",
    about: "Wide bands of sprayed color, as on a printed poster, bare or behind fluted glass.",
    family: "Color",
    version: 1,
    loop: 32,
    still: 8,
    controls: {
        shape: main(choice("Shape", { waves: "Waves", arcs: "Arcs", layers: "Layers" }, "waves")),
        bands: main(count("Bands", 3, 1, 8)),
        origin: point("Paper", 10, 80),
        bend: percent("Bend", 38),
        edge: percent("Edge softness", 12),
        grain: main(percent("Grain", 50)),
        flutes: percent("Flute width", 0, 15),
        colors: palette("Colors", [
            [0, "#2b1b5a"],
            [0.3, "#d8357c"],
            [0.65, "#ff9a5c"],
            [1, "#fff3dc"],
        ]),
    },
    variants: {
        airbrush: { label: "Airbrush", tone: "light", values: {} },
        fluted: {
            label: "Fluted Glass",
            tone: "dark",
            values: {
                bands: 2, edge: 45, grain: 15, flutes: 9,
                colors: [[0, "#ffd9c2"], [0.25, "#ff5a24"], [0.5, "#e0186a"], [0.75, "#3a1ec4"], [1, "#0a0a18"]],
            },
        },
        dusk: {
            label: "Dusk",
            tone: "dark",
            values: {
                shape: "layers", origin: [20, 80], bend: 45, grain: 45,
                colors: [[0, "#ffb3c7"], [0.33, "#e8402a"], [0.67, "#3a1466"], [1, "#0c0a1c"]],
            },
        },
        crescent: {
            label: "Crescent",
            tone: "light",
            values: {
                shape: "arcs", origin: [0, 100], bands: 4, bend: 60,
                colors: [[0, "#0c5a3e"], [0.3, "#1f9a5e"], [0.42, "#a9d8a4"], [0.6, "#fbc0d2"], [1, "#f5efe2"]],
            },
        },
        "reeded-sun": {
            label: "Reeded Sun",
            tone: "light",
            values: {
                shape: "arcs", origin: [16, 100], bands: 2, bend: 25, edge: 25, grain: 20, flutes: 11,
                colors: [[0, "#d3201f"], [0.33, "#ff6a2b"], [0.67, "#ffc08a"], [1, "#f3ebdc"]],
            },
        },
    },
    glsl: ({ shape }) => `
  /** Bands get narrower with the distance, and each one breathes at its own time. */
  float $spread(float s, float turn) {
    float t = ($bands + .35) * pow(max(s, 0.), 1.7);
    return t + .13 * sin(turn + 1.9 * t) + .5;
  }

  /** Signed place in the bands of p, in short sides from the middle. */
  float $place(vec2 p, float thrown) {
    float turn = 6.2831853 * uPhase;
    vec2 from = centered($origin);
    ${SHAPES[shape]}
  }

  vec3 $ink(float t) {
    float band = floor(t), part = t - band;
    if (band < 1.) return $colors(1.);
    // Each band starts at another ink of the palette, and all of them end in paper.
    float low = .5 * fract(.618 * band + .4);
    vec3 color = $colors(mix(low, 1., part));
    float wide = .01 + .5 * $edge;
    return mixOklab($colors(1.), color, ramp(part, 0., wide));
  }

  vec4 $background(vec2 uv) {
    vec2 p = centered(uv), g = p / uPx + 4096.;
    // Turned, so that the rows of the noise do not meet those of the screen.
    float mist = noise2(mat2(.8, .6, -.6, .8) * g * .43, $seed(4), 0.).x + noise2(mat2(.6, .8, -.8, .6) * g * .21, $seed(5), 0.).x;
    vec2 fine = spray(g, 3.2, .4, 1.8 * $grain, $seed(6)), far = spray(g, 11., .2, 1.2 * $grain - .1, $seed(7));

    vec3 glass = $flutes > 0. ? flute(p.x, $flutes, 2.5) : vec3(0., 1., 0.);
    p.x += glass.x;
    vec3 color = $ink($place(p, .09 * $grain * mist));
    // The largest drop is on top. It has the color of the place that it comes from.
    vec2 drop = far.x > 0. ? vec2(far.x, .5 * $grain * far.y * far.y * far.y) : vec2(fine.x, .18 * $grain * fine.y * abs(fine.y));
    if (drop.x > 0.) color = mix(color, $ink($place(p, drop.y)), drop.x);
    color *= (1. + .2 * $grain * mist) * glass.y;
    return vec4(color + .1 * glass.z * (.02 + 1.6 * color), 1.);
  }`,
});
