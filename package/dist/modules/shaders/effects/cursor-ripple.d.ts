/**
 * A small sheet of water that the pointer stirs. Its slope bends the picture and catches the light.
 *
 * Each step is the equation of a wave with the stiffness that makes the short ones go ahead of the long ones, as
 * on real water. In x the height, in y its speed, and in zw where the pointer was, or -9 if nobody was there.
 */
declare const _default: import("../../engine/contract.js").Effect<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
