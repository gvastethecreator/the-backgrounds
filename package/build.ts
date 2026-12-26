/**
 * `pnpm package`: writes in `package/dist/npm/` what goes to npm, in `package/dist/modules/` what a program that edits or plays
 * scenes needs besides, and in `package/dist/r/` the files that `shadcn add` takes. Says what each background weighs.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { build, type Plugin } from "vite";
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
const MOST = 12.5;

const write = (path: string, text: string) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};

const text = (path: string) => readFileSync(`${ROOT}/${path}`, "utf8");

const { sources, left } = await loadSources();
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

const shared = { configFile: false, logLevel: "error", root: ROOT } as const;
const output = { minify: true, generatedCode: { symbols: false } } as const;

/** The player twice: only a plan can have photos and videos, and they weigh. */
const player = (name: string, media: boolean) =>
  build({
    ...shared,
    plugins: [numbers()],
    define: { WITH_MEDIA: String(media), WITH_STEPS: "true" },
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
    if (source === "virtual:pieces") return `\0${source}`;
    if (source.startsWith("./pieces/")) return { id: source, external: true };
    if (!source.endsWith("/engine/player/mount.ts")) return;
    // All that ask for it end in `lib/`, like the player.
    return { id: /src[\\/]plan\.ts$/.test(importer) ? "./player-media.js" : "./player.js", external: true };
  },
  load: (id) => (id === "\0virtual:pieces" ? piecesModule(sources) : undefined),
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
for (const file of readdirSync(`${OUT}/types`, { recursive: true, encoding: "utf8" })) {
  if (!file.endsWith(".d.ts")) continue;
  const path = `${OUT}/types/${file}`;
  writeFileSync(path, readFileSync(path, "utf8").replace(/(from "\.[^"]*)\.tsx?"/g, '$1.js"'));
}
for (const name of ["index", "react", "element"]) write(`${OUT}/${name}.d.ts`, `export * from "./types/package/src/${name}.js";\n`);

await writeModules(tsc);

for (const [name, body] of Object.entries({
  "package.json": text("package/package.json"),
  "README.md": text("package/README.md").replaceAll("](../", "]("),
  "LICENSE.md": text("LICENSE.md"),
  "THIRD_PARTY_NOTICES.md": noticesOf(text("THIRD_PARTY_NOTICES.md")),
})) write(`${OUT}/${name}`, body);

const { version } = JSON.parse(text("package/package.json")) as { version: string };
for (const [name, item] of Object.entries(registryOf(sources, version))) {
  write(`${REGISTRY}/${name}.json`, `${JSON.stringify(item, null, 2)}\n`);
}

const weights = await Promise.all(sources.map(async ({ id }) => ({ id, kilobytes: await weigh(id) })));
for (const { id, kilobytes } of weights) console.log(`${kilobytes.toFixed(1)} KB  ${id}`);
if (left.length) console.log(`Not in the package, because they take a file: ${left.join(", ")}.`);
const heavy = weights.filter(({ kilobytes }) => kilobytes > MOST);
if (heavy.length) throw new Error(`Over ${MOST} KB: ${heavy.map(({ id }) => id).join(", ")}.`);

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
async function weigh(id: string): Promise<number> {
  const entry = "\0page";
  const page: Plugin = {
    name: "page",
    resolveId: (source) => (source === entry ? source : undefined),
    load: (source) =>
      source === entry
        ? `import{mount}from${JSON.stringify(`${OUT}/index.js`)};import piece from${JSON.stringify(`${OUT}/pieces/${id}.js`)};mount(document.body,piece);`
        : undefined,
  };
  const result = await build({
    ...shared,
    plugins: [page],
    build: { write: false, target: "es2022", rolldownOptions: { input: entry, output }, modulePreload: false },
  });
  const { output: files } = result as unknown as { output: { code: string }[] };
  return files.reduce((sum, { code }) => sum + gzipSync(code, { level: 9 }).length, 0) / 1024;
}
