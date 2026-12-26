import { expect, test } from "vitest";
import { choice, defineBackground, defineEffect, number, palette } from "../engine/contract.ts";
import type { Catalog } from "./catalog.ts";
import { useBackground, useEffectPiece } from "./create.ts";
import { copyBackground, copyEffect, readSettings } from "./settings.ts";

const size = number("Size", { min: 0, max: 10, default: 4 });
const colors = palette("Colors", [[0, "#000000"], [1, "#ffffff"]]);
const form = choice("Form", { round: "Round", flat: "Flat" }, "round");
const about = "";
const glsl = "";
const make = (version: number): Catalog => ({
  backgrounds: {
    dusk: defineBackground({
      label: "Dusk", about, family: "Test", version, loop: 6, still: 0, controls: { size, colors },
      variants: { low: { label: "Low", tone: "dark", values: {}, seed: 7 } }, glsl,
    }),
  },
  effects: {
    glow: defineEffect({
      label: "Glow", about, place: "finish", cost: "light", version, controls: { size, form },
      variants: { soft: { label: "Soft", values: {} } }, glsl,
    }),
  },
});
const catalog = make(2);
const background = { ...useBackground(catalog, "dusk"), brightness: 80 };
const effect = { ...useEffectPiece("glow", catalog.effects["glow"]!), mix: 0.5, visible: false };

test("what is copied is what is pasted, with the composition of the variant", () => {
  expect(background.seed).toBe(7);
  expect(readSettings(copyBackground(background), catalog)).toEqual({ ok: true, background });
  const { effect: piece, values, mix } = effect;
  expect(readSettings(copyEffect(effect), catalog)).toEqual({ ok: true, effect: { effect: piece, values, mix } });
});

test("another version is refused, older or newer", () => {
  for (const version of [1, 3])
    expect(readSettings(copyEffect(effect), make(version))).toEqual({ ok: false, reason: "version", id: "glow" });
});

test("nothing is corrected: what does not fit is refused", () => {
  const change = (values: object) =>
    readSettings(JSON.stringify({ ...JSON.parse(copyEffect(effect)), effect: { ...effect, values } }), catalog);
  expect(change({ size: 4, form: "flat" }).ok).toBe(true);
  for (const values of [{ size: 40, form: "flat" }, { size: "4", form: "flat" }, { size: 4, form: "gone" }, { size: 4 }])
    expect(change(values)).toEqual({ ok: false, reason: "damaged" });
});

test("any other text is not taken for settings", () => {
  for (const text of ["", "hello", "null", "[]", '{"format":"the-backgrounds"}'])
    expect(readSettings(text, catalog)).toEqual({ ok: false, reason: "none" });
  expect(readSettings(copyEffect(effect), { backgrounds: {}, effects: {} })).toEqual({ ok: false, reason: "unknown", id: "glow" });
});
