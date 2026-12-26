/**
 * Six-sided plates that rise and sink in groups, with light that runs in the joints between them.
 *
 * The shadows are exact: from each place a ray goes towards the sun from plate to plate, and what a plate
 * hides depends on how high it is and on how much of it the ray crosses. The light of a joint belongs to
 * no plate: it only depends on the place, so both sides agree.
 */
declare const _default: import("../../engine/contract.js").Background<Readonly<Record<string, import("../../engine/contract.js").Control>>>;
export default _default;
