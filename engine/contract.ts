/**
 * What a background and an effect declare. The compiler turns them into a plan.
 * How to write one: `shaders/README.md`.
 */
import type { MediaFile } from "./player/plan.ts";

/** A slider. `animatable` means the value can move during a loop without the pattern popping. */
export interface NumberParam {
  kind: "number";
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  default: number;
  animatable: boolean;
  /** The slider counts whole cycles per loop: 0 stands still. The bench turns it on to test the loop. */
  cycles: boolean;
}

/** A list. The chosen option is a plain string at build time, so only its code reaches the GPU. */
export interface ChoiceParam<Option extends string = string> {
  kind: "choice";
  label: string;
  options: Readonly<Record<Option, string>>;
  default: Option;
  animatable: false;
}

/** Position in [0, 1] and sRGB hex color. */
export type Stop = readonly [at: number, color: string];

/** Color stops. In the shader it is a function from [0, 1] to linear color, mixed in OKLab. */
export interface PaletteParam {
  kind: "palette";
  label: string;
  default: readonly Stop[];
  animatable: true;
}

export type Param = NumberParam | ChoiceParam | PaletteParam;

/** One color, sRGB hex. In the shader it is linear light. */
export interface ColorParam {
  kind: "color";
  label: string;
  default: string;
  animatable: true;
}

/** A place in the picture, in percent of each side: 0, 0 is the lower left corner, as in `uv`. */
export type Point = readonly [x: number, y: number];

/** Where something is. One control with two numbers from 0 to 100, and in the shader a `vec2` from 0 to 1. */
export interface PointParam {
  kind: "point";
  label: string;
  default: Point;
  animatable: true;
}

/**
 * A picture or a video of the person. In the shader `$name` is a sampler and `$nameSize()` its shape.
 * Without an address there is no file yet, and a sample takes its place.
 */
export interface MediaParam {
  kind: "media";
  label: string;
  default: MediaFile;
  animatable: false;
}

/** `main` marks the few that matter most: the ones shown first, and the only ones in Easy mode. */
export type Control = (Param | ColorParam | PointParam | MediaParam) & { readonly main?: true };
export type Controls = Readonly<Record<string, Control>>;
export type Value = number | string | Point | MediaFile | readonly Stop[];

type ValueOf<C extends Control> = C extends NumberParam
  ? number
  : C extends ChoiceParam<infer Option>
    ? Option
    : C extends PaletteParam
      ? readonly Stop[]
      : C extends PointParam
        ? Point
        : C extends MediaParam
          ? MediaFile
          : string;
export type Values<C extends Controls = Controls> = { [K in keyof C]: ValueOf<C[K]> };

type Choices<C extends Controls> = {
  [K in keyof C as C[K] extends ChoiceParam ? K : never]: ValueOf<C[K]>;
};

/** Given the options chosen, so that only their code reaches the GPU and the export. */
export type Glsl<C extends Controls = Controls> = string | ((choices: Choices<C>) => string);

export interface PassDefinition<C extends Controls = Controls> {
  name: string;
  /** Defines `vec4 $main(vec2 uv)`. */
  glsl: Glsl<C>;
  /** Sampler → the name of a pass of this piece, or `"input"`: the picture an effect receives. */
  reads?: Record<string, string>;
  /** Texels on the short side. Without it or `cell`, the size of the picture. */
  size?: number;
  /**
   * Instead of `size`: one texel for each cell of this many CSS pixels, width and height.
   * `cellPlace` and `meanLight` of `shaders/lib/cells.ts` know where each cell falls.
   */
  cell?(values: Values<C>): readonly [width: number, height: number];
  /**
   * For a pass that reads itself. It also gets `$<sampler>Age`, the seconds since it was written.
   * With a rate, `uStep` counts its steps; step 0 has nothing to read and must start it.
   */
  memory?: "frame" | { rate: number; warmup: number };
  /**
   * Draws it once, and again only when one of its values or the size changes: for what is costly and
   * does not move. It cannot use the clock nor the inputs, and can only read other passes like it. If
   * it reads a file and the person brings a video, it is drawn every time.
   */
  once?: true;
}

interface Piece<C extends Controls> {
  label: string;
  /** What is seen, or what it does, in one short sentence. The library shows it and searches in it. */
  about: string;
  /** Raise it with any visible change. */
  version: number;
  controls: C;
  /** Drawn before the final step, in this order. */
  passes?: readonly PassDefinition<C>[];
  /** What the final step samples: sampler → pass name, or `"input"` in an effect. */
  reads?: Record<string, string>;
  /** Seconds of the past that a `"frame"` memory still shows with these values. */
  settle?(values: Values<C>): number;
}

/** What is easy to read on a background: dark text on a light one. */
export type Tone = "light" | "dark";

export interface EffectVariant<C extends Controls = Controls> {
  label: string;
  /** Only what differs from the defaults. */
  values: Partial<Values<C>>;
  /** The kind of background it needs under it. Only for one that is lost on the other kind. */
  tone?: Tone;
}

export interface Variant<C extends Controls = Controls> extends EffectVariant<C> {
  tone: Tone;
  /** The composition that suits it best, a whole number. Without it, 0. */
  seed?: number;
}

export interface Background<C extends Controls = Controls> extends Piece<C> {
  family: string;
  /** Seconds one turn of `uPhase` takes. */
  loop: number;
  /** The second shown when nothing may move. */
  still: number;
  /** Whether `uValue` is the hour of whoever looks, 0 to 24, while it plays. */
  clock?(values: Values<C>): boolean;
  /** The first one is what a new background shows. */
  variants: Readonly<Record<string, Variant<C>>>;
  /** Defines `vec4 $background(vec2 uv)`. */
  glsl: Glsl<C>;
}

/** Where an effect enters a stack that already has others, from first to last. */
export const PLACES = [
  "warp", "color", "memory", "focus", "light", "style", "optics", "finish",
] as const;
export type Place = (typeof PLACES)[number];

/**
 * In reads per pixel of the screen: `light`, a few or none; `medium`, up to some 20 or a memory;
 * `heavy`, more. Estimated, not measured.
 */
export type Cost = "light" | "medium" | "heavy";

/**
 * Has `move`, `glsl` or both, and then it moves first. The system adds the mix: it shortens the
 * way of `move`, which faded would show double, and fades `glsl`. One that uses `$mix` in its code
 * applies it itself, there and in nothing else.
 */
export interface Effect<C extends Controls = Controls> extends Piece<C> {
  /** The first one is what a new effect shows: the defaults. */
  variants: Readonly<Record<string, EffectVariant<C>>>;
  place: Place;
  cost: Cost;
  /** Defines `vec2 $move(vec2 uv)`: where to take from what is shown at `uv`. Outside, it mirrors. */
  move?: Glsl<C>;
  /**
   * Defines `vec4 $effect(vec4 color, vec2 uv)`: the new color of that pixel. To look around, add
   * `reads: { picture: "input" }`: it then starts a pass of its own.
   */
  glsl?: Glsl<C>;
}

// Each file is checked against its own controls; whoever holds many of them sees the general type.
export const defineBackground = <const C extends Controls>(definition: Background<C>) =>
  definition as unknown as Background;
export const defineEffect = <const C extends Controls>(definition: Effect<C>) =>
  definition as unknown as Effect;

type NumberOptions = Pick<NumberParam, "min" | "max" | "default"> &
  Partial<Pick<NumberParam, "unit" | "step" | "animatable">>;

/** Marks a control as one of the main ones: `strength: main(percent("Strength", 80))`. */
export const main = <C extends Control>(control: C) => ({ ...control, main: true as const });

/** Units that change on their way to the shader: `%` is a fraction, `°` radians. */
export const number = (label: string, options: NumberOptions): NumberParam => ({
  kind: "number",
  label,
  unit: "",
  step: 0.01,
  animatable: true,
  cycles: false,
  ...options,
});
/** 0 to 100 for the person, 0 to 1 in the shader. */
export const percent = (label: string, value: number, max = 100, min = 0): NumberParam =>
  number(label, { min, max, default: value, unit: "%", step: 1 });
/** A whole number of things. */
export const count = (label: string, value: number, min: number, max: number): NumberParam =>
  number(label, { min, max, default: value, step: 1, animatable: false });
/** Whole turns per loop: 0 stands still. */
export const cycles = (label: string, value: number, max = 4): NumberParam => ({
  ...count(label, value, 0, max),
  unit: "cycles per loop",
  cycles: true,
});
export const choice = <const Option extends string>(
  label: string,
  options: Readonly<Record<Option, string>>,
  value: NoInfer<Option>,
): ChoiceParam<Option> => ({
  kind: "choice",
  label,
  options,
  default: value,
  animatable: false,
});
export const palette = (label: string, stops: readonly Stop[]): PaletteParam => ({
  kind: "palette",
  label,
  default: stops,
  animatable: true,
});
export const color = (label: string, value: string): ColorParam => ({
  kind: "color",
  label,
  default: value,
  animatable: true,
});

/** Where something is, in percent from the lower left corner: `point("Core", 68, 52)`. */
export const point = (label: string, x: number, y: number): PointParam => ({
  kind: "point",
  label,
  default: [x, y],
  animatable: true,
});

/** A file that the person brings: `media("Image or video")`. */
export const media = (label: string): MediaParam => ({
  kind: "media",
  label,
  default: { src: "" },
  animatable: false,
});

/** A piece in use. Its id must be unique in the scene and stay with it when it moves. */
export interface Use<Definition> {
  id: string;
  definition: Definition;
  values?: Readonly<Record<string, Value>>;
}

export interface Scene {
  /** `seed` is a whole number and `brightness` a percentage. Every background has both. */
  background: Use<Background> & { seed?: number; brightness?: number };
  /** In order. `mix`, 0 to 1, blends each one with the picture it received. */
  effects: readonly (Use<Effect> & { mix?: number })[];
  /** Instead of the ones of the background. */
  loop?: number;
  still?: number;
}
