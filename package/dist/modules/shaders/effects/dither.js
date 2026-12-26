import { choice, defineEffect, main, number, palette } from "../../engine/contract.js";
/** For each dot, how much light it takes to turn it on, 0 to 1. */
const THRESHOLD = {
    // Each step splits the cells of the one before in four, and lights them corner to corner.
    bayer: `float $threshold(vec2 dot) {
    uvec2 p = uvec2(ivec2(dot) + 4096);
    uint rank = 0u;
    for (int i = 0; i < 3; i++) {
      uvec2 bit = p >> i & 1u;
      rank = rank << 2 | (bit.x ^ bit.y) << 1 | bit.y;
    }
    return (float(rank) + .5) / 64.;
  }`,
    blue: "float $threshold(vec2 dot) { return blueNoise(dot); }",
    // A slanted line that gets thicker, one step of a dot at a time.
    lines: `float $threshold(vec2 dot) {
    const float across[6] = float[6](0., 1., 3., 5., 4., 2.), along[4] = float[4](.5, 2.5, 1.5, 3.5);
    return (across[int(mod(dot.x + dot.y, 6.))] + along[int(mod(dot.x, 4.))] / 4.) / 6.;
  }`,
};
/** The colors there are, of the palette or of the light of the place. In the picture its own color goes from none to full. */
const inks = (paint) => paint === "picture"
    ? `
  float $peak(vec3 light) { return max(light.r, max(light.g, light.b)); }
  vec3 $ink(int i, vec3 light) {
    float level = float(i) / ($levels - 1.);
    return light / max($peak(light), 1e-4) * level * level * level;
  }`
    : "vec3 $ink(int i, vec3 light) { return $colors(float(i) / ($levels - 1.)); }";
/**
 * The picture with a few flat colors, and dots that mix two of them for the ones in between.
 *
 * It tries all the pairs of colors, in OKLab, and shares out the two of the best pair by their linear light.
 */
export default defineEffect({
    label: "Dither",
    about: "Few colors and a pattern of dots between them, as in old games and newsprint, or flat as a poster.",
    version: 1,
    place: "style",
    cost: "medium",
    controls: {
        pattern: main(choice("Pattern", { bayer: "Crossed", blue: "Scattered", lines: "Lines", none: "None, flat" }, "bayer")),
        pixel: main(number("Pixel", { unit: "px", min: 1, max: 12, default: 3, step: 1 })),
        levels: number("Levels", { min: 2, max: 8, default: 5, step: 1, animatable: false }),
        paint: choice("Color", { palette: "Palette", picture: "From the picture" }, "palette"),
        colors: palette("Palette", [[0, "#0b0a1f"], [0.25, "#2f3a92"], [0.5, "#c0467f"], [0.75, "#ff945e"], [1, "#fff0cf"]]),
        strength: number("Strength", { min: 0, max: 1, default: 1 }),
    },
    variants: {
        retro: { label: "Retro Palette", values: {} },
        newsprint: {
            label: "Newsprint",
            values: { pattern: "blue", pixel: 2, levels: 2, colors: [[0, "#1b1918"], [1, "#efe9dc"]] },
        },
        poster: { label: "Flat Poster", values: { pattern: "none", pixel: 6, levels: 8, paint: "picture" } },
    },
    passes: [
        {
            name: "cells",
            cell: ({ pixel }) => [pixel, pixel],
            reads: { picture: "input" },
            glsl: `vec4 $main(vec2 uv) {
        vec2 cell = vec2($pixel), corner = floor(uv * uSize);
        return meanLight($picture, cellUv(corner, cell, uSize), cellUv(corner + 1., cell, uSize));
      }`,
        },
        {
            name: "dots",
            cell: ({ pixel }) => [pixel, pixel],
            reads: { cells: "cells" },
            glsl: ({ pattern, paint }) => pattern === "none" ? "vec4 $main(vec2 uv) { return vec4(0.); }" : `
      ${THRESHOLD[pattern]}${inks(paint)}
      vec4 $main(vec2 uv) {
        vec2 cell = floor(uv * uSize);
        vec4 mean = texelFetch($cells, ivec2(cell), 0);
        vec3 light = mean.rgb / max(mean.a, 1e-4);
        light /= max(1., max(light.r, max(light.g, light.b)));
        float own = luma(light), part = 0.;
        vec3 low = vec3(0.), high = low;
        ${paint === "picture"
                ? `
        float at = min(pow($peak(light), 1. / 3.) * ($levels - 1.), $levels - 1.001);
        low = $ink(int(at), light);
        high = $ink(int(at) + 1, light);
        part = (own - luma(low)) / max(luma(high) - luma(low), 1e-5);`
                : `
        // Of all pairs, the one that mixes into the nearest color. The share of each keeps the light of the place, and
        // of two pairs as good, the one with less contrast is quieter.
        vec3 wanted = toOklab(light);
        float best = 99.;
        for (int i = 0; i < int($levels) - 1; i++) {
          vec3 a = $ink(i, light);
          float under = luma(a);
          for (int j = i + 1; j < int($levels); j++) {
            vec3 b = $ink(j, light);
            float over = luma(b) - under;
            float share = clamp((own - under) / (abs(over) < 1e-5 ? 1e-5 : over), 0., 1.);
            vec3 off = toOklab(mix(a, b, share)) - wanted, gap = toOklab(a) - toOklab(b);
            float far = dot(off, off) + .03 * dot(gap, gap) * share * (1. - share) * 4.;
            if (far < best) {
              best = far;
              bool up = over > 0.;
              low = up ? a : b;
              high = up ? b : a;
              part = up ? share : 1. - share;
            }
          }
        }`}
        float threshold = mix(.5, $threshold(cell - floor(.5 * uSize)), $strength);
        // Near its threshold a dot fades, so that it does not blink.
        return vec4(mix(low, high, ramp(part - threshold, -.012, .012)) * mean.a, mean.a);
      }`,
        },
    ],
    reads: { cells: "cells", dots: "dots" },
    glsl: ({ pattern, paint }) => `${pattern !== "none" ? "" : paint === "palette" ? inks(paint) : `
  // The nearest whole number, with an edge of one pixel. Where the angle of a hue goes around, there is no edge.
  float $step(float at) {
    float low = floor(at), wide = fwidth(at);
    return low + edge(at - low - .5, wide > 2. ? 1e-5 : max(wide, 1e-5));
  }`}
  vec4 $effect(vec4 color, vec2 uv) {
    vec2 count = vec2(textureSize($cells, 0)), place = cellPlace(uv, vec2($pixel), count);
    ${pattern !== "none"
        ? "return texelFetch($dots, ivec2(place), 0);"
        : `
    // The cells, smooth: small things go and what is left has a clean outline.
    vec4 mean = spread($cells, place / count);
    vec3 light = mean.rgb / max(mean.a, 1e-4);
    light /= max(1., max(light.r, max(light.g, light.b)));
    ${paint === "picture"
            ? `
    // Steps of lightness, closer together in the light, and of hue and purity, so that each area is one flat ink.
    vec3 lab = toOklab(light);
    float level = $step(pow(lab.x, 1.5) * ($levels - 1.)) / ($levels - 1.);
    float pure = $step(length(lab.yz) * 36.) / 36., hue = $step(atan(lab.z, lab.y + 1e-6) * 2.5464791) / 2.5464791;
    level = pow(level, 1. / 1.5);
    pure *= 1.15 * min(level / max(lab.x, 1e-3), 1.5);
    vec3 flatly = fromOklab(vec3(level, pure * cos(hue), pure * sin(hue)));`
            : `
    vec3 wanted = toOklab(light), flatly = vec3(0.), other = flatly;
    float best = 99., second = 99.;
    for (int i = 0; i < int($levels); i++) {
      vec3 ink = $ink(i, light);
      float far = length(toOklab(ink) - wanted);
      if (far < best) { second = best; other = flatly; best = far; flatly = ink; }
      else if (far < second) { second = far; other = ink; }
    }
    float apart = second - best;
    flatly = mix(other, flatly, clamp(.5 + .5 * apart / max(fwidth(apart), 1e-5), 0., 1.));`}
    return vec4(mix(light, flatly, $strength) * mean.a, mean.a);`}
  }`,
});
