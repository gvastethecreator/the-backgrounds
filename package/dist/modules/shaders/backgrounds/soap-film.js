import { defineBackground, main, number, palette, percent, point } from "../../engine/contract.js";
/**
 * A film of soap seen from very near. Each color of light comes back from its front and from its back, and
 * both add up or cancel by how thick it is there: that gives the order of the colors, black where it is
 * thinnest, then white, gold, purple, blue and green, and only pink and green once it is thick.
 */
export default defineBackground({
    label: "Soap Film",
    about: "The colors of a soap bubble from very near, black where it is thinnest, that run slowly.",
    family: "Color",
    version: 1,
    loop: 40,
    still: 6,
    controls: {
        thickness: main(number("Thickness", { min: 160, max: 1100, default: 420, unit: "nm", step: 10 })),
        drain: percent("Drain", 45),
        swirl: main(percent("Swirl", 56)),
        saturation: main(percent("Saturation", 60)),
        dark: percent("Dark film", 15),
        scale: percent("Scale", 70, 150, 50),
        light: point("Light", 72, 62),
        colors: palette("Colors", [
            [0, "#05060a"],
            [1, "#f4f2ff"],
        ]),
    },
    variants: {
        draining: { label: "Draining", tone: "dark", seed: 5, values: {} },
        pearl: {
            label: "Pearl",
            tone: "light",
            seed: 2,
            values: { saturation: 24, dark: 0, thickness: 520, colors: [[0, "#efece8"], [1, "#ddd8d2"]] },
        },
        "oil-night": {
            label: "Oil Night",
            tone: "dark",
            seed: 2,
            values: { swirl: 77, thickness: 640, drain: 25, dark: 0, saturation: 58, light: [88, 28], colors: [[0, "#020304"], [1, "#b4bccb"]] },
        },
        "thin-black": {
            label: "Thin Black",
            tone: "dark",
            values: { dark: 62, thickness: 420, drain: 55, swirl: 52, light: [64, 38], colors: [[0, "#030304"], [1, "#fff4e6"]] },
        },
        "violet-drift": {
            label: "Violet Drift",
            tone: "dark",
            seed: 3,
            values: { thickness: 228, drain: 18, swirl: 56, dark: 0, scale: 95, light: [78, 60], colors: [[0, "#06040c"], [1, "#e6dcff"]] },
        },
    },
    passes: [
        {
            // The color of each thickness, from 0 to 2400 nm along x, and upwards the same with more of them in a pixel.
            name: "bands",
            size: 96,
            once: true,
            glsl: `vec4 $main(vec2 uv) {
        vec3 sum = vec3(0.), all = vec3(0.);
        for (int i = 0; i < 40; i++) {
          float at = (float(i) + .5) / 40., turns = 6.2831853 * 2.66 / mix(400., 690., at), lost = turns * 300. * uv.y * uv.y;
          vec3 weight = spectrum(at);
          sum += weight * (.5 - .5 * cos(turns * 2400. * uv.x) * exp(-.5 * lost * lost));
          all += weight;
        }
        return vec4(sum / all, 1.);
      }`,
        },
    ],
    reads: { bands: "bands" },
    glsl: `vec4 $background(vec2 uv) {
    float turn = 6.2831853 * uPhase;
    vec2 p = centered(uv);
    float grow = .9 / $scale;
    vec2 q = stir(p * grow * vec2(1., 1.3), .5 * $swirl, 5, $seed(1), turn, uTexel * grow);
    float lean = (q.y / 1.3 + .22 * q.x) / grow;
    float film = noise2(q * vec2(.6, 1.3), $seed(2), turn).x;
    // From -1, the thinnest, to 1.
    float deep = clamp(-1.6 * $drain * lean + (.4 + .9 * (1. - $drain)) * film, -.95, 1.2);
    // The film breaks at once into a much thinner one.
    float snap = 1.5 * $dark - 1., thin = edge(deep - snap, max(1.6 * length(vec2(dFdx(deep), dFdy(deep))), .012));
    float nm = 90. + ($thickness - 90.) * max(deep - snap, 0.), wide = length(vec2(dFdx(nm), dFdy(nm)));
    vec3 back = texture($bands, vec2(nm / 2400., sqrt(min(wide / 300., 1.)))).rgb;
    // The colors and not the thickness, or the edge would go from black to white within a pixel.
    back = mix(vec3(.002), back, thin);
    back = max(mix(vec3(luma(back)), back, 1.6 * $saturation), 0.);

    vec2 bulge = noiseSlope(p * .8, $seed(3), turn).yz;
    vec3 light = studioLight(reflect(vec3(0., 0., -1.), normalize(vec3(vec2(-.36, .36) + .62 * (p - centered($light)) + .16 * bulge, 1.))), 0., .5);
    float lit = .02 + .2 * light.x + 1.15 * light.y + .5 * light.z;
    return vec4($colors(0.) * (1. - .55 * back) + $colors(1.) * back * lit, 1.);
  }`,
});
