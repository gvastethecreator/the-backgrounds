import { defineEffect, main, number, percent } from "../../engine/contract.js";
import { shrinking, SIX, SOFTENED } from "../lib/pyramid.js";
/** The picture behind a pane of ribbed glass, thick enough to bend it, to split its colors and to shine. */
export default defineEffect({
    label: "Fluted Glass",
    about: "A pane of ribbed glass in front: each rib bends another piece of the picture and catches the light.",
    version: 1,
    place: "optics",
    cost: "medium",
    controls: {
        rib: main(number("Rib width", { unit: "px", min: 8, max: 160, default: 32, step: 1 })),
        refraction: main(number("Refraction", { min: 0, max: 1, default: 0.5 })),
        frost: percent("Frost", 0),
        angle: number("Angle", { min: -90, max: 90, default: 0, unit: "°", step: 1 }),
        highlight: number("Highlight", { min: 0, max: 1, default: 0.4 }),
    },
    variants: {
        reeded: { label: "Reeded", values: {} },
        wide: { label: "Wide Flute", values: { rib: 112, refraction: 0.4 } },
        frosted: { label: "Frosted Flute", values: { rib: 56, frost: 60 } },
    },
    passes: [
        ...shrinking({
            levels: 6,
            first: "vec4 $main(vec2 uv) { return meanLight($picture, uv - .5 / uSize, uv + .5 / uSize); }",
        }),
        {
            name: "far",
            size: 540,
            reads: SIX,
            glsl: `${SOFTENED}
      vec4 $main(vec2 uv) { return $softened(uv, max(.06 * $frost, .004)); }`,
        },
    ],
    reads: { picture: "input", far: "far", around: "down3" },
    glsl: `vec4 $effect(vec4 color, vec2 uv) {
    vec2 p = centered(uv), across = vec2(cos($angle), sin($angle));
    float width = $rib * uPx, depth = 5. * $refraction * $mix;
    float x = dot(p, across), y = dot(p, vec2(-across.y, across.x));
    float frost = $mix * ramp($frost, 0., .12);

    vec4 sum = vec4(0.);
    vec3 total = vec3(0.);
    float glint = 0.;
    const int READS = 12;
    for (int i = 0; i < READS; i++) {
      // All over the width of the pixel, so that neither the joints nor what they squeeze break up.
      float at = x + ((float(i) + .5) / float(READS) - .5) * uTexel, hue = fract(float(i) * .6180340 + .31);
      float rib = floor(at / width), side = (at / width - rib) * 2. - 1.;
      vec3 glass = flute(at, width, depth * (1.1 - .2 * hue));
      // No two ribs are cast alike.
      vec2 own = random2(hashCell(vec2(rib, 0.), $seed(1)));
      vec2 from = mirror((p + across * (at - x + glass.x + .3 * (own.x - .5) * depth * width)) / uFrame + .5);
      // By the joint the picture is squeezed more than the reads can follow.
      float soften = max(frost, min(.4 * depth, 1.) * ramp(abs(side), .78, .92));
      vec4 light = vec4(0.);
      if (soften < 1.) light += (1. - soften) * texture($picture, from);
      if (soften > 0.) light += soften * texture($far, from);
      vec3 weight = spectrum(hue);
      sum += vec4(light.rgb * weight * mix(1., glass.y, $mix), light.a);
      total += weight;
      // A broad shine on the round of the rib, and a sharp one on its edge, which comes and goes along it.
      float rim = exp(-900. * (side + .87) * (side + .87)) + .4 * exp(-1600. * (side - .9) * (side - .9));
      glint += .45 * glass.z + rim * (1. + .9 * sin(5. * y + 6.2831853 * own.y));
    }
    vec4 seen = sum / vec4(total, float(READS));
    // The light of what is around, more than of what is behind.
    vec3 lamp = spread($around, mirror(uv - .25 * across / uFrame)).rgb;
    seen.rgb += $highlight * $mix * glint / float(READS) * (.05 + .7 * lamp + .6 * seen.rgb);
    return seen;
  }`,
});
