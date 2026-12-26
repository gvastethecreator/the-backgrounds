/**
 * Mountains one behind another. They are drawn from the nearest to the farthest, and the first one that
 * fills the pixel ends the work, so many of them cost little more than one.
 *
 * The colors are places and not amounts of light: nearest ridge, farthest ridge, mist, sky and sun.
 */
declare const _default: import("../../engine/contract.js").Background<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
