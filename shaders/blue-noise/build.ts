/**
 * The table of thresholds of blue noise. `node shaders/blue-noise/build.ts`
 *
 * With any amount of dots on, they keep their distance: neither clumps nor rows. Method: Robert Ulichney, "The
 * void-and-cluster method for dither array generation", 1993. Written from its description.
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const SIDE = 32;
const COUNT = SIDE * SIDE;
/** How far a dot is felt, in dots. */
const REACH = 1.9;

/** How much a dot is felt at each distance. The table repeats, so it goes around. */
const felt = Array.from({ length: COUNT }, (_, i) => {
  const [x, y] = [i % SIDE, Math.floor(i / SIDE)].map((d) => Math.min(d, SIDE - d)) as [number, number];
  return Math.exp(-(x * x + y * y) / (2 * REACH * REACH));
});

const on = new Uint8Array(COUNT);
const crowd = new Float64Array(COUNT);
const set = (dot: number, value: 0 | 1) => {
  on[dot] = value;
  for (let i = 0; i < COUNT; i++) {
    const x = (i - dot + COUNT) % SIDE;
    const y = (Math.floor(i / SIDE) - Math.floor(dot / SIDE) + SIDE) % SIDE;
    crowd[i]! += (value ? 1 : -1) * felt[y * SIDE + x]!;
  }
};
/** The dot that is on and has the most around, or the one that is off and has the least. */
const find = (value: 0 | 1) => {
  let best = -1;
  for (let i = 0; i < COUNT; i++) {
    if (on[i] === value && (best < 0 || (value ? crowd[i]! > crowd[best]! : crowd[i]! < crowd[best]!))) best = i;
  }
  return best;
};

let random = 20261224;
const first = COUNT / 8;
for (let placed = 0; placed < first; ) {
  random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
  const dot = random >>> 22;
  if (on[dot]) continue;
  set(dot, 1);
  placed++;
}
// Takes dots from the clumps to the holes, until they would only go back.
for (;;) {
  const from = find(1);
  set(from, 0);
  const to = find(0);
  set(to, 1);
  if (from === to) break;
}

const rank = new Uint16Array(COUNT);
const start = on.slice();
for (let i = first - 1; i >= 0; i--) {
  const dot = find(1);
  rank[dot] = i;
  set(dot, 0);
}
start.forEach((value, dot) => value && set(dot, 1));
for (let i = first; i < COUNT; i++) {
  const dot = find(0);
  rank[dot] = i;
  set(dot, 1);
}

// 64 levels are enough for the eye: 6 bits each, and five of them in a number.
const packed = Array.from({ length: Math.ceil(COUNT / 5) }, (_, i) =>
  [0, 1, 2, 3, 4].reduce((sum, j) => sum + ((rank[i * 5 + j] ?? 0) >> 4) * 64 ** j, 0),
);
writeFileSync(
  resolve(import.meta.dirname, "table.ts"),
  `// Written by build.ts. Do not edit it.\nexport const BLUE_NOISE =\n  "${packed.map((n) => n.toString(36)).join(" ")}";\n`,
);
