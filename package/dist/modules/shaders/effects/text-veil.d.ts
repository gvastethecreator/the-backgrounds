/**
 * Makes room for a text with the light of the picture itself.
 *
 * `Darken` is a promise. Up to the edge of the area, white text has at least a contrast of
 * 21 ^ Darken, and black text, below 0, of 21 ^ -Darken: 4.5 to 1 is 0.5. So, for a text of
 * luminance `ink` that needs a contrast of `needs`:
 *
 *   light text    log(needs * 1.05 / (ink + .05)) / log(21)
 *   dark text    -log(needs * (ink + .05) / .05) / log(21)
 *
 * What already is as dark, or as light, hardly changes.
 */
declare const _default: import("../../engine/contract.js").Effect<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
