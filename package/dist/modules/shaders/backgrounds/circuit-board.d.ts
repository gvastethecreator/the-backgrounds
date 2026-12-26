/**
 * A circuit board from above: bundles of traces that leave a chip, turn, part and end in a via, and signals that
 * follow each one of them.
 *
 * A count tells the traces of a bundle, and in some vias a trace is only on one of two sides. The plan of the die is
 * cut in two again and again.
 */
declare const _default: import("../../engine/contract.js").Background<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
