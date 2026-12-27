/**
 * Clouds that are a body, and not a drawing: the look goes through them, and at each step asks how much sun gets there.
 *
 * What does not move is worked out once and kept in pictures: the bumps, the shape of the cloud and the light that crosses
 * it, in 128 x 64 x 128 places. Each frame only goes through them, on 540 lines, and the last step makes that larger.
 *
 * A read of a volume is what costs. Counted at 1920 x 1080 with a counter in this same shader, by pixel of the screen: from
 * 13 to 26 on average at the still frame, by variant. The 99th percentile ranges from 46 to 67 and the peak is 132.
 * The pass has 540 lines on any screen, so a small one has more reads for each pixel: from 93 to 163 on average at
 * 390 x 844 with one texel by CSS pixel, and a ninth of that on a phone with three.
 *
 * The ideas, without code of others: bumps from the distance to the nearest of many points, Steven Worley, "A Cellular Texture
 * Basis Function", SIGGRAPH 1996; long steps where the distance says that there is nothing, John C. Hart, "Sphere Tracing",
 * The Visual Computer 12, 1996; light that bounces as the same light crossing less cloud each time, Magnus Wrenninge et al.,
 * "Oz: The Great and Volumetric", SIGGRAPH 2013; the curve that makes the picture larger, Edwin Catmull and Raphael Rom, "A
 * Class of Local Interpolating Splines", 1974; and the soft union of two shapes, Inigo Quilez,
 * https://iquilezles.org/articles/smin/.
 */
declare const _default: import("../../engine/contract.js").Background<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
