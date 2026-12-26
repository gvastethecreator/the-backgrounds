/** What the tests of the person's photos and videos do inside the browser. */
import {
  BufferTarget, Output, Quality, VideoSample, VideoSampleSource, WebMOutputFormat,
} from "mediabunny";
import { packMedia } from "../engine/export/media.ts";
import { readImage } from "../engine/media/image.ts";
import { type Cut, cutLoop, readVideo } from "../engine/media/video.ts";
import { COLORS, toYuv } from "../engine/media/yuv.ts";
import { mount, type Player } from "../engine/player/mount.ts";
import type { MediaFile, Plan } from "../engine/player/plan.ts";

const addressOf = (blob: Blob) =>
  new Promise<string>((done) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result as string);
    reader.readAsDataURL(blob);
  });
const blobOf = async (src: string) => (await fetch(src)).blob();

const WIDTH = 640;
const HEIGHT = 360;
/** The number of a frame goes in it, as this many squares in its upper left corner, white for 1. */
const BITS = 9;
const SIDE = 32;

/**
 * A video written frame by frame: `code` has the number of each one and flat colors below, `slide` a
 * soft light that crosses the picture and never comes back, and `open` a red bar on nothing.
 */
async function film(kind: "code" | "slide" | "open", seconds: number, fps: number): Promise<MediaFile> {
  const paper = new OffscreenCanvas(WIDTH, HEIGHT).getContext("2d", { willReadFrequently: true })!;
  const alpha = kind === "open";
  const target = new BufferTarget();
  const output = new Output({ format: new WebMOutputFormat(), target });
  const source = new VideoSampleSource({
    codec: "vp9", alpha: alpha ? "keep" : "discard", quality: new Quality("very-high"), keyFrameInterval: 1,
    contentHint: "detail",
  });
  output.addVideoTrack(source, { frameRate: fps });
  await output.start();
  const planes = new Uint8Array(WIDTH * HEIGHT * (alpha ? 2.5 : 1.5));
  const count = Math.round(seconds * fps);
  for (let i = 0; i < count; i++) {
    paper.clearRect(0, 0, WIDTH, HEIGHT);
    if (kind === "code") {
      paper.fillStyle = "#000";
      paper.fillRect(0, 0, WIDTH, HEIGHT);
      paper.fillStyle = "#fff";
      for (let bit = 0; bit < BITS; bit++) if ((i >> bit) & 1) paper.fillRect(bit * SIDE, 0, SIDE, SIDE);
      ["#c81e1e", "#28a046", "#2850c8", "#808080"].forEach((color, at) => {
        paper.fillStyle = color;
        paper.fillRect(at * 160, 180, 160, 180);
      });
    } else if (kind === "slide") {
      const light = paper.createRadialGradient(80 + (480 * i) / count, 180, 0, 80 + (480 * i) / count, 180, 160);
      light.addColorStop(0, "#ffb070");
      light.addColorStop(1, "#101830");
      paper.fillStyle = light;
      paper.fillRect(0, 0, WIDTH, HEIGHT);
    } else {
      // Red also where it is open, as an editor writes it.
      paper.fillStyle = "#e02020";
      paper.fillRect(160 + 2 * i, 0, 240, HEIGHT);
    }
    const { data } = paper.getImageData(0, 0, WIDTH, HEIGHT);
    if (alpha) for (let at = 0; at < data.length; at += 4) data.set([224, 32, 32], at);
    toYuv(data, WIDTH, HEIGHT, alpha, planes);
    const sample = new VideoSample(planes, {
      format: alpha ? "I420A" : "I420", codedWidth: WIDTH, codedHeight: HEIGHT,
      timestamp: i / fps, duration: 1 / fps, colorSpace: COLORS,
    });
    await source.add(sample);
    sample.close();
  }
  await output.finalize();
  return { src: await addressOf(new Blob([target.buffer!], { type: "video/webm" })), seconds };
}

const cut = async ({ src }: MediaFile, order: Cut) => {
  const { blob, ...clip } = await cutLoop(await blobOf(src), order);
  return { ...clip, src: await addressOf(blob), bytes: blob.size };
};
const about = async ({ src }: MediaFile) => readVideo(await blobOf(src));

async function open(plan: Plan, size = [WIDTH, HEIGHT], left = -9999, steps?: Element) {
  const element = document.createElement("div");
  element.style.cssText = `position:absolute;top:0;left:${left}px;width:${size[0]}px;height:${size[1]}px`;
  document.body.append(element);
  const player = mount(element, plan, { maxPixels: Infinity, adapt: false, paused: left < 0, ...(steps && { steps }) });
  const close = () => {
    player.dispose();
    element.remove();
  };
  await player.ready.catch((error) => {
    close();
    throw error;
  });
  return Object.assign(player, { close });
}

/** The four numbers of each place, from 0 to 1 from the upper left corner, as the canvas gives them: with the opacity multiplied. */
function colorsAt({ canvas }: Player, places: readonly (readonly [number, number])[]) {
  const gl = canvas.getContext("webgl2")!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return places.map(([u, v]) => {
    const color = new Uint8Array(4);
    gl.readPixels(Math.floor(u * canvas.width), Math.floor((1 - v) * canvas.height), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, color);
    return [...color];
  });
}

async function look(plan: Plan, time: number, places: readonly (readonly [number, number])[], size?: number[]) {
  const player = await open(plan, size);
  await player.seekExact(time);
  const colors = colorsAt(player, places);
  player.close();
  return colors;
}

const bitPlaces = Array.from({ length: BITS }, (_, bit) => [((bit + 0.5) * SIDE) / WIDTH, SIDE / 2 / HEIGHT] as const);
const numberIn = (player: Player) =>
  colorsAt(player, bitPlaces).reduce((sum, [red], bit) => sum + (red! > 127 ? 1 << bit : 0), 0);

/** The number of the frame that is seen at each second, in that order. */
async function numbers(plan: Plan, times: number[], way: "seekExact" | "drawExact" = "seekExact") {
  const player = await open(plan);
  const seen = [];
  for (const time of times) {
    await player[way](time);
    seen.push(numberIn(player));
  }
  player.close();
  return seen;
}

/** In sight and playing: which frame it shows and at what second of its own, a few times; and then stopped somewhere else. */
async function plays(plan: Plan, stop: number) {
  const player = await open(plan, undefined, 0);
  const seen = [];
  const look = () => {
    player.draw(player.time);
    return { time: player.time, number: numberIn(player) };
  };
  const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
  for (let i = 0; i < 6; i++) {
    await wait(350);
    seen.push(look());
  }
  player.pause();
  await wait(300);
  const [paused, still] = [look(), (await wait(300), look())];
  // As when somebody moves the timeline: not awaited, it comes by itself.
  player.seek(stop);
  const gl = player.canvas.getContext("webgl2")!;
  const { drawArrays } = gl;
  let draws = 0;
  gl.drawArrays = (...args) => (draws++, drawArrays.apply(gl, args));
  // Until it has been quiet for a while.
  let rounds = 0;
  do {
    draws = 0;
    await wait(300);
  } while (draws && ++rounds < 10);
  const after = draws;
  const moved = look();
  const seeking = player.seekExact(stop + 1);
  player.close();
  const cancelled = await Promise.race([
    seeking.then(() => "completed", (error: Error) => error.name),
    wait(500).then(() => "pending"),
  ]);
  return { seen, paused, still, moved, draws: after, cancelled };
}

/** A paused CSS animation holds the video at the same numbered frame. */
async function guidedVideo(plan: Plan) {
  const sheet = document.createElement("style");
  sheet.textContent = "@keyframes guide{to{opacity:.5}}";
  const cue = document.createElement("div");
  cue.style.animation = "guide 4s linear paused";
  document.body.append(sheet, cue);
  cue.getAnimations()[0]!.currentTime = 2000;
  const player = await open(plan, undefined, 0, cue);
  const sample = async () => {
    await new Promise((done) => setTimeout(done, 500));
    player.draw(player.time);
    return numberIn(player);
  };
  const held = [await sample(), await sample()];
  player.close();
  cue.remove();
  sheet.remove();
  return held;
}

const gapOf = (a: Uint8Array, b: Uint8Array) => {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i]! - b[i]!);
  return sum / a.length;
};
/** How much each frame of a loop differs from the next, the last one from the first. */
async function steps(plan: Plan, fps: number) {
  const player = await open(plan, [320, 180]);
  const read = () => {
    const gl = player.canvas.getContext("webgl2")!;
    const data = new Uint8Array(320 * 180 * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels(0, 0, 320, 180, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return data;
  };
  await player.seekExact(0);
  const first = read();
  const count = Math.round(plan.loop * fps);
  const gaps = [];
  let last = first;
  for (let i = 1; i < count; i++) {
    // As the exporter, which draws 60 per second for the memories.
    for (let j = 1; j <= 60 / fps; j++) await player.drawExact((i - 1) / fps + j / 60);
    const picture = read();
    gaps.push(gapOf(last, picture));
    last = picture;
  }
  player.close();
  return { gaps, seam: gapOf(last, first) };
}

/** A photo as a phone writes it, lying on its side with a note that says so, and one in the wide colors of an Apple screen. */
async function photos() {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 200;
  const paper = canvas.getContext("2d")!;
  paper.fillStyle = "#c81e1e";
  paper.fillRect(0, 0, 200, 200);
  paper.fillStyle = "#2850c8";
  paper.fillRect(200, 0, 200, 200);
  const jpeg = await new Promise<Blob>((done) => canvas.toBlob((blob) => done(blob!), "image/jpeg", 0.95));
  const bytes = new Uint8Array(await jpeg.arrayBuffer());
  // EXIF with a single note, orientation 6: turn it a quarter to the right.
  const note = [0xff, 0xe1, 0, 34, 69, 120, 105, 102, 0, 0, 77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 18, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0];
  const turned = new Blob([bytes.subarray(0, 2), new Uint8Array(note), bytes.subarray(2)], { type: "image/jpeg" });
  const wide = new OffscreenCanvas(16, 16);
  const ink = wide.getContext("2d", { colorSpace: "display-p3" })!;
  ink.fillStyle = `color(display-p3 ${200 / 255} ${120 / 255} ${40 / 255})`;
  ink.fillRect(0, 0, 16, 16);
  const made = [];
  for (const file of [turned, await wide.convertToBlob({ type: "image/png" })]) {
    const { blob, width, height } = await readImage(file);
    const note = new TextDecoder("latin1").decode(await blob.arrayBuffer()).includes("Exif");
    made.push({ src: await addressOf(blob), raw: await addressOf(file), width, height, note });
  }
  return made;
}

/** The plan as it goes into an export, with the files that go next to it. */
async function pack(plan: Plan, beside = false) {
  // From `blob:`, as an app has them.
  const media: Plan["media"] = {};
  for (const [name, file] of Object.entries(plan.media ?? {})) {
    media[name] = { ...file, src: URL.createObjectURL(await blobOf(file.src)) };
  }
  const { plan: packed, files } = await packMedia({ ...plan, media }, { beside });
  return {
    plan: packed,
    files: await Promise.all(files.map(async ({ name, blob }) => ({ name, type: blob.type, src: await addressOf(blob) }))),
  };
}

/** What a player says of a file that is not there, and what it goes on showing. */
async function broken(good: Plan, bad: Plan) {
  const messageOf = (error: Error) => error.message;
  const first = await open(bad).then(() => "nothing", messageOf);
  const player = await open(good);
  const later = await player.update(bad).then(() => "nothing", messageOf);
  await player.seekExact(0);
  const [color] = colorsAt(player, [[0.125, 1 / 6]]);
  player.close();
  return { first, later, color };
}

export const media = { film, cut, about, look, numbers, plays, guidedVideo, steps, photos, pack, broken };
