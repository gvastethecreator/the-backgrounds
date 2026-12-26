/** A 4K screen: with more, nobody sees the difference and everybody downloads it. */
const LONGEST = 3840;
/** Of 1. Nobody tells it from the original, and it weighs a fraction. */
const QUALITY = 0.92;

export interface Picture {
  blob: Blob;
  width: number;
  height: number;
}

/**
 * The photo of the person as the engine takes it: upright, in sRGB, no larger than needed, and
 * without what the camera wrote in it, such as the place where it was taken. It never leaves the
 * browser. Rejects if it is not a picture that this browser opens.
 */
export async function readImage(file: Blob, longest = LONGEST): Promise<Picture> {
  const whole = await createImageBitmap(file).catch(() => {
    throw new Error("This browser cannot open that picture.");
  });
  try {
    const scale = Math.min(1, longest / Math.max(whole.width, whole.height));
    const width = Math.max(1, Math.round(whole.width * scale));
    const height = Math.max(1, Math.round(whole.height * scale));
    const canvas = new OffscreenCanvas(width, height);
    const paper = canvas.getContext("2d")!;
    paper.imageSmoothingQuality = "high";
    paper.drawImage(whole, 0, 0, width, height);
    // A browser that does not write WebP gives a PNG, which is larger but right.
    return { blob: await canvas.convertToBlob({ type: "image/webp", quality: QUALITY }), width, height };
  } finally {
    whole.close();
  }
}
