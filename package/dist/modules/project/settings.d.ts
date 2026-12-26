import type { Catalog } from "./catalog.js";
import type { BackgroundUse, EffectUse } from "./schema.js";
/** What is copied of an effect: not whether it is hidden, which is of the stack. */
export type EffectSettings = Pick<EffectUse, "effect" | "values" | "mix">;
export type Pasted = {
    ok: true;
    background: BackgroundUse;
    effect?: undefined;
} | {
    ok: true;
    effect: EffectSettings;
    background?: undefined;
}
/** `none`: it is any other text. `damaged`: it was one, and something is missing or out of its range. */
 | {
    ok: false;
    reason: "none" | "damaged";
}
/** `version`: the piece has changed since, and its values may mean something else. */
 | {
    ok: false;
    reason: "unknown" | "version";
    id: string;
};
/** The settings of a piece as text, with its version inside. */
export declare const copyBackground: (background: BackgroundUse) => string;
export declare const copyEffect: ({ effect, values, mix }: EffectUse) => string;
/** Reads a text that can be anything. Unlike a project, it corrects nothing: either all of it fits or it is refused. */
export declare function readSettings(text: string, catalog: Catalog): Pasted;
