import { choice, defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * What the pieces are made of. `skin` is the color of a place of the piece with the random numbers `dice`,
 * `inside` its border by some short sides and with `way` towards it. `lamp` is the light, `tone` the
 * large gradient that all of them share, and `shade` what the higher ones leave of the light.
 */
const FINISHES = {
    facets: {
        round: 0,
        bend: "",
        joint: "mix($colors(0.), $colors(1.), .2)",
        skin: `
    vec2 face = pieceLight(normalize(vec3(lean, 1.)), sun, 14.), rim = pieceLight(pieceNormal(lean, way, inside, .004), sun, 14.);
    float at = tone + .85 * (face.x - .78) + .12 * (dice.z - .5);
    // The palette goes on a little past its ends, so that no two dark pieces are the same.
    vec3 color = $colors(clamp(at, 0., 1.)) * (1. + .5 * clamp(at, -.6, 0.));
    return color * (.8 + .2 * shade) * (1. + .5 * (rim.x - face.x)) + .1 * face.y * near * $colors(1.);`,
    },
    leaded: {
        round: 0.02,
        bend: "+ .1 * noise2(p * 2.4, $seed(7), 0.)",
        joint: `$colors(0.) * (.5 + 1.6 * pieceLight(pieceNormal(vec2(0.), -way, radius - abs(border.x * unit), radius), sun, 20.).y)`,
        skin: `
    // Blown glass: the color runs in threads, each pane from another sheet.
    vec2 at = mat2(cos(6.3 * dice.x), sin(6.3 * dice.x), -sin(6.3 * dice.x), cos(6.3 * dice.x)) * p + 9. * dice.yz;
    vec2 flow = fbm2(at * vec2(3., 14.) + 1.2 * noise2(at * 4., $seed(4), 0.), 3, .5, $seed(5), 0., 14. * uTexel);
    float pick = fract(.61803 * floor(23. * dice.y) + .4 * dice.z);
    vec3 glass = $colors(.2 + .8 * pick);
    float day = (.1 + 1.25 * near) * (1. + .9 * flow.x + .5 * dot(lean, (lamp - p) / (.12 + length(lamp - p))));
    // Less light gets through next to the lead, where the glass is dirty.
    return mix(glass * glass, glass, clamp(day, 0., 1.)) * max(day, 0.) * (1. - .45 * exp(-inside / .008));`,
    },
    crystal: {
        round: 0,
        bend: "",
        joint: "$colors(1.) * (.25 + near)",
        skin: `
    // A gem: a table in the middle, and a crown of facets down to the border.
    float crown = step(inside, .24 * unit * (.6 + .5 * dice.z));
    vec3 n = normalize(vec3(lean + way * .85 * crown, 1.));
    // What it shows of the room: some lamps in the dark, and the same a little moved for each color.
    vec2 seen = 2.6 * n.xy + 1.2 * (lamp - p);
    vec3 fire = vec3(0.);
    for (int k = 0; k < 3; k++) {
      vec2 q = seen * (1. + .05 * float(k));
      fire[k] = pow(.5 + .5 * sin(3.1 * q.x + 1.7 * q.y + 6. * dice.x), 5.) + .6 * pow(.5 + .5 * sin(2.3 * q.x - 4.1 * q.y + 6. * dice.y), 9.);
    }
    vec3 body = $colors(clamp(.8 * tone + .25 * dot(n.xy, normalize(vec2(-.5, .8))), 0., 1.));
    return body * (.35 + .8 * fire) * (.25 + near) + .5 * fire * fire * near * $colors(1.);`,
    },
    tiles: {
        round: 0.018,
        bend: "",
        joint: "$colors(1.) * (.82 + .18 * shade)",
        skin: `
    vec3 n = pieceNormal(.3 * lean, way, inside, .009);
    vec2 shine = pieceLight(n, sun, 50.);
    // Frosted glass: the light that goes in comes out along the far border.
    float within = exp(-inside * split.x / (.06 * unit)) * (.5 - .5 * dot(way, (lamp - p) / (.12 + length(lamp - p))));
    vec3 body = $colors(clamp(1.05 * tone + .2 * (dice.z - .5), 0., .85));
    return mix(body, $colors(1.), .7 * within) * (.66 + .5 * shine.x) * (.72 + .28 * shade) + .3 * shine.y * shade;`,
    },
    kintsugi: {
        round: 0,
        // Clay does not break along straight lines.
        bend: "+ .16 * noise2(p * 2., $seed(7), 0.) + .014 * noise2(p * 13., $seed(8), 0.)",
        uneven: " * (1. + 1.1 * noise2(p * 7., $seed(9), 0.).x)",
        joint: `$gold(p, way, border.x * unit, radius, sun) * (.35 + .9 * near)`,
        skin: `
    // Glazed clay. The pieces do not meet quite level, and the glaze shows the window.
    vec2 level = .3 * lean + .05 * noise2(p * 3., $seed(4), 0.);
    vec3 n = normalize(vec3(level, 1.));
    vec2 shine = pieceLight(pieceNormal(level, way, inside, .004), sun, 420.);
    vec2 window = abs(n.xy * 2.2 + .9 * (lamp - p) + vec2(.1, .22));
    float pane = ramp(max(window.x, window.y * .7), .34, .16);
    return $colors(clamp(.6 * tone + .1 * dice.z, 0., .66)) * (.3 + .75 * shine.x * shade) + near * (.5 * pane * $colors(.66) + .14 * shine.y * shade * $colors(1.));`,
    },
};
/**
 * Irregular pieces that get small near a place and large away from it. All of them take their tone from
 * one large gradient, and each one leans its own way: as the light goes around, some catch it and others
 * lose it. The cuts do not move, so they are worked out once.
 */
export default defineBackground({
    label: "Voronoi",
    about: "A mosaic of irregular pieces of glass or stone, each one leaning its own way under a moving light.",
    family: "Matter",
    version: 1,
    loop: 36,
    still: 4,
    controls: {
        finish: main(choice("Finish", { facets: "Facets", leaded: "Leaded glass", crystal: "Cut crystal", tiles: "Frosted tiles", kintsugi: "Kintsugi" }, "facets")),
        focus: point("Focus", 76, 54),
        size: main(number("Piece size", { min: 60, max: 500, default: 300, unit: "px", step: 5 })),
        variety: main(percent("Broken up", 70)),
        joint: number("Joint", { min: 0, max: 16, default: 0, unit: "px", step: 0.5 }),
        tilt: percent("Tilt", 55),
        pointer: percent("Pointer", 0),
        colors: palette("Colors", [[0, "#141a3c"], [0.35, "#4a3f96"], [0.7, "#e2788f"], [1, "#ffe0bd"]]),
    },
    variants: {
        facets: { label: "Soft Facets", tone: "dark", seed: 2, values: {} },
        leaded: {
            label: "Stained Glass",
            tone: "dark",
            seed: 1,
            values: {
                finish: "leaded", size: 210, joint: 6, tilt: 60,
                colors: [[0, "#0b0a0c"], [0.2, "#a3161f"], [0.4, "#e08a1e"], [0.6, "#1f7a6c"], [0.8, "#1c4fb0"], [1, "#f1d9a0"]],
            },
        },
        crystal: {
            label: "Cut Crystal",
            tone: "dark",
            values: {
                finish: "crystal", size: 260, joint: 1, tilt: 70,
                colors: [[0, "#05070d"], [0.35, "#14304a"], [0.7, "#5fa3bd"], [1, "#f2fbff"]],
            },
        },
        tiles: {
            label: "Frosted Tiles",
            tone: "light",
            values: {
                finish: "tiles", size: 230, joint: 5, tilt: 45, variety: 60,
                colors: [[0, "#eef3f0"], [0.35, "#cfe6e0"], [0.65, "#8fcfc6"], [0.85, "#3fa39c"], [1, "#ffffff"]],
            },
        },
        kintsugi: {
            label: "Kintsugi",
            tone: "dark",
            seed: 3,
            values: {
                finish: "kintsugi", size: 460, joint: 6, tilt: 50, variety: 90,
                colors: [[0, "#0b1016"], [0.35, "#17303a"], [0.65, "#2b5a5e"], [0.85, "#d79a3a"], [1, "#fff0c4"]],
            },
        },
    },
    passes: [
        {
            name: "pieces",
            once: true,
            glsl: ({ finish }) => `vec4 $main(vec2 uv) {
    float unit = $size * uPx;
    vec2 p = centered(uv);
    return vec4(mosaicPiece(p / unit ${FINISHES[finish].bend}, $seed(1), 1., vec4(centered($focus) / unit, .42 / unit, $variety)), 0., 1.);
  }`,
        },
        {
            name: "borders",
            once: true,
            reads: { pieces: "pieces" },
            glsl: ({ finish }) => `vec4 $main(vec2 uv) {
    float unit = $size * uPx;
    vec2 p = centered(uv), id = texelFetch($pieces, ivec2(gl_FragCoord.xy), 0).xy;
    return mosaicBorder(p / unit ${FINISHES[finish].bend}, id, $seed(1), 1., vec4(centered($focus) / unit, .42 / unit, $variety), ${FINISHES[finish].round.toFixed(3)});
  }`,
        },
    ],
    reads: { pieces: "pieces", borders: "borders" },
    glsl: ({ finish }) => `
  /** The random numbers of a piece. The third one is also how high it stands. */
  vec3 $dice(vec2 id) { return random3(hash(uvec2(mosaicBits(id, $seed(1)), 5))); }

  vec3 $skin(vec2 id, vec2 p, float unit, float inside, vec2 way, vec2 lamp, float shade) {
    vec3 dice = $dice(id);
    vec2 split = vec2(mosaicSplit(floor(id), $seed(1), vec4(centered($focus) / unit, .42 / unit, $variety)), 0.);
    vec2 middle = mosaicPoint(id, split.x, $seed(1), 1.) * unit, from = middle - centered($focus);
    vec2 lean = 1.3 * $tilt * (vec2(cos(6.2831853 * dice.x), sin(6.2831853 * dice.x)) * sqrt(dice.y));
    vec3 sun = normalize(vec3(lamp - p, .62));
    float near = exp(-1.7 * dot(lamp - p, lamp - p)), tone = .08 + .74 * exp(-1.2 * dot(from, from));
    ${FINISHES[finish].skin}
  }

  ${finish === "kintsugi" ? `
  /** A round seam of lacquer and gold dust. */
  vec3 $gold(vec2 p, vec2 way, float away, float radius, vec3 sun) {
    vec3 n = pieceNormal(.35 * noise2(p * 60., $seed(6), 0.) * detailFade(60. * uTexel), -way, radius - abs(away), radius);
    vec2 shine = pieceLight(n, sun, 12.);
    return $colors(.85) * (.3 + .8 * shine.x) + $colors(1.) * .9 * shine.y;
  }` : ""}

  vec4 $background(vec2 uv) {
    float unit = $size * uPx, turn = 6.2831853 * uPhase;
    vec2 p = centered(uv);
    ivec2 last = textureSize($pieces, 0) - 1, here = clamp(ivec2(uv * vec2(last + 1)), ivec2(0), last);
    vec2 id = texelFetch($pieces, here, 0).xy;
    vec4 border = texelFetch($borders, here, 0);
    // Where the pieces are small, so is the joint: some of each one is always left.
    vec2 from = p - centered($focus);
    float room = unit / (1. + 2.6 * $variety * exp(-dot(from, from) / .1764));
    float radius = .5 * min($joint * uPx, .22 * room)${FINISHES[finish].uneven ?? ""}, inside = border.x * unit - radius;
    vec2 way = vec2(cos(border.y), sin(border.y));
    // The light goes around the focus, or after the pointer.
    vec2 lamp = centered($focus) + vec2(.34 * cos(turn), .26 * sin(turn)) + vec2(0., .3) * uScroll;
    lamp = mix(lamp, centered(uPointer.xy), $pointer * uPointer.z);

    // Towards the light, the pieces that stand higher.
    float shade = 1., own = inside > 0. ? $dice(id).z : -.3;
    for (float k = 1.; k < 4.; k++) {
      vec2 toward = (lamp - p) / (.35 + length(lamp - p)) * .012 * k;
      ivec2 there = clamp(ivec2((uv + toward / uFrame) * vec2(last + 1)), ivec2(0), last);
      float above = $dice(texelFetch($pieces, there, 0).xy).z - own - .3 * (k - 1.);
      shade *= 1. - .5 * ramp(above, 0., .3) * ramp(texelFetch($borders, there, 0).x * unit - radius, 0., .008);
    }

    vec3 color = $skin(id, p, unit, max(inside, 0.), way, lamp, shade);
    ${finish === "crystal"
        ? `// Two facets meet with no joint, so a pixel takes some of its neighbors.
    for (int k = 0; k < 4; k++) {
      ivec2 off = clamp(here + ivec2(k < 2 ? 2 * k - 1 : 0, k < 2 ? 0 : 2 * k - 5), ivec2(0), last);
      if (texelFetch($pieces, off, 0).xy != id) continue;
      vec4 near = texelFetch($borders, off, 0);
      color = mix(color, $skin(id, p, unit, max(near.x * unit - radius, 0.), vec2(cos(near.y), sin(near.y)), lamp, shade), 1. / float(k + 3));
    }`
        : ""}
    float near = exp(-1.7 * dot(lamp - p, lamp - p));
    vec3 sun = normalize(vec3(lamp - p, .62));
    // On a border without a joint, a pixel has light of both pieces.
    if ($joint * uPx < uTexel && border.x * unit < .5 * uTexel)
      color = mix($skin(border.zw, p, unit, 0., -way, lamp, shade), color, .5 + clamp(border.x * unit / uTexel, 0., .5));
    float solid = $joint > 0. ? 1. - (1. - edge(inside, uTexel)) * min($joint * uPx / uTexel, 1.) : 1.;
    return vec4(mix(${FINISHES[finish].joint}, color, solid), 1.);
  }`,
});
