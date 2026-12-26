import { expect, test } from "vitest";
import { choice, cycles, defineBackground, defineEffect, media, number, palette } from "../engine/contract.ts";
import type { Catalog } from "./catalog.ts";
import { createProject, useEffectPiece, valuesOfVariant } from "./create.ts";
import { openProject, saveProject } from "./open.ts";
import { sceneOf } from "./scene.ts";

const catalog: Catalog = {
  backgrounds: {
    dusk: defineBackground({
      label: "Dusk",
      about: "The last light.",
      family: "Test",
      version: 2,
      loop: 6,
      still: 0,
      controls: {
        size: number("Size", { min: 0, max: 10, default: 4 }),
        turns: cycles("Turns", 1),
        form: choice("Form", { ring: "Ring", bar: "Bar" }, "ring"),
        colors: palette("Colors", [
          [0, "#000000"],
          [1, "#ffffff"],
        ]),
      },
      variants: { low: { label: "Low", tone: "dark", values: { size: 3 } } },
      glsl: "",
    }),
    own: defineBackground({
      label: "Own",
      about: "A photo.",
      family: "Test",
      version: 1,
      loop: 6,
      still: 0,
      controls: { file: media("File"), zoom: number("Zoom", { min: 1, max: 3, default: 1 }) },
      variants: {
        far: { label: "Far", tone: "dark", values: {} },
        near: { label: "Near", tone: "dark", values: { zoom: 2 } },
      },
      glsl: "",
    }),
  },
  effects: {
    glow: defineEffect({
      label: "Glow",
      about: "Light spills.",
      place: "finish",
      cost: "light",
      version: 1,
      controls: { amount: number("Amount", { min: 0, max: 1, default: 0.5 }) },
      variants: { soft: { label: "Soft", values: {} } },
      glsl: "",
    }),
  },
};
/** No file of the person is here. */
const none = () => undefined;
const fresh = {
  ...createProject("0.0.0", "Dusk", catalog, "dusk"),
  effects: [useEffectPiece("glow", catalog.effects["glow"]!)],
};

/** The fresh project as a file, with some changes: `{ "background.values.size": 3 }`. */
function file(changes: Record<string, unknown>): string {
  const raw = JSON.parse(saveProject(fresh));
  for (const [path, value] of Object.entries(changes)) {
    const steps = path.split(".");
    const last = steps.pop()!;
    steps.reduce((at, step) => at[step], raw)[last] = value;
  }
  return JSON.stringify(raw);
}

function open(text: string) {
  const opened = openProject(text, catalog);
  if (!opened.ok) throw new Error(JSON.stringify(opened));
  return opened;
}

test("a saved project opens and saves again as the same file, also what this app does not know", () => {
  const text = saveProject(open(file({ later: { kept: [1] }, "effects.0.note": "kept" })).project);
  const { project, notices } = open(text);
  expect(notices).toEqual([]);
  expect(saveProject(project)).toBe(text);
  expect(project).toMatchObject({ later: { kept: [1] }, effects: [{ note: "kept" }] });
});

test.each([
  ["cut short", saveProject(fresh).slice(0, 300), ""],
  ["another format", '{ "format": "another-project", "schema": 1 }', "format"],
  ["a missing field", file({ loop: undefined }), "loop"],
  ["a wrong type", file({ "background.values.size": "many" }), "background.values.size"],
  ["two effects with one id", file({ effects: [fresh.effects[0], fresh.effects[0]] }), "effects"],
])("a damaged file does not open: %s", (_, text, path) => {
  expect(openProject(text, catalog)).toMatchObject({ ok: false, reason: "damaged", path });
});

test("a file from a later app does not open", () => {
  const text = file({ schema: 2, background: "something this app cannot read" });
  expect(openProject(text, catalog)).toEqual({ ok: false, reason: "newer", schema: 2 });
});

test("what does not fit moves to the nearest that works, and it says so", () => {
  const { project, notices } = open(
    file({
      "background.values.size": 40,
      "background.values.turns": 1.6,
      "background.values.form": "gone",
      "effects.0.mix": 7,
    }),
  );
  expect(project.background.values).toMatchObject({ size: 10, turns: 2, form: "ring" });
  expect(project.effects[0]!.mix).toBe(1);
  expect(notices.map(({ kind, path }) => `${kind} ${path}`).toSorted()).toEqual([
    "adjusted background.values.size",
    "adjusted background.values.turns",
    "adjusted effects.0.mix",
    "filled background.values.form",
  ]);
});

test("a piece from an older version opens, and the compiler does not get what it no longer has", () => {
  const { project, notices } = open(
    file({ "background.version": 1, "background.values": { size: 5, blur: 2, form: 3 } }),
  );
  expect(notices[0]).toMatchObject({ kind: "improved", from: 1, to: 2 });
  expect(project.background).toMatchObject({ version: 2, values: { size: 5, blur: 2, form: "ring" } });
  expect(sceneOf(project, catalog, none)!.background.values).not.toHaveProperty("blur");
});

test("what this app does not have stays in the file and is not drawn", () => {
  const effect = { id: "constructor", version: 1, variant: "soft" };
  const { project, notices } = open(file({ "effects.0.effect": effect }));
  expect(notices).toEqual([
    { kind: "unavailable", path: "effects.0", piece: "constructor", reason: "unknown" },
  ]);
  expect(project.effects[0]).toMatchObject({ effect, values: { amount: 0.5 } });
  expect(sceneOf(project, catalog, none)!.effects).toEqual([]);
  const newer = open(file({ "background.version": 9 })).project;
  expect(sceneOf(newer, catalog, none)).toBeNull();
});

test("a project with a video opens where the video is not, and no variant takes it away", () => {
  const video = { src: "an-id", name: "sea.mp4", seconds: 5 };
  const own = createProject("0.0.0", "Own", catalog, "own");
  const { project, notices } = open(
    saveProject({ ...own, background: { ...own.background, values: { file: video, zoom: 1 } } }),
  );
  expect(notices).toEqual([]);
  const { values } = project.background;
  const drawn = (addressOf: (id: string) => string | undefined) =>
    sceneOf(project, catalog, addressOf)!.background.values!["file"];
  expect(drawn(none)).toEqual({ src: "" });
  expect(drawn((id) => `blob:${id}`)).toEqual({ src: "blob:an-id", seconds: 5 });
  expect(valuesOfVariant(catalog.backgrounds["own"]!, "near", values)).toEqual({ file: video, zoom: 2 });
});
