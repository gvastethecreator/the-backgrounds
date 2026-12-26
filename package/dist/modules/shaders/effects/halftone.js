import { choice, color, defineEffect, main, number } from "../../engine/contract.js";
/**
 * Each mark is a `cover`, the part of the paper that takes ink, as a dot or as a line. One smaller than a pixel would come
 * and go: it keeps the size of the pixel and pales. The same for a hole. `pixel` is in marks.
 */
const MARKS = `
  float $kept(float cover, float least, float drawn) {
    return cover < least ? drawn * cover / least : cover > 1. - least ? 1. - (1. - drawn) * (1. - cover) / least : drawn;
  }
  // The waves of both directions, added up, are hills. Cut at any height they are dots, a checkerboard or holes, and the
  // height is the one that leaves above it that part of the paper: measured, and within .003.
  float $dots(vec2 p, float cover, float pixel) {
    vec2 turn = 6.2831853 * p, slope = 3.1415927 * sin(turn);
    float least = min(1.8 * pixel * pixel, .4), below = 1. - 2. * clamp(cover, least, 1. - least);
    float height = below * (.41 + .63 * abs(below) - .04 * below * below);
    return $kept(cover, least, edge((.5 * (cos(turn.x) + cos(turn.y)) - height) / max(length(slope), 1.), pixel));
  }
  float $lines(float across, float cover, float pixel) {
    float least = min(pixel, .4), wide = clamp(cover, least, 1. - least);
    return $kept(cover, least, edge(.5 * wide - abs(across - floor(across) - .5), pixel));
  }
  mat2 $turned(float angle) { return mat2(cos(angle), sin(angle), -sin(angle), cos(angle)); }`;
/** How much of the paper takes ink, and which one. */
const inkOf = (paint) => paint === "picture"
    ? `
    float cover = pow(inkCover(light, $paper, luma($paper) > .2), .85);
    vec3 ink = inkColor(light, $paper, cover);`
    : `
    vec3 ink = $ink;
    float under = luma($paper), range = luma(ink) - under;
    float cover = clamp((luma(light) - under) / (abs(range) < 1e-3 ? 1e-3 : range), 0., 1.);`;
/**
 * The picture as it comes out of a press.
 *
 * The screen is two waves, and the inks take their share in turns.
 */
export default defineEffect({
    label: "Halftone",
    about: "Prints the picture with dots, engraved lines or two inks that cross, as a comic or a poster.",
    version: 1,
    place: "style",
    cost: "medium",
    controls: {
        style: main(choice("Style", { dots: "Dots", lines: "Lines", overprint: "Two inks" }, "dots")),
        size: main(number("Size", { unit: "px", min: 3, max: 32, default: 9, step: 0.5 })),
        angle: number("Angle", { unit: "°", min: 0, max: 90, default: 22, step: 1 }),
        paint: choice("Color", { picture: "From the picture", ink: "Ink" }, "picture"),
        ink: color("Ink", "#22252e"),
        second: color("Second ink", "#1f56c4"),
        paper: color("Paper", "#fbf3e0"),
        misprint: number("Misprint", { unit: "px", min: 0, max: 8, default: 1.5, step: 0.1 }),
    },
    variants: {
        comic: { label: "Comic Dots", values: {} },
        engraved: {
            label: "Engraved Lines",
            values: { style: "lines", size: 7, angle: 35, paint: "ink", ink: "#10243b", paper: "#f1ecdd" },
        },
        overprint: {
            label: "Overprint",
            values: { style: "overprint", size: 6, angle: 15, ink: "#ff5340", second: "#1d5fc2", paper: "#f6efe0", misprint: 2 },
        },
    },
    passes: [
        {
            name: "small",
            cell: ({ size }) => [size / 2, size / 2],
            reads: { picture: "input" },
            glsl: `vec4 $main(vec2 uv) {
        vec2 cell = vec2(.5 * $size), corner = floor(uv * uSize);
        return meanLight($picture, cellUv(corner, cell, uSize), cellUv(corner + 1., cell, uSize));
      }`,
        },
        {
            // How much of each of the two inks. They cross as filters do, so with one of them known the other has an answer, and
            // taking turns both settle.
            name: "plates",
            cell: ({ size }) => [size / 2, size / 2],
            reads: { small: "small" },
            glsl: ({ style }) => style !== "overprint" ? "vec4 $main(vec2 uv) { return vec4(0.); }" : `
      float $share(vec3 light, vec3 under, vec3 ink) {
        vec3 taken = under * (1. - ink), weight = vec3(.3, .55, .15) * taken;
        return clamp(dot(weight, under - light) / max(dot(weight, taken), 1e-5), 0., 1.);
      }
      vec4 $main(vec2 uv) {
        vec4 mean = texelFetch($small, ivec2(uv * uSize), 0);
        vec3 light = mean.rgb / max(mean.a, 1e-4);
        vec2 cover = vec2(.5);
        for (int i = 0; i < 8; i++) {
          cover.x = $share(light, $paper * mix(vec3(1.), $second, cover.y), $ink);
          cover.y = $share(light, $paper * mix(vec3(1.), $ink, cover.x), $second);
        }
        return vec4(cover, 0., mean.a);
      }`,
        },
    ],
    reads: { small: "small", plates: "plates" },
    glsl: ({ style, paint }) => `${MARKS}
  vec4 $effect(vec4 color, vec2 uv) {
    vec2 count = vec2(textureSize($small, 0)), at = centered(uv) / uPx;
    float pixel = uTexel / ($size * uPx);
    ${style === "overprint"
        ? `
    // The second ink is laid a little to one side, with its part of the picture.
    vec2 off = $misprint * vec2(.8, -.6);
    vec2 cell = vec2(.5 * $size);
    vec4 first = spread($plates, cellPlace(uv, cell, count) / count);
    float next = spread($plates, cellPlace(uv - off * uPx / uFrame, cell, count) / count).y;
    // Paper drinks unevenly: the ink has pores, and its edge is never clean.
    float rough = .6 * noise2(mat2(.8, .6, -.6, .8) * at * .71, 7u, 0.).x + .6 * noise2(mat2(.6, .8, -.8, .6) * at * .37, 8u, 0.).x;
    float fiber = noise2(mat2(.96, .28, -.28, .96) * at * vec2(.11, .47), 9u, 0.).x;
    vec2 cover = clamp(vec2(first.x, next) + .05 * rough * vec2(1., -1.), 0., 1.);
    vec2 inked = vec2(
      $dots($turned($angle) * at / $size, cover.x, pixel),
      $dots($turned($angle + .5235988) * (at - off) / $size, cover.y, pixel));
    inked *= 1. - vec2(.1, .07) * ramp(rough, .1, .7);
    vec3 paper = $paper * (1. + .03 * fiber + .02 * rough);
    return vec4(paper * mix(vec3(1.), $ink, inked.x) * mix(vec3(1.), $second, inked.y) * first.a, first.a);`
        : `
    vec4 mean = spread($small, cellPlace(uv, vec2(.5 * $size), count) / count);
    vec3 light = mean.rgb / max(mean.a, 1e-4);
    light /= max(1., max(light.r, max(light.g, light.b)));
    ${inkOf(paint)}
    vec2 p = $turned($angle) * at / $size;
    ${style === "dots"
            ? "float inked = $dots(p, cover, pixel);"
            : `
    // As with a burin: the line goes over the shape of things, and where a lot of ink is wanted a second one crosses it.
    // The darkest still shows the cuts.
    float rise = 1.5 * pow(luma(light), 1. / 3.);
    float across = p.y + rise, other = p.x + .35 * p.y - rise;
    cover *= .97;
    float cross = .5 * ramp(cover, .45, .9);
    float inked = over(
      $lines(across, clamp((cover - cross) / (1. - cross), 0., 1.), length(vec2(dFdx(across), dFdy(across)))),
      $lines(other, cross, length(vec2(dFdx(other), dFdy(other)))));`}
    return vec4(mix($paper, ink, inked) * mean.a, mean.a);`}
  }`,
});
