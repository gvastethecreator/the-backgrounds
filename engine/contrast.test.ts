import { expect, test } from "vitest";
import { brightnessOf, cellsOf, contrastOf, inkOn, luminanceOf, worstOf } from "./contrast.ts";

/** An image of one color, with a brush to paint on it. */
function image(width: number, height: number, [r, g, b]: readonly [number, number, number]) {
  const pixels = new Uint8Array(width * height * 4);
  const paint = (x: number, y: number, color: readonly [number, number, number]) =>
    pixels.set([...color, 255], (y * width + x) * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) paint(x, y, [r, g, b]);
  return { pixels, paint };
}
const WHITE = luminanceOf(255, 255, 255);
const BLACK = luminanceOf(0, 0, 0);

test("the numbers are those of WCAG", () => {
  expect(contrastOf(WHITE, BLACK)).toBeCloseTo(21, 5);
  expect(contrastOf(BLACK, WHITE)).toBeCloseTo(21, 5);
  // The gray that everybody knows as the lightest one that passes on white.
  expect(contrastOf(luminanceOf(0x76, 0x76, 0x76), WHITE)).toBeCloseTo(4.54, 2);
});

test("a bright line across a dark picture is found, for white text and not for black", () => {
  const { pixels, paint } = image(200, 40, [10, 10, 20]);
  for (let x = 0; x < 200; x++) for (let y = 16; y < 20; y++) paint(x, y, [255, 255, 255]);
  const cells = cellsOf(pixels, 200, 40, 4);
  expect(cells).toHaveLength(500);
  expect(worstOf(cells, WHITE)).toBeCloseTo(1, 5);
  expect(worstOf(cells, BLACK)).toBeLessThan(1.2);
  const { pixels: plain } = image(200, 40, [10, 10, 20]);
  expect(worstOf(cellsOf(plain, 200, 40, 4), WHITE)).toBeGreaterThan(18);
});

test("single bright pixels do not count as a line", () => {
  const { pixels, paint } = image(200, 40, [10, 10, 20]);
  for (let i = 0; i < 40; i++) paint((i * 37) % 200, (i * 11) % 40, [255, 255, 255]);
  expect(worstOf(cellsOf(pixels, 200, 40, 4), WHITE)).toBeGreaterThan(4.5);
});

test("text goes dark on what is bright, and stays as it is in between", () => {
  const on = (gray: number, now: "light" | "dark") => inkOn(brightnessOf([luminanceOf(gray, gray, gray)]), now);
  expect([on(20, "dark"), on(240, "light")]).toEqual(["light", "dark"]);
  // White and black read almost the same on this gray, and on those next to it.
  for (const gray of [116, 120, 124]) expect([on(gray, "light"), on(gray, "dark")]).toEqual(["light", "dark"]);
  // A few bright lines do not make a dark picture bright.
  expect(inkOn(brightnessOf([...Array<number>(8).fill(0.01), 1, 1]), "dark")).toBe("light");
});

test("a picture that does not end in a whole cell counts to its edge", () => {
  const { pixels, paint } = image(10, 6, [0, 0, 0]);
  for (let y = 0; y < 6; y++) for (let x = 8; x < 10; x++) paint(x, y, [255, 255, 255]);
  const cells = cellsOf(pixels, 10, 6, 4);
  expect(cells).toHaveLength(6);
  expect(cells[2]).toBeCloseTo(1, 5);
});
