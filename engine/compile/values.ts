import type {
  Background, Control, Effect, NumberParam, Point, Stop, Use, Value, Values,
} from "../contract.ts";

/** The value of every control of a piece: what was set, within its limits, or its default. */
export function valuesOf({ definition, values = {} }: Use<Background | Effect>): Values {
  const known = definition.controls;
  for (const name in values) {
    if (!Object.hasOwn(known, name)) throw new Error(`${definition.label} has no control called "${name}".`);
  }
  return Object.fromEntries(
    Object.entries(known).map(([name, control]) => [name, settled(control, values[name])]),
  );
}

function settled(control: Control, value: Value = control.default): Value {
  if (control.kind === "choice") return Object.hasOwn(control.options, String(value)) ? value : control.default;
  if (control.kind === "point") {
    const [x, y] = value as Point;
    return [within(x, 0, 100, control.default[0]), within(y, 0, 100, control.default[1])];
  }
  if (control.kind !== "number") return value;
  return within(value, control.min, control.max, control.default);
}

const within = (value: unknown, min: number, max: number, usual: number) =>
  clamp(Number.isFinite(value) ? Number(value) : usual, min, max);

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** A number as the shader gets it: `%` as a fraction and `°` in radians. */
export function inShader({ unit }: NumberParam, value: number): number {
  if (unit.startsWith("%")) return value / 100;
  if (unit.startsWith("°")) return (value * Math.PI) / 180;
  return value;
}

const short = (value: number) => Number(value.toPrecision(5));

const lightOf = (hex: string) =>
  [1, 3, 5].map((at) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });

/** `#rrggbb` in linear light. */
export const linearOf = (hex: string) => lightOf(hex).map(short);

/** The stops in order, each as its OKLab color and its place. */
export function stopsOf(stops: readonly Stop[]): number[] {
  if (stops.length < 2) throw new Error("A palette needs at least two stops.");
  return stops
    .toSorted((a, b) => a[0] - b[0])
    .flatMap(([at, hex]) => {
      const [r, g, b] = lightOf(hex) as [number, number, number];
      const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
      const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
      const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
      return [
        0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
        at,
      ].map(short);
    });
}
