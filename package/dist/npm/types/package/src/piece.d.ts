import type { Background, Control, Tone, Values } from "../../engine/contract.js";
import type { Pass, Plan } from "../../engine/player/plan.js";
/** What every background has, besides its own controls. */
export interface Look<Variant extends string = string> {
    /** One of its ready-made looks. The controls go over it. Without it, the first one. */
    variant?: Variant | undefined;
    /** A whole number: each one is another composition. Without it, the one that suits the variant. */
    seed?: number | undefined;
    /** 0 to 200 %. */
    brightness?: number | undefined;
    /** Seconds until it repeats: more is slower. */
    loop?: number | undefined;
}
/** A background, as `the-backgrounds/<id>` gives it. */
export interface Piece<Controls = object, Variant extends string = string> {
    readonly label: string;
    /** What is seen, in one sentence. */
    readonly about: string;
    /** Its controls with their names, limits and options, for a panel of your own. */
    readonly controls: Readonly<Record<string, Control>>;
    readonly variants: Readonly<Record<Variant, {
        label: string;
        tone: Tone;
        values: Partial<Controls>;
        seed?: number;
    }>>;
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
export declare const LOOK: ["variant", "seed", "brightness", "loop"];
/** A look with the controls of any piece. */
export type AnyLook = Look & Readonly<Record<string, unknown>>;
/** The very plan that `compile` gives for the same values. */
export declare function planOf(piece: Piece, look?: AnyLook): Plan;
/**
 * A color for before the first picture, and for where there is no WebGL2: the darkest one of its palette, or the lightest
 * one where the text goes dark. So what is written over it can be read. Never throws: a page draws it.
 */
export declare function fallbackOf(piece: Piece, look?: AnyLook): string;
