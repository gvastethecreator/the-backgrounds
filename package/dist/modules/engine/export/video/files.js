import { Mp4OutputFormat, Output, StreamTarget, VideoSample, VideoSampleSource, WebMOutputFormat, } from "mediabunny";
import { COLORS, toYuv } from "../../media/yuv.js";
import { QUALITIES } from "./codec.js";
import { openFile } from "./file.js";
export async function openSink(order) {
    const file = await openFile(order.folder, order.name);
    return order.format === "gif" ? new Gif(file, order) : new Video(file, order);
}
/** MP4 and WebM. */
class Video {
    file;
    order;
    frame;
    source;
    output;
    started;
    drawn = 0;
    packed = 0;
    bytes = 0;
    constructor(file, order) {
        const { format, codec, quality, count, fps, width, height } = order;
        this.file = file;
        this.order = order;
        this.frame = new Uint8Array(width * height * 1.5);
        this.source = new VideoSampleSource({
            codec: codec,
            quality: QUALITIES[quality],
            // In the VP9 of Chrome, fewer small things that move get lost, for about the same weight.
            ...(codec === "vp9" && { contentHint: "detail" }),
            onEncodedPacket: () => void this.packed++,
        });
        this.output = new Output({
            // Its index goes first, so that a web page can play it before it has all of it.
            format: format === "mp4" ? new Mp4OutputFormat({ fastStart: "reserve" }) : new WebMOutputFormat(),
            target: new StreamTarget(new WritableStream({
                write: async ({ data, position }) => {
                    await file.stream.write({ type: "write", data, position });
                    this.bytes = Math.max(this.bytes, position + data.length);
                },
            }), { chunked: true }),
        });
        this.output.addVideoTrack(this.source, { frameRate: fps, maximumPacketCount: count });
        this.started = this.output.start();
    }
    async add(rows) {
        const { width, height, fps } = this.order;
        await this.started;
        toYuv(rows, width, height, false, this.frame);
        const sample = new VideoSample(new VideoFrame(this.frame, {
            format: "I420",
            codedWidth: width,
            codedHeight: height,
            timestamp: Math.round((this.drawn * 1e6) / fps),
            duration: Math.round(1e6 / fps),
            colorSpace: COLORS,
        }));
        this.drawn++;
        try {
            await this.source.add(sample);
        }
        finally {
            sample.close();
        }
    }
    async finish() {
        const { count } = this.order;
        await this.output.finalize();
        if (this.packed !== count)
            throw new Error(`The encoder gave ${this.packed} frames of ${count}`);
        await this.file.stream.close();
        return this.bytes;
    }
    async abort() {
        await this.output.cancel().catch(() => { });
        await this.file.abort();
    }
}
/** Its encoder answers nobody until it ends, so it has a worker of its own. */
class Gif {
    file;
    order;
    worker = new Worker(new URL("./gif-worker.js", import.meta.url), {
        type: "module",
    });
    packed;
    drawn = 0;
    constructor(file, order) {
        this.file = file;
        this.order = order;
        this.packed = new Promise((resolve, reject) => {
            this.worker.addEventListener("message", ({ data }) => data.packed ? resolve(data.packed) : reject(new Error(data.error)));
            this.worker.addEventListener("error", ({ message }) => reject(new Error(message)));
        });
        this.packed.catch(() => { });
        const { width, height, quality } = order;
        this.send({ type: "open", width, height, quality });
    }
    async add(rows) {
        const { fps } = this.order;
        const data = new Uint8ClampedArray(rows);
        // It only knows open and closed. What is open is over black, as in a video.
        for (let at = 3; at < data.length; at += 4)
            data[at] = 255;
        // Hundredths of a second: 30 per second are 3, 4, 3, and the turn lasts what it should.
        const at = (frame) => Math.round((frame * 100) / fps);
        const hundredths = at(this.drawn + 1) - at(this.drawn);
        this.drawn++;
        this.send({ type: "frame", data, delay: hundredths * 10 }, [data.buffer]);
    }
    async finish() {
        this.send({ type: "finish" });
        const packed = await this.packed;
        await this.file.stream.write(packed);
        await this.file.stream.close();
        this.worker.terminate();
        return packed.byteLength;
    }
    async abort() {
        this.worker.terminate();
        await this.file.abort();
    }
    send(order, transfer = []) {
        this.worker.postMessage(order, transfer);
    }
}
