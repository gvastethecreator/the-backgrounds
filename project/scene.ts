import type { Background, Effect, Scene, Value } from "../engine/contract.ts";
import type { MediaFile } from "../engine/player/plan.ts";
import { find } from "./catalog.ts";
import type { Catalog } from "./catalog.ts";
import type { Project } from "./schema.ts";

/** The address of a file of the person by its id, or undefined if it is not here. */
export type AddressOf = (id: string) => string | undefined;

/**
 * The project as the compiler takes it: without what is hidden or this app does not have. Null if that is the background.
 * `solo`: only that effect, also if it is hidden. `bare`: none. Where a file of the person is not here, the sample shows.
 */
export function sceneOf(
  project: Project,
  catalog: Catalog,
  addressOf: AddressOf,
  { solo = null, bare = false }: { solo?: string | null; bare?: boolean } = {},
): Scene | null {
  const { background, effects, effectsMix = 1, loop } = project;
  const alone = effects.some(({ id }) => id === solo);
  const definition = find(catalog.backgrounds, background);
  if (typeof definition === "string") return null;
  return {
    background: {
      id: background.id,
      definition,
      values: known(definition, background.values, addressOf),
      seed: background.seed,
      brightness: background.brightness,
    },
    effects: (bare ? [] : effects).flatMap(({ id, effect, values, mix, visible }) => {
      const own = find(catalog.effects, effect);
      if (typeof own === "string" || (alone ? id !== solo : !visible)) return [];
      return { id, definition: own, values: known(own, values, addressOf), mix: mix * effectsMix };
    }),
    loop: loop.seconds,
  };
}

/** A file keeps what an older version wrote, and the compiler does not take what it does not know. */
const known = (
  { controls }: Background | Effect,
  values: Readonly<Record<string, Value>>,
  addressOf: AddressOf,
) =>
  Object.fromEntries(
    Object.entries(values)
      .filter(([name]) => Object.hasOwn(controls, name))
      .map(([name, value]) => [name, controls[name]!.kind === "media" ? here(value as MediaFile, addressOf) : value]),
  );

function here({ src: id, seconds }: MediaFile, addressOf: AddressOf): MediaFile {
  const src = id && addressOf(id);
  return src ? { src, ...(seconds && { seconds }) } : { src: "" };
}

/** What a project says of a file of the person. */
export interface OwnFile extends MediaFile {
  /** The one that it had when it was chosen. */
  name?: string | undefined;
  /** Of a video: what it was cut from, to cut it again. */
  clip?: OwnClip | undefined;
}

/** A part of a video of the person, in its seconds. */
export interface OwnClip {
  /** Which one this browser keeps, whole as it came. */
  source: string;
  from: number;
  to: number;
  speed: number;
  /** Seconds in which its end melts into its beginning. Without it, what suits its length. */
  fade?: number | undefined;
}

/** The files of the person that it needs, and the effect that each one is of, if it is not of the background. */
export function filesOf(
  { background, effects }: Pick<Project, "background" | "effects">,
): (OwnFile & { effect?: string })[] {
  const own = (values: Readonly<Record<string, Value>>) =>
    Object.values(values).filter(
      (value): value is OwnFile => typeof value === "object" && "src" in value && value.src !== "",
    );
  return [
    ...own(background.values),
    ...effects.flatMap(({ id, values }) => own(values).map((file) => ({ ...file, effect: id }))),
  ];
}
