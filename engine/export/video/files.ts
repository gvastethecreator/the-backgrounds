import {
  Mp4OutputFormat,
  Output,
  StreamTarget,
  VideoSample,
  VideoSampleSource,
  WebMOutputFormat,
} from "mediabunny";
import type { StreamTargetChunk } from "mediabunny";
import { COLORS, toYuv } from "../../media/yuv.ts";
import { QUALITIES } from "./codec.ts";
import { openFile } from "./file.ts";
import type { SafeFile } from "./file.ts";
import type { GifNews, GifOrder } from "./gif-worker.ts";
import type { VideoOrder } from "./record.ts";

/** Where the frames of the loop go, in order. */
export interface Sink {
  /** RGBA from the upper left corner. Whatever it needs of the rows, it copies before it answers. */
  add(rows: Uint8Array): Promise<void>;
  /** Everything is in its file. Gives the bytes. */
  finish(): Promise<number>;
  /** It is no longer wanted: takes away what it has written. */
  abort(): Promise<void>;
}

export async function openSink(order: VideoOrder): Promise<Sink> {
  const file = await openFile(order.folder, order.name);
  return order.format === "gif" ? new Gif(file, order) : new Video(file, order);
}

/** MP4 and WebM. */
class Video implements Sink {
  private readonly file: SafeFile;
  private readonly order: VideoOrder;
  private readonly frame: Uint8Array<ArrayBuffer>;
  private readonly source: VideoSampleSource;
  private readonly output: Output;
  private readonly started: Promise<void>;
  private drawn = 0;
  private packed = 0;
  private bytes = 0;

  constructor(file: SafeFile, order: VideoOrder) {
    const { format, codec, quality, count, fps, width, height } = order;
    this.file = file;
    this.order = order;
    this.frame = new Uint8Array(width * height * 1.5);
    this.source = new VideoSampleSource({
      codec: codec!,
      quality: QUALITIES[quality],
      // In the VP9 of Chrome, fewer small things that move get lost, for about the same weight.
      ...(codec === "vp9" && { contentHint: "detail" }),
      onEncodedPacket: () => void this.packed++,
    });
    this.output = new Output({
      // Its index goes first, so that a web page can play it before it has all of it.
      format:
        format === "mp4" ? new Mp4OutputFormat({ fastStart: "reserve" }) : new WebMOutputFormat(),
      target: new StreamTarget(
        new WritableStream<StreamTargetChunk>({
          write: async ({ data, position }) => {
            await file.stream.write({ type: "write", data, position });
            this.bytes = Math.max(this.bytes, position + data.length);
          },
        }),
        { chunked: true },
      ),
    });
    this.output.addVideoTrack(this.source, { frameRate: fps, maximumPacketCount: count });
    this.started = this.output.start();
  }

  async add(rows: Uint8Array): Promise<void> {
    const { width, height, fps } = this.order;
    await this.started;
    toYuv(rows, width, height, false, this.frame);
    const sample = new VideoSample(
      new VideoFrame(this.frame, {
        format: "I420",
        codedWidth: width,
        codedHeight: height,
        timestamp: Math.round((this.drawn * 1e6) / fps),
        duration: Math.round(1e6 / fps),
        colorSpace: COLORS,
      }),
    );
    this.drawn++;
    try {
      await this.source.add(sample);
    } finally {
      sample.close();
    }
  }

  async finish(): Promise<number> {
    const { count } = this.order;
    await this.output.finalize();
    if (this.packed !== count)
      throw new Error(`The encoder gave ${this.packed} frames of ${count}`);
    await this.file.stream.close();
    return this.bytes;
  }

  async abort(): Promise<void> {
    await this.output.cancel().catch(() => {});
    await this.file.abort();
  }
}

/** Its encoder answers nobody until it ends, so it has a worker of its own. */
class Gif implements Sink {
  private readonly file: SafeFile;
  private readonly order: VideoOrder;
  private readonly worker = new Worker(new URL("./gif-worker.ts", import.meta.url), {
    type: "module",
  });
  private readonly packed: Promise<ArrayBuffer>;
  private drawn = 0;

  constructor(file: SafeFile, order: VideoOrder) {
    this.file = file;
    this.order = order;
    this.packed = new Promise((resolve, reject) => {
      this.worker.addEventListener("message", ({ data }: MessageEvent<GifNews>) =>
        data.packed ? resolve(data.packed) : reject(new Error(data.error)),
      );
      this.worker.addEventListener("error", ({ message }) => reject(new Error(message)));
    });
    this.packed.catch(() => {});
    const { width, height, quality } = order;
    this.send({ type: "open", width, height, quality });
  }

  async add(rows: Uint8Array): Promise<void> {
    const { fps } = this.order;
    const data = new Uint8ClampedArray(rows);
    // It only knows open and closed. What is open is over black, as in a video.
    for (let at = 3; at < data.length; at += 4) data[at] = 255;
    // Hundredths of a second: 30 per second are 3, 4, 3, and the turn lasts what it should.
    const at = (frame: number) => Math.round((frame * 100) / fps);
    const hundredths = at(this.drawn + 1) - at(this.drawn);
    this.drawn++;
    this.send({ type: "frame", data, delay: hundredths * 10 }, [data.buffer]);
  }

  async finish(): Promise<number> {
    this.send({ type: "finish" });
    const packed = await this.packed;
    await this.file.stream.write(packed);
    await this.file.stream.close();
    this.worker.terminate();
    return packed.byteLength;
  }

  async abort(): Promise<void> {
    this.worker.terminate();
    await this.file.abort();
  }

  private send(order: GifOrder, transfer: Transferable[] = []): void {
    this.worker.postMessage(order, transfer);
  }
}
