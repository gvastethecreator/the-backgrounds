/**
 * `pnpm package`: writes in `package/dist/npm/` what goes to npm, in `package/dist/modules/` what a program that edits or plays
 * scenes needs besides, and in `package/dist/r/` the files that `shadcn add` takes. Says what each background weighs.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { build, type Plugin } from "vite";
import type { Effect } from "../engine/contract.ts";
import { numbers } from "../engine/export/player.ts";
import {
  agrees, componentOf, componentTypes, loadSources, moduleOf, pieceOf, piecesModule, pieceTypes, readModule,
} from "./generate.ts";
import { writeModules } from "./modules.ts";
import { registryOf } from "./registry.ts";

const HERE = import.meta.dirname;
const ROOT = resolve(HERE, "..");
const OUT = `${HERE}/dist/npm`;
const REGISTRY = `${HERE}/dist/r`;
/** What a background may weigh with its player, in KB with gzip. */
const DEFAULT_LIMIT = 12.5;
const LIMITS = new Map([
  ["clouds", 13.5],
  ["flow-stripes", 14],
  ["ink", 13],
  ["tunnel", 16.5],
]);

const write = (path: string, text: string) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};

const text = (path: string) => readFileSync(`${ROOT}/${path}`, "utf8");

const { sources, left } = await loadSources();
const { sources: effects, left: excluded } = await loadSources<Effect>("effects");
left.push(...excluded);
for (const { id, definition } of effects) {
  for (const name of ["variant", "mix", "effect"]) {
    if (name in definition.controls) throw new Error(`${id}: reserved control "${name}".`);
  }
}
const { exports: entries } = JSON.parse(text("package.json")) as { exports: object };
const hidden = sources.find(({ id }) => `./${id}` in entries);
if (hidden) throw new Error(`A background cannot be called "${hidden.id}": the package has an entry with that name.`);
rmSync(`${HERE}/dist`, { recursive: true, force: true });

for (const source of sources) {
  const { id } = source;
  const code = moduleOf(pieceOf(source));
  if (!agrees(source, await readModule(code))) throw new Error(`${id} does not give the plan of the compiler.`);
  write(`${OUT}/pieces/${id}.js`, code);
  write(`${OUT}/pieces/${id}.d.ts`, pieceTypes(source));
  write(`${OUT}/react/${id}.js`, componentOf(source));
  write(`${OUT}/react/${id}.d.ts`, componentTypes(source));
}

for (const source of effects) {
  const { id } = source;
  write(`${OUT}/effects/${id}.d.ts`, pieceTypes(source, true));
  write(`${OUT}/effects/${id}.js`, `import definition from "../lib/effects/${id}.js";
import { makeEffect } from "../lib/effect.js";
export default makeEffect("${id}", definition);
`);
}

const shared = { configFile: false, logLevel: "error", root: ROOT } as const;
const output = { minify: true, generatedCode: { symbols: false } } as const;

/** The player twice: only a plan can have photos and videos, and they weigh. */
const player = (name: string, media: boolean) =>
  build({
    ...shared,
    plugins: [numbers()],
    define: { WITH_MEDIA: String(media), WITH_STEPS: "true", WITH_SHARED: "false" },
    build: {
      outDir: OUT,
      emptyOutDir: false,
      target: "es2022",
      lib: { entry: `${ROOT}/engine/player/mount.ts`, formats: ["es"], fileName: () => `lib/${name}.js` },
      rolldownOptions: { output },
    },
  });

/** Leaves the player and the pieces as files of their own. */
const apart: Plugin = {
  name: "apart",
  enforce: "pre",
  resolveId(source, importer = "") {
    if (source === "virtual:effects" || source === "virtual:pieces") return `\0${source}`;
    if (source.startsWith("./pieces/") || source.startsWith("./effects/")) return { id: source, external: true };
    if (!source.endsWith("/engine/player/mount.ts")) return;
    // All that ask for it end in `lib/`, like the player.
    return { id: /src[\\/]plan\.ts$/.test(importer) ? "./player-media.js" : "./player.js", external: true };
  },
  load(id) {
    if (id === "\0virtual:pieces") return piecesModule(sources);
    if (id === "\0virtual:effects") return piecesModule(effects, "effects");
  },
};

/** React has to know which files only live in the browser. */
const CLIENT = ["react", "lib/component", "lib/layer"];

await Promise.all([
  player("player", false),
  player("player-media", true),
  build({
    ...shared,
    plugins: [apart],
    build: {
      outDir: OUT,
      emptyOutDir: false,
      target: "es2022",
      lib: {
        entry: {
          ...Object.fromEntries(effects.map(({ id }) => [`lib/effects/${id}`, `${ROOT}/shaders/effects/${id}.ts`])),
          "lib/effect": `${HERE}/src/effect.ts`,
          index: `${HERE}/src/index.ts`,
          element: `${HERE}/src/element.ts`,
          react: `${HERE}/src/react.tsx`,
          "lib/component": `${HERE}/src/component.tsx`,
          "lib/layer": `${HERE}/src/layer.tsx`,
          "lib/mount": `${HERE}/src/mount.ts`,
          "lib/plan": `${HERE}/src/plan.ts`,
        },
        formats: ["es"],
      },
      rolldownOptions: {
        external: ["react", "react/jsx-runtime"],
        output: {
          ...output,
          entryFileNames: "[name].js",
          chunkFileNames: "lib/[name].js",
          banner: ({ name }) => (CLIENT.includes(name) ? '"use client";' : ""),
        },
      },
    },
  }),
]);

const tsc = (config: string) => {
  const { status, stdout } = spawnSync(process.execPath, [`${ROOT}/node_modules/typescript/bin/tsc`, "-p", config], { encoding: "utf8" });
  if (status) throw new Error(stdout);
};
tsc(HERE);
// tsc also emits private implementation types. Keep the declarations reachable from public entries.
const types = resolve(OUT, "types");
const needed = new Set(["index", "react", "element", "component"].map((name) => resolve(types, "package/src", name + ".d.ts")));
for (const path of needed) {
  const declaration = readFileSync(path, "utf8").replace(/((?:from |import\()")(\.[^"]*)\.tsx?"/g, (_, start, id) => {
    needed.add(resolve(dirname(path), id + ".d.ts"));
    return start + id + '.js"';
  });
  writeFileSync(path, declaration);
}
for (const file of readdirSync(types, { recursive: true, encoding: "utf8" })) {
  const path = resolve(types, file);
  if (file.endsWith(".d.ts") && !needed.has(path)) rmSync(path);
}
for (const name of ["index", "react", "element"]) write(`${OUT}/${name}.d.ts`, `export * from "./types/package/src/${name}.js";\n`);

await writeModules(tsc);

for (const [name, body] of Object.entries({
  "package.json": text("package/package.json"),
  "README.md": text("package/README.md")
    .replaceAll("](../", "](https://github.com/gvastethecreator/the-backgrounds/blob/main/"),
  "LICENSE.md": text("LICENSE.md"),
  "THIRD_PARTY_NOTICES.md": noticesOf(text("THIRD_PARTY_NOTICES.md")),
})) write(`${OUT}/${name}`, body);

const { version } = JSON.parse(text("package/package.json")) as { version: string };
for (const [name, item] of Object.entries(registryOf(sources, version))) {
  write(`${REGISTRY}/${name}.json`, `${JSON.stringify(item, null, 2)}\n`);
}

const weights = await Promise.all(sources.map(async ({ id }) => ({ id, kilobytes: await weigh(id) })));
const heavy: string[] = [];
for (const { id, kilobytes } of weights) {
  console.log(`${kilobytes.toFixed(1)} KB  ${id}`);
  const limit = LIMITS.get(id) ?? DEFAULT_LIMIT;
  if (kilobytes > limit) heavy.push(`${id} (${kilobytes.toFixed(2)} KB, limit ${limit} KB)`);
}
const plasma = weights.find(({ id }) => id === "plasma")!.kilobytes;
const compiler = await weigh("plasma", "compiler") - plasma;
console.log(`${compiler.toFixed(2)} KB  shared compiler with gzip`);
for (const stack of [["bloom"], ["bloom", "grain", "vignette"]]) {
  const size = await weigh("plasma", stack);
  console.log(`${size.toFixed(2)} KB  plasma + ${stack.join(" + ")} (+${(size - plasma).toFixed(2)} KB)`);
}
if (left.length) console.log(`Not in the package, because they take a file: ${left.join(", ")}.`);
if (heavy.length) throw new Error(`Over the size limit: ${heavy.join(", ")}.`);

/** Of what others ask for, the part of the shaders. The rest is of what the other entries need. */
function noticesOf(all: string): string {
  const [, part] = /\n(## Ideas and formulas of others\n[\s\S]*?)\n## /.exec(all) ?? [];
  if (!part) throw new Error("THIRD_PARTY_NOTICES.md has no part for the shaders.");
  return `# Third-party notices

This package has no code of others. Its shaders use what these people found out. The files named here are those of
<https://github.com/gvastethecreator/the-backgrounds>.

${part}`;
}

/** What a page downloads for one background without React: it, the player and what joins them. */
async function weigh(id: string, stack: string[] | "compiler" = []): Promise<number> {
  const entry = "\0page";
  const modules = stack === "compiler"
    ? `import {makeEffect} from ${JSON.stringify(`${OUT}/lib/effect.js`)};window.makeEffect=makeEffect;`
    : stack.map((name, i) => `import e${i} from ${JSON.stringify(`${OUT}/effects/${name}.js`)};`).join("");
  const look = stack !== "compiler" && stack.length ? `,{effects:[${stack.map((_, i) => `e${i}()`)}]}` : "";
  const page: Plugin = {
    name: "page",
    resolveId: (source) => (source === entry ? source : undefined),
    load: (source) => source === entry ? `
      import {mount} from ${JSON.stringify(`${OUT}/index.js`)};
      import piece from ${JSON.stringify(`${OUT}/pieces/${id}.js`)};
      ${modules}
      mount(document.body,piece${look});
    ` : undefined,
  };
  const result = await build({
    ...shared,
    plugins: [page],
    build: { write: false, target: "es2022", rolldownOptions: { input: entry, output }, modulePreload: false },
  });
  const { output: files } = result as unknown as { output: { code: string }[] };
  return files.reduce((sum, { code }) => sum + gzipSync(code, { level: 9 }).length, 0) / 1024;
}
