/**
 * One closed curve that changes its shape and leaves its former places behind. Its height is sin(2s), so each
 * height has four places on the curve, and all of them are known at once: no segments and no memory. What it
 * leaves behind is a sheet of light: it has the same light between each thread and the next one, so where the
 * threads come together it folds and shines.
 */
declare const _default: import("../../engine/contract.js").Background<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
