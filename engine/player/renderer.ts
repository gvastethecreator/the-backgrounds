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
  current: number;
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

export function createRenderer(gl: WebGL2RenderingContext, inputs: Inputs) {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  if (
    !gl.getExtension("EXT_color_buffer_float") &&
    !gl.getExtension("EXT_color_buffer_half_float")
  ) {
    throw new Error("This device cannot draw to 16-bit images.");
  }

  const canvas = gl.canvas;
  const media = MEDIA ? createMedia(gl) : undefined;
  const programs = new Map<string, WebGLProgram>();
  const locations = new WeakMap<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  /** Only where the browser does not say when a program is ready, as in Firefox: a mark behind it in the line of what the card has to do. */
  const marks = new WeakMap<WebGLProgram, WebGLSync>();
  const images = new Map<string, Image>();
  let plan: Plan | undefined;
  let width = 1;
  let height = 1;
  /** Texels in one CSS pixel. */
  let density = 1;
  /** By image, all that decides what a pass drawn once shows, apart from the size. */
  const contents = new Map<string, string>();

  /** Whether a program can be asked about, used or deleted without the page waiting for it. */
  const isLinked = (program: WebGLProgram): boolean => {
    if (gl.isContextLost()) return true;
    if (parallel) return gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR);
    const mark = marks.get(program);
    return !mark || gl.getSyncParameter(mark, gl.SYNC_STATUS) === gl.SIGNALED;
  };

  const build = (source: string) => {
    const program = link(gl, source);
    locations.set(program, new Map());
    const mark = parallel ? null : gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (mark) marks.set(program, mark);
    gl.flush();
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
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, old.textures[old.current]!.buffer);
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
        current: 0,
        drawn: "",
      });
    }
  };

  const paint = (pass: Pass, time: number) => {
    const program = programs.get(plan!.shaders[pass.shader]!)!;
    const known = locations.get(program)!;
    const locate = (name: string) => {
      if (!known.has(name)) known.set(name, gl.getUniformLocation(program, name));
      return known.get(name)!;
    };
    const set = (name: string, value: number | number[]) => {
      const list = [value].flat();
      // One to three numbers, or a `vec4[]`.
      gl[`uniform${Math.min(4, list.length) as 1 | 2 | 3 | 4}fv`](locate(name), list);
    };

    gl.useProgram(program);
    let unit = 0;
    for (const [name, source] of Object.entries(pass.reads)) {
      const image = images.get(source)!;
      const file = MEDIA && !image;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, file ? media!.texture(source) : image.textures[image.current]!.texture);
      gl.uniform1i(locate(name), unit++);
      if (!file) set(`${name}Age`, time - (image.written ?? time));
    }

    let size: readonly [number, number] = [width, height];
    const image = pass.output ? images.get(pass.output)! : undefined;
    if (image) {
      size = [image.width, image.height];
      if (pass.memory) image.current = 1 - image.current;
      gl.bindFramebuffer(gl.FRAMEBUFFER, image.textures[image.current]!.buffer);
    } else {
      // Resizing blanks the canvas, so it waits until there is a picture to put in it.
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, ...size);
    const short = Math.min(width, height);
    const values: Pass["values"] = {
      uSize: [...size],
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
        paint(pass, time);
      } else if (pass.memory === "frame") {
        if (image.written !== undefined && time - image.written < SOONEST) continue;
        paint(pass, time);
        image.written = time;
      } else {
        const { rate, warmup } = pass.memory;
        const due = warmup + Math.floor((time - image.origin) * rate + 1e-6);
        while (image.steps <= Math.max(0, due)) {
          paint(pass, time);
          image.steps++;
          yield;
        }
      }
    }
  }

  /** How many passes there are up to the last memory that follows the picture. */
  const remembering = () => plan!.passes.findLastIndex((pass) => pass.memory === "frame") + 1;

  return {
    /** Without `MEDIA` nobody asks for it. */
    media: media as Media,

    /** The card still prepares a program. To delete it now, or its context, would stop the whole page until it ends. */
    preparing: () => [...programs.values()].some((program) => !isLinked(program)),

    /** In texels, that need not be whole. */
    resize(w: number, h: number, texels: number) {
      width = whole(w);
      height = whole(h);
      density = texels;
    },

    /** Starts compiling what `next` needs. Call until it says true. Throws the driver's log. */
    compile(next: Plan) {
      for (const source of next.shaders) {
        if (!programs.has(source)) programs.set(source, build(source));
      }
      // Also when it waits for the shaders, so that both go at once.
      const loaded = !MEDIA || media!.load(next);
      const wanted = next.shaders.map((source) => programs.get(source)!);
      if (gl.isContextLost() || !wanted.every(isLinked)) return false;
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
      for (const [source, program] of programs) {
        if (next.shaders.includes(source)) continue;
        gl.deleteProgram(program);
        programs.delete(source);
      }
      for (const [name, image] of images) {
        if (next.passes.some((pass) => pass.output === name)) continue;
        free(image);
        images.delete(name);
      }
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
}
