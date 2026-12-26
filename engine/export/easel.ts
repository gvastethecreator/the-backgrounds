import type { Plan } from "../player/plan.ts";
import { createRenderer, type Drawing } from "../player/renderer.ts";

/** Seconds between two pictures of what remembers, as on a screen. */
const BEAT = 1 / 60;
/** Steps of a long drawing between two breaths, in which a worker hears that it is no longer wanted. */
const STEPS = 24;

export interface Easel {
  /** Draws the scene as if it had always been going, and goes on from there. */
  start(time: number): Promise<void>;
  /** The next picture, of a moment after the last one. */
  next(time: number): Promise<void>;
  /** The picture, RGBA from the upper left corner. The same array each time. Only right after drawing. */
  pixels(): Uint8Array;
  readonly canvas: OffscreenCanvas;
  /** Gives the card its memory back. A page keeps it otherwise. */
  dispose(): void;
}

/**
 * The renderer of the player without a page: exactly the size asked for, whatever the screen is. `density` is how many of its
 * pixels make one of CSS, so that lines and grain are as thick as in the page.
 */
export async function createEasel(
  plan: Plan,
  { width, height, density }: { width: number; height: number; density: number },
): Promise<Easel> {
  const canvas = new OffscreenCanvas(width, height);
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
  if (!gl) throw new Error("WebGL2 is not available.");
  if (Math.max(width, height) > gl.getParameter(gl.MAX_TEXTURE_SIZE))
    throw new RangeError("out of memory: the graphics card does not have pictures so large");
  const renderer = createRenderer(gl, { pointer: [0.5, 0.5, 0], scroll: 0 });
  renderer.resize(width, height, density);
  while (!renderer.compile(plan)) {
    if (gl.isContextLost()) break;
    await breathe();
  }
  renderer.use(plan);
  // Each picture waits for the frames of its videos. A page has them; a worker does not.
  if (plan.media) renderer.media.exact = true;

  const remembers = plan.passes.some(({ memory }) => memory);
  let last = 0;
  const finish = async (drawing: Drawing) => {
    for (let steps = 1, step = drawing.next(); !step.done; steps++, step = drawing.next()) {
      if (step.value) await step.value;
      if (steps % STEPS) continue;
      // Without this the card would be given everything at once.
      gl.finish();
      await breathe();
    }
    if (gl.isContextLost() || gl.getError() === gl.OUT_OF_MEMORY || gl.drawingBufferWidth < width)
      throw new RangeError("out of memory: the graphics card could not draw it");
  };

  const line = width * 4;
  const upside = new Uint8Array(line * height);
  const rows = new Uint8Array(line * height);
  return {
    canvas,
    async start(time) {
      last = time;
      await finish(renderer.seek(time));
    },
    async next(time) {
      const beats = remembers ? Math.max(1, Math.round((time - last) / BEAT)) : 1;
      const from = last;
      last = time;
      for (let i = 1; i < beats; i++) await finish(renderer.draw(from + ((time - from) * i) / beats));
      await finish(renderer.draw(time));
    },
    pixels() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, upside);
      for (let y = 0; y < height; y++)
        rows.set(upside.subarray(y * line, (y + 1) * line), (height - 1 - y) * line);
      return rows;
    },
    dispose() {
      renderer.media?.dispose();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

const { port1, port2 } = new MessageChannel();
port1.start();
/** Lets the messages in. A timer would wait longer each time. */
export const breathe = () =>
  new Promise<void>((done) => {
    port1.addEventListener("message", () => done(), { once: true });
    port2.postMessage(0);
  });
