import { compile } from "../../engine/compile/compile.ts";
import type { Background, Effect as Definition } from "../../engine/contract.ts";
import type { Plan } from "../../engine/player/plan.ts";
import { type Effect, overrides, variantOf } from "./piece.ts";

export function makeEffect(name: string, definition: Definition) {
  return (options: Effect["options"] = {}): Effect => ({ name, options, definition: () => definition, compose });
}

function compose(base: Plan, seed: number, effects: readonly Effect[]): Plan {
  const counts = new Map<string, number>();
  const stack = effects.map(({ name, options, definition: get }) => {
    const definition = get();
    const { variant, mix, ...own } = options;
    const chosen = variantOf(definition, variant as string | undefined);
    const index = counts.get(name) ?? 0;
    counts.set(name, index + 1);
    return {
      id: name + index,
      definition,
      values: overrides(definition.controls, chosen.values, own),
      mix: mix as number | undefined,
    };
  });

  // Keep the completed passes. Reopen only the final one so the compiler can fuse moves
  // and color changes, choose library functions in order and present the result just once.
  const last = base.passes.pop()!;
  const source = base.shaders.pop()!;
  const start = "uniform float a_brightness;";
  const from = source.indexOf(start);
  const to = source.indexOf("vec4 present(");
  if (from < 0 || to <= from) throw new Error("The background has no final shader.");
  const definition: Background = {
    label: "", about: "", family: "", version: 1, controls: {}, variants: {},
    loop: base.loop, still: base.still, glsl: source.slice(from + start.length, to),
  };
  const drawing = compile({ background: { id: "background", seed, definition }, effects: stack });
  // A memory that does not sample the input may be prepared before the background.
  const first = drawing.passes.find(({ values }) => "a_brightness" in values)!;
  first.values = { ...first.values, ...last.values };
  first.reads = { ...first.reads, ...last.reads };
  for (const pass of drawing.passes) {
    const shader = drawing.shaders[pass.shader]!;
    if (!base.shaders.includes(shader)) base.shaders.push(shader);
    base.passes.push({ ...pass, shader: base.shaders.indexOf(shader) });
  }
  base.settle += drawing.settle;
  return base;
}
