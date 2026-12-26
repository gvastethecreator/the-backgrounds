import { z } from "zod";
import { find } from "./catalog.js";
import { fit } from "./open.js";
import { effectSchema, projectSchema } from "./schema.js";
const FORMAT = "the-backgrounds/settings";
const settings = z.object({
    format: z.literal(FORMAT),
    background: projectSchema.shape.background.optional(),
    effect: effectSchema.omit({ id: true, visible: true }).optional(),
});
/** The settings of a piece as text, with its version inside. */
export const copyBackground = (background) => JSON.stringify({ format: FORMAT, background }, null, 2);
export const copyEffect = ({ effect, values, mix }) => JSON.stringify({ format: FORMAT, effect: { effect, values, mix } }, null, 2);
/** Reads a text that can be anything. Unlike a project, it corrects nothing: either all of it fits or it is refused. */
export function readSettings(text, catalog) {
    let raw;
    try {
        raw = JSON.parse(text);
    }
    catch {
        return { ok: false, reason: "none" };
    }
    if (raw?.format !== FORMAT)
        return { ok: false, reason: "none" };
    const read = settings.safeParse(raw);
    if (!read.success)
        return { ok: false, reason: "damaged" };
    const { background, effect } = read.data;
    const own = background ?? effect?.effect;
    const saved = background?.values ?? effect?.values;
    if (!own || !saved || (background && effect))
        return { ok: false, reason: "damaged" };
    const pieces = background
        ? catalog.backgrounds
        : catalog.effects;
    const { id, version, variant } = own;
    const definition = find(pieces, { id, version });
    if (definition === "unknown")
        return { ok: false, reason: "unknown", id };
    if (definition === "newer" || definition.version !== version)
        return { ok: false, reason: "version", id };
    const notices = [];
    try {
        const all = fit(own, saved, "", pieces, notices).values;
        if (notices.length || !Object.hasOwn(definition.variants, variant))
            return { ok: false, reason: "damaged" };
        const values = Object.fromEntries(Object.keys(definition.controls).map((name) => [name, all[name]]));
        return background
            ? { ok: true, background: { ...background, values } }
            : { ok: true, effect: { effect: effect.effect, values, mix: effect.mix } };
    }
    catch {
        return { ok: false, reason: "damaged" };
    }
}
