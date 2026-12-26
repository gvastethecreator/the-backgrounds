import { z } from "zod";
import type { Background, Effect } from "../engine/contract.ts";
import { find } from "./catalog.ts";
import type { Catalog } from "./catalog.ts";
import { fit } from "./open.ts";
import type { Notice } from "./open.ts";
import { effectSchema, projectSchema } from "./schema.ts";
import type { BackgroundUse, EffectUse } from "./schema.ts";

const FORMAT = "the-backgrounds/settings";
const settings = z.object({
  format: z.literal(FORMAT),
  background: projectSchema.shape.background.optional(),
  effect: effectSchema.omit({ id: true, visible: true }).optional(),
});

/** What is copied of an effect: not whether it is hidden, which is of the stack. */
export type EffectSettings = Pick<EffectUse, "effect" | "values" | "mix">;

export type Pasted =
  | { ok: true; background: BackgroundUse; effect?: undefined }
  | { ok: true; effect: EffectSettings; background?: undefined }
  /** `none`: it is any other text. `damaged`: it was one, and something is missing or out of its range. */
  | { ok: false; reason: "none" | "damaged" }
  /** `version`: the piece has changed since, and its values may mean something else. */
  | { ok: false; reason: "unknown" | "version"; id: string };

/** The settings of a piece as text, with its version inside. */
export const copyBackground = (background: BackgroundUse): string =>
  JSON.stringify({ format: FORMAT, background }, null, 2);
export const copyEffect = ({ effect, values, mix }: EffectUse): string =>
  JSON.stringify({ format: FORMAT, effect: { effect, values, mix } }, null, 2);

/** Reads a text that can be anything. Unlike a project, it corrects nothing: either all of it fits or it is refused. */
export function readSettings(text: string, catalog: Catalog): Pasted {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: "none" };
  }
  if ((raw as { format?: unknown } | null)?.format !== FORMAT) return { ok: false, reason: "none" };
  const read = settings.safeParse(raw);
  if (!read.success) return { ok: false, reason: "damaged" };
  const { background, effect } = read.data;
  const own = background ?? effect?.effect;
  const saved = background?.values ?? effect?.values;
  if (!own || !saved || (background && effect)) return { ok: false, reason: "damaged" };

  const pieces: Readonly<Record<string, Background | Effect>> = background
    ? catalog.backgrounds
    : catalog.effects;
  const { id, version, variant } = own;
  const definition = find(pieces, { id, version });
  if (definition === "unknown") return { ok: false, reason: "unknown", id };
  if (definition === "newer" || definition.version !== version)
    return { ok: false, reason: "version", id };
  const notices: Notice[] = [];
  try {
    const all = fit(own, saved, "", pieces, notices).values;
    if (notices.length || !Object.hasOwn(definition.variants, variant))
      return { ok: false, reason: "damaged" };
    const values = Object.fromEntries(
      Object.keys(definition.controls).map((name) => [name, all[name]!]),
    );
    return background
      ? { ok: true, background: { ...background, values } }
      : { ok: true, effect: { effect: effect!.effect, values, mix: effect!.mix } };
  } catch {
    return { ok: false, reason: "damaged" };
  }
}
