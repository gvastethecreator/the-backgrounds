import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";
import { dotsOf, readSigns } from "./build.ts";
import { SIGNS } from "./table.ts";

test("the bits come from the drawing", () => {
  expect(SIGNS).toEqual(readSigns(readFileSync(resolve(import.meta.dirname, "signs.txt"), "utf8")));
  // The signs in reverse make the other half of the tones.
  for (const set of ["classic", "blocks", "lines"] as const) expect(dotsOf(SIGNS[set].at(-1)!)).toBeLessThanOrEqual(48);
});
