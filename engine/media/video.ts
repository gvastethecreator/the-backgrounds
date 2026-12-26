/**
 * The video of the person, read and cut in the browser: it never leaves it. It also works in a worker.
 * It needs `mediabunny`, which no export has: an export only carries the clip that comes out.
 */
import {
  ALL_FORMATS, BlobSource, BufferTarget, getFirstEncodableVideoCodec, Input, type InputVideoTrack,
  Mp4OutputFormat, Output, Quality, VideoSample, VideoSampleSink, VideoSampleSource, WebMOutputFormat,
} from "mediabunny";
import { lengthOf } from "./length.ts";
import { COLORS, toYuv } from "./yuv.ts";

/** Behind a page nobody sees more than this, and everybody downloads it. */
const LONGEST = 1920;
const FASTEST = 60;
/** Seconds between two frames that need no other. The nearer, the sooner any frame is found. */
const KEYS = 0.5;

export interface VideoInfo {
  seconds: number;
  width: number;
  height: number;
  fps: number;
  /** It may let see what is behind. */
  alpha: boolean;
}

export interface Cut {
  /** Seconds of the original. */
  from: number;
  to: number;
  /**
   * Seconds in which its end melts into its beginning. The clip is that much shorter, since they
   * play at once. At 0 it just jumps back. Without it, a second, or a quarter of what is short.
   */
  fade?: number;
  /** 2 goes twice as fast. */
  speed?: number;
  /** The most pixels of its long side, and frames per second. */
  longest?: number;
  fps?: number;
  signal?: AbortSignal;
  /** From 0 to 1. */
  onProgress?: (share: number) => void;
}

export interface Clip {
  blob: Blob;
  /** What `MediaFile` asks for: exactly the frames that it has. */
  seconds: number;
  width: number;
  height: number;
  fps: number;
}

/** What there is to know of a video before cutting it. Rejects, with a reason for the person, if it cannot be used. */
export async function readVideo(file: Blob): Promise<VideoInfo> {
  return open(file, async (track) => ({
    seconds: (await track.computeDuration()) - (await track.getFirstTimestamp()),
    width: await track.getDisplayWidth(),
    height: await track.getDisplayHeight(),
    fps: await speedOf(track),
    alpha: await track.canBeTransparent(),
  }));
}

/**
 * A part of a video as a new one, mute, that goes from its last frame to the first without a jump.
 * Frame `i` is exactly the one of its second, however slow this computer is.
 */
export async function cutLoop(file: Blob, cut: Cut): Promise<Clip> {
  const { from, speed = 1, longest = LONGEST, signal, onProgress } = cut;
  return open(file, async (track) => {
    signal?.throwIfAborted();
    const [across, down, alpha] = await Promise.all([
      track.getDisplayWidth(),
      track.getDisplayHeight(),
      track.canBeTransparent(),
    ]);
    const fps = Math.min(cut.fps ?? FASTEST, await speedOf(track));
    const { frames, seconds, melted } = lengthOf(cut, fps);
    const scale = Math.min(1, longest / Math.max(across, down));
    // Codecs join pixels two by two.
    const [width, height] = [across, down].map((side) => Math.max(2, 2 * Math.round((side * scale) / 2))) as [number, number];

    const codec =
      (!alpha && (await getFirstEncodableVideoCodec(["avc"], { width, height, frameRate: fps }))) ||
      (await getFirstEncodableVideoCodec(["vp9"], { width, height, frameRate: fps }));
    if (!codec) throw new Error("This browser cannot write videos.");

    const paper = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true })!;
    paper.imageSmoothingQuality = "high";
    const planes = new Uint8Array(width * height * (alpha ? 2.5 : 1.5));
    const target = new BufferTarget();
    const source = new VideoSampleSource({
      codec,
      alpha: alpha ? "keep" : "discard",
      quality: new Quality("high"),
      keyFrameInterval: KEYS,
      // Without this, the VP9 of Chrome leaves out small things that move over something flat.
      ...(codec === "vp9" && { contentHint: "detail" }),
    });
    const output = new Output({
      // Its index goes first, so that a page plays it before it has all of it.
      format: codec === "avc" ? new Mp4OutputFormat({ fastStart: "in-memory" }) : new WebMOutputFormat(),
      target,
    });
    output.addVideoTrack(source, { frameRate: fps });

    const start = (await track.getFirstTimestamp()) + from;
    // Rounding must never give the frame before.
    const at = (frame: number) => start + ((frame + 0.02) / fps) * speed;
    const sink = new VideoSampleSink(track);
    const every = (first: number, count: number) =>
      sink.samplesAtTimestamps(Array.from({ length: count }, (_, i) => at(first + i)));
    const [body, tail] = [every(0, frames), every(frames, melted)];
    /** The two frames add up, each with its weight, as light through two slides. */
    const draw = async (samples: typeof body, weight: number) => {
      const { value } = await samples.next();
      // Past the last frame there is nothing: what was there stays.
      if (!value) return;
      paper.globalAlpha = weight;
      value.draw(paper, 0, 0, width, height);
      value.close();
    };
    try {
      await output.start();
      for (let i = 0; i < frames; i++) {
        signal?.throwIfAborted();
        const share = i < melted ? i / melted : 1;
        paper.globalCompositeOperation = "copy";
        if (share < 1) {
          await draw(tail, 1 - share);
          paper.globalCompositeOperation = "lighter";
        }
        await draw(body, share);
        const { data } = paper.getImageData(0, 0, width, height);
        toYuv(data, width, height, alpha, planes);
        const sample = new VideoSample(planes, {
          format: alpha ? "I420A" : "I420",
          codedWidth: width,
          codedHeight: height,
          timestamp: i / fps,
          duration: 1 / fps,
          colorSpace: COLORS,
        });
        await source.add(sample);
        sample.close();
        onProgress?.((i + 1) / frames);
      }
      await output.finalize();
    } catch (error) {
      await output.cancel().catch(() => {});
      throw error;
    } finally {
      await Promise.allSettled([body.return(), tail.return()]);
    }
    const type = codec === "avc" ? "video/mp4" : "video/webm";
    return { blob: new Blob([target.buffer!], { type }), seconds, width, height, fps };
  });
}

/** Frames per second, without the noise of a phone that films a little faster and a little slower. */
const speedOf = async (track: InputVideoTrack) =>
  Math.min(FASTEST, (await track.computeFrameRateMetrics()).bestGuessFrameRate);

async function open<T>(file: Blob, work: (track: InputVideoTrack) => Promise<T>): Promise<T> {
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  try {
    const track = (await input.canRead()) ? await input.getPrimaryVideoTrack() : null;
    if (!track) throw new Error("There is no video in that file.");
    if (!(await track.canDecode())) throw new Error("This browser cannot open that kind of video.");
    return await work(track);
  } finally {
    input.dispose();
  }
}
