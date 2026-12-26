/** Contrast as WCAG 2 counts it, from 1 to 21. Both in relative luminance, from 0 to 1. */
export const contrastOf = (a: number, b: number): number =>
  (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

const LINEAR = Float32Array.from({ length: 256 }, (_, value) => {
  const share = value / 255;
  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
});

export const luminanceOf = (red: number, green: number, blue: number): number =>
  0.2126 * LINEAR[red]! + 0.7152 * LINEAR[green]! + 0.0722 * LINEAR[blue]!;

/**
 * The mean luminance of each square of `cell` pixels, of an image in RGBA. A letter is read by what is around it: a grain or a
 * spark of one pixel does not hide it, and a bright line does.
 */
export function cellsOf(pixels: Uint8Array, width: number, height: number, cell: number): number[] {
  const cells: number[] = [];
  for (let top = 0; top < height; top += cell) {
    for (let left = 0; left < width; left += cell) {
      let sum = 0;
      let count = 0;
      for (let y = top; y < Math.min(top + cell, height); y++) {
        for (let x = left; x < Math.min(left + cell, width); x++) {
          const at = (y * width + x) * 4;
          sum += luminanceOf(pixels[at]!, pixels[at + 1]!, pixels[at + 2]!);
          count++;
        }
      }
      cells.push(sum / count);
    }
  }
  return cells;
}

export type Ink = "light" | "dark";
/** Half way, as contrast goes, between the two colors that a text can have: white, and an almost black `#0b0b0d`. */
const HALF = (Math.log2(1 + 0.05) + Math.log2(luminanceOf(11, 11, 13) + 0.05)) / 2;
/** How much brighter or darker than that it has to be, in doublings, for the text to change: a fifth more of contrast. */
const MARGIN = Math.log2(1.2) / 2;

/** How bright something is, as contrast goes: the mean, in doublings. */
export const brightnessOf = (cells: readonly number[]): number =>
  cells.reduce((sum, cell) => sum + Math.log2(cell + 0.05), 0) / cells.length;

/** The color of text that reads best on that brightness. When both read almost the same, the one it has: `now`. */
export function inkOn(brightness: number, now: Ink): Ink {
  if (Math.abs(brightness - HALF) < MARGIN) return now;
  return brightness > HALF ? "dark" : "light";
}

/** One cell in a hundred may be worse than this: less than a letter of a long text. */
const SPARED = 0.01;

/** The contrast of a text of luminance `ink` where it is hardest to read. */
export function worstOf(cells: readonly number[], ink: number): number {
  const all = cells.map((cell) => contrastOf(cell, ink)).sort((a, b) => a - b);
  return all[Math.floor(all.length * SPARED)] ?? 21;
}
