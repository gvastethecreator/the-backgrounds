import type { Background, Control, Effect, Value } from "../engine/contract.js";
import type { Catalog } from "./catalog.js";
import type { Project } from "./schema.js";
/** What the person should know about a project that did open. `path` is the place in the file, like `effects.2.values.size`. */
export type Notice = 
/** The number did not fit its range or its step. */
{
    kind: "adjusted";
    path: string;
    from: number;
    to: number;
}
/** The file does not say it, or names an option that is gone: the usual value takes its place. */
 | {
    kind: "filled";
    path: string;
}
/** Drawn by a newer version than the one it was saved with. */
 | {
    kind: "improved";
    path: string;
    piece: string;
    from: number;
    to: number;
}
/** Kept as it was, but it cannot be drawn. */
 | {
    kind: "unavailable";
    path: string;
    piece: string;
    reason: "unknown" | "newer";
};
export type Opened = {
    ok: true;
    project: Project;
    notices: readonly Notice[];
}
/** Saved by a later app. Opening it would lose what this one does not understand. */
 | {
    ok: false;
    reason: "newer";
    schema: number;
} | {
    ok: false;
    reason: "damaged";
    path: string;
    message: string;
};
export declare const saveProject: (project: Project) => string;
/** Reads a file nobody has checked. Either all of it opens or nothing does, and it never throws. */
export declare function openProject(text: string, catalog: Catalog): Opened;
/** The values of a piece as this app can draw them, and the version that draws them. */
export declare function fit<T extends Background | Effect>({ id, version, variant }: {
    id: string;
    version: number;
    variant: string;
}, saved: Readonly<Record<string, Value>>, path: string, pieces: Readonly<Record<string, T>>, notices: Notice[]): {
    version: number;
    values: Record<string, Value>;
};
/** What cannot be animated goes in whole steps: half a turn would break the loop. */
export declare function fitNumber(value: number, { min, max, step, animatable }: Extract<Control, {
    kind: "number";
}>): number;
