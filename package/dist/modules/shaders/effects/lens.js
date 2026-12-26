import { defineEffect, main, number, percent } from "../../engine/contract.js";
import { shrinking } from "../lib/pyramid.js";
/**
 * An imperfect lens: colors that come apart towards the edges, a curve and a loss of sharpness.
 */
export default defineEffect({
    label: "Lens",
    about: "Color fringes, a curved picture and soft edges, as in an old camera.",
    version: 2,
    place: "optics",
    cost: "medium",
    controls: {
        dispersion: main(number("Dispersion", { min: 0, max: 8, default: 5.5, unit: "%", step: 0.1 })),
        curvature: main(number("Curvature", { min: -1, max: 1, default: 0 })),
        edgeBlur: number("Edge blur", { min: 0, max: 3, default: 0, unit: "%", step: 0.1 }),
        clear: percent("Clear center", 15, 80),
    },
    variants: {
        prism: { label: "Prism", values: {} },
        vintage: {
            label: "Vintage Lens",
            values: { dispersion: 3.2, curvature: 0.3, edgeBlur: 1.6, clear: 20 },
        },
        fisheye: { label: "Fisheye", values: { dispersion: 3, curvature: 1, clear: 35 } },
    },
    // To blur wide without gaps nor grain between the reads.
    passes: shrinking({
        levels: 4,
        first: "vec4 $main(vec2 uv) { return meanLight($picture, uv - .5 / uSize, uv + .5 / uSize); }",
    }),
    reads: { picture: "input", fine: "down1", middle: "down2", large: "down3" },
    // It uses `$mix` by itself: a half faded lens would show the picture twice.
    glsl: `vec4 $soft(vec2 uv, float size) {
    return size < 1. ? mix(texture($fine, uv), texture($middle, uv), size)
      : mix(texture($middle, uv), texture($large, uv), size - 1.);
  }
  vec4 $effect(vec4 color, vec2 uv) {
    vec2 p = centered(uv);
    float corner = .5 * length(uFrame);
    float far = length(p) / corner;

    // Enlarged just enough for the curve not to show what is outside: a barrel touches it in the
    // corners, and a cushion in the middle of the nearest edges.
    float bend = ($curvature > 0. ? .75 : .2) * $curvature * $mix;
    float touch = bend > 0. ? 1. : .5 / corner;
    vec2 at = p * (1. + bend * far * far) / (1. + bend * touch * touch);

    float loss = ramp(far, $clear, 1.) * $mix;
    vec2 split = p / max(length(p), 1e-4) * $dispersion * loss;
    float blur = $edgeBlur * loss, soften = ramp(blur, 0., .006);
    // The wider, the farther apart the reads are, and the more each one has to cover.
    float size = clamp(log2(190. * blur + 1e-4), 0., 2.);

    // As many reads as pixels it covers, up to 24. Each pixel starts at another point of the spectrum.
    int reads = blur > 0. ? 24 : int(clamp(ceil(length(split) / uTexel), 1., 24.));
    if (reads == 1) return texture($picture, at / uFrame + .5);
    reads = max(reads, 6);
    float chance = random1(hash(uvec2(uv * uSize)));
    vec4 sum = vec4(0.);
    vec3 total = vec3(0.);
    for (int i = 0; i < reads; i++) {
      float n = float(i), hue = (n + chance) / float(reads), angle = 2.3999632 * n;
      vec2 place = at + split * (hue - .5);
      vec2 aside = blur * sqrt(fract(n * .754878 + .4)) * vec2(cos(angle), sin(angle));
      vec4 light = vec4(0.);
      if (soften < 1.) light += (1. - soften) * texture($picture, mirror(place / uFrame + .5));
      if (soften > 0.) light += soften * $soft(mirror((place + aside) / uFrame + .5), size);
      vec3 weight = spectrum(hue);
      sum += vec4(light.rgb * weight, light.a);
      total += weight;
    }
    return sum / vec4(total, float(reads));
  }`,
});
