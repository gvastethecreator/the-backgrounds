import type { Plan } from "../../player/plan.ts";

export const FORMATS = ["mp4", "webm", "gif"] as const;
export type Format = (typeof FORMATS)[number];
export type Quality = "low" | "medium" | "high";
export type VideoCodec = "avc" | "hevc" | "vp9" | "av1";

interface Size {
  width: number;
  height: number;
  /** Pixels of the file in each one of CSS. */
  density: number;
}

export interface VideoOptions extends Size {
  format: Format;
  quality: Quality;
  fps: number;
}

export interface PictureOptions extends Size {
  type: "png" | "webp";
  quality: Quality;
  /** Seconds. */
  time: number;
}

/**
 * `codec`: this browser cannot encode that format at that size. `limits`: a size, a speed or a length that the format does not
 * take. `failed`: anything else.
 */
export class VideoError extends Error {
  readonly reason: "codec" | "limits" | "failed";
  constructor(reason: VideoError["reason"], message: string) {
    super(message);
    this.name = "VideoError";
    this.reason = reason;
  }
}

/** What the worker needs to know. */
export interface VideoOrder extends VideoOptions {
  kind: "video";
  plan: Plan;
  /** Frames of the loop. */
  count: number;
  codec: VideoCodec | null;
  folder: FileSystemDirectoryHandle;
  name: string;
}
export type Order = VideoOrder | ({ kind: "picture"; plan: Plan } & PictureOptions);
export type News =
  | { type: "progress"; share: number }
  | { type: "done"; value: Blob | number }
  | { type: "failed"; error: unknown };

/** A GIF counts time in hundredths of a second, and browsers slow down what lasts less than two. */
const GIF_FPS = 50;
/** The encoder holds every frame at once. */
const GIF_BYTES = 2 ** 30;

/** Whole frames: the loop lasts exactly `count / fps`. */
export const countOf = (seconds: number, fps: number): number =>
  Math.max(2, Math.round(seconds * fps));

async function choose(
  seconds: number,
  { format, width, height, fps }: VideoOptions,
): Promise<VideoCodec | null> {
  const refuse = (message: string) => {
    throw new VideoError("limits", message);
  };
  if (format === "gif") {
    const count = countOf(seconds, fps);
    if (fps > GIF_FPS) refuse(`A GIF cannot go faster than ${GIF_FPS} frames per second`);
    // Four bytes of color, and one of the palette.
    if (width * height * count * 5 > GIF_BYTES)
      refuse(`A GIF of ${count} frames at ${width} × ${height} does not fit in memory`);
    return null;
  }
  const { findCodec } = await import("./codec.ts");
  const codec = await findCodec(format, width, height, fps);
  if (!codec)
    throw new VideoError(
      "codec",
      `This browser cannot encode ${format.toUpperCase()} at ${width} × ${height}, ${fps} frames per second`,
    );
  return codec;
}

/** Why it could not be recorded, to say it before the person presses the button, or null if it can. */
export const whyNot = (seconds: number, options: VideoOptions): Promise<VideoError | null> =>
  choose(seconds, options).then(
    () => null,
    (error: unknown) => error as VideoError,
  );

/**
 * Draws one loop frame by frame and writes it into `folder`. The last frame goes on to the first without repeating it. Gives
 * the bytes. If `signal` stops it, what it has written stays in `folder`, which is for one export. With a video of the person
 * it only goes on while its tab is in sight.
 */
export async function record(
  plan: Plan,
  options: VideoOptions,
  to: {
    folder: FileSystemDirectoryHandle;
    name: string;
    signal: AbortSignal;
    onProgress(share: number): void;
  },
): Promise<number> {
  const codec = await choose(plan.loop, options);
  const { folder, name, signal, onProgress } = to;
  const count = countOf(plan.loop, options.fps);
  const order: Order = { kind: "video", plan, ...options, count, codec, folder, name };
  return (await send(order, signal, onProgress)) as number;
}

/** One moment, at any size. */
export const picture = async (
  plan: Plan,
  options: PictureOptions,
  signal: AbortSignal,
): Promise<Blob> => (await send({ kind: "picture", plan, ...options }, signal)) as Blob;

async function send(
  order: Order,
  signal: AbortSignal,
  onProgress?: (share: number) => void,
): Promise<Blob | number> {
  signal.throwIfAborted();
  // Only a page can open the files of the person. Everything else has a worker of its own.
  if (order.plan.media) {
    const { draw } = await import("./draw.ts");
    return new Promise((resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason));
      draw(order, (share) => onProgress?.(share), signal).then(resolve, reject);
    });
  }
  const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  try {
    return await new Promise((resolve, reject) => {
      worker.addEventListener("message", ({ data }: MessageEvent<News>) => {
        if (data.type === "progress") onProgress?.(data.share);
        else if (data.type === "done") resolve(data.value);
        else reject(data.error);
      });
      worker.addEventListener("error", ({ message }) => reject(new VideoError("failed", message)));
      signal.addEventListener("abort", () => reject(signal.reason));
      worker.postMessage(order);
    });
  } finally {
    // With it goes everything it had in the graphics card.
    worker.terminate();
  }
}
