import { expect, test } from "vitest";
import { compile } from "../engine/compile/compile.ts";
import type { Background, Control, Stop, Value } from "../engine/contract.ts";
import { loadSources, moduleOf, pieceOf, readModule } from "./generate.ts";
import { planOf } from "./src/piece.ts";

const { sources } = await loadSources();

/** Always the same numbers, from 0 to 1. */
let state = 7;
const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
const whole = (most: number) => Math.floor(random() * most);
const color = () => `#${whole(0x1000000).toString(16).padStart(6, "0")}`;

function anyValue(control: Control): Value {
  // Also a bit outside of its limits, where it is cut.
  if (control.kind === "number") return control.min + (random() * 1.2 - 0.1) * (control.max - control.min);
  if (control.kind === "choice") return Object.keys(control.options)[whole(Object.keys(control.options).length)]!;
  if (control.kind === "point") return [random() * 100, random() * 100];
  if (control.kind === "palette") return Array.from({ length: 2 + whole(7) }, (): Stop => [random(), color()]);
  return color();
}

const compiled = (definition: Background, values: Record<string, Value>, seed = 0, more = {}) => {
  const { loop, ...own } = more as { loop?: number; brightness?: number };
  return compile({
    background: { id: "background", definition, values, seed, ...own },
    effects: [],
    ...(loop && { loop }),
  });
};

test.each(sources)("$id gives the plan of the compiler without it", async ({ id, name, definition }) => {
  const piece = await readModule(moduleOf(pieceOf({ id, name, definition })));

  for (const [variant, { values, seed }] of Object.entries(definition.variants)) {
    expect(planOf(piece, { variant })).toStrictEqual(compiled(definition, values as Record<string, Value>, seed));
  }
  for (let i = 0; i < 20; i++) {
    const values = Object.fromEntries(
      Object.entries(definition.controls).map(([control, param]) => [control, anyValue(param)]),
    );
    const more = { brightness: random() * 200, loop: 4 + whole(40) };
    const seed = whole(100);
    expect(planOf(piece, { ...values, seed, ...more })).toStrictEqual(compiled(definition, values, seed, more));
  }
});

test("a look goes over its variant, and says what it does not understand", async () => {
  const source = sources.find(({ id }) => id === "plasma")!;
  const piece = pieceOf(source);
  const { ember } = source.definition.variants;
  expect(planOf(piece, { variant: "ember", reach: 40, core: undefined })).toStrictEqual(
    compiled(source.definition, { ...ember!.values, reach: 40 } as Record<string, Value>, ember!.seed),
  );
  expect(planOf(piece, { colors: [[0, "#fa0"], [1, "#000"]] })).toStrictEqual(
    planOf(piece, { colors: [[0, "#ffaa00"], [1, "#000000"]] }),
  );
  expect(() => planOf(piece, { variant: "embers" })).toThrow(/no variant "embers".*ember/);
  expect(() => planOf(piece, { reahc: 40 })).toThrow(/no control called "reahc"/);
  expect(() => planOf(piece, { colors: [[0, "red"], [1, "#000"]] })).toThrow(/"red" is not a color/);
});
