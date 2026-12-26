/** Contrast as WCAG 2 counts it, from 1 to 21. Both in relative luminance, from 0 to 1. */
export declare const contrastOf: (a: number, b: number) => number;
export declare const luminanceOf: (red: number, green: number, blue: number) => number;
/**
 * The mean luminance of each square of `cell` pixels, of an image in RGBA. A letter is read by what is around it: a grain or a
 * spark of one pixel does not hide it, and a bright line does.
 */
export declare function cellsOf(pixels: Uint8Array, width: number, height: number, cell: number): number[];
export type Ink = "light" | "dark";
/** How bright something is, as contrast goes: the mean, in doublings. */
export declare const brightnessOf: (cells: readonly number[]) => number;
/** The color of text that reads best on that brightness. When both read almost the same, the one it has: `now`. */
export declare function inkOn(brightness: number, now: Ink): Ink;
/** The contrast of a text of luminance `ink` where it is hardest to read. */
export declare function worstOf(cells: readonly number[], ink: number): number;
