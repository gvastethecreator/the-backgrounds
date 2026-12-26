export const FORMATS = ["mp4", "webm", "gif"];
/**
 * `codec`: this browser cannot encode that format at that size. `limits`: a size, a speed or a length that the format does not
 * take. `failed`: anything else.
 */
export class VideoError extends Error {
    reason;
    constructor(reason, message) {
        super(message);
        this.name = "VideoError";
        this.reason = reason;
    }
}
/** A GIF counts time in hundredths of a second, and browsers slow down what lasts less than two. */
const GIF_FPS = 50;
/** The encoder holds every frame at once. */
const GIF_BYTES = 2 ** 30;
/** Whole frames: the loop lasts exactly `count / fps`. */
export const countOf = (seconds, fps) => Math.max(2, Math.round(seconds * fps));
async function choose(seconds, { format, width, height, fps }) {
    const refuse = (message) => {
        throw new VideoError("limits", message);
    };
    if (format === "gif") {
        const count = countOf(seconds, fps);
        if (fps > GIF_FPS)
            refuse(`A GIF cannot go faster than ${GIF_FPS} frames per second`);
        // Four bytes of color, and one of the palette.
        if (width * height * count * 5 > GIF_BYTES)
            refuse(`A GIF of ${count} frames at ${width} × ${height} does not fit in memory`);
        return null;
    }
    const { findCodec } = await import("./codec.js");
    const codec = await findCodec(format, width, height, fps);
    if (!codec)
        throw new VideoError("codec", `This browser cannot encode ${format.toUpperCase()} at ${width} × ${height}, ${fps} frames per second`);
    return codec;
}
/** Why it could not be recorded, to say it before the person presses the button, or null if it can. */
export const whyNot = (seconds, options) => choose(seconds, options).then(() => null, (error) => error);
/**
 * Draws one loop frame by frame and writes it into `folder`. The last frame goes on to the first without repeating it. Gives
 * the bytes. If `signal` stops it, what it has written stays in `folder`, which is for one export. With a video of the person
 * it only goes on while its tab is in sight.
 */
export async function record(plan, options, to) {
    const codec = await choose(plan.loop, options);
    const { folder, name, signal, onProgress } = to;
    const count = countOf(plan.loop, options.fps);
    const order = { kind: "video", plan, ...options, count, codec, folder, name };
    return (await send(order, signal, onProgress));
}
/** One moment, at any size. */
export const picture = async (plan, options, signal) => (await send({ kind: "picture", plan, ...options }, signal));
async function send(order, signal, onProgress) {
    signal.throwIfAborted();
    // Only a page can open the files of the person. Everything else has a worker of its own.
    if (order.plan.media) {
        const { draw } = await import("./draw.js");
        return new Promise((resolve, reject) => {
            signal.addEventListener("abort", () => reject(signal.reason));
            draw(order, (share) => onProgress?.(share), signal).then(resolve, reject);
        });
    }
    const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
    try {
        return await new Promise((resolve, reject) => {
            worker.addEventListener("message", ({ data }) => {
                if (data.type === "progress")
                    onProgress?.(data.share);
                else if (data.type === "done")
                    resolve(data.value);
                else
                    reject(data.error);
            });
            worker.addEventListener("error", ({ message }) => reject(new VideoError("failed", message)));
            signal.addEventListener("abort", () => reject(signal.reason));
            worker.postMessage(order);
        });
    }
    finally {
        // With it goes everything it had in the graphics card.
        worker.terminate();
    }
}
