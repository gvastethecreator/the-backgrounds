import { defineEffect, main, number } from "../../engine/contract.js";
/** Steps of the water per second, and those done before the first picture: what the longest wave lasts. */
const RATE = 120;
const WARMUP = 960;
/** The water goes on past the picture, for the waves to die out of sight and not to come back. */
const GROW = "1.3";
/** The radius of what stirs it. From one ring to the next there are some three of them. */
const RADIUS = ".4 * $size";
/**
 * A small sheet of water that the pointer stirs. Its slope bends the picture and catches the light.
 *
 * Each step is the equation of a wave with the stiffness that makes the short ones go ahead of the long ones, as
 * on real water. In x the height, in y its speed, and in zw where the pointer was, or -9 if nobody was there.
 */
export default defineEffect({
    label: "Cursor Ripple",
    about: "Rings and waves of water follow the mouse or the finger, and drops fall by themselves.",
    version: 1,
    place: "warp",
    cost: "medium",
    controls: {
        strength: main(number("Strength", { min: 0, max: 1, default: 0.5 })),
        size: main(number("Size", { min: 3, max: 25, default: 8, unit: "%", step: 0.5 })),
        life: number("Life", { min: 0.3, max: 3, default: 1.5, unit: "s", step: 0.1 }),
        thickness: number("Thickness", { min: 0, max: 1, default: 0 }),
        shine: number("Shine", { min: 0, max: 1, default: 0.3 }),
        drops: number("Drops", { min: 0, max: 120, default: 3, unit: "per minute", step: 1 }),
    },
    variants: {
        pond: { label: "Pond", values: {} },
        gel: { label: "Gel", values: { strength: 0.8, size: 18, life: 0.9, thickness: 0.8, shine: 0.5 } },
        drops: { label: "Drops", values: { strength: 0.6, size: 6, life: 2.4, shine: 0.45, drops: 50 } },
    },
    passes: [
        {
            name: "water",
            size: 208,
            memory: { rate: RATE, warmup: WARMUP },
            reads: { water: "water" },
            glsl: `vec2 $at(vec2 cell) {
        return texelFetch($water, clamp(ivec2(cell), ivec2(0), textureSize($water, 0) - 1), 0).xy;
      }
      float $rise(float x) { return tanh(1.2 * x); }
      vec4 $main(vec2 uv) {
        vec2 o = floor(uv * uSize), x = vec2(1., 0.), y = vec2(0., 1.);
        vec4 last = uStep < .5 ? vec4(0., 0., -9., -9.) : texelFetch($water, ivec2(o), 0);
        vec2 now = last.xy, near = vec2(0.);
        float far = 0.;
        if (uStep > .5) {
          near = $at(o + x) + $at(o - x) + $at(o + y) + $at(o - y);
          far = 2. * ($at(o + x + y) + $at(o + x - y) + $at(o - x + y) + $at(o - x - y)).x
            + ($at(o + 2. * x) + $at(o - 2. * x) + $at(o + 2. * y) + $at(o - 2. * y)).x;
        }
        float bend = near.x - 4. * now.x, stiff = 20. * now.x - 8. * near.x + far, thin = 1. - $thickness;
        float radius = ${RADIUS}, speed = now.y + mix(.1, .16, thin) * bend - .035 * thin * stiff + .16 * $thickness * (near.y - 4. * now.y);

        vec2 place = (uv - .5) * ${GROW} + .5, p = centered(place);

        // Drops, one in each part of the loop. The clock is the count of steps: many can be done in one frame.
        float turn = max(1., round(${RATE}. * uLoop)), drops = $drops > 0. ? max(1., round($drops * uLoop / 60.)) : 0.;
        float at = mod(uStep + turn - mod(${WARMUP}., turn), turn) / turn * drops, drop = floor(at), room = uLoop / max(drops, 1.);
        vec3 dice = random3(hashCell(vec2(drop, 0.), $seed(1)));
        // Where it falls the water goes on rising and sinking for a while, and each time a ring leaves.
        float since = ((at - drop) * room - (drop < .5 ? .1 : dice.z * max(room - 1., 0.))) * .1 / radius;
        if (drops > 0. && since >= 0. && since < 4.) {
          // The first one, always in the same place, shows what this does.
          vec2 fall = drop < .5 ? vec2(.66, .56) : .06 + .88 * fract(dice.xy * .3 + drop * vec2(.7548777, .5698403));
          vec2 q = (p - centered(fall)) / radius;
          float push = sin(6.2831853 * since) * exp(-since * (.9 + 2. * $thickness)) * (1. - .25 * since);
          speed -= .02 / radius * push * (1. - dot(q, q)) * exp(-dot(q, q)) * (drop < .5 ? .6 : .6 + .6 * dice.y);
        }

        // The pointer pushes along its way, the same in one step or in many. When it comes, it is a drop.
        vec2 seen = last.zw;
        if (uPointer.z < .01) seen = vec2(-9.);
        else if (seen.x < -5.) {
          seen = uPointer.xy;
          vec2 q = (p - centered(seen)) / radius;
          speed -= .9 * (1. - dot(q, q)) * exp(-dot(q, q));
        } else if (length(centered(uPointer.xy) - centered(seen)) > .002) {
          vec2 from = centered(seen), way = centered(uPointer.xy) - from;
          float along = length(way);
          way /= along;
          vec2 q = vec2(dot(p - from, way), dot(p - from, vec2(-way.y, way.x))) / radius;
          speed -= .7 * (1. - 2. * q.y * q.y) * exp(-q.y * q.y) * ($rise(q.x) - $rise(q.x - along / radius));
          seen = uPointer.xy;
        }

        vec2 outside = max(abs(place - .5) - .5, 0.) * uFrame;
        float loss = exp(-(2. / $life + 1600. * dot(outside, outside)) / ${RATE}.);
        speed *= loss;
        return vec4((now.x + speed) * loss, speed, seen);
      }`,
        },
        {
            // The slope in xy and in z how round it is, both for waves of size 1.
            name: "slope",
            size: 208,
            reads: { water: "water" },
            glsl: `float $at(vec2 cell) {
        return texelFetch($water, clamp(ivec2(cell), ivec2(0), textureSize($water, 0) - 1), 0).x;
      }
      vec4 $main(vec2 uv) {
        vec2 o = floor(uv * uSize), x = vec2(1., 0.), y = vec2(0., 1.);
        float e = $at(o + x), w = $at(o - x), n = $at(o + y), s = $at(o - y), size = ${RADIUS} / (${GROW} * uTexel);
        return vec4(vec2(e - w, n - s) * .5 * size, (e + w + n + s - 4. * $at(o)) * size * size, 1.);
      }`,
        },
    ],
    reads: { slope: "slope" },
    move: `vec2 $move(vec2 uv) {
    vec2 slope = spread($slope, (uv - .5) / ${GROW} + .5).xy;
    // However hard it is stirred, the picture does not fold over itself, and nothing comes in from outside.
    slope /= 1. + 2. * length(slope);
    vec2 inside = min(uv, 1. - uv) * uFrame;
    slope *= vec2(ramp(inside.x, 0., .06), ramp(inside.y, 0., .06));
    return uv - .8 * $strength * $size * slope / uFrame;
  }`,
    glsl: `vec4 $effect(vec4 color, vec2 uv) {
    vec3 water = spread($slope, (uv - .5) / ${GROW} + .5).xyz;
    water /= 1. + 1.2 * length(water.xy);
    // A crest gathers the light and a hollow spreads it. What looks to the lamp, above on the left, shines.
    float gather = clamp(-.9 * water.z, -.8, 1.6), facing = clamp(1.2 * dot(water.xy, vec2(.51, -.86)), 0., 1.);
    float glint = facing * facing;
    vec3 light = color.rgb * (1. + $shine * gather);
    return vec4(light + $shine * glint * (.08 * color.a + .75 * color.rgb), color.a);
  }`,
});
