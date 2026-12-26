/**
 * Masses of liquid that touch and join. Each one is a ball, exact when it is alone: the surface is where
 * the sum of exp((radius² - distance²) / join) is 1. As all are at the same depth, that says at once how
 * high it is and where it looks at, with no steps to walk and a clean edge.
 */
declare const _default: import("../../engine/contract.js").Background<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
