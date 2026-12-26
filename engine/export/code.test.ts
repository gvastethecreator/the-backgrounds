import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import trails from "../../shaders/effects/trails.ts";
import plasma from "../../shaders/backgrounds/plasma.ts";
import { compile } from "../compile/compile.ts";
import { exportGlsl } from "./glsl.ts";
import { buildPlayers } from "./player.ts";
import { exportReact } from "./react.ts";

const plan = compile({
  background: { id: "plasma", definition: plasma },
  effects: [{ id: "trails", definition: trails }],
});
let player = "";
beforeAll(async () => void (player = (await buildPlayers()).plain), 60_000);

const root = resolve(import.meta.dirname, "../..");
const folder = mkdtempSync(join(root, "node_modules/.react-export-"));
afterAll(() => rmSync(folder, { recursive: true }));

test("the component compiles in a strict project, and its props are checked where it is used", () => {
  const code = exportReact({ plan, player, title: "Plasma */", name: "Plasma", fallback: "#000", pauseButton: true });
  writeFileSync(join(folder, "Plasma.tsx"), code);
  const use = (props: string) =>
    `import Plasma from "./Plasma.tsx";\nexport const page = <Plasma ${props} />;\n`;
  writeFileSync(join(folder, "right.tsx"), use('className="a" style={{ opacity: 1 }} paused maxFps={30} value={2}'));
  writeFileSync(join(folder, "wrong.tsx"), use('maxFps="30"'));
  const { stdout } = spawnSync(
    process.execPath,
    [
      join(root, "node_modules/typescript/bin/tsc"),
      ..."--ignoreConfig --noEmit --strict --jsx react-jsx --module esnext --target es2022 --moduleResolution bundler --allowImportingTsExtensions --skipLibCheck".split(" "),
      join(folder, "right.tsx"),
      join(folder, "wrong.tsx"),
    ],
    { encoding: "utf8", cwd: root },
  );
  expect(stdout).not.toContain("right.tsx");
  expect(stdout).not.toContain("Plasma.tsx");
  expect(stdout).toMatch(/wrong\.tsx.*Type 'string' is not assignable to type 'number'/);
}, 60_000);

test("the GLSL carries the header of the player and every value", () => {
  const text = exportGlsl({ plan, player, title: "Plasma" });
  expect(text.match(/^#version 300 es$/gm)).toHaveLength(plan.passes.length);
  expect(text).toMatch(/^uniform float [\w,]*uPhase/m);
  for (const pass of plan.passes)
    for (const name in pass.values) expect(text).toContain(`//   ${name} = `);

  // A name or an id from someone else's project stays inside its comment.
  const forged = compile({
    background: { id: "plasma", definition: plasma },
    effects: [{ id: "a\r#error id\n", definition: trails }],
  });
  expect(exportGlsl({ plan: forged, player, title: "a\r#error one\u2028#error two" })).not.toMatch(
    /(^|[\r\u2028])\s*#error/m,
  );
});
