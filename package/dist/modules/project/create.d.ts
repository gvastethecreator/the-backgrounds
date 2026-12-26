import type { Background, Effect, Value } from "../engine/contract.js";
import type { Catalog } from "./catalog.js";
import type { BackgroundUse, EffectUse, Page, Project } from "./schema.js";
export declare const PAGE: Page;
export declare function createProject(app: string, name: string, catalog: Catalog, id: string): Project;
/**
 * Every value of a piece as one of its variants shows it. Without `variant`, or if it is gone, the first one. The files of the
 * person that there are in `now` stay: they are not part of any look.
 */
export declare function valuesOfVariant(definition: Background | Effect, variant?: string, now?: Readonly<Record<string, Value>>): Record<string, Value>;
/** The composition that the author of a variant chose for it. */
export declare const seedOfVariant: ({ variants }: Background, variant: string) => number;
export declare function useBackground(catalog: Catalog, id: string, variant?: string): BackgroundUse;
export declare function useEffectPiece(id: string, definition: Effect, variant?: string): EffectUse;
