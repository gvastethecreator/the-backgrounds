import { choice, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * What the slats are made of. `skin` is the color of a place with the normal `n`: `lit` is the light on it,
 * `glint` the mirror of the sun, `sun` and `air` how much of the sun and of the sky get there, `deep` how far
 * back it is and `glow` the light from behind.
 */
const FINISHES = {
    painted: {
        behind: "$colors(.12 + .4 * wall)",
        skin: "return $colors(lit) + .1 * glint * sun * $colors(1.);",
    },
    metal: {
        behind: "$colors(.25 * wall) * .6 * pool",
        skin: `
    // It shows what is around it: a bright sky on one side, a dark street on the other.
    float mirror = n.x * 1.6 + .5 * n.y + .12;
    float around = .1 + .5 * exp(-pow((mirror - .55) / .3, 2.)) + .16 * exp(-pow((mirror + .7) / .2, 2.));
    return pool * ($colors(clamp(around * (.35 + .65 * air) + .45 * sun * lit, 0., 1.)) * (.4 + .6 * air) + .5 * glint * sun * $colors(1.));`,
    },
    backlit: {
        behind: "$colors(ramp(far, 1.25, 0.))",
        skin: `
    // The light slips in from the edge at the back, and gets warmer on its way.
    return $colors(0.) * (.55 + .9 * lit) + glow * (.85 * slip * exp(-2.6 * (1. - deep)) + .03);`,
    },
    "two-sided": {
        behind: "$colors(0.) * (.45 + .55 * wall)",
        skin: "return paint * mix(.2 + .16 * paint, vec3(1.), 1.05 * lit) + .06 * glint * sun;",
    },
};
/**
 * A wall of slats that turn on their own axis, each one a little after its neighbor. They are pieces and
 * not stripes: across the wall each one is a blade with its angle and its thickness. So where it is seen,
 * how deep, and how much sun its neighbors leave it are exact.
 */
export default defineBackground({
    label: "Louvres",
    about: "A wall of slats that slowly turn in a wave and let the light through.",
    family: "Light",
    version: 1,
    loop: 40,
    still: 10,
    controls: {
        finish: main(choice("Finish", { painted: "Painted", metal: "Metal", backlit: "Light behind", "two-sided": "Two colors" }, "painted")),
        focus: point("Focus", 72, 50),
        width: main(number("Slat width", { min: 16, max: 200, default: 116, unit: "px", step: 1 })),
        rotation: main(number("Rotation", { min: 0, max: 180, default: 70, unit: "°", step: 1 })),
        wave: percent("Wave", 80),
        direction: number("Direction", { min: -90, max: 90, default: 14, unit: "°", step: 1 }),
        light: number("Light", { min: -75, max: 75, default: -48, unit: "°", step: 1 }),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [[0, "#6d6f7c"], [0.35, "#b9b6ba"], [0.65, "#eae2d8"], [1, "#fff9ee"]]),
    },
    variants: {
        architect: { label: "Architect", tone: "light", seed: 1, values: {} },
        bronze: {
            label: "Bronze",
            tone: "dark",
            seed: 3,
            values: {
                finish: "metal", focus: [84, 46], width: 60, direction: 90, light: -45,
                colors: [[0, "#0a0706"], [0.35, "#4a2a18"], [0.7, "#dd7a34"], [1, "#ffca80"]],
            },
        },
        backlit: {
            label: "Backlit",
            tone: "dark",
            values: {
                finish: "backlit", width: 56, direction: 0, rotation: 85,
                colors: [[0, "#0b0716"], [0.35, "#5a1a6e"], [0.7, "#ff5a3c"], [1, "#ffd79a"]],
            },
        },
        awning: {
            label: "Awning",
            tone: "dark",
            values: {
                width: 150, rotation: 62, direction: -32, light: 50,
                colors: [[0, "#0a1440"], [0.35, "#1b37b8"], [0.65, "#3f6cf5"], [1, "#b9d4ff"]],
            },
        },
        flip: {
            label: "Flip",
            tone: "light",
            seed: 2,
            values: {
                finish: "two-sided", width: 48, rotation: 180, direction: 34, light: -40,
                colors: [[0, "#3a2230"], [0.5, "#ff5a36"], [1, "#fbeee0"]],
            },
        },
    },
    glsl: ({ finish }) => `
  /** How far the slat i is turned at y along it, in radians. */
  float $angle(float i, float y, float wide, mat2 lean) {
    vec2 at = vec2((i + .5) * wide, y) * lean, from = at - centered($focus), hand = at - centered(uPointer.xy);
    float field = noise2(at * .85 + 5., $seed(1), 6.2831853 * uPhase).x;
    float open = mix(1., ramp(field, -.26, .22), $wave) * (.03 + .97 * exp(-dot(from, from) / .3));
    open += (1. - open) * $pointer * uPointer.z * exp(-dot(hand, hand) / .05);
    return $rotation * min(open + .5 * uScroll, 1.);
  }

  vec3 $skin(vec3 n, vec3 way, float sun, float air, float deep, vec3 glow, vec3 paint, float pool, float slip) {
    // The sky lights less what is deep between two slats, and what looks away from it.
    air *= .8 + .2 * dot(n, normalize(vec3(sign(way.x), .8, 1.)));
    vec2 shine = pieceLight(n, way, 60.);
    float lit = .36 * air + .6 * sun * shine.x * shine.x, glint = shine.y;
    ${FINISHES[finish].skin}
  }

  vec4 $background(vec2 uv) {
    // From here on, a unit is a slat with the space around it.
    const float reach = .49, thick = .03, back = 1.1;
    float wide = $width * uPx, pixel = uTexel / wide, c = cos($direction), s = sin($direction);
    mat2 lean = mat2(c, -s, s, c);
    vec2 p = centered(uv), q = lean * p;
    float i = floor(q.x / wide), x = q.x / wide - i - .5;
    vec3 way = normalize(vec3(sin($light), .28, cos($light)));
    vec2 level = normalize(way.xz);
    float turned = $angle(i, q.y, wide, lean), twist = ($angle(i, q.y + .01, wide, lean) - turned) * 100. * wide;
    bool reverse = turned > 1.5707963;
    if (reverse) turned -= 3.1415927;
    float cosine = cos(turned), sine = sin(turned), end = sine < 0. ? -1. : 1.;

    // The face, and the edge of the blade on the side that is nearer to the eye.
    float along = clamp((x + thick * sine) / max(cosine, .02), -reach, reach);
    float side = edge(end * x - reach * cosine + thick * abs(sine), pixel) * min(2. * thick * abs(sine) / pixel, 1.);
    float cover = edge(reach * cosine + thick * abs(sine) - abs(x), pixel);
    float bow = turned - .5 * along, z = along * sine, deep = .5 - .5 * end * along / reach * abs(sine);
    vec3 face = normalize(vec3(-sin(bow), -along * twist, cos(bow))), rim = end * vec3(cosine, 0., sine);

    // The sun, less what the slats on that side hide.
    float sun = 1., toward = level.x < 0. ? -1. : 1., place = x * level.y - z * level.x;
    for (float k = 1.; k < 4.; k++) {
      float other = $angle(i + k * toward, q.y, wide, lean), far = (k * toward - x) * level.x - z * level.y;
      float radius = reach * abs(cos(other) * level.y - sin(other) * level.x) + thick;
      sun *= 1. - sunStrip(place - k * toward * level.y, radius, max(.26 * far, 0.) + 2. * pixel);
    }
    // And on the wall behind them.
    float wall = 1., from = x + back * level.x / level.y, first = floor(from + .5);
    for (float k = -1.; k < 2.; k++) {
      float other = $angle(i + first + k, q.y, wide, lean);
      float radius = reach * abs(cos(other) * level.y - sin(other) * level.x) + thick;
      wall *= 1. - sunStrip((from - first - k) * level.y, radius, .26 * back);
    }
    // The lamp hangs where the slats move.
    float far = length(p - centered($focus)), pool = .16 + .84 * exp(-1.6 * far * far), slip = ramp(abs(turned), .12, .9);
    vec3 behind = ${FINISHES[finish].behind}, glow = $colors(.74 * ramp(far, 1.25, 0.)), paint = $colors(reverse ? .5 : 1.);
    float open = 1. - .7 * deep * deep * abs(sine);
    vec3 slat = mix($skin(face, way, sun, open, deep, glow, paint, pool, slip), $skin(rim, way, sun, open, deep, glow, paint, pool, slip), side);
    return vec4(mix(behind, slat, cover), 1.);
  }`,
});
