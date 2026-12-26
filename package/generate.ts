/** What the package has of each piece, written from its file in `shaders/`. */
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { compile } from "../engine/compile/compile.ts";
import type { Background, Control, Effect, Stop, Value } from "../engine/contract.ts";
import { creditsOf } from "../engine/export/credits.ts";
import { type CompiledPass, type Drawing, LOOK, type Piece, planOf } from "./src/piece.ts";

const SHADERS = resolve(import.meta.dirname, "../shaders");

/** Names that a component or the element has already. `style` too, but that one has a way: see `propOf`. */
const TAKEN: readonly string[] = [
  ...LOOK, "effects",
  "piece", "className", "fallback", "paused", "pauseButton", "maxFps", "maxPixels", "adapt", "children", "ref", "key",
  "id", "class", "title", "hidden", "lang", "dir", "slot", "part", "role",
];

/** The name of a control in React and in the element. */
export const propOf = (control: string) => (control === "style" ? "pieceStyle" : control);

export interface Source<T = Background> {
  id: string;
  /** `night-lights` is `NightLights`. */
  name: string;
  definition: T;
}

/** Every piece that can go in the package, and those that cannot because they take a file of the person. */
export async function loadSources<T extends Background | Effect = Background>(folder = "backgrounds") {
  const directory = resolve(SHADERS, folder);
  const all = await Promise.all(
    readdirSync(directory)
      .filter((file) => file.endsWith(".ts"))
      .map(async (file): Promise<Source<T>> => {
        const id = file.slice(0, -3);
        const { default: definition } = await import(pathToFileURL(`${directory}/${file}`).href);
        return { id, name: id.replace(/(?:^|-)(\w)/g, (_, letter: string) => letter.toUpperCase()), definition };
      }),
  );
  const withFile = ({ definition }: Source<T>) =>
    Object.values(definition.controls).some(({ kind }) => kind === "media");
  return {
    sources: all.filter((source) => !withFile(source)),
    left: all.filter(withFile).map(({ id }) => id),
  };
}

const named = (definition: Background, kind: Control["kind"]) =>
  Object.keys(definition.controls).filter((name) => definition.controls[name]!.kind === kind);

/** Compiles every combination of the options of a background. */
export function pieceOf({ id, definition }: Source): Piece {
  const { label, about, controls, variants, loop, still, clock, settle, passes = [] } = definition;
  for (const name in controls) {
    if (TAKEN.includes(name)) throw new Error(`${id}: a control cannot be called "${name}" in the package.`);
  }
  const choices = named(definition, "choice");
  const palettes = named(definition, "palette");
  // So many stops that the number can be nothing else, and it is where the length of the palette goes.
  const lengths = palettes.map((_, i) => 1001 + i);
  const long = Object.fromEntries(
    palettes.map((name, i) => [name, Array.from({ length: lengths[i]! }, (): Stop => [0, "#000000"])]),
  );

  const shaders: string[] = [];
  const looks: Record<string, CompiledPass[]> = {};
  const plan = (values: Record<string, Value>) =>
    compile({ background: { id: "background", definition, values }, effects: [] });
  for (const options of combinations(choices.map((name) => Object.keys((controls[name] as { options: object }).options)))) {
    const chosen = Object.fromEntries(choices.map((name, i) => [name, options[i]!]));
    const compiled = plan({ ...chosen, ...long });
    looks[options.join()] = compiled.passes.map(({ shader, values, cell, ...pass }) => {
      const code = palettes.reduce(
        (text, name, i) => text.replace(new RegExp(`\\b${lengths[i]}\\b`, "g"), `@${name}@`),
        compiled.shaders[shader]!,
      );
      if (!shaders.includes(code)) shaders.push(code);
      return {
        shader: shaders.indexOf(code),
        names: Object.keys(values),
        ...pass,
        ...(cell && { cell: pass.output!.split("/")[1]! }),
      };
    });
  }

  const cells = passes.flatMap(({ name, cell }) => (cell ? [[name, cell] as const] : []));
  const drawing: Drawing = {
    choices, shaders, looks, loop, still,
    ...(cells.length && { cells: Object.fromEntries(cells) }),
    ...(clock && { clock }),
    ...(settle && { settle }),
  };
  return { label, about, controls, variants: variants as Piece["variants"], drawing };
}

function* combinations([first, ...rest]: string[][]): Generator<string[]> {
  if (!first) return yield [];
  for (const option of first) for (const others of combinations(rest)) yield [option, ...others];
}

/** The module of a piece: data, and the few functions of its file that the player needs. */
export function moduleOf(piece: Piece): string {
  const functions: string[] = [];
  const data = JSON.stringify(piece, (name, value: unknown) => {
    if (typeof value !== "function") return value;
    // One written as a method, `settle({ trail }) { … }`, is not an expression by itself.
    const code = String(value).replace(new RegExp(`^${name}(?=\\s*\\()`), "function");
    return `@@${functions.push(code.replace(/\s+/g, " ")) - 1}@@`;
  }).replace(/"@@(\d+)@@"/g, (_, i: string) => `(${functions[Number(i)]})`);
  const credits = creditsOf({ shaders: [...piece.drawing.shaders] } as Parameters<typeof creditsOf>[0]);
  return `${credits && `/* ${credits} */\n`}export default ${data};\n`;
}

/** Reads a module as whoever installs it: alone, so a function that uses something of its file fails here. */
export async function readModule(code: string): Promise<Piece> {
  const { default: piece } = await import(`data:text/javascript,${encodeURIComponent(code)}`);
  return piece as Piece;
}

/** Whether the piece gives the plan of the compiler, for each of its variants. */
export function agrees({ definition }: Source, piece: Piece): boolean {
  return Object.entries(definition.variants).every(([variant, { values, seed = 0 }]) =>
    isDeepStrictEqual(
      planOf(piece, { variant }),
      compile({ background: { id: "background", definition, values: values as Record<string, Value>, seed }, effects: [] }),
    ),
  );
}

const inComment = (text: string) => text.replaceAll("*/", "* /");

const typeOf = (control: Control) => {
  if (control.kind === "choice") return Object.keys(control.options).map((option) => JSON.stringify(option)).join(" | ");
  if (control.kind === "palette") return "readonly Stop[]";
  if (control.kind === "point") return "Point";
  return control.kind === "number" ? "number" : "string";
};

const helpOf = (control: Control, usual: Value) => {
  const { label, kind } = control;
  if (kind === "number") {
    const unit = control.unit && ` ${control.unit}`;
    return `${label}: ${control.min} to ${control.max}${unit}. Without it, ${String(usual)}.`;
  }
  if (kind === "choice") return `${label}. Without it, "${String(usual)}".`;
  if (kind === "palette") return `${label}: two or more stops, each \`[place from 0 to 1, "#rrggbb"]\`.`;
  if (kind === "point") return `${label}: \`[x, y]\` in percent, from the lower left corner. Without it, [${String(usual)}].`;
  return `${label}: "#rrggbb". Without it, "${String(usual)}".`;
};

const HEAD = "// Written by `package/build.ts`.\n";

/** The types of a piece, with what each control does in its comment. */
export function pieceTypes({ name, definition: { about, controls, variants } }: Source<Background | Effect>, effect = false): string {
  const [first] = Object.values(variants);
  const fields = Object.entries(controls).map(
    ([control, param]) => `  /** ${inComment(helpOf(param, first!.values[control] ?? param.default))} */
  ${control}?: ${typeOf(param)} | undefined;`,
  );
  return `${HEAD}import type { ${importsOf(controls, effect)} } from "../index.js";

/** The values are those of the first variant. Another one brings its own. */
export interface ${name}Controls {
${fields.join("\n")}
}

export type ${name}Variant = ${Object.keys(variants).map((variant) => JSON.stringify(variant)).join(" | ")};

/** ${inComment(about)} */
${effect ? `export default function ${name}(options?: ${name}Controls & {
  /** One of its ready-made looks. Without it, the first one. */
  variant?: ${name}Variant;
  /** How much of the effect to show, from 0 to 1. Without it, 1. */
  mix?: number;
}): Effect;` : `declare const piece: Piece<${name}Controls, ${name}Variant>;
export default piece;`}
`;
}

const importsOf = (controls: Background["controls"], effect: boolean) => {
  const kinds = Object.values(controls).map(({ kind }) => kind);
  return [effect ? "Effect" : "Piece", ...(kinds.includes("point") ? ["Point"] : []), ...(kinds.includes("palette") ? ["Stop"] : [])].join(", ");
};

export const componentOf = ({ id, name }: Source) => `"use client";
import { jsx } from "react/jsx-runtime";
import { PieceLayer } from "../lib/component.js";
import piece from "../pieces/${id}.js";
export const ${name} = (props) => jsx(PieceLayer, { ...props, piece });
`;

export function componentTypes({ id, name, definition: { about, controls } }: Source): string {
  const moved = Object.keys(controls).filter((control) => propOf(control) !== control);
  const own = moved.length
    ? `Omit<${name}Controls, ${moved.map((control) => JSON.stringify(control)).join(" | ")}>`
    : `${name}Controls`;
  const body = moved.map(
    (control) => `
  /** The control \`${control}\`, with another name because React has that one. */
  ${propOf(control)}?: ${name}Controls["${control}"];`,
  );
  return `${HEAD}import type { ReactElement } from "react";
import type { PieceProps } from "../types/package/src/component.js";
import type { ${name}Controls, ${name}Variant } from "../pieces/${id}.js";

export interface ${name}Props extends PieceProps, ${own} {
  /** One of its ready-made looks. The other props go over it. */
  variant?: ${name}Variant | undefined;${body.join("")}
}

/**
 * ${inComment(about)}
 *
 * It fills its parent, which needs \`position: relative\` and \`isolation: isolate\`.
 */
export declare const ${name}: (props: ${name}Props) => ReactElement;
`;
}

/** The module that \`virtual:pieces\` is for the element. */
export const piecesModule = (sources: readonly { id: string }[], folder = "pieces") =>
  `export default {${sources.map(({ id }) => `${JSON.stringify(id)}:()=>import("./${folder}/${id}.js")`).join()}};`;
