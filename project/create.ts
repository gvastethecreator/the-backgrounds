import type { Background, Effect, Value } from "../engine/contract.ts";
import type { Catalog } from "./catalog.ts";
import { FORMAT, SCHEMA } from "./schema.ts";
import type { BackgroundUse, EffectUse, Page, Project } from "./schema.ts";

export const PAGE: Page = {
  brand: "Your brand",
  links: ["Collection", "Journal", "Contact"],
  title: "Fabric with a memory",
  text: "Small runs of cloth, woven slowly and washed by hand. Every piece is numbered and made to outlive the season.",
  action: "See the collection",
  other: "How it is made",
  ink: "auto",
};

export function createProject(app: string, name: string, catalog: Catalog, id: string): Project {
  const background = useBackground(catalog, id);
  return {
    format: FORMAT,
    schema: SCHEMA,
    app,
    id: crypto.randomUUID(),
    name,
    background,
    effects: [],
    loop: { seconds: catalog.backgrounds[id]!.loop, fps: 30 },
    frame: { width: 1920, height: 1080 },
    page: PAGE,
    view: "both",
  };
}

/**
 * Every value of a piece as one of its variants shows it. Without `variant`, or if it is gone, the first one. The files of the
 * person that there are in `now` stay: they are not part of any look.
 */
export function valuesOfVariant(
  definition: Background | Effect,
  variant?: string,
  now: Readonly<Record<string, Value>> = {},
): Record<string, Value> {
  const known = variant !== undefined && Object.hasOwn(definition.variants, variant);
  const chosen = known ? definition.variants[variant]! : Object.values(definition.variants)[0]!;
  const usual = Object.entries(definition.controls).map(([name, control]) => [name, control.default]);
  const files = Object.entries(now).filter(([name]) => definition.controls[name]?.kind === "media");
  return {
    ...Object.fromEntries(usual),
    ...(chosen.values as Record<string, Value>),
    ...Object.fromEntries(files),
  };
}

/** The composition that the author of a variant chose for it. */
export const seedOfVariant = ({ variants }: Background, variant: string): number =>
  (Object.hasOwn(variants, variant) ? variants[variant]!.seed : undefined) ?? 0;

export function useBackground(catalog: Catalog, id: string, variant?: string): BackgroundUse {
  const definition = catalog.backgrounds[id];
  if (!definition) throw new Error(`There is no background ${id}`);
  const chosen = variant ?? Object.keys(definition.variants)[0]!;
  return {
    id,
    version: definition.version,
    variant: chosen,
    values: valuesOfVariant(definition, chosen),
    seed: seedOfVariant(definition, chosen),
    brightness: 100,
  };
}

export function useEffectPiece(
  id: string,
  definition: Effect,
  variant = Object.keys(definition.variants)[0]!,
): EffectUse {
  return {
    id: crypto.randomUUID(),
    effect: { id, version: definition.version, variant },
    values: valuesOfVariant(definition, variant),
    mix: 1,
    visible: true,
  };
}
