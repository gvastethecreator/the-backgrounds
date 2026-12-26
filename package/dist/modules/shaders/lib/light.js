/**
 * Light on flat pieces: tiles, slats, facets. A piece looks at the viewer along z, and its normal says
 * how it leans. `sun` is the way to the light, of length 1.
 */
export const LIGHT = {
    /**
     * The normal of a piece that leans by `tilt`. Within `round` of its edge it turns towards `way`, the way
     * out, as a quarter of a circle does. `inside` is the distance to that edge.
     */
    pieceNormal: `vec3 pieceNormal(vec2 tilt, vec2 way, float inside, float round) {
    float turned = clamp(1. - inside / max(round, 1e-5), 0., 1.);
    return normalize(vec3(tilt + way * turned / sqrt(1.02 - turned * turned), 1.));
  }`,
    /** What a piece sends to the eye: in x the light on its face, 0 to 1, and in y the mirror of the sun, sharper with more gloss. */
    pieceLight: `vec2 pieceLight(vec3 normal, vec3 sun, float gloss) {
    float glint = max(dot(normal, normalize(sun + vec3(0., 0., 1.))), 0.);
    return vec2(max(dot(normal, sun), 0.), pow(glint, gloss));
  }`,
};
