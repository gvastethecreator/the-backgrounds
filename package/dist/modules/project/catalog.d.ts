import type { Background, Effect } from "../engine/contract.js";
/** What this app can draw, by id. */
export interface Catalog {
    backgrounds: Readonly<Record<string, Background>>;
    effects: Readonly<Record<string, Effect>>;
}
/** The piece, or why it cannot be drawn: this app does not have it, or has an older one. */
export declare function find<T extends Background | Effect>(pieces: Readonly<Record<string, T>>, { id, version }: {
    id: string;
    version: number;
}): T | "unknown" | "newer";
