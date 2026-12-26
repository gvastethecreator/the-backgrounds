/** A background without its compiler: every combination of its options comes compiled, and here it gets its values. */
import { clamp, inShader, linearOf, stopsOf, valuesOf } from "../../engine/compile/values.ts";
import type { Background, Control, Effect as Definition, Stop, Tone, Value, Values } from "../../engine/contract.ts";
import type { Pass, Plan } from "../../engine/player/plan.ts";

/** What every background has, besides its own controls. */
export interface Look<Variant extends string = string> {
  /** In drawing order. Repeat an effect or replace the list while the background plays. */
  effects?: readonly Effect[] | undefined;
  /** One of its ready-made looks. The controls go over it. Without it, the first one. */
  variant?: Variant | undefined;
  /** A whole number: each one is another composition. Without it, the one that suits the variant. */
  seed?: number | undefined;
  /** 0 to 200 %. */
  brightness?: number | undefined;
  /** Seconds until it repeats: more is slower. */
  loop?: number | undefined;
}

/** One call to an imported effect. The compiler travels with the effects. */
export interface Effect {
  readonly name: string;
  readonly options: Readonly<Record<string, unknown>>;
  definition(): Definition;
  compose(base: Plan, seed: number, effects: readonly Effect[]): Plan;
}

/** A background, as `the-backgrounds/<id>` gives it. */
export interface Piece<Controls = object, Variant extends string = string> {
  readonly label: string;
  /** What is seen, in one sentence. */
  readonly about: string;
  /** Its controls with their names, limits and options, for a panel of your own. */
  readonly controls: Readonly<Record<string, Control>>;
  readonly variants: Readonly<
    Record<Variant, { label: string; tone: Tone; values: Partial<Controls>; seed?: number }>
  >;
  /** For the player. What is inside can change in any version. */
  readonly drawing: Drawing;
}

export interface Drawing extends Pick<Plan, "loop" | "still"> {
  /** The controls that choose the code. */
  choices: readonly string[];
  /** `@colors@` is how many stops that palette has. */
  shaders: readonly string[];
  /** The passes for each combination of `choices`: the options, with commas between them. */
  looks: Readonly<Record<string, readonly CompiledPass[]>>;
  cells?: Readonly<Record<string, (values: Values) => readonly [width: number, height: number]>>;
  clock?: Background["clock"];
  settle?: Background["settle"];
}

export interface CompiledPass extends Omit<Pass, "values" | "cell"> {
  /** The uniforms it takes: a prefix of two letters and the control. */
  names: readonly string[];
  /** Which one of `cells` gives its size. */
  cell?: string;
}

/** The names of `Look`. No control can have them. */
export const LOOK = ["variant", "seed", "brightness", "loop"] as const satisfies (keyof Look)[];

/** A look with the controls of any piece. */
export type AnyLook = Look & Readonly<Record<string, unknown>>;

export function variantOf<T>({ label, variants }: { label: string; variants: Readonly<Record<string, T>> }, name = Object.keys(variants)[0]!): T {
  if (Object.hasOwn(variants, name)) return variants[name]!;
  throw new Error(`${label} has no variant "${name}". It has: ${Object.keys(variants).join(", ")}.`);
}

/** The very plan that `compile` gives for the same values. */
export function planOf(piece: Piece, look: AnyLook = {}): Plan {
  const { controls, drawing } = piece;
  const { variant, seed, effects, brightness = 100, loop = drawing.loop, ...own } = look;
  const base = variantOf(piece, variant);
  const values = valuesOf({ id: "", definition: piece as unknown as Background, values: overrides(controls, base.values, own) });
  const uniform = (name: string): number | number[] => {
    if (name === "brightness") return clamp(brightness, 0, 200) / 100;
    if (name === "seedValue") return seed ?? base.seed ?? 0;
    const control = controls[name];
    if (!control) return stopsOf(values[name.slice(0, -"Stops".length)] as readonly Stop[]);
    if (control.kind === "number") return inShader(control, Number(values[name]));
    if (control.kind === "color") return linearOf(String(values[name]));
    return (values[name] as readonly number[]).map((side) => side / 100);
  };

  const passes = drawing.looks[drawing.choices.map((name) => values[name]).join()]!;
  const shaders = [...new Set(passes.map(({ shader }) => shader))];
  const plan: Plan = {
    shaders: shaders.map((shader) =>
      drawing.shaders[shader]!.replace(/@(\w+)@/g, (_, name: string) =>
        String((values[name] as readonly Stop[]).length),
      ),
    ),
    passes: passes.map(({ shader, names, cell, ...pass }) => ({
      shader: shaders.indexOf(shader),
      ...pass,
      values: Object.fromEntries(names.map((name) => [name, uniform(name.slice(2))])),
      ...(cell && { cell: drawing.cells![cell]!(values) }),
    })),
    loop,
    still: drawing.still,
    ...(drawing.clock?.(values) && { clock: true }),
    settle: drawing.settle?.(values) ?? 0,
  };
  return effects?.length ? effects[0]!.compose(plan, seed ?? base.seed ?? 0, effects) : plan;
}

function hexOf(color: unknown): string {
  const text = String(color);
  if (/^#[\da-f]{6}$/i.test(text)) return text;
  if (/^#[\da-f]{3}$/i.test(text)) return text.replace(/\w/g, "$&$&");
  throw new Error(`"${text}" is not a color for a background: write it as #rrggbb.`);
}

/**
 * A color for before the first picture, and for where there is no WebGL2: the darkest one of its palette, or the lightest
 * one where the text goes dark. So what is written over it can be read. Never throws: a page draws it.
 */
export function fallbackOf(piece: Piece, look: AnyLook = {}): string {
  const { tone, values } = { ...Object.values(piece.variants)[0]!, ...piece.variants[look.variant!] };
  const palette = Object.entries(piece.controls).find(([, { kind }]) => kind === "palette");
  if (!palette) return tone === "dark" ? "#111" : "#eee";
  const [name, { default: usual }] = palette;
  const stops = (look[name] ?? (values as Values)[name] ?? usual) as readonly Stop[];
  const light = (hex: string) =>
    [0.3, 0.6, 0.1].reduce((sum, part, i) => sum + part * parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16), 0);
  const sorted = stops.map(([, hex]) => hex).toSorted((a, b) => light(a) - light(b));
  return sorted.at(tone === "dark" ? 0 : -1) ?? "";
}

export function overrides(controls: Piece["controls"], base: object, own: Readonly<Record<string, unknown>>) {
  const set: Record<string, Value> = { ...base };
  // Something undefined is something not said.
  for (const name in own) if (own[name] !== undefined) set[name] = own[name] as Value;
  for (const name in set) {
    const kind = controls[name]?.kind;
    if (kind === "color") set[name] = hexOf(set[name]);
    if (kind === "palette") set[name] = (set[name] as readonly Stop[]).map(([at, hex]) => [at, hexOf(hex)] as const);
  }
  return set;
}
