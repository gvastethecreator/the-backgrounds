/** What every player takes for granted, and what `toYuv` writes. */
export const COLORS = {
    primaries: "bt709",
    transfer: "bt709",
    matrix: "bt709",
    fullRange: false,
};
/**
 * RGBA rows as the planes that codecs take (I420, or I420A with `alpha`), in BT.709 with the range of
 * video, 16 to 235. Browsers can do it too, but each one chooses its own matrix, and the marks of the
 * file then say another: that is how a video changes its tint. Both sides are even.
 */
export function toYuv(rows, width, height, alpha, out) {
    const blue = width * height;
    const red = blue + blue / 4;
    const line = width * 4;
    // Fractions of 65,536, for the 219 levels of light and the 224 of each color.
    for (let y = 0; y < height; y += 2)
        for (let x = 0; x < width; x += 2) {
            let r = 0;
            let g = 0;
            let b = 0;
            for (let i = 0; i < 4; i++) {
                const at = (y + (i >> 1)) * line + (x + (i & 1)) * 4;
                const r1 = rows[at];
                const g1 = rows[at + 1];
                const b1 = rows[at + 2];
                r += r1;
                g += g1;
                b += b1;
                out[(y + (i >> 1)) * width + x + (i & 1)] =
                    (r1 * 11966 + g1 * 40254 + b1 * 4064 + 1081344) >> 16;
            }
            // Four pixels share one color.
            const at = (y / 2) * (width / 2) + x / 2;
            out[blue + at] = (r * -6596 + g * -22189 + b * 28785 + 33685504) >> 18;
            out[red + at] = (r * 28784 + g * -26145 + b * -2639 + 33685504) >> 18;
        }
    if (alpha)
        for (let i = 0, at = red + blue / 4; i < blue; i++)
            out[at + i] = rows[i * 4 + 3];
}
