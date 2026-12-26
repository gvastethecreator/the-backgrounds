import type { Plan } from "./plan.ts";
import { createRenderer, type Drawing, type Inputs, type Renderer } from "./renderer.ts";

declare const WITH_MEDIA: boolean;
/** See `renderer.ts`. */
const MEDIA = typeof WITH_MEDIA === "undefined" || WITH_MEDIA;

/** `buildPlayers` makes it false unless it is asked for `steps`, and then the player does not know that option. */
declare const WITH_STEPS: boolean;
const STEPS = typeof WITH_STEPS === "undefined" || WITH_STEPS;

/** Steps of a long drawing done per animation frame, so starting up never blocks the page. */
const STEPS_PER_FRAME = 48;
/** The longest a frame can count for, in milliseconds. A stall slows the picture; it does not jump. */
const LONGEST_FRAME = 100;
/** After this many seconds a lost simulation starts again, instead of repeating its whole life. */
const REPEATABLE = 60;
/** How much of the full resolution is drawn: a device that cannot keep up goes down a step. */
const QUALITY = [1, 0.75, 0.6];
/** Frames that are not counted after a change, and those that then decide. */
const SETTLING = 20;
const COUNTED = 60;
/** Milliseconds between two looks at a program that is still being prepared when nobody wants it any more. */
const PATIENCE = 250;
/** Seconds the pointer and the scroll take to go half of the way to where they are. */
const FOLLOW = 0.1;

export interface PlayerOptions {
  /** The canvas never has more pixels than this, however large or dense the screen is. */
  maxPixels?: number;
  paused?: boolean;
  /** Pictures per second at most. 30 is enough for what moves slowly. Without it, those of the screen. */
  maxFps?: number;
  /**
   * Draws fewer pixels when the device cannot keep up, and in the end 30 pictures per second.
   * On, unless told otherwise.
   */
  adapt?: boolean;
  /** Puts a pause button in the lower right corner of this element, or of the window if it is the body. */
  pauseButton?: HTMLElement;
  /**
   * Goes with the CSS animations inside of this element, that all last the same: it shows their moment, also if it was ready later or
   * the page was hidden, and stands still when they end. Without any, it goes on alone. The player of an exported file does not have it,
   * unless it was built with it.
   */
  steps?: Element;
}

export interface Player {
  readonly canvas: HTMLCanvasElement;
  /** The first plan to reach the screen is compiled and its files read. Rejects with what went wrong. */
  readonly ready: Promise<void>;
  /** Seconds played. */
  readonly time: number;
  /**
   * What the picture answers to. While it plays, `pointer` and `scroll` follow the page; otherwise
   * they can be set. `value` is for the page: `player.inputs.value = 0.7`.
   */
  readonly inputs: Inputs;
  play(): void;
  pause(): void;
  /** Changes the plan. The old one stays on screen until the new one is compiled and its files read. */
  update(plan: Plan): Promise<void>;
  /** Draws `time` now, going forward from the last picture: one frame of a video. */
  draw(time: number): void;
  /** Draws `time` now, whatever was drawn before. */
  seek(time: number): void;
  /**
   * The same two for a file: they wait until each video of the scene is at its very frame. `draw` and
   * `seek` show the one there is, and the right one when it comes. Pause it first, and read the canvas
   * as soon as it answers. Disposing while waiting for a frame rejects with AbortError. Only a player with media has them.
   */
  drawExact(time: number): Promise<void>;
  seekExact(time: number): Promise<void>;
  dispose(): void;
}

/**
 * Fills `element`, which must be positioned, with a canvas that plays `plan`.
 * Throws when the device cannot draw it; what the element had behind stays in sight.
 */
export function mount(
  element: HTMLElement,
  plan: Plan,
  { maxPixels = 2_304_000, paused = false, maxFps = Infinity, adapt = true, pauseButton, steps }: PlayerOptions = {},
): Player {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
  if (!gl) throw new Error("WebGL2 is not available.");
  const inputs: Inputs = { pointer: [0.5, 0.5, 0], scroll: 0 };
  let renderer: Renderer = createRenderer(gl, inputs);

  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;transition:opacity .4s";
  element.prepend(canvas);

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let time = 0;
  /** Whoever uses the player has said which moment to show. */
  let placed = false;
  let previous: number | undefined;
  let request = 0;
  let near = false;
  let loaded = false;
  /** What to draw even if nothing moves, and the drawing under way. */
  let wanted: (() => Drawing) | undefined;
  let drawing: Drawing | undefined;
  let next: { plan: Plan; done(after?: Promise<void>): void; fail(error: unknown): void } | undefined;

  /** One of the animations that it goes with. Those of what was hidden and is seen again are others. */
  let guide: Animation | undefined;
  const follow = () => {
    if (!STEPS) return;
    if (steps && guide?.currentTime == null)
      guide = steps.getAnimations({ subtree: true }).find((each) => each instanceof CSSAnimation);
    return guide?.currentTime == null ? undefined : (guide.currentTime as number) / 1000;
  };
  const held = () => STEPS && guide?.currentTime != null && guide.playState !== "running";

  const visible = () => near && !document.hidden;
  /** Whether time passes, once there is a plan. */
  const going = () => visible() && !paused && !reduced.matches;
  const moving = () => loaded && going() && !(held() && follow() === time);
  const forward = () => renderer.draw(time);
  const again = () => renderer.seek(time, time > REPEATABLE ? time : 0);

  const schedule = () => {
    if (MEDIA && !renderer.media.exact) renderer.media.play(going() && !held(), time);
    // A CSS animation may be played again or taken elsewhere without an event. Watch its clock without drawing.
    if (!request && (next || (loaded && (going() || (visible() && (wanted || drawing)))))) {
      request = requestAnimationFrame(tick);
    }
  };

  /** Where the pointer and the scroll are. The picture goes after them. */
  let goal: Inputs["pointer"] = [...inputs.pointer];
  let scrolled = 0;
  const sense = (event?: PointerEvent) => {
    const box = element.getBoundingClientRect();
    if (!box.width || !box.height) return;
    // A fixed element has no `offsetParent`, and does not move: what counts is the page.
    const gone = (element.offsetParent ? -box.top : scrollY) / box.height;
    scrolled = Math.min(1, Math.max(0, gone));
    if (!event) return;
    const x = (event.clientX - box.left) / box.width;
    const y = 1 - (event.clientY - box.top) / box.height;
    goal = [x, y, x >= 0 && x <= 1 && y >= 0 && y <= 1 ? 1 : 0];
  };
  const leave = (event: PointerEvent) => {
    if (event.type === "pointerleave" || event.pointerType !== "mouse") goal[2] = 0;
  };
  const approach = (seconds: number) => {
    const part = 1 - 2 ** (-seconds / FOLLOW);
    const { pointer } = inputs;
    // It arrives where it is, not from where it was last seen.
    const move = pointer[2] < 0.01 ? 1 : part;
    pointer[0] += (goal[0] - pointer[0]) * move;
    pointer[1] += (goal[1] - pointer[1]) * move;
    pointer[2] += (goal[2] - pointer[2]) * part;
    inputs.scroll += (scrolled - inputs.scroll) * part;
  };

  let level = 0;
  let frames = 0;
  let spent = 0;
  let late = false;
  let paceAtFull = 0;
  /** Looks at the time between two pictures, and draws less if they come late. */
  const judge = (gap: number) => {
    // One long stall of the page does not count as much as it lasts.
    if (++frames > SETTLING) spent += Math.min(gap, 250);
    if (frames < SETTLING + COUNTED) return;
    const pace = spent / COUNTED;
    const before = late;
    frames = spent = 0;
    late = pace > 1300 / Math.min(60, maxFps);
    // The first time it waits for a second opinion: a page that is loading is slow for a while.
    if (!late || (!level && !before)) return;
    if (!level) paceAtFull = pace;
    if (level < QUALITY.length - 1) {
      level++;
    } else {
      adapt = false;
      // With a third of the pixels it goes just as slow: it is the screen, or the page around it.
      if (pace > 0.9 * paceAtFull) level = 0;
      else maxFps = Math.min(maxFps, 30);
    }
    measure();
  };

  const show = () => {
    drawing = undefined;
    canvas.style.opacity = "1";
  };

  /** Something changed, so the picture is drawn again even if nothing moves. */
  const refresh = (lost = false) => {
    drawing = undefined;
    if (reduced.matches && !placed) time = plan.still;
    if (MEDIA && !moving()) renderer.media.aim(time, !reduced.matches);
    // A still picture also needs its past drawn again, or it would keep showing the old one.
    wanted = lost || reduced.matches || ((paused || held()) && plan.settle > 0) ? again : forward;
    schedule();
  };

  /** A video that stood still has moved, or has stopped at the frame after the one that was drawn. */
  const listen = () => {
    renderer.media.changed = () => {
      if (!loaded) return;
      if (paused) time += renderer.media.drift(time, true);
      refresh();
    };
  };
  if (MEDIA) listen();

  const load = () => {
    if (!next || !renderer.compile(next.plan)) return;
    const { done } = next;
    plan = next.plan;
    next = undefined;
    renderer.use(plan);
    const lost = !loaded && (time > 0 || (STEPS && follow() !== undefined));
    loaded = true;
    frames = spent = 0;
    refresh(lost);
    done();
  };

  function tick(now: number) {
    request = 0;
    // Some room, because a screen does not beat exactly.
    if (moving() && !next && !wanted && !drawing && now - previous! < 880 / maxFps) return schedule();
    try {
      load();
    } catch (error) {
      next?.fail(error);
      next = undefined;
    }
    if (loaded && visible() && !(MEDIA && renderer.media.exact)) {
      if (!drawing) {
        if (plan.clock) {
          const at = new Date();
          inputs.value = at.getHours() + at.getMinutes() / 60 + at.getSeconds() / 3600;
        }
        // Before looking at what changed: a control being dragged changes something every frame.
        const moves = moving();
        if (moves) {
          const gap = now - (previous ?? now);
          if (adapt && gap) judge(gap);
          const passed = Math.min(gap, LONGEST_FRAME) / 1000;
          const before = time;
          const led = STEPS ? follow() : undefined;
          time = led ?? time + passed;
          // What remembers cannot go back, and to live again all that it missed would take too long.
          if (STEPS && (time < before || time - before > REPEATABLE)) wanted = again;
          if (MEDIA) {
            if (!STEPS || led === undefined) {
              // A tenth of what is missing, so that nobody sees it, and never backwards.
              time += Math.min(passed / 2, Math.max(-passed / 2, renderer.media.drift(time) / 10));
            } else {
              // The videos stand at the last frame, or go where the page has jumped to.
              if (held()) renderer.media.play(false, time);
              if (held() || Math.abs(time - before) > 1) renderer.media.aim(time);
            }
          }
          approach(passed);
        }
        if (wanted || moves) drawing = (wanted ?? forward)();
        wanted = undefined;
      }
      for (let left = STEPS_PER_FRAME; drawing && left > 0; left--) {
        if (drawing.next().done) show();
      }
    }
    previous = moving() ? now : undefined;
    schedule();
  }

  /** Draws in this same call, for an export or a test. */
  const now = (work: Drawing) => {
    if (MEDIA) renderer.media.aim(time);
    wanted = undefined;
    while (!work.next().done);
    show();
  };

  /** The same, waiting for what it asks. */
  const exactly = async (work: Drawing) => {
    const { media } = renderer;
    media.exact = true;
    wanted = drawing = undefined;
    try {
      for (const wait of work) if (wait) await wait;
      show();
    } finally {
      media.exact = false;
    }
  };

  const measure = () => {
    const { clientWidth, clientHeight } = element;
    const density = QUALITY[level]! * Math.min(
      devicePixelRatio,
      Math.sqrt(maxPixels / Math.max(1, clientWidth * clientHeight)),
    );
    renderer.resize(clientWidth * density, clientHeight * density, density);
  };

  const button = pauseButton && document.createElement("button");
  /** Says what it does now. When nothing moves there is nothing to pause. */
  const label = () => {
    if (!button) return;
    button.hidden = reduced.matches;
    button.setAttribute("aria-label", `${paused ? "Play" : "Pause"} the background`);
    (button.firstChild as HTMLElement).style.clipPath = `polygon(${
      paused
        ? "15% 0,95% 50%,15% 100%"
        : "10% 0,38% 0,38% 100%,62% 100%,62% 0,90% 0,90% 100%,10% 100%"
    })`;
  };
  const turn = (stop: boolean) => {
    paused = stop;
    label();
    schedule();
    // It stops at the frame that is in sight.
    if (MEDIA && stop) time += renderer.media.drift(time, true);
  };
  if (button) {
    const icon = document.createElement("span");
    icon.style.cssText = "display:block;width:12px;height:12px;margin:auto;background:#fff";
    button.append(icon);
    button.type = "button";
    button.style.cssText = `position:${
      pauseButton === document.body ? "fixed" : "absolute"
    };right:12px;bottom:12px;z-index:1;width:36px;height:36px;padding:0;border:1px solid #fff6;border-radius:50%;background:#111a;cursor:pointer;forced-color-adjust:none`;
    button.onclick = () => turn(!paused);
    label();
    pauseButton.append(button);
  }

  const update = (value: Plan) => {
    const before = next;
    const pending = new Promise<void>((done, fail) => {
      next = { plan: value, done, fail };
      schedule();
    });
    // Until there is a picture to draw, ready waits for the replacement too.
    before?.done(loaded ? undefined : pending);
    return pending;
  };

  const resized = new ResizeObserver(() => {
    measure();
    if (loaded) refresh();
  });
  const seen = new IntersectionObserver(
    (entries) => {
      near = entries.at(-1)!.isIntersecting;
      schedule();
    },
    { rootMargin: "64px" },
  );
  const listeners = new AbortController();
  const { signal } = listeners;
  const passive = { signal, passive: true };
  document.addEventListener("visibilitychange", schedule, passive);
  addEventListener("pointermove", sense, passive);
  addEventListener("pointerup", leave, passive);
  addEventListener("pointercancel", leave, passive);
  document.documentElement.addEventListener("pointerleave", leave, passive);
  // Heard on its way down, so that what scrolls can also be a part of the page.
  addEventListener("scroll", () => sense(), { ...passive, capture: true });
  const calm = () => {
    label();
    if (loaded) refresh();
  };
  reduced.addEventListener("change", calm, passive);
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      loaded = false;
      drawing = wanted = undefined;
    },
    { signal },
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      if (MEDIA) renderer.media.dispose();
      renderer = createRenderer(gl, inputs);
      if (MEDIA) listen();
      measure();
      next ??= { plan, done() {}, fail: console.error };
      schedule();
    },
    passive,
  );

  measure();
  sense();
  inputs.scroll = scrolled;
  const ready = update(plan);
  resized.observe(element);
  seen.observe(element);

  const place = (value: number, draw: (time: number) => Drawing) => {
    placed = true;
    time = value;
    return draw(time);
  };
  return {
    canvas,
    ready,
    inputs,
    get time() {
      return time;
    },
    play: () => turn(false),
    pause: () => turn(true),
    update,
    draw: (value) => now(place(value, renderer.draw)),
    seek: (value) => now(place(value, renderer.seek)),
    ...(MEDIA && {
      drawExact: (value: number) => exactly(place(value, renderer.draw)),
      seekExact: (value: number) => exactly(place(value, renderer.seek)),
    }),
    dispose() {
      cancelAnimationFrame(request);
      listeners.abort();
      resized.disconnect();
      seen.disconnect();
      next?.done();
      next = undefined;
      loaded = false;
      if (MEDIA) renderer.media.dispose();
      canvas.remove();
      button?.remove();
      // Frees every texture and program at once, and the browser's slot for this context.
      const close = () => {
        if (renderer.preparing()) setTimeout(close, PATIENCE);
        else gl.getExtension("WEBGL_lose_context")?.loseContext();
      };
      close();
    },
  } as Player;
}
