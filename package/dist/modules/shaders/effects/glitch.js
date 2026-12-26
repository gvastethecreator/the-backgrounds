import { choice, defineEffect, main, number } from "../../engine/contract.js";
/**
 * What a hit does to the picture. From `spot`, the CSS pixel, and `power`, 0 to 1, each one says in `from` where
 * to take what is shown, in CSS pixels too, and in `hurt` whether that place is broken. `heal`, 0 to 1, is how much
 * of the damage has been mended: each piece goes back to its place at once, when its turn comes.
 */
const DAMAGE = {
    // Lines that lose their place: some jump to a side, and others bend until the next one catches them.
    signal: `
    vec2 band = $band(spot.y, quarter, pattern);
    vec4 dice = vec4(random2(uint(band.x)), random2(hash(uvec2(band.x, 5))));
    hurt = dice.x < (.12 + .7 * $amount) * power && dice.y >= heal;
    if (hurt) {
      float reach = (dice.z - .5) * abs(dice.z - .5) * 4. * (.04 + .6 * $amount) * power;
      from.x += round(reach * (dice.w < .45 ? pow(1. - band.y, 3.) : 1.) / uPx);
    }
    // Past one line the whole picture has slipped.
    vec2 tear = random2(hash(uvec2(pattern, 9)));
    if (heal == 0. && spot.y * uPx < tear.x * uFrame.y) from.y += round((tear.y - .5) * .5 * $amount * power / uPx);`,
    // Blocks that arrive wrong, in runs along a row as in a broken file: from elsewhere, over and over, or held.
    data: `
    float size = 8. * quarter, row = floor(spot.y / size);
    if (random1(hashCell(vec2(row, 3.), pattern)) < .5) row = floor(spot.y / (size *= .5)) + 512.;
    vec4 run = vec4(random2(hashCell(vec2(row, 1.), pattern)), random2(hashCell(vec2(row, 2.), pattern)));
    float start = floor((run.x * 1.1 - .2) * uFrame.x / uPx / size) * size, along = (spot.x - start) * uPx / uFrame.x;
    // Its end is ragged: some blocks are missing, and there are a few more past it.
    vec2 cell = floor(spot / size), dice = random2(hashCell(cell, hash(uvec2(pattern, 4))));
    float last = .15 + run.z * (.2 + .7 * $amount);
    bool broken = run.y < (.15 + .6 * $amount) * power && along > 0. && along < last * (.6 + .5 * dice.x);
    hurt = (broken && dice.y > .12 || dice.x < .06 * $amount * power) && random1(hashCell(cell, pattern)) >= heal;
    if (hurt) {
      vec2 far = round((vec2(run.w, dice.y) - .5) * vec2(1.2, .1) * (.3 + .7 * $amount) / uPx);
      if (run.y < .3 * power * (.15 + .6 * $amount)) from.x = start + far.x + .1 * (spot.x - start);
      else if (dice.x < .3) from.x = start + far.x + mod(spot.x, size);
      else from += vec2(far.x, round((run.z - .5) * .6 / uPx));
    }`,
};
/**
 * A picture that breaks for a moment. Every large change falls on a beat that is never faster than
 * three per second, whatever the controls and the speed say: nobody can turn this into a strobe.
 *
 * Each one is silence, hit and echo.
 */
export default defineEffect({
    label: "Glitch",
    about: "The picture breaks for a moment, as a bad signal or a damaged file, and mends itself.",
    version: 1,
    place: "optics",
    cost: "light",
    controls: {
        damage: main(choice("Damage", { signal: "Signal", data: "Data" }, "signal")),
        amount: main(number("Amount", { min: 0, max: 1, default: 0.4 })),
        bursts: number("Bursts", { min: 0, max: 60, default: 20, unit: "per minute", step: 1 }),
        idle: number("Idle damage", { min: 0, max: 1, default: 0.15 }),
        slice: number("Slice size", { min: 0.5, max: 20, default: 4, unit: "%", step: 0.1 }),
        split: number("Color split", { min: 0, max: 5, default: 1, unit: "%", step: 0.1 }),
    },
    variants: {
        signal: { label: "Signal Drop", values: {} },
        data: { label: "Data Tear", values: { damage: "data", amount: 0.55, slice: 5, split: 0.6 } },
        quiet: { label: "Quiet Drift", values: { amount: 0.12, bursts: 6, idle: 0.6, slice: 2.5, split: 0.5 } },
    },
    reads: { picture: "input" },
    // It uses `$mix` by itself: a half faded cut would show the picture twice.
    glsl: ({ damage }) => `
  /** A slice of irregular height, up to 16 quarters: in x its own random number and in y the place in it, from the bottom. */
  vec2 $band(float y, float quarter, uint seed) {
    float size = 16. * quarter;
    uint bits = 0u;
    for (int i = 0; i < 4; i++) {
      bits = hashCell(vec2(floor(y / size), i), seed);
      if (i == 3 || random1(bits) < .3) break;
      size *= .5;
    }
    return vec2(bits >> 8, y / size - floor(y / size));
  }
  vec4 $effect(vec4 color, vec2 uv) {
    // The cuts go by CSS pixels, so that they fall in the same place on any screen.
    vec2 place = uv * uFrame / uPx, spot = floor(place + .001) + .5, from = spot;
    float quarter = max(1., round(.25 * $slice / uPx));

    // The beat of the large changes. The limit is this 2.9.
    float beats = max(1., floor(2.9 * uLoop)), beat = min(floor(uPhase * beats), beats - 1.);
    float bursts = min(ceil($bursts * uLoop / 60. - .5), floor(beats / 3.));
    if ($bursts > 0.) bursts = max(bursts, 1.);
    float burst = floor((beat + .5) * bursts / beats), room = floor(beats / max(bursts, 1.));
    vec2 chance = random2(hashCell(vec2(burst, 0.), $seed(1)));
    // Two hits or three, and then what is left of the last one.
    float hits = room > 5. && chance.x < .5 ? 3. : 2., echo = min(room - hits, 9.);
    float age = beat - ceil(burst * beats / max(bursts, 1.) - .5) - floor(chance.y * .5 * max(room - hits - echo, 0.));
    bool hit = age >= 0. && age < hits;
    float power = age == 0. ? .6 : 1., heal = hit ? 0. : .2 + .8 * (age - hits) / max(echo, 1.);
    uint pattern = hashCell(vec2(burst, min(age, hits - 1.)), $seed(2));

    // Between hits a few thin slices are never quite in their place.
    vec2 thin = $band(spot.y, quarter, $seed(3));
    vec3 lazy = random3(hash(uvec2(thin.x, 7)));
    float loose = .4 * sqrt($idle);
    if (lazy.x < loose) {
      from.x += round((.004 + .05 * $idle) * sin(6.2831853 * (uPhase * ceil(min(floor(uLoop / 4.), 3.) * lazy.y) + lazy.z)) / uPx);
    }
    float split = $split * (lazy.x < loose ? .7 : 0.);
    if (bursts > 0. && age >= 0. && heal < 1.) {
      bool hurt = false;
      ${DAMAGE[damage]}
      split = $split * (hurt ? 1.6 * power : hit ? .6 * power : split / max($split, 1e-4));
    }

    // Only what moves is on the grid: the rest keeps the detail of the screen.
    from = (place + (from - spot) * $mix) * uPx / uFrame;
    vec2 aside = vec2(round(split * $mix / uPx) * uPx / uFrame.x, 0.);
    vec4 seen = texture($picture, mirror(from));
    seen.r = texture($picture, mirror(from + aside)).r;
    seen.b = texture($picture, mirror(from - aside)).b;
    return seen;
  }`,
});
