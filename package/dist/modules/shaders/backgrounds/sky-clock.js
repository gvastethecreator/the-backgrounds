import { choice, color, defineBackground, main, number, percent } from "../../engine/contract.js";
/** The hour to show, from 0 to 24. */
const HOURS = {
    fixed: "$time",
    clock: "mix($time, uValue.x, uValue.y)",
    scroll: "$time + 7. * uScroll",
};
export default defineBackground({
    label: "Sky Clock",
    about: "A clear sky for each hour, from dawn to a night with stars. It can follow the real time or the scroll.",
    family: "Sky and Water",
    version: 1,
    loop: 40,
    still: 8,
    controls: {
        time: main(number("Time", { unit: "h", min: 0, max: 24, default: 18.9, step: 0.1 })),
        follow: main(choice("Follow", { fixed: "Nothing", clock: "Clock", scroll: "Scroll" }, "fixed")),
        haze: percent("Haze", 35),
        sun: number("Sun size", { unit: "% of the short side", min: 0, max: 20, default: 6 }),
        stars: percent("Stars", 50),
        horizon: percent("Horizon", 20, 60),
        facing: number("Turn from the sun", { unit: "°", min: 0, max: 180, default: 0, step: 1 }),
        air: color("Air", "#74abff"),
    },
    variants: {
        "always-dusk": { label: "Always Dusk", tone: "dark", values: {} },
        "morning-air": { label: "Morning Air", tone: "light", values: { time: 6.7, haze: 24, facing: 180, horizon: 14 } },
        "blue-sunset": { label: "Blue Sunset", tone: "dark", values: { time: 18.9, haze: 40, horizon: 42, air: "#ff9a5c" } },
        "local-time": { label: "Local Time", tone: "light", values: { time: 6.3, follow: "clock" } },
        "scroll-to-night": { label: "Scroll to Night", tone: "light", values: { time: 17.95, sun: 20, haze: 60, horizon: 9, follow: "scroll" } },
    },
    clock: ({ follow }) => follow === "clock",
    glsl: ({ follow }) => `
  vec4 $background(vec2 uv) {
    float turn = 6.2831853 * uPhase, day = 6.2831853 * (${HOURS[follow]} - 6.) / 24.;
    float height = .7 * sin(day), scale = .6 / uFrame.y;
    // The sun rises on the left and sets on the right, also on a phone.
    vec2 at = vec2(uv.x - .5, uv.y - $horizon) * uFrame * scale;
    vec2 sun = vec2(-.26 * cos(day) * uFrame.x * scale, asin(height));
    // Under the horizon there is only more air, with the same light fading away.
    float under = min(exp(24. * at.y), 1.);
    // Dust lies in layers, and they shift slowly.
    float layer = noise2(vec2(at.x * 3., at.y * 14.) + 5., $seed(1), turn).x * exp(-3. * max(at.y, 0.)) * under;
    float haze = clamp($haze + (.12 + 1.1 * $haze * (1. - $haze)) * layer, 0., 1.);
    float rise = at.y > 0. ? at.y : .25 - .25 * under;
    rise = sqrt(rise * rise + .0002) * (1. + .26 * under * noise2(at * vec2(2., 4.), $seed(4), turn).x);
    float aside = at.x - sun.x + $facing;
    vec3 look = vec3(sin(aside) * cos(rise), sin(rise), cos(aside) * cos(rise));
    vec3 light = sky(look, vec3(0., height, sqrt(1. - height * height)), $air, haze);
    light *= mix(.6, 1., ramp(at.y, -.12, .0));

    float night = ramp(height, -.12, -.32);
    if (night * $stars > 0.) {
      // The whole sky turns around a point, once a day.
      vec2 p = centered(uv) - vec2(.1, .12);
      p = mat2(cos(day), sin(day), -sin(day), cos(day)) * p;
      float along = dot(p, vec2(.8, .6)), across = dot(p, vec2(-.6, .8)) + .1;
      vec2 cloud = fbm2(vec2(along * 1.6, across * 3.), 6, .55, $seed(2), 0., 3. * uTexel);
      float band = exp(-9. * across * across) * clamp(.6 + 2.4 * cloud.x, 0., 1.6);
      float clear = night * ramp(at.y, -.01, .2);
      light += clear * $stars * (vec3(.026, .036, .075) * band * band + 2. * stars(p, $stars * (.6 + .8 * band), $seed(3), turn, uTexel));
    }

    if ($sun > 0. && $facing < 1.57) {
      vec2 off = (at - vec2(sun.x - $facing, sun.y)) / scale;
      float size = .5 * $sun, far = length(off * vec2(1., 1. + .25 * ramp(height, .1, 0.)));
      light *= .93;
      vec3 own = max(light, min(2.4 * pow(sunlight(max(at.y, -.01), $air, .4 * haze), vec3(.3)), 1.));
      float over = ramp(at.y, -.004, .004);
      light = mix(light, own, edge(size - far, max(uTexel, .04 * size)) * over);
      light += over * own * .12 * exp(-max(far - size, 0.) / (1.8 * size));
    }
    return vec4(light, 1.);
  }`,
});
