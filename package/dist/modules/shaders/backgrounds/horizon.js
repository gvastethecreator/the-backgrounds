import { defineBackground, main, number, palette, percent } from "../../engine/contract.js";
/**
 * The edge of a world with the sun about to come out from behind it. All the light is air seen edge-on: it
 * is brightest and thickest where the sun is, and thins out along the edge until it is lost.
 *
 * The colors go by how much light there is: the first one is the ground, and the last one the edge itself.
 */
export default defineBackground({
    label: "Horizon",
    about: "The thin line of light on the edge of a planet, just before the sun comes out.",
    family: "Light",
    version: 1,
    loop: 30,
    still: 6,
    controls: {
        curve: main(percent("Curve", 35)),
        height: percent("Height", 30),
        angle: number("Angle", { unit: "°", min: -180, max: 180, default: 0, step: 1 }),
        light: main(percent("Light position", 66)),
        glow: main(percent("Glow", 55)),
        width: number("Edge width", { unit: "px", min: 0.5, max: 8, default: 1.5, step: 0.1 }),
        haze: percent("Haze", 25),
        colors: palette("Colors", [[0, "#010207"], [0.25, "#041a4e"], [0.5, "#1c6fe8"], [0.72, "#b5dcff"], [0.87, "#ffdcae"], [1, "#ffffff"]]),
    },
    variants: {
        orbit: { label: "Orbit", tone: "dark", values: {} },
        "coal-edge": {
            label: "Coal Edge",
            tone: "dark",
            values: {
                curve: 60, height: 36, angle: 180, light: 38, glow: 75, haze: 60,
                colors: [[0, "#070202"], [0.25, "#2c0805"], [0.55, "#b8330b"], [0.8, "#ff9f4a"], [1, "#fff1dc"]],
            },
        },
        "white-arc": {
            label: "White Arc",
            tone: "light",
            values: {
                curve: 58, height: 36, light: 62, glow: 100, haze: 10,
                colors: [[0, "#fbfaf8"], [0.3, "#e3e2f4"], [0.55, "#f3b9c0"], [0.8, "#ff9c6b"], [1, "#ffffff"]],
            },
        },
        "violet-limb": {
            label: "Violet Limb",
            tone: "dark",
            values: {
                curve: 48, height: 30, angle: 78, light: 58, glow: 65, haze: 40,
                colors: [[0, "#05020d"], [0.25, "#24105c"], [0.52, "#8a35d6"], [0.76, "#ff8fb4"], [1, "#fff3e0"]],
            },
        },
        "silver-line": {
            label: "Silver Line",
            tone: "dark",
            values: {
                curve: 0, height: 38, light: 50, glow: 40, haze: 0, width: 1,
                colors: [[0, "#060607"], [0.3, "#1c1d20"], [0.6, "#75787f"], [0.82, "#d3d4d6"], [1, "#ffffff"]],
            },
        },
    },
    glsl: `
  /** The palette without the corner that each of its colors makes: in a wide gradient they show as lines. */
  vec3 $tint(float air) {
    float at = 1. - exp(-air);
    return .25 * ($colors(at - .09) + $colors(at + .09)) + .5 * $colors(at);
  }

  vec4 $background(vec2 uv) {
    float turn = 6.2831853 * uPhase;
    vec2 way = vec2(cos($angle), sin($angle)), size = vec2(dot(abs(way), uFrame), dot(abs(way.yx), uFrame));
    vec2 p = centered(uv);
    p = vec2(dot(p, way), dot(p, vec2(-way.y, way.x)));
    // From the top of the edge. Written so that it also holds with no curve at all.
    float bend = 2.2 * $curve * $curve / min(size.x, 1.4);
    vec2 q = p - vec2(0., ($height + .12 * uScroll - .5) * size.y);
    float root = sqrt(1. + bend * (2. * q.y + bend * dot(q, q)));
    float far = (2. * q.y + bend * dot(q, q)) / (1. + root);
    float along = bend > .001 ? atan(bend * q.x, 1. + bend * q.y) / bend : q.x;
    float sun = ($light - .5) * size.x + .05 * sin(turn), off = along - sun;

    // Air thins out quickly with height. Its light reaches far along the edge, and glares around the sun.
    float past = max(far, 0.), deep = max(-far, 0.), tall = .012 + .1 * $glow;
    float near = 1. / (1. + mix(4., 16., $curve) * off * off), reach = pow(near, .8);
    float glare = 1. / (1. + 40. * off * off + 160. * far * far / (.25 + $glow));
    // Dust lies in thin layers.
    float layer = noise2(vec2(off * 2.5, 5. * log(1. + 6. * past / tall)), $seed(1), turn).x;
    float veil = exp(-past / tall * (1. + 1.4 * $haze * layer)) + .3 * $haze * exp(-pow(past / tall - 2.4 - layer, 2.) * 9.);
    float air = 1.1 * reach * veil + 1.3 * $glow * glare * sqrt(glare) + .16 * $glow / (1. + 7. * (off * off + far * far));
    // On paper there are no stars, and the ground has little to catch.
    float pale = luma($colors(0.));
    vec3 light = $tint(1.6 * air);
    float star = luma(stars(p, .2, $seed(2), turn, uTexel));
    light = mix(light, $colors(1.), clamp(.6 * star * exp(-9. * air), 0., 1.) * (1. - pale));

    // The ground is dark, but the clouds next to the edge catch some of that light.
    vec3 dark = $colors(0.);
    vec2 cloud = fbm2(vec2(off * 5., 34. * sqrt(deep + .0004)), 5, .55, $seed(3), turn, 30. * uTexel);
    float lit = reach * (.5 + .9 * cloud.x) * exp(-deep / (.02 + .05 * $glow)) + .55 * $glow * glare * glare;
    lit *= 1. - .6 * pale;
    vec3 ground = mix(mix(dark * .4, $colors(.16 * ramp(deep, 0., .5)), pale), $tint(1.1 * max(lit, 0.)), 1. - exp(-8. * max(lit, 0.)));
    light = mix(ground, light, edge(far, uTexel));

    float drawn = line(far, $width * uPx * (.15 + 1.4 * near), uTexel);
    return vec4(mix(light, $colors(1.), drawn * ramp(near, -.05, .75)), 1.);
  }`,
});
