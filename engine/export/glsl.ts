import type { Pass, Plan } from "../player/plan.ts";
import { creditsOf } from "./credits.ts";

/** The first lines of every shader, taken from the player, so that they are always the ones it uses. */
function headerOf(player: string): string {
  const found = /#version 300 es(?:\s|\\n)*precision[\s\S]*?out vec4 result;/.exec(player);
  if (!found) throw new Error("The player has no header for its shaders.");
  return found[0].replaceAll("\\n", "\n").replaceAll(";", ";\n").replace(/\n+/g, "\n").trim();
}

/** One statement in each line. The compiler leaves it all in one. */
export function readable(glsl: string): string {
  let depth = 0;
  let round = 0;
  let out = "";
  const line = () => `\n${"  ".repeat(depth)}`;
  for (const letter of glsl) {
    if (letter === "(") round++;
    if (letter === ")") round--;
    if (letter === "}") {
      depth--;
      out = out.trimEnd() + line();
    }
    out += letter;
    if (letter === "{") depth++;
    // What is inside the parentheses of a `for` stays in its line.
    if (letter === "{" || letter === "}" || (letter === ";" && !round)) out += line();
  }
  return out.replace(/\}\s+;/g, "};").trim();
}

const sizeOf = ({ size, cell }: Pass) =>
  size
    ? `${size} texels on its short side`
    : cell
      ? `one texel for each ${cell.join(" x ")} pixels`
      : "the size of the picture";
const valueOf = (value: number | number[]) =>
  typeof value === "number" ? String(value) : `[${value.join(", ")}]`;

/** For a text from outside that goes in a comment: what a compiler or an editor takes as a new line would end it. */
const oneLine = (text: string) => text.replace(/[\n\v\f\r\u0085\u2028\u2029]+/g, " ");

/** Only the shaders, for who has an engine of their own: what each one reads, where it writes and its values. */
export function exportGlsl({ plan, player, title }: { plan: Plan; player: string; title: string }) {
  const { passes, shaders, loop, settle } = plan;
  const credits = creditsOf(plan);
  const parts = passes.map((pass, i) => {
    const reads = Object.entries(pass.reads).map(([sampler, image]) => `//   ${sampler} reads "${oneLine(image)}"`);
    const values = Object.entries(pass.values).map(([name, value]) => `//   ${name} = ${valueOf(value)}`);
    const memory = pass.memory
      ? `\n// It reads what it wrote before, so it needs two images that take turns.`
      : "";
    return `// ---- Pass ${i + 1} of ${passes.length} ----
// Writes ${pass.output ? `the image "${oneLine(pass.output)}", ${sizeOf(pass)}` : "the screen"}.${memory}
${[...reads, ...values].join("\n")}
${headerOf(player)}
${readable(shaders[pass.shader]!)}
`;
  });
  return `// ${oneLine(title)}, from the-backgrounds by gvaste.${credits && `
// ${credits}`}
//
// Each pass covers the picture with one triangle, in this order. Every image between passes is
// linear light multiplied by its opacity, in 16-bit floats, with linear filtering and clamped edges.
//
//   uPhase   0 to 1, once every ${loop} seconds. uLoop is those seconds.
//   uSize    what is being drawn, in pixels. uTexel is one of them, in short sides.
//   uFrame   the picture in short sides: (1.78, 1) on a wide screen. uPx is one CSS pixel, in short sides.
//   uPointer where it is, from the lower left corner, and how much it is there, 0 to 1.
//   uScroll  how much of its height the page has left behind, 0 to 1.
//   uValue   a number of yours, and 1 if there is one.
//   <sampler>Age  seconds since that image was written, if it has memory.${
    settle ? `\n// The past shows for ${settle} seconds: draw them before the first picture.` : ""
  }

${parts.join("\n")}`;
}
