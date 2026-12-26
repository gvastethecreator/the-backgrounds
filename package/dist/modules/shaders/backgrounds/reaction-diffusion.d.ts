/**
 * Two substances that spread at different speeds and eat each other: Gray and Scott's model, with the weights and
 * the values of Karl Sims's tutorial, https://www.karlsims.com/rd.html. The code is written from the equations.
 *
 * It starts grown. What it was then stays in zw: it pulls a little on whatever grows again there, and at the end of
 * each turn on everything, so that it is back where it was and the loop closes. In x goes what is missing of the
 * first substance: near 0 a 16-bit number is finer than near 1.
 */
declare const _default: import("../../engine/contract.js").Background<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
