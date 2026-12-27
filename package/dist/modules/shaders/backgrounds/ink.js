import { choice, defineBackground, main, palette, percent, point } from "../../engine/contract.js";
/** The longest that ink can be seen, in seconds. */
const LIFE = 32;
const controls = {
    scene: main(choice("Scene", { box: "Light behind", side: "Light from the side", paper: "Wet paper" }, "box")),
    first: point("First drop", 89, 99),
    second: point("Second drop", 84, 100),
    size: main(percent("Size", 24, 60, 5)),
    strength: main(percent("Strength", 38, 100, 5)),
    fingers: percent("Fingers", 50),
    softness: percent("Softness", 12),
    pointer: percent("Pointer", 40),
    colors: palette("Water, then inks", [
        [0, "#bcc3c6"],
        [0.3, "#f4f3ef"],
        [0.7, "#23262b"],
        [1, "#1c2436"],
    ]),
};
/** What every pass knows. The water goes on past the picture, so that ink can come in from outside. */
const TANK = `
const float $wide = 1.35;
/** How long a turn lasts, in seconds. In a very long loop there are several. */
float $turn() { return uLoop / max(1., ceil(uLoop / 50. - .01)); }
/** Whether one drop comes from above and the other from below. Then they meet. */
bool $facing() { return ($first.y < .5) != ($second.y < .5); }
/** Part of its turn that each drop has lived. One comes half way through the other or, if they have to meet, sooner. */
float $age(int drop) { return fract(uPhase * uLoop / $turn() + ($facing() ? vec2(.18, .83) : vec2(0., .5))[drop]); }
/** It comes out little by little. */
float $grown(float age) { return .1 + .9 * smoothstep(0., .05, age); }
/** Where it is let go and how large it is, in sides of the tank. A phone has it closer to the middle, and larger. */
vec3 $drop(vec2 place) {
  place.x = mix(.5, place.x, min(.6 * uFrame.x, 1.));
  if ($facing()) place.y = mix(.5, place.y, min(1.25 / uFrame.y, 1.));
  return vec3(centered(place), $size * min(.7 + .3 * uFrame.y, 1.25)) / $wide;
}`;
const ELAPSED = `
// On the first frame the two opposing drops are already partway through their turn.
// Let the new ink open from zero, then rejoin the usual clock before it fades.
float $elapsed(sampler2D from, float age) {
  return age - texelFetch(from, ivec2(0), 0).x * (1. - smoothstep(.24, .48, age));
}`;
/**
 * The speed of the water in the layers 0 and 1, and in 2 and 3. In a tank it goes along the lines where `push` is even; in
 * paper it leaves the drop on every side, less and less, and faster along the threads.
 */
const flow = (scene, drop, place) => `${TANK}
${scene === "side" ? "" : ELAPSED}
// Slow the water on tall screens so the falling ink leaves room for type. Opposing drops still need to meet.
float $pace(float seconds) { return min(seconds, .034) * 28. / $turn()${scene === "box" ? " * ($facing() ? 1. : 1. / (uFrame.y * uFrame.y))" : ""}; }
mat2x4 $flow(vec2 uv) {
  ${scene === "paper" ? `vec2 p = centered(uv) - $drop(${place}).xy, hand = centered(uv) - centered(uPointer.xy) / $wide;
  // A finger on it pushes the water away.
  vec4 way = (.33 * exp(-3.6 * $elapsed($from, $age(${drop}))) * texture($paper, uv).x / (1. + 9. * dot(p, p)) * p + 6. * $pointer * uPointer.z * exp(-dot(hand, hand) * 200.) * hand).xyxy;
  return mat2x4(way, way);` : `// It drifts slowly towards the middle, or the ink would come down as straight as a plumb line.
  vec4 way = .03 * sign(.5 - $first.x) * sin(centered(uv).yxyx * vec2(5., 4.).xyxy + vec4(.6, 2., 1., 1.6)) * vec2(1., .35).xyxy;
  vec2 n = uFrame * 300., x = vec2(1. / n.x, 0.), y = vec2(0., 1. / n.y);
  vec4 a = texture($push, uv + y) - texture($push, uv - y), b = texture($push, uv - x) - texture($push, uv + x);
  return 150. * mat2x4(a.x, b.x, a.y, b.y, a.z, b.z, a.w, b.w) + mat2x4(way, way.zwxy);`}
}`;
const shrunk = (name, from, size) => ({
    name, size, reads: { from }, glsl: "vec4 $main(vec2 uv) { return shrink($from, uv); }",
});
/**
 * One drop in its water, cut in four sheets one behind the other: one in each channel. They do not keep the ink
 * but where each point of the water comes from, so that the drop is always the same ball, stretched, and its
 * folds are as fine as the screen.
 */
function tank(t, since, place) {
    const from = (i) => ({
        name: `${t}from${i}`,
        size: 640,
        memory: "frame",
        reads: { from: `${t}from${i}`, push: `${t}push`, paper: "paper" },
        glsl: ({ scene }) => `${flow(scene, since, place)}
    vec4 $seen(vec2 uv) {
      vec2 x = vec2(1. / uSize.x, 0.), y = vec2(0., 1. / uSize.y);
      vec4 c = texture($from, uv), e = texture($from, uv + x), w = texture($from, uv - x), n = texture($from, uv + y), s = texture($from, uv - y);
      vec4 g = (e - w) * (e - w) + (n - s) * (n - s);
      // Where waters from far apart meet they mix a little, or the edge would show the texels.
      return c + (.012 + .6 * smoothstep(1., 7., sqrt(g.xxzz + g.yyww) / (2. * uTexel))) * (.25 * (e + w + n + s) - c);
    }
    vec4 $main(vec2 uv) {
      float age = $age(${since});
      bool start = $fromAge < 1e-4, born = age * $turn() < .04 + $fromAge;
      ${scene === "side" ? "" : `// The first texel holds the part missed at startup. A full turn clears it.
      if (gl_FragCoord.x + gl_FragCoord.y < 1.5)
        return start ? vec4(age) : born ? vec4(0.) : texelFetch($from, ivec2(0), 0);`}
      if (start || born) {
        // With no past it starts now or, if it is late, it waits for its next turn.
        if (age > .3) return vec4(9.);
        // What will be the fingers.
        vec3 drop = $drop(${place});
        vec2 p = (centered(uv) - drop.xy) / drop.z + ${i * 31 + since * 57}.;
        return drop.z * mix(.1, 1.5, $fingers) * vec4(
          noise2(p * 1.3, $seed(1), 0.) + .6 * noise2(p * 3.1, $seed(2), 0.), noise2(p * 1.3 + 21., $seed(1), 0.) + .6 * noise2(p * 3.1 + 53., $seed(2), 0.));
      }
      vec4 way = .5 * $pace($fromAge) * $flow(uv)[${i}], unit = 1. / uFrame.xyxy;
      way = $pace($fromAge) * vec4($flow(uv - way.xy * unit.xy)[${i}].xy, $flow(uv - way.zw * unit.xy)[${i}].zw);
      ${scene === "paper" ? `// Each dye runs at its own speed, and the edge dries first: what comes after stays there.
      vec3 drop = $drop(${place});
      vec4 at = (texture($from, uv) + centered(uv).xyxy - drop.xyxy) / drop.z;
      way *= mix(vec4(1.), smoothstep(.02, .5, 1. - vec2(length(at.xy), length(at.zw)).xxyy), .92 * smoothstep(.15, .6, $elapsed($from, age)))
        * vec2(${i ? ".5, .3" : "1., .74"}).xxyy;` : ""}
      vec4 now = vec4($seen(uv - way.xy * unit.xy).xy, $seen(uv - way.zw * unit.xy).zw) - way;
      // The card cuts what does not fit in 16 bits, always towards 0, and the ink would go back. By lot it stays.
      vec4 last = exp2(floor(log2(abs(now) + 1e-9)) - 10.);
      return floor(now / last + fract(dot(gl_FragCoord.xy, vec2(.7548777, .5698403)) + 37.1 * uPhase * uLoop)) * last;
    }`,
    });
    return [
        {
            name: `${t}swirl`,
            size: 300,
            memory: "frame",
            reads: { swirl: `${t}swirl`, push: `${t}push`, from0: `${t}from0`, from1: `${t}from1` },
            glsl: ({ scene }) => scene === "paper" ? "vec4 $main(vec2 uv) { return vec4(0.); }" : `${flow(scene, since, place)}
      vec4 $ink(vec2 uv, float grown) {
        vec3 drop = $drop(${place});
        vec4 p = centered(uv).xyxy - drop.xyxy, a = (texture($from0, uv) + p) / drop.z, b = (texture($from1, uv) + p) / drop.z;
        a *= a; b *= b;
        vec4 far = sqrt(vec4(a.xz + a.yw, b.xz + b.yw) + vec4(.72, .09, .09, .72));
        return smoothstep(-1.1, -.8, -far / grown);
      }
      vec4 $main(vec2 uv) {
        float age = $age(${since}), pace = $pace($swirlAge);
        if (age * $turn() < .04 + $swirlAge) return vec4(0.);
        ${scene === "box" ? "age = $elapsed($from0, age);" : ""}
        mat2x4 way = pace * $flow(uv);
        vec4 a = way[0] / uFrame.xyxy, b = way[1] / uFrame.xyxy;
        vec4 w = vec4(texture($swirl, uv - a.xy).x, texture($swirl, uv - a.zw).y, texture($swirl, uv - b.xy).z, texture($swirl, uv - b.zw).w);
        vec2 x = vec2(1. / uSize.x, 0.), y = vec2(0., 1. / uSize.y);
        w = mix(w, .25 * (texture($swirl, uv + x) + texture($swirl, uv - x) + texture($swirl, uv + y) + texture($swirl, uv - y)), .3);
        // Ink weighs more than water, and one side of it pulls down more than the other. From below, it weighs less.
        w += pace * (${place}.y < .5 ? .75 : -.75) / $size * ($ink(uv + x, $grown(age)) - $ink(uv - x, $grown(age))) / (2. * uTexel);
        // A hand that moves leaves a whirl at each side. The first texel remembers where it was.
        vec4 last = texelFetch($swirl, ivec2(0), 0);
        if (gl_FragCoord.x + gl_FragCoord.y < 1.5) return vec4(uPointer, 0.);
        vec2 hand = (centered(uv) * $wide - centered(uPointer.xy)) * 11., go = (uPointer.xy - last.xy) * uFrame;
        w += 700. * $pointer * last.z * uPointer.z * (hand.y * go.x - hand.x * go.y) * exp(-dot(hand, hand));
        // Each sheet drags the next ones.
        w += min(pace * 4. * max(1. - 2. * $fingers, 0.), .25) * (.5 * (w.yxwz + w.yzyz) - w);
        return w * exp(-.25 * pace);
      }`,
        },
        shrunk(`${t}near`, `${t}swirl`, 150),
        shrunk(`${t}mid`, `${t}near`, 75),
        shrunk(`${t}far`, `${t}mid`, 38),
        shrunk(`${t}all`, `${t}far`, 19),
        {
            name: `${t}push`,
            size: 300,
            reads: { swirl: `${t}swirl`, near: `${t}near`, mid: `${t}mid`, far: `${t}far`, all: `${t}all` },
            // Each whirl moves the water near it and, less, the one far away. Next to the glass, that is on all sides but above, it stands still.
            glsl: `vec4 $main(vec2 uv) {
        return 1.37e-5 * smoothstep(0., .1, min(uv.y * uFrame.y, (.5 - abs(uv.x - .5)) * uFrame.x)) * (texture($swirl, uv) + 1.4 * (spread($near, uv) + 1.4 * (spread($mid, uv) + 1.4 * (spread($far, uv) + 1.4 * spread($all, uv)))));
      }`,
        },
        from(0),
        from(1),
    ];
}
const SOFT = `${TANK}
/** The four numbers of a texel and how they change along x and y, with no trace of the texels. */
mat3x4 $soft(sampler2D from, vec2 uv) {
  vec2 n = vec2(textureSize(from, 0)), q = uv * n, cell = floor(q), f = q - cell;
  mat3x2 w = mat3x2(.5 * (1. - f) * (1. - f), .75 - (f - .5) * (f - .5), .5 * f * f), d = mat3x2(f - 1., 1. - 2. * f, f) * min(n.x, n.y);
  mat3x4 sum = mat3x4(0.);
  for (int i = 0; i < 9; i++) {
    int x = i % 3, y = i / 3;
    sum += outerProduct(texelFetch(from, clamp(ivec2(cell) + ivec2(x, y) - 1, ivec2(0), ivec2(n) - 1), 0), vec3(w[x].x * w[y].y, d[x].x * w[y].y, w[x].x * d[y].y));
  }
  return sum;
}
/** How much a drop shows: it fades as it grows old. */
float $there(float age) {
  float life = min(${LIFE}. / $turn(), .8);
  return smoothstep(0., .01, age) - smoothstep(.6 * life, life, age);
}`;
/**
 * What is seen of one drop: the light that it sends, and how much ink there is in front of the pixel. It goes from the
 * front to the back between the four sheets and asks at each step how deep in the ball that water was. Between two steps the
 * ink is added up exactly, so no veil is missed however thin.
 */
const look = (scene) => `${SOFT}
${scene === "box" ? ELAPSED : ""}
vec2 $look(sampler2D from0, sampler2D from1, vec2 uv, vec2 place, float age) {
  ${scene === "box" ? "age = $elapsed(from0, age);" : ""}
  float there = $there(age), grown = $grown(age), thick = 0., light = 0., before = 0., blur = $softness * $softness;
  if (there <= 0.) return vec2(0.);
  vec3 drop = $drop(place);
  uv = (uv - .5) / $wide + .5;
  mat3x4 a = $soft(from0, uv), b = $soft(from1, uv);
  const float steps = 32.;
  for (float i = 0.; i <= steps; i++) {
    // A smooth curve through the four sheets.
    vec4 s = 3. * i / steps - vec4(0., 1., 2., 3.), w = vec4(-s.y * s.z * s.w / 3., s.x * s.z * s.w, -s.x * s.y * s.w, s.x * s.y * s.z / 3.) * .5;
    mat3x2 at;
    for (int j = 0; j < 3; j++) at[j] = (a[j].xy * w.x + a[j].zw * w.y + b[j].xy * w.z + b[j].zw * w.w) / drop.z;
    vec3 p = vec3(at[0] + (centered(uv) - drop.xy) / drop.z, mix(-1.05, 1.05, i / steps));
    float r = max(length(p), .01), deep = r - grown + .2 * $fingers * (sin(9. * p.z + 5. * p.x) + sin(7. * p.y - 6. * p.z)), step = deep - before;
    // How fast it gets deeper across the picture: a pixel, and what is out of focus, take that much of it.
    vec2 lean = p.xy / r * mat2(at[1] + vec2(1. / drop.z, 0.), at[2] + vec2(0., 1. / drop.z));
    float haze = length(lean) * (uTexel + .03 * blur + .005 * abs(p.z - .3)) / $wide, skin = .016 + .24 * blur, wide = min(sqrt(skin * skin + haze * haze), .6);
    if (i > 0.) {
      // The skin of the ball, and a little ink inside of it.
      float x = deep / wide, y = x * inversesqrt(1. + x * x), z = before / wide;
      z *= inversesqrt(1. + z * z);
      float skins = abs(step) < 1e-3 * wide ? pow(1. + x * x, -1.5) : wide * (y - z) / step;
      float some = $strength * there * (.045 * skins / wide + .002 * (1. - .5 * (y + z)));
      light += exp(-thick) * (1. - exp(-some)) * (.75 + .5 * dot(lean, vec2(-.8, .6)) / (length(lean) + 4.));
      thick += some;
    }
    before = deep;
  }
  return vec2((2.2 - $strength) * light, thick);
}`;
/**
 * Ink in wet paper. It is made of four dyes, one in each sheet, and those that run faster get farther. Where the water spreads
 * there is less of it, and where it stops, at the edge, more: how much the paper has been stretched says it.
 */
const STAIN = `${SOFT}
${ELAPSED}
vec3 $stain(vec3 back, vec3 sheet, vec3 core, vec3 rim, sampler2D from0, sampler2D from1, vec2 uv, vec2 place, float age, vec2 thread) {
  age = $elapsed(from0, age);
  vec3 drop = $drop(place);
  mat3x4 a = $soft(from0, uv), b = $soft(from1, uv);
  for (int i = 0; i < 4; i++) {
    mat3x2 at;
    for (int j = 0; j < 3; j++) { vec4 v = i < 2 ? a[j] : b[j]; at[j] = i % 2 < 1 ? v.xy : v.zw; }
    vec2 p = (at[0] + centered(uv) - drop.xy) / drop.z;
    float much = abs(determinant(mat2(at[1] + vec2(1., 0.), at[2] + vec2(0., 1.))));
    float deep = length(p) - $grown(age), wide = length(p / max(length(p), .01) * mat2(at[1] + vec2(1., 0.), at[2] + vec2(0., 1.))) / drop.z * uTexel / $wide + .04 + .5 * $softness * $softness + .6 * (1. - $grown(age));
    // In the wet core, ink fills the pale gaps between threads. Keep the dry rim sharp.
    float density = mix(min(much, 1.5), .16, .42 * smoothstep(0., .6, -deep));
    float some = 9. * $strength * $there(age) * density * smoothstep(-wide, wide, -deep - .15 * thread.y) * mix(1.6, .5, min(length(p), 1.)) * (.85 + .5 * thread.y);
    if (some > 0.) back *= pow(min(mix(core, rim, 1. - float(i) / 3.) / max(sheet, 1e-4), 1.), vec3(some * .5));
  }
  return back;
}
vec4 $background(vec2 uv) {
  vec2 x = vec2(uTexel, 0.) / uFrame, y = x.yx * uFrame.x / uFrame.y;
  uv = (uv - .5) / $wide + .5;
  vec4 thread = texture($paper, uv);
  // The light grazes the threads.
  float lean = texture($paper, uv - .5 * x + .5 * y).y - texture($paper, uv + .5 * x - .5 * y).y;
  vec3 sheet = $colors(.3), back = sheet * (1. + .035 * clamp(lean / uTexel * .02, -1., 1.) + .02 * thread.y);
  back = $stain(back, sheet, $colors(1.), $colors(.85), $b0, $b1, uv, $second, $age(1), thread.xy);
  back = $stain(back, sheet, $colors(.7), $colors(.85), $a0, $a1, uv, $first, $age(0), thread.xy);
  return vec4(back, 1.);
}`;
export default defineBackground({
    label: "Ink",
    about: "Drops of ink that open slowly in clear water, in fingers and folds as thin as a veil, or run into wet paper.",
    family: "Matter",
    version: 2,
    loop: 40,
    still: 14,
    controls,
    variants: {
        india: { label: "India Ink", tone: "light", seed: 9, values: {} },
        dyes: {
            label: "Two Dyes", tone: "light", seed: 2,
            values: {
                first: [46, 100], second: [70, 2], size: 24, strength: 24,
                colors: [[0, "#cfc8b4"], [0.3, "#f1ebdc"], [0.7, "#24468a"], [1, "#a82a34"]],
            },
        },
        white: {
            label: "White Ink", tone: "dark", seed: 7,
            values: {
                scene: "side", first: [78, 27], second: [86, 24], fingers: 32, size: 51, strength: 8, softness: 0,
                colors: [[0, "#010203"], [0.3, "#07141a"], [0.7, "#f4f6f4"], [1, "#dbe6ea"]],
            },
        },
        paper: {
            label: "Wet Paper", tone: "light", seed: 2,
            values: {
                scene: "paper", first: [88, 68], second: [60, 4], size: 18, strength: 15,
                colors: [[0, "#e6e1d6"], [0.3, "#f3efe6"], [0.7, "#16202c"], [0.85, "#5a86a8"], [1, "#2a2230"]],
            },
        },
        cream: {
            label: "Cream", tone: "dark", seed: 4,
            values: {
                scene: "side", first: [58, 0], second: [44, 0], size: 48, strength: 55, fingers: 60, softness: 36,
                colors: [[0, "#1c0d07"], [0.3, "#4a2412"], [0.7, "#f3dfc2"], [1, "#e8c9a0"]],
            },
        },
    },
    settle: () => 32,
    passes: [
        {
            // The threads of the paper: how fast the water runs in x, and how high it is in y.
            name: "paper",
            size: 1080,
            once: true,
            glsl: ({ scene }) => scene === "paper" ? `vec4 $main(vec2 uv) {
        vec2 p = centered(uv) * 1.35, q = p + .03 * noise2(p * 5., $seed(5), 0.);
        float threads = 0.;
        for (int i = 0; i < 6; i++) {
          float turn = 2.4 * float(i) + .4;
          vec2 r = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q;
          vec2 n = noise2(r * vec2(4., 90.) + 17. * float(i), $seed(6), 0.);
          threads = max(threads, ramp(abs(n.x), .09, 0.) * ramp(n.y, -.1, .3));
        }
        // Each size is turned, or the water would find straight ways along the grid.
        vec2 cloud = vec2(0.), at = p * 1.4;
        for (float part = .5; part > .13; part *= .85) {
          at = mat2(.8, .6, -.6, .8) * at * 1.8 + 3.7;
          cloud += part * noise2(at, $seed(7), 0.);
        }
        return vec4(max(.8 + .55 * cloud.x + .45 * threads, .1), .6 * threads + cloud.y, 0., 1.);
      }` : "vec4 $main(vec2 uv) { return vec4(0.); }",
        },
        ...tank("a", 0, "$first"),
        ...tank("b", 1, "$second"),
        {
            // How much ink there is, for its shadow.
            name: "shade",
            size: 150,
            reads: { a0: "afrom0", a1: "afrom1", b0: "bfrom0", b1: "bfrom1" },
            glsl: ({ scene }) => scene === "side" ? `${look(scene)}
      vec4 $main(vec2 uv) {
        // In all of the tank, for the ink out of sight to give shade too, and none at its end.
        vec2 end = (.5 - abs(uv - .5)) * uFrame;
        uv += ($wide - 1.) * (uv - .5);
        return vec4($look($a0, $a1, uv, $first, $age(0)).y + $look($b0, $b1, uv, $second, $age(1)).y) * smoothstep(0., .1, min(end.x, end.y));
      }` : "vec4 $main(vec2 uv) { return vec4(0.); }",
        },
    ],
    reads: { a0: "afrom0", a1: "afrom1", b0: "bfrom0", b1: "bfrom1", shade: "shade", paper: "paper" },
    // When a drop disappears, the exponent is zero. Only then must even black ink have a positive base.
    glsl: ({ scene }) => scene === "paper" ? STAIN : `${look(scene)}
  vec4 $background(vec2 uv) {
    vec2 away = centered(uv) - centered(vec2(.5 * ($first.x + $second.x), .4));
    float glow = .3 * exp(-dot(away, away) / ${scene === "side" ? ".36" : "1.7"});
    vec2 near = $look($a0, $a1, uv, $first, $age(0)), far = $look($b0, $b1, uv, $second, $age(1));
    vec3 ink = $colors(.7), other = $colors(1.);
    ${scene === "side" ? `// The light comes from the left and loses its color on the way, as in milk. Some of it goes on into the water.
    float dim = 0.;
    vec2 at = (uv - .5) / $wide + .5;
    for (float i = 0.; i < 6.; i++) dim += i * texture($shade, at + vec2(-.8, .6) * .015 * i * i / uFrame).x;
    dim *= .3 + .05 / $strength;
    vec3 water = $colors(glow + .22 * (1. - exp(-.4 * texture($shade, at).x)));
    vec3 seen = water * exp(-far.y) + far.x * other * (.5 * water + exp(-dim * (1.4 - other)));
    return vec4(seen * exp(-near.y) + near.x * ink * (.5 * water + exp(-dim * (1.4 - ink))), 1.);` : `// It takes light away or, if it is lighter than the water, covers it.
    vec3 water = max($colors(glow), 1e-4), seen = mix(water, other, step(water, other) * (1. - exp(-far.y))) * pow(clamp(other / water, 1e-4 * step(far.y, 0.), 1.), vec3(far.y));
    return vec4(mix(seen, ink, step(water, ink) * (1. - exp(-near.y))) * pow(clamp(ink / water, 1e-4 * step(near.y, 0.), 1.), vec3(near.y)), 1.);`}
  }`,
});
