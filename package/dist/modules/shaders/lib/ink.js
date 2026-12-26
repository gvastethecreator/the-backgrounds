/**
 * To redraw a color with marks of ink on a paper and keep its light: how much of the paper they have to cover and
 * of what color they are. A print is lighter or darker than its paper by nothing else.
 */
export const INK = {
    /** The least that has to be covered: with it the ink is as pure as it can be. An ink is `darker` than its paper or it is lighter. */
    inkCover: `float inkCover(vec3 light, vec3 paper, bool darker) {
    vec3 cover = darker ? (paper - light) / max(paper, 1e-3) : (light - paper) / max(1. - paper, 1e-3);
    return clamp(max(cover.r, max(cover.g, cover.b)), 0., 1.);
  }`,
    /** The ink that covering that much gives back the color. */
    inkColor: `vec3 inkColor(vec3 light, vec3 paper, float cover) {
    return clamp(paper + (light - paper) / max(cover, 1e-3), 0., 1.);
  }`,
};
