import type { Controls, Glsl, PassDefinition } from "../../engine/contract.js";
/**
 * Filters to make a picture smaller and larger again without blocks.
 *
 * The 13-sample one is Jorge Jimenez's, "Next Generation Post Processing in Call of Duty:
 * Advanced Warfare", SIGGRAPH 2014.
 */
export declare const PYRAMID: {
    /** For a pass of half the size of `from`. */
    shrink: string;
    /** For a pass, or a picture, larger than `from`. */
    spread: string;
};
/** The passes that make a picture smaller, each one half of the one before: `down0`, `down1`… */
export declare function shrinking<C extends Controls>({ levels, first }: {
    /** From 2 to 6 sizes. */
    levels: number;
    /** The GLSL of the first pass, which reads `$picture`. */
    first: Glsl<C>;
}): PassDefinition<C>[];
/**
 * The passes that blur a picture as wide as wanted for the price of a few reads: smaller and smaller,
 * and back up. The result is in the pass `up0`.
 */
export declare function pyramid({ levels, first, wide }: {
    /** From 2 to 6 sizes. */
    levels: number;
    /** The GLSL of the first pass, which reads `$picture`. */
    first: string;
    /** GLSL, 0 to 1: how much of the wider blur goes into each size on the way up. */
    wide: string;
}): PassDefinition[];
/** What `SOFTENED` reads: the six sizes of `shrinking`. */
export declare const SIX: {
    [k: string]: string;
};
/**
 * `vec4 $softened(vec2 uv, float radius)`: the picture as blurred as each place wants, up to an
 * eighth of the short side. `radius` is the one of the disc that blurs as much, in short sides.
 */
export declare const SOFTENED = "\nvec4 $sized(int i, vec2 uv) {\n  return i < 1 ? spread($size0, uv) : i < 2 ? spread($size1, uv) : i < 3 ? spread($size2, uv)\n    : i < 4 ? spread($size3, uv) : i < 5 ? spread($size4, uv) : spread($size5, uv);\n}\nvec4 $softened(vec2 uv, float radius) {\n  // Each size blurs twice as much as the one before, and the first one .004.\n  float at = clamp(log2(radius / .004), 0., 5.);\n  int i = int(min(at, 4.));\n  return mix($sized(i, uv), $sized(i + 1, uv), at - float(i));\n}";
