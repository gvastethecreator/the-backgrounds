/**
 * The dark of the picture takes the first color of the palette, and its light the last one.
 *
 * Where two neighbors in the palette are equally light the picture loses its drawing. `Keep light`
 * brings it back: it leaves the hue of the palette and takes the light of the picture.
 */
declare const _default: import("../../engine/contract.js").Effect<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
