/**
 * The basic settings of a photo. More light and more contrast bend the scale instead of cutting it, so
 * nothing burns out. Contrast and saturation are worked out in
 * OKLab, so they do not change the hue.
 */
declare const _default: import("../../engine/contract.js").Effect<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
