import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Background, Effect, Scene, Tone, Use, Value } from "../engine/contract.ts";

const here = import.meta.dirname;
const FOLDERS = {
  background: [resolve(here, "../shaders/backgrounds"), resolve(here, "fixtures")],
  effect: [resolve(here, "../shaders/effects")],
};

async function load(kind: keyof typeof FOLDERS, id: string): Promise<unknown> {
  const file = FOLDERS[kind].map((folder) => `${folder}/${id}.ts`).find((path) => existsSync(path));
  if (!file) throw new Error(`There is no ${kind} called "${id}".`);
  return ((await import(pathToFileURL(file).href)) as { default: unknown }).default;
}

export const loadBackground = (id: string) => load("background", id) as Promise<Background>;
export const loadEffect = (id: string) => load("effect", id) as Promise<Effect>;

export const isEffect = (id: string) => FOLDERS.effect.some((f) => existsSync(`${f}/${id}.ts`));

/** The ids of what the person can choose: everything in `shaders/`. */
export const allPieces = () =>
  [FOLDERS.background[0]!, FOLDERS.effect[0]!]
    .filter((folder) => existsSync(folder))
    .flatMap((folder) => readdirSync(folder))
    .filter((file) => file.endsWith(".ts"))
    .map((file) => file.slice(0, -3));

export type EffectUse = Use<Effect> & { mix?: number };

/** An effect as one of its variants shows it, or the first one. */
export const effectOf = (
  id: string,
  definition: Effect,
  variant?: string,
  values: Record<string, Value> = {},
): EffectUse => ({
  id,
  definition,
  values: { ...variantOf(definition, variant).values, ...values } as Record<string, Value>,
});

function variantOf<V>(
  { label, variants }: { label: string; variants: Readonly<Record<string, V>> },
  name = Object.keys(variants)[0]!,
): V {
  const found = variants[name];
  if (found) return found;
  throw new Error(`${label} has no variant "${name}". It has: ${Object.keys(variants).join(", ")}.`);
}

/** The variant to show something on: the first one, or the first one with that tone. */
export const groundOf = ({ variants }: Background, tone?: Tone): string =>
  Object.keys(variants).find((name) => !tone || variants[name]!.tone === tone) ??
  Object.keys(variants)[0]!;

/** A background as one of its variants shows it. Without `seed`, with its own. */
export function sceneOf(
  id: string,
  definition: Background,
  variant?: string,
  values: Record<string, Value> = {},
  effects: readonly EffectUse[] = [],
  seed?: number,
): Scene {
  const found = variantOf(definition, variant);
  return {
    background: {
      id,
      definition,
      values: { ...found.values, ...values } as Record<string, Value>,
      seed: seed ?? found.seed ?? 0,
    },
    effects,
  };
}
