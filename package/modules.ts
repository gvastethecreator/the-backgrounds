/**
 * The engine, the pieces and the project file as JavaScript with types, one file for each one of here. A project that installs this
 * repository gets these: Node does not read TypeScript inside of `node_modules`.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { buildPlayers } from "../engine/export/player.ts";

const HERE = import.meta.dirname;
const ROOT = `${HERE}/..`;
const OUT = `${HERE}/dist/modules`;

/** `tsc` leaves these as they were: the addresses of the workers, and the imports of the types. */
const inJavaScript = (code: string) =>
  code
    .replace(/(new URL\("\.[^"]*)\.ts"/g, '$1.js"')
    .replace(/((?:from |import\()"\.[^"]*)\.tsx?"/g, '$1.js"');

export async function writeModules(compile: (config: string) => void): Promise<void> {
  compile(`${HERE}/tsconfig.modules.json`);
  for (const file of readdirSync(OUT, { recursive: true, encoding: "utf8" })) {
    if (!/\.[jt]s$/.test(file)) continue;
    const path = `${OUT}/${file}`;
    writeFileSync(path, inJavaScript(readFileSync(path, "utf8")));
  }
  writeFileSync(`${OUT}/shaders/catalog.js`, catalogOf(readFileSync(`${OUT}/shaders/catalog.js`, "utf8")));

  // What `virtual:player` is goes with the plugin that gives it.
  const player = `${OUT}/engine/export/player.d.ts`;
  writeFileSync(player, `/// <reference path="./virtual.d.ts" />\n${readFileSync(player, "utf8")}`);
  const virtual = readFileSync(`${ROOT}/engine/export/virtual.d.ts`, "utf8");
  writeFileSync(`${OUT}/engine/export/virtual.d.ts`, inJavaScript(virtual));

  const address = pathToFileURL(`${OUT}/engine/export/player.js`).href;
  const installed = (await import(address)) as { buildPlayers: typeof buildPlayers };
  for (const steps of [false, true]) {
    for (const shared of [false, true]) {
      const options = { steps, shared };
      if (!isDeepStrictEqual(await installed.buildPlayers(options), await buildPlayers(options))) {
        throw new Error("The modules do not give the same player as the source.");
      }
    }
  }
}

/** Only Vite knows `import.meta.glob`. Here each piece has its import. */
function catalogOf(code: string): string {
  const imports: string[] = [];
  const body = code.replace(/import\.meta\.glob\("\.\/(\w+)\/\*\.ts",[^)]*\)/g, (_, folder: string) => {
    const pieces = readdirSync(`${ROOT}/shaders/${folder}`).filter((file) => file.endsWith(".ts")).sort();
    const own = pieces.map((file) => {
      const name = `piece${imports.length}`;
      imports.push(`import ${name} from "./${folder}/${file.slice(0, -3)}.js";`);
      return `${JSON.stringify(file)}: ${name}`;
    });
    return `{ ${own.join(", ")} }`;
  });
  if (body.includes("import.meta.glob") || !imports.length) throw new Error("The catalog has another form.");
  return `${imports.join("\n")}\n${body}`;
}
