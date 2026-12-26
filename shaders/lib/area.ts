/**
 * The part of the picture where an effect works: whole up to an edge, and from there less and less.
 *
 * All of it is measured in short sides, so what covers the left half of a wide screen covers the
 * width of a phone, as the text of a page does.
 */
export const AREA = {
  /** 1 up to the edge and 0 at `softness` past it. Both ends are too smooth for the eye to find them. */
  areaFade: `float areaFade(float past, float softness) {
    float at = clamp(1. - past / softness, 0., 1.);
    return at * at * at * (at * (at * 6. - 15.) + 10.);
  }`,
};

/** How far past the edge a place is, in short sides. A side is a little rounder than asked, so that it is not a band. */
const PAST = {
  full: "-1.",
  left: "uv.x * uFrame.x - $size - $bulge(uv.y)",
  right: "(1. - uv.x) * uFrame.x - $size - $bulge(uv.y)",
  top: "(1. - uv.y) * uFrame.y - $size - $bulge(uv.x)",
  bottom: "uv.y * uFrame.y - $size - $bulge(uv.x)",
  // The line of a menu above, which fades in half the way, and the text to the left.
  page: "(-log(exp(8. * ($size - uv.x * uFrame.x)) + exp(16. * (.17 - (1. - uv.y) * uFrame.y))) / 8.)",
  // An oval with the shape of the screen.
  center: "(length((uv - $center) * sqrt(uFrame)) - .5 * $size)",
  edges: "(.5 * $size - length((uv - $center) * sqrt(uFrame)))",
};
export type Area = keyof typeof PAST;

/**
 * The GLSL of `float $here(vec2 uv)`, 0 to 1, for a piece with the controls `size` and `softness`,
 * and `center` if it offers the areas that have one.
 */
export const areaOf = (area: Area) =>
  `float $bulge(float along) { return .3 * $softness * sin(3.1415927 * along); }
  float $here(vec2 uv) { return areaFade(${PAST[area]}, $softness); }`;
