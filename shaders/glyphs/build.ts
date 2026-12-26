/**
 * From the drawing of the signs to their bits. `node shaders/glyphs/build.ts`
 *
 * It counts the ink of each sign, puts the tones in order and warns if two of them have nearly the same.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [WIDTH, HEIGHT] = [8, 12];
/** The sets that are in order by their turn and not by their ink. */
const TURNING = ["strokes", "halves"];

/** By set, each sign as 12 bytes in hex, the lowest row first and in it the first dot in the lowest bit. */
export function readSigns(text: string): Record<string, string[]> {
  const sets: Record<string, string[]> = {};
  for (const part of text.split(/^\[/m).slice(1)) {
    const name = part.slice(0, part.indexOf("]"));
    const signs = part.slice(name.length + 1).trim().split(/\n\s*\n/).map((drawing) => {
      const rows = drawing.trim().split(/\s+/);
      if (rows.length !== HEIGHT || rows.some((row) => !/^[#.]{8}$/.test(row))) {
        throw new Error(`A sign of "${name}" is not ${WIDTH} x ${HEIGHT}:\n${drawing}`);
      }
      return rows
        .toReversed()
        .map((row) => [...row].reduce((sum, dot, i) => sum + (dot === "#" ? 1 << i : 0), 0).toString(16).padStart(2, "0"))
        .join("");
    });
    sets[name] = TURNING.includes(name) ? signs : signs.toSorted((a, b) => dotsOf(a) - dotsOf(b));
  }
  return sets;
}

export const dotsOf = (sign: string) =>
  [...sign].reduce((sum, digit) => sum + parseInt(digit, 16).toString(2).replaceAll("0", "").length, 0);

if (import.meta.url === pathToFileURL(process.argv[1]!).href) {
  const here = import.meta.dirname;
  const sets = readSigns(readFileSync(resolve(here, "signs.txt"), "utf8"));
  for (const [name, signs] of Object.entries(sets)) {
    const dots = signs.map(dotsOf);
    console.log(`${name}: ${dots.join(" ")}`);
    if (TURNING.includes(name)) continue;
    if (dots.at(-1)! > (WIDTH * HEIGHT) / 2) console.warn("  One has more than half of the ink.");
    dots.forEach((ink, i) => i && ink - dots[i - 1]! < 2 && console.warn(`  ${dots[i - 1]} and ${ink} are nearly the same.`));
  }
  writeFileSync(
    resolve(here, "table.ts"),
    `// Written by build.ts from signs.txt. Do not edit it.\nexport const SIGNS = ${JSON.stringify(sets, null, 2)};\n`,
  );
}
