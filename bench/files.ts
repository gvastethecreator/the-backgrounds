/** Files invented for the tests: nobody's photos. */
import { crc32, deflateSync } from "node:zlib";
import type { MediaFile } from "../engine/player/plan.ts";

export type Color = readonly [r: number, g: number, b: number, a: number];

/** A PNG written here, so that no browser has touched its colors. */
export function pngOf(width: number, height: number, at: (x: number, y: number) => Color): MediaFile {
  const rows = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) rows.set(at(x, y), y * (width * 4 + 1) + 1 + x * 4);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  // 8 bits, color with opacity.
  header.set([8, 6], 8);
  const chunk = (name: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(name), data]);
    const [size, crc] = [Buffer.alloc(4), Buffer.alloc(4)];
    size.writeUInt32BE(data.length);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([size, body, crc]);
  };
  const file = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  return { src: `data:image/png;base64,${file.toString("base64")}` };
}

/** Twelve flat colors in three rows, all different, so that a turned or mirrored picture is another one. */
export const PATCHES: readonly Color[] = [
  [255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255], [255, 255, 255, 255],
  [128, 128, 128, 255], [64, 64, 64, 255], [12, 12, 12, 255], [200, 120, 40, 255],
  [255, 255, 255, 128], [255, 80, 0, 64], [90, 180, 220, 255], [40, 0, 90, 255],
];
export const patchAt = (u: number, v: number) => PATCHES[Math.floor(v * 3) * 4 + Math.floor(u * 4)]!;

/** 3:2, like a photo. */
export const chart = (width = 600, height = 400) =>
  pngOf(width, height, (x, y) => patchAt((x + 0.5) / width, (y + 0.5) / height));
