/**
 * Shapes that are born out of focus: how much of each one is left in a place after a Gaussian blur,
 * by formula, with no pass and no reads. The blur may change from one point to the next. Lengths in
 * short sides; `blur` is the usual sigma, and is never less than what a clean edge needs.
 */
export const SOFT = {
    /** A half plane. `inside` is the signed distance to its edge. */
    softEdge: `float softEdge(float inside, float blur) {
    float x = clamp(inside / max(blur, .4 * uTexel), -4., 4.);
    return .5 + .5 * tanh(x * (.8 + .036 * x * x));
  }`,
    /** What is nearer than `radius` to a line: exact for a long one, and flat on top of it. */
    softBand: `float softBand(float away, float radius, float blur) {
    return softEdge(radius - away, blur) + softEdge(radius + away, blur) - 1.;
  }`,
    /** A disc. When the blur is larger than it, it also pales. */
    softDisc: `float softDisc(vec2 p, float radius, float blur) {
    float k = radius / max(blur, .4 * uTexel);
    return softBand(length(p), radius, blur) * (1. - exp(-.5 * k * k)) / max(softBand(0., radius, blur), 1e-4);
  }`,
    /** A bar with round ends that goes from `-reach` to `reach`. */
    softBar: `float softBar(vec2 p, vec2 reach, float radius, float blur) {
    float along = clamp(dot(p, reach) / max(dot(reach, reach), 1e-8), -1., 1.);
    return softBand(length(p - along * reach), radius, blur);
  }`,
    /** An arch: half a disc around 0 on a wall that goes down `tall`. */
    softArch: `float softArch(vec2 p, float tall, float radius, float blur) {
    return softBand(length(vec2(p.x, max(p.y, 0.))), radius, blur) * softEdge(p.y + tall, blur);
  }`,
    /**
     * A point of light seen through an open lens: a disc of even light with a brighter rim. `q` is the
     * distance to its middle, 1 at the edge, and `blur` how much of the radius the edge takes.
     */
    bokeh: `float bokeh(float q, float blur, float rim) {
    float ring = (q - 1. + blur + .04) / (.05 + .5 * blur);
    return ramp(q, 1. + blur, 1. - blur) * (.62 + .3 * ramp(q, .1, 1.) + rim * exp(-ring * ring));
  }`,
};
