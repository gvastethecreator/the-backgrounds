/**
 * Curtains of light that hang in the night, seen from the ground. The lower edge of each one is a line that
 * goes away, turns and comes back, and from all of it rays go up to one point far overhead.
 *
 * A pixel asks which places of that line are under its ray, and how much curtain it takes in there. Where
 * the curtain turns, it is a lot, and that is why the folds shine: nothing is drawn on top. How much is
 * exact, by the parabola between three places of the line, as in `foldedSheet`.
 */
declare const _default: import("../../engine/contract.js").Background<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
