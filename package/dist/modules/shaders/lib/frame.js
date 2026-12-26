export const FRAME = {
    /** From `uv` to short sides of the picture, 0 in the middle: circles come out round. */
    centered: `vec2 centered(vec2 uv) { return (uv - .5) * uFrame; }`,
    /** Folds back what falls outside of the picture, as many times as needed. */
    mirror: `vec2 mirror(vec2 uv) { return 1. - abs(1. - mod(uv, 2.)); }`,
};
