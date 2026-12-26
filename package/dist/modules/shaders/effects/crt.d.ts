/**
 * An old screen: each line is a beam, thin where it is dark and as wide as the line where it is light.
 *
 * A beam has the light of its line, and what it loses in width it gains in light: the picture does not get darker.
 * Lines and phosphor are measured over the pixel, and go away when they do not fit in it.
 */
declare const _default: import("../../engine/contract.js").Effect<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
