import type { Background, Effect, NumberParam, Stop, Use, Values } from "../contract.js";
/** The value of every control of a piece: what was set, within its limits, or its default. */
export declare function valuesOf({ definition, values }: Use<Background | Effect>): Values;
export declare const clamp: (value: number, min: number, max: number) => number;
/** A number as the shader gets it: `%` as a fraction and `°` in radians. */
export declare function inShader({ unit }: NumberParam, value: number): number;
/** `#rrggbb` in linear light. */
export declare const linearOf: (hex: string) => number[];
/** The stops in order, each as its OKLab color and its place. */
export declare function stopsOf(stops: readonly Stop[]): number[];
