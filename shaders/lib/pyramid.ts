import type { Controls, Glsl, PassDefinition } from "../../engine/contract.ts";

/**
 * Filters to make a picture smaller and larger again without blocks.
 *
 * The 13-sample one is Jorge Jimenez's, "Next Generation Post Processing in Call of Duty:
 * Advanced Warfare", SIGGRAPH 2014.
 */
export const PYRAMID = {
  /** For a pass of half the size of `from`. */
  shrink: `vec4 shrink(sampler2D from, vec2 uv) {
    vec2 x = vec2(1. / float(textureSize(from, 0).x), 0.), y = vec2(0., 1. / float(textureSize(from, 0).y));
    return texture(from, uv) * .125
      + (texture(from, uv - 2. * x + 2. * y) + texture(from, uv + 2. * x + 2. * y)
        + texture(from, uv - 2. * x - 2. * y) + texture(from, uv + 2. * x - 2. * y)) * .03125
      + (texture(from, uv + 2. * y) + texture(from, uv - 2. * x)
        + texture(from, uv + 2. * x) + texture(from, uv - 2. * y)) * .0625
      + (texture(from, uv - x + y) + texture(from, uv + x + y)
        + texture(from, uv - x - y) + texture(from, uv + x - y)) * .125;
  }`,

  /** For a pass, or a picture, larger than `from`. */
  spread: `vec4 spread(sampler2D from, vec2 uv) {
    vec2 x = vec2(1. / float(textureSize(from, 0).x), 0.), y = vec2(0., 1. / float(textureSize(from, 0).y));
    return (texture(from, uv) * 4.
      + (texture(from, uv + y) + texture(from, uv - x) + texture(from, uv + x) + texture(from, uv - y)) * 2.
      + texture(from, uv - x + y) + texture(from, uv + x + y)
      + texture(from, uv - x - y) + texture(from, uv + x - y)) / 16.;
  }`,
};

/** Texels on the short side. They do not depend on the picture, and so neither does the look. */
const SIZES = [540, 270, 135, 68, 34, 17];

/** The passes that make a picture smaller, each one half of the one before: `down0`, `down1`… */
export function shrinking<C extends Controls>({ levels, first }: {
  /** From 2 to 6 sizes. */
  levels: number;
  /** The GLSL of the first pass, which reads `$picture`. */
  first: Glsl<C>;
}): PassDefinition<C>[] {
  return SIZES.slice(0, levels).map((size, i): PassDefinition<C> =>
    i
      ? {
          name: `down${i}`,
          size,
          reads: { from: `down${i - 1}` },
          glsl: "vec4 $main(vec2 uv) { return shrink($from, uv); }",
        }
      : { name: "down0", size, reads: { picture: "input" }, glsl: first },
  );
}

/**
 * The passes that blur a picture as wide as wanted for the price of a few reads: smaller and smaller,
 * and back up. The result is in the pass `up0`.
 */
export function pyramid({ levels, first, wide }: {
  /** From 2 to 6 sizes. */
  levels: number;
  /** The GLSL of the first pass, which reads `$picture`. */
  first: string;
  /** GLSL, 0 to 1: how much of the wider blur goes into each size on the way up. */
  wide: string;
}): PassDefinition[] {
  const last = levels - 1;
  const up = SIZES.slice(0, last).map((size, i): PassDefinition => ({
    name: `up${i}`,
    size,
    reads: { wide: i === last - 1 ? `down${last}` : `up${i + 1}`, fine: `down${i}` },
    glsl: `vec4 $main(vec2 uv) { return mix(texture($fine, uv), spread($wide, uv), ${wide}); }`,
  }));
  return [...shrinking({ levels, first }), ...up.reverse()];
}

/** What `SOFTENED` reads: the six sizes of `shrinking`. */
export const SIX = Object.fromEntries(SIZES.map((_, i) => [`size${i}`, `down${i}`]));

/**
 * `vec4 $softened(vec2 uv, float radius)`: the picture as blurred as each place wants, up to an
 * eighth of the short side. `radius` is the one of the disc that blurs as much, in short sides.
 */
export const SOFTENED = `
vec4 $sized(int i, vec2 uv) {
  return i < 1 ? spread($size0, uv) : i < 2 ? spread($size1, uv) : i < 3 ? spread($size2, uv)
    : i < 4 ? spread($size3, uv) : i < 5 ? spread($size4, uv) : spread($size5, uv);
}
vec4 $softened(vec2 uv, float radius) {
  // Each size blurs twice as much as the one before, and the first one .004.
  float at = clamp(log2(radius / .004), 0., 5.);
  int i = int(min(at, 4.));
  return mix($sized(i, uv), $sized(i + 1, uv), at - float(i));
}`;
