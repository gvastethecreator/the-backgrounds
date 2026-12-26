import { attach, link } from "./card.ts";
import { createMedia, type Media } from "./media.ts";
import type { Pass, Plan } from "./plan.ts";

/** `buildPlayer` makes it false for the scenes without files, and then nothing of `media.ts` is left. */
declare const WITH_MEDIA: boolean;
const MEDIA = typeof WITH_MEDIA === "undefined" || WITH_MEDIA;

/** Seconds between two steps of a `"frame"` memory, and how far from that a step may fall. */
const FRAME = 1 / 60;
const SOONEST = 0.6 * FRAME;
const LATEST = 1.3 * FRAME;

interface Texture {
  texture: WebGLTexture;
  buffer: WebGLFramebuffer;
}

interface Image {
  width: number;
  height: number;
  /** One texture, or two that take turns when the image has memory. */
  textures: Texture[];
  /** When a `"frame"` memory was last written. */
  written?: number;
  /** Steps a fixed-rate memory has done, and the second it counts from. */
  steps: number;
  origin: number;
  /** What was drawn in it, for a pass that is drawn once. */
  drawn?: string;
}

/** What the picture answers to. In an export or a still picture nobody is there. */
export interface Inputs {
  /** Where, from 0 to 1 from the lower left corner, and how much it is there, 0 to 1. */
  pointer: [x: number, y: number, presence: number];
  /** 0 to 1: how much of its own height the background has left behind. */
  scroll: number;
  /** A number from the page, such as the hour or how loud it sounds. The background says what it takes. */
  value?: number;
}

/**
 * Drawing yields between simulation steps, so a long one can be spread over several frames. An exact
 * one also yields what to wait for: the frame of a video.
 */
export type Drawing = Generator<void | Promise<void>, void>;

export type Renderer = ReturnType<typeof createRenderer>;

declare const WITH_SHARED: boolean;
const SHARED = typeof WITH_SHARED === "undefined" || WITH_SHARED;

/** One map per WebGL2 context, keyed by shader source. Its owner deletes unused programs. */
export type Programs = Map<string, WebGLProgram>;
/** Program state follows the WebGL object across renderers and dies with it. */
interface Program extends WebGLProgram {
  mark?: WebGLSync | null;
  locations?: Record<string, WebGLUniformLocation | null>;
}

/** Whether a program can be used or deleted without waiting for the driver. */
export function isLinked(gl: WebGL2RenderingContext, program: Program): boolean {
  if (gl.isContextLost()) return true;
  const { mark } = program;
  if (mark === undefined) return gl.getProgramParameter(program, 0x91b1 /* COMPLETION_STATUS_KHR */);
  if (mark) {
    if (gl.getSyncParameter(mark, gl.SYNC_STATUS) !== gl.SIGNALED) return false;
    gl.deleteSync(mark);
    program.mark = null;
  }
  return true;
}

/** With shared programs, draw into the lower left corner of a canvas sized by the caller. */
export function createRenderer(gl: WebGL2RenderingContext, inputs: Inputs, shared?: Programs) {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  if (
    !gl.getExtension("EXT_color_buffer_float") &&
    !gl.getExtension("EXT_color_buffer_half_float")
  ) {
    throw new Error("16-bit images unavailable.");
  }

  const canvas = gl.canvas;
  const media = MEDIA ? createMedia(gl) : undefined;
  const programs: Programs = (SHARED && shared) || new Map();
  let images = new Map<string, Image>();
  const views = SHARED && new Map([["", images]]);
  let plan: Plan | undefined;
  let width = 1;
  let height = 1;
  /** Texels in one CSS pixel. */
  let density = 1;
  /** By image, all that decides what a pass drawn once shows, apart from the size. */
  const contents = new Map<string, string>();

  const build = (source: string) => {
    const program: Program = link(gl, source);
    // Without parallel compilation, put a mark behind the program in the queue.
    if (!parallel) program.mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    program.locations = Object.create(null);
    programs.set(source, program);
    return program;
  };

  const whole = (side: number) => Math.max(1, Math.round(side));

  const sizeOf = ({ size, cell }: Pass) => {
    if (cell) {
      return [
        Math.ceil(width / (cell[0] * density) - 1e-3) + 1,
        Math.ceil(height / (cell[1] * density) - 1e-3) + 1,
      ] as const;
    }
    const scale = size ? size / Math.min(width, height) : 1;
    return [whole(width * scale), whole(height * scale)] as const;
  };

  const createTexture = (w: number, h: number): Texture => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    const buffer = gl.createFramebuffer();
    attach(gl, texture, buffer, gl.LINEAR);
    return { texture, buffer };
  };

  const free = (image: Image) => {
    for (const { texture, buffer } of image.textures) {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(buffer);
    }
  };

  /** Gives every image its size. A memory that changes size keeps its picture. */
  const fit = (time: number) => {
    for (const pass of plan!.passes) {
      if (!pass.output) continue;
      const [w, h] = sizeOf(pass);
      const old = images.get(pass.output);
      if (old?.width === w && old.height === h) continue;
      const textures = Array.from({ length: pass.memory ? 2 : 1 }, () => createTexture(w, h));
      if (old && pass.memory) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, old.textures[0]!.buffer);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, textures[0]!.buffer);
        gl.blitFramebuffer(
          0, 0, old.width, old.height,
          0, 0, w, h,
          gl.COLOR_BUFFER_BIT, gl.LINEAR,
        );
      }
      if (old) free(old);
      images.set(pass.output, {
        origin: time,
        steps: 0,
        ...old,
        width: w,
        height: h,
        textures,
        drawn: "",
      });
    }
  };

  const paint = (pass: Pass, time: number, image: Image | undefined) => {
    const program: Program = programs.get(plan!.shaders[pass.shader]!)!;
    const known = program.locations!;
    const locate = (name: string) =>
      name in known ? known[name]! : (known[name] = gl.getUniformLocation(program, name));
    const set = (name: string, value: number | number[]) => {
      const list = [value].flat();
      // One to three numbers, or a `vec4[]`.
      gl[`uniform${Math.min(4, list.length) as 1 | 2 | 3 | 4}fv`](locate(name), list);
    };

    gl.useProgram(program);
    let unit = 0;
    for (const [name, source] of Object.entries(pass.reads)) {
      const input = images.get(source)!;
      const file = MEDIA && !input;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, file ? media!.texture(source) : input.textures[0]!.texture);
      gl.uniform1i(locate(name), unit++);
      if (!file) set(`${name}Age`, time - (input.written ?? time));
    }

    let size: [number, number] = [width, height];
    if (image) {
      size = [image.width, image.height];
      // The first texture is always the newest. Read it above before swapping.
      if (pass.memory) image.textures.reverse();
      gl.bindFramebuffer(gl.FRAMEBUFFER, image.textures[0]!.buffer);
    } else {
      // Resizing blanks the canvas, so it waits until there is a picture to put in it.
      if (!(SHARED && shared)) {
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, ...size);
    const short = Math.min(width, height);
    const values: Pass["values"] = {
      uSize: size,
      uFrame: [width / short, height / short],
      uTexel: 1 / Math.min(...size),
      uPx: density / short,
      uPointer: inputs.pointer,
      uScroll: inputs.scroll,
      uValue: [inputs.value ?? 0, inputs.value === undefined ? 0 : 1],
      uPhase: (((time / plan!.loop) % 1) + 1) % 1,
      uLoop: plan!.loop,
      uStep: image?.steps ?? 0,
      ...pass.values,
    };
    for (const name in values) set(name, values[name]!);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  /** The first `count` passes, at `time`. */
  function* run(time: number, count: number): Drawing {
    if (MEDIA && media!.exact) yield media!.reach(time);
    if (MEDIA) media!.refresh();
    for (const pass of plan!.passes.slice(0, count)) {
      const image = pass.output ? images.get(pass.output) : undefined;
      if (pass.once && image) {
        const content = contents.get(pass.output!)! + [width, height, density];
        if (image.drawn === content) continue;
        image.drawn = content;
      }
      if (!pass.memory || !image) {
        paint(pass, time, image);
      } else if (pass.memory === "frame") {
        if (image.written !== undefined && time - image.written < SOONEST) continue;
        paint(pass, time, image);
        image.written = time;
      } else {
        const { rate, warmup } = pass.memory;
        const due = warmup + Math.floor((time - image.origin) * rate + 1e-6);
        while (image.steps <= Math.max(0, due)) {
          paint(pass, time, image);
          image.steps++;
          yield;
        }
      }
    }
  }

  /** How many passes there are up to the last memory that follows the picture. */
  const remembering = () => plan!.passes.findLastIndex((pass) => pass.memory === "frame") + 1;

  const renderer = {
    /** Without `MEDIA` nobody asks for it. */
    media: media as Media,

    /** The card still prepares a program. To delete it now, or its context, would stop the whole page until it ends. */
    preparing: () => [...programs.values()].some((program) => !isLinked(gl, program)),

    /** In texels, that need not be whole. */
    resize(w: number, h: number, texels: number) {
      width = whole(w);
      height = whole(h);
      density = texels;
    },

    /** Starts compiling what `next` needs. Call until it says true. Throws the driver's log. */
    compile(next: Plan) {
      const wanted = next.shaders.map((source) => programs.get(source) ?? build(source));
      // Also when it waits for the shaders, so that both go at once.
      const loaded = !MEDIA || media!.load(next);
      if (gl.isContextLost() || !wanted.every((program) => isLinked(gl, program))) return false;
      for (const program of wanted) {
        if (gl.getProgramParameter(program, gl.LINK_STATUS)) continue;
        const logs = gl.getAttachedShaders(program)!.map((shader) => gl.getShaderInfoLog(shader));
        throw new Error([...logs, gl.getProgramInfoLog(program)].filter(Boolean).join("\n"));
      }
      return loaded;
    },

    /** Changes to a compiled plan and frees what it does not use. */
    use(next: Plan) {
      plan = next;
      if (MEDIA) media!.use(next);
      contents.clear();
      for (const { once, output, shader, values, reads } of next.passes) {
        if (!once) continue;
        const before = Object.values(reads).map(
          (name) => (MEDIA && next.media?.[name]?.src) || contents.get(name),
        );
        contents.set(output!, JSON.stringify([next.shaders[shader], values, before]));
      }
      if (!(SHARED && shared)) {
        for (const [source, program] of programs) {
          if (next.shaders.includes(source)) continue;
          gl.deleteProgram(program);
          programs.delete(source);
        }
      }
      for (const view of views ? views.values() : [images]) {
        for (const [name, image] of view) {
          if (next.passes.some((pass) => pass.output === name)) continue;
          free(image);
          view.delete(name);
        }
      }
    },

    ...views && {
      /** Select a view before resize and before resuming any suspended drawing. */
      view(name: string) {
        images = views.get(name) ?? new Map();
        views.set(name, images);
      },
      /** Free a view after selecting another one. */
      drop(name: string) {
        for (const image of views.get(name)?.values() ?? []) free(image);
        views.delete(name);
      },
    },

    /** The picture at `time`, going forward from the last one. */
    *draw(time: number): Drawing {
      fit(time);
      // On a slow screen the memory also gets the picture half way, or fast things leave gaps in
      // their trail. Only one more: a device that cannot keep up must not be given ever more work.
      const count = remembering();
      const written = count ? images.get(plan!.passes[count - 1]!.output!)!.written : undefined;
      if (written !== undefined && time - written > LATEST) yield* run((time + written) / 2, count);
      yield* run(time, plan!.passes.length);
    },

    /** The picture at `time`, whatever was drawn before. Simulations count from `origin`. */
    *seek(time: number, origin = 0): Drawing {
      const { passes, settle } = plan!;
      for (const pass of passes) {
        const image = pass.memory && images.get(pass.output!);
        if (!image) continue;
        free(image);
        images.delete(pass.output!);
      }
      fit(origin);
      const count = remembering();
      for (let left = Math.ceil(settle / FRAME); left > 0; left--) {
        yield* run(time - left * FRAME, count);
        yield;
      }
      yield* run(time, passes.length);
    },
  };
  // Only the private build of mount omits the two view methods.
  return renderer as typeof renderer & {
    view(name: string): void;
    drop(name: string): void;
  };
}
