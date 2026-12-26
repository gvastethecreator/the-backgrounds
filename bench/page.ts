/** What the commands of this folder do inside the browser. */
import players from "virtual:player";
import { fallbackOf } from "../engine/export/fallback.ts";
import type { Plan } from "../engine/player/plan.ts";
import { mount, type Player, type PlayerOptions } from "../engine/player/mount.ts";
import { createRenderer, isLinked, type Inputs, type Programs } from "../engine/player/renderer.ts";
import { media } from "./page-media.ts";

type Size = readonly [width: number, height: number];
const SMALL: Size = [640, 360];

/** Away from the screen, a player draws only what it is told to. */
function frameOf([width, height]: Size, away = true) {
  const element = document.createElement("div");
  element.style.cssText = `position:absolute;top:0;left:${away ? -9999 : 0}px;width:${width}px;height:${height}px`;
  document.body.append(element);
  return element;
}

async function still(plan: Plan, size = SMALL) {
  const element = frameOf(size);
  const player = mount(element, plan, { maxPixels: Infinity });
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

/** What is on the canvas, read in the same task that drew it. */
function pixels({ canvas }: Player) {
  const gl = canvas.getContext("webgl2")!;
  const data = new Uint8Array(canvas.width * canvas.height * 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, data);
  return data;
}

export interface Gap {
  /** The difference, of 255, that 99 % of the pixels do not exceed. */
  p99: number;
  max: number;
  /** The part of the pixels that differ by more than 2. */
  over: number;
}

/** Each pixel counts by its worst channel. */
function compare(a: Uint8Array, b: Uint8Array): Gap {
  if (a.length !== b.length) throw new Error(`Sizes differ: ${a.length} and ${b.length}`);
  const count = new Uint32Array(256);
  for (let i = 0; i < a.length; i += 4) {
    let worst = 0;
    for (let c = 0; c < 4; c++) worst = Math.max(worst, Math.abs(a[i + c]! - b[i + c]!));
    count[worst]!++;
  }
  const total = a.length / 4;
  let seen = 0;
  let p99 = 0;
  while ((seen += count[p99]!) < total * 0.99) p99++;
  const over = count.slice(3).reduce((sum, n) => sum + n, 0) / total;
  return { p99, max: count.findLastIndex((n) => n > 0), over };
}

const meanGap = (a: Uint8Array, b: Uint8Array) => {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i]! - b[i]!);
  return sum / a.length;
};

/** The mean difference of the tile of 20×20 pixels that changes most: a jump in one corner counts. */
function worstTile(a: Uint8Array, b: Uint8Array, width: number) {
  const across = Math.ceil(width / 20);
  const sums = new Float64Array(across * Math.ceil(a.length / 4 / width / 20));
  for (let i = 0; i < a.length; i++) {
    const at = i >> 2;
    const tile = Math.floor(at / width / 20) * across + Math.floor((at % width) / 20);
    sums[tile]! += Math.abs(a[i]! - b[i]!);
  }
  return Math.max(...sums) / 1200;
}

async function pictureAt(plan: Plan, time: number, size?: Size, inputs?: Inputs) {
  const player = await still(plan, size);
  if (inputs) Object.assign(player.inputs, inputs);
  await player.seekExact(time);
  const picture = pixels(player);
  player.close();
  return picture;
}

const frames = async (count: number) => {
  while (count-- > 0) await new Promise(requestAnimationFrame);
};
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

// The engine.

/** Plays from 0 to `end` as a screen of `fps` would. `jitter` moves each frame, in frames. */
async function play(plan: Plan, fps: number, end: number, jitter = 0) {
  const player = await still(plan);
  const count = Math.round(end * fps);
  for (let i = 0; i <= count; i++) {
    const late = i > 0 && i < count ? jitter * Math.sin(i * 12.9898) * 0.5 : 0;
    player.draw((i + late) / fps);
    if (i % 60 === 0) pixels(player); // Keeps the queue of the card short.
  }
  const picture = pixels(player);
  player.close();
  return picture;
}

async function rates(plan: Plan, end: number) {
  const reference = await play(plan, 60, end);
  const result: Record<string, Gap> = {};
  for (const fps of [30, 120, 144]) {
    result[`${fps} fps`] = compare(reference, await play(plan, fps, end));
  }
  result["an uneven 60 fps"] = compare(reference, await play(plan, 60, end, 0.6));
  result["a jump there"] = compare(reference, await pictureAt(plan, end));
  return result;
}

const same = async (a: Plan, b: Plan, time: number) =>
  compare(await pictureAt(a, time), await pictureAt(b, time));

/** A video of one loop at 30, drawn at 60 as the exporter does. */
async function lap(plan: Plan) {
  const player = await still(plan);
  player.seek(0);
  const first = pixels(player);
  const count = Math.round(plan.loop * 30);
  const gaps: number[] = [];
  let last = first;
  for (let i = 1; i <= count; i++) {
    player.draw((2 * i - 1) / 60);
    player.draw((2 * i) / 60);
    const picture = pixels(player);
    // A video ends one frame before the loop does: from there it goes back to the first one.
    gaps.push(meanGap(last, i < count ? picture : first));
    last = picture;
  }
  player.close();
  const seam = gaps.pop()!;
  const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
  // The same video without its past drawn first, as proof that a bad seam is noticed.
  const cold = await still(plan);
  cold.draw(0);
  const unsettled = compare(first, pixels(cold));
  cold.close();
  return { seam: seam / mean, around: compare(first, last), unsettled };
}

/** The part of the picture that `lit` makes brighter than `plain` by more than each step. */
async function halo(plain: Plan, lit: Plan, size: Size) {
  const a = await pictureAt(plain, 0, size);
  const b = await pictureAt(lit, 0, size);
  return [8, 16, 32, 64].map((step) => {
    let over = 0;
    for (let i = 0; i < a.length; i += 4) if (b[i]! - a[i]! > step) over++;
    return over / (a.length / 4);
  });
}

/** Changes the plan or the size half way, against a player that was always as it ends. */
async function change(before: Plan, after: Plan, size = SMALL, later = 0) {
  const changed = await still(before);
  const control = await still(after, size);
  const half = 90;
  for (let i = 0; i <= half; i++) {
    changed.draw(i / 60);
    control.draw(i / 60);
  }
  const element = changed.canvas.parentElement!;
  element.style.width = `${size[0]}px`;
  element.style.height = `${size[1]}px`;
  await changed.update(after);
  await frames(3);
  for (let i = half; i <= half + later; i++) {
    changed.draw(i / 60);
    control.draw(i / 60);
  }
  const result = compare(pixels(changed), pixels(control));
  changed.close();
  control.close();
  return result;
}

/** Draw calls to a canvas in half a second, after `action`. */
async function countDraws(action: () => unknown = () => {}) {
  const { prototype } = WebGL2RenderingContext;
  const { drawArrays } = prototype;
  await action();
  await wait(300);
  let count = 0;
  prototype.drawArrays = function (...args) {
    count++;
    return drawArrays.apply(this, args);
  };
  await wait(500);
  prototype.drawArrays = drawArrays;
  return count;
}

async function idle(plan: Plan, others: Plan[]) {
  const element = frameOf(SMALL, false);
  const player = mount(element, plan);
  await player.ready;
  const inSight = await countDraws(() => wait(500));
  const paused = await countDraws(() => player.pause());
  player.play();
  const away = await countDraws(() => (element.style.left = "-9999px"));
  element.style.left = "0";
  let hidden = true;
  Object.defineProperty(document, "hidden", { get: () => hidden, configurable: true });
  const hiddenTab = await countDraws(() => document.dispatchEvent(new Event("visibilitychange")));
  hidden = false;
  document.dispatchEvent(new Event("visibilitychange"));
  const back = await countDraws();
  Reflect.deleteProperty(document, "hidden");
  // As when a control is dragged: a change on every frame must not hold the time back.
  const from = [player.time, performance.now()] as const;
  for (const other of others) {
    void player.update(other);
    await frames(1);
  }
  const pace = ((player.time - from[0]) * 1000) / (performance.now() - from[1]);
  player.dispose();
  element.remove();
  return { inSight, paused, away, hiddenTab, back, pace };
}

/**
 * A device invented for the test: its screen beats every `beat` milliseconds, and the picture at full
 * resolution takes `cost`, less with fewer pixels. Says how much of it is drawn and how often.
 */
async function adapts(
  plan: Plan,
  { beat, cost }: { beat: number; cost: number },
  options: PlayerOptions = {},
) {
  const real = window.requestAnimationFrame;
  let pending: FrameRequestCallback | undefined;
  window.requestAnimationFrame = (callback) => {
    pending = callback;
    return 1;
  };
  const element = frameOf([320, 180], false);
  const player = mount(element, plan, options);
  let now = 0;
  let seconds = 0;
  let drawn = 0;
  try {
    for (let i = 0; i < 1100; i++) {
      // The page needs its own time to compile, to see the element and to empty the queue of the card.
      if (i < 20 || i % 60 === 0) await new Promise((done) => real(done));
      const before = player.time;
      const callback = pending;
      pending = undefined;
      callback?.(now);
      const drew = player.time !== before;
      const work = drew ? cost * (player.canvas.width / 320) ** 2 : 0;
      const passed = beat * Math.max(1, Math.ceil(work / beat));
      now += passed;
      if (i < 1000) continue;
      seconds += passed / 1000;
      if (drew) drawn++;
    }
    return { quality: player.canvas.width / 320, fps: drawn / seconds };
  } finally {
    window.requestAnimationFrame = real;
    player.dispose();
    element.remove();
  }
}

/** Presses the pause button twice. */
async function button(plan: Plan) {
  const element = frameOf(SMALL, false);
  const player = mount(element, plan, { pauseButton: element });
  await player.ready;
  const press = () => element.querySelector("button")!.click();
  const name = () => element.querySelector("button")!.getAttribute("aria-label")!;
  const names = [name()];
  const paused = await countDraws(press);
  names.push(name());
  const back = await countDraws(press);
  names.push(name());
  player.dispose();
  const left = element.childElementCount;
  element.remove();
  return { paused, back, names, left };
}

/** Draws made by each change to a background with a pass that is drawn once, and what the hour does. */
async function once(plan: Plan, tone: Plan, grain: Plan) {
  const { prototype } = WebGL2RenderingContext;
  const { drawArrays } = prototype;
  let count = 0;
  prototype.drawArrays = function (...args) {
    count++;
    return drawArrays.apply(this, args);
  };
  const element = frameOf([320, 180]);
  const player = mount(element, plan);
  const draws = (time: number) => {
    const before = count;
    player.draw(time);
    return count - before;
  };
  try {
    await player.ready;
    const result: Record<string, number> = { first: draws(0), later: draws(1) };
    await player.update(tone);
    result.otherValue = draws(1);
    await player.update(grain);
    result.itsValue = draws(1);
    element.style.width = "400px";
    await frames(3);
    result.size = draws(1);
    result.after = draws(2);
    const without = pixels(player);
    const unset = player.inputs.value;
    element.style.left = "0";
    await wait(300);
    const hour = player.inputs.value!;
    player.pause();
    player.inputs.value = 12;
    player.draw(2);
    const given = compare(without, pixels(player)).over;
    return { result, unset: unset === undefined, hour, given };
  } finally {
    prototype.drawArrays = drawArrays;
    player.dispose();
    element.remove();
  }
}

/** The picture of a page of 1280×720 on a plain screen and on one three times as dense, made small. */
async function scaled(plan: Plan) {
  const [width, height] = [1280, 720];
  const small = await pictureAt(plan, plan.still, [width, height]);
  Object.defineProperty(window, "devicePixelRatio", { value: 3, configurable: true });
  const large = await pictureAt(plan, plan.still, [width, height]).finally(() =>
    Object.defineProperty(window, "devicePixelRatio", { value: 1, configurable: true }),
  );
  if (large.length !== small.length * 9) throw new Error("The large picture is not three times larger.");
  const light = Float64Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
  const shrunk = new Uint8Array(small.length);
  for (let i = 0; i < small.length; i++) {
    const [x, y, channel] = [(i >> 2) % width, Math.floor((i >> 2) / width), i & 3];
    let sum = 0;
    for (let j = 0; j < 9; j++) {
      const at = (y * 3 + Math.floor(j / 3)) * width * 3 + x * 3 + (j % 3);
      sum += light[large[at * 4 + channel]!]!;
    }
    shrunk[i] = Math.round((sum / 9) ** (1 / 2.2) * 255);
  }
  return { ...compare(small, shrunk), tile: worstTile(small, shrunk, width) };
}

/** For a page that asks for reduced motion: one still picture, then nothing. */
async function reduced(plan: Plan) {
  const element = frameOf(SMALL, false);
  const player = mount(element, plan, { pauseButton: element });
  await player.ready;
  const draws = await countDraws(() => wait(700));
  const shown = player.canvas.style.opacity === "1";
  const nothingToPause = element.querySelector("button")!.hidden === true;
  const at = player.time;
  player.draw(at);
  const gap = compare(pixels(player), await pictureAt(plan, plan.still));
  player.dispose();
  element.remove();
  return { draws, shown, nothingToPause, at, ...gap };
}

async function mounts(plan: Plan, count: number) {
  const keeperFrame = frameOf(SMALL, false);
  const keeper = mount(keeperFrame, plan);
  await keeper.ready;
  let lost = 0;
  let left = 0;
  for (let i = 0; i < count; i++) {
    const element = frameOf([160, 90], false);
    const player = mount(element, plan);
    await player.ready;
    player.draw(0);
    const gl = player.canvas.getContext("webgl2")!;
    if (gl.isContextLost() || gl.getError()) lost++;
    player.dispose();
    await frames(1);
    left += element.childElementCount;
    element.remove();
  }
  const keeperLost = keeper.canvas.getContext("webgl2")!.isContextLost();
  const alive = await countDraws();
  keeper.dispose();
  keeperFrame.remove();
  return { lost, left, keeperLost, alive };
}

/** Read each view before the next overwrites the lower left corner of the shared canvas. */
async function sharedViews(plans: Plan[], count: number, script?: string) {
  const api: { createRenderer: typeof createRenderer; isLinked: typeof isLinked } =
    script ? new Function(`${script};return Player`)() : { createRenderer, isLinked };
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false })!;
  const programs: Programs = new Map();
  const inputs: Inputs = { pointer: [0.5, 0.5, 0], scroll: 0 };
  const open = () => api.createRenderer(gl, inputs, programs);
  const scenes = plans.map((plan) => ({ plan, renderer: open() }));
  const views = await Promise.all(Array.from({ length: count }, async (_, i) => {
    const scene = scenes[i % scenes.length]!;
    const size: Size = [96 + i * 8, 64 + i * 4];
    const player = await still(scene.plan, size);
    return { scene, player, size, name: String(i) };
  }));
  let worst = 0;
  const prepare = async () => {
    for (const { plan, renderer } of scenes) {
      while (!renderer.compile(plan)) await frames(1);
      renderer.use(plan);
    }
    if (programs.size !== new Set(plans.flatMap((plan) => plan.shaders)).size) throw Error("Programs missing");
  };
  const compareViews = (time: number, reset = false) => {
    for (const { scene: { renderer }, player, size: [width, height], name } of views) {
      renderer.view(name);
      renderer.resize(width, height, 1);
      const action = reset ? "seek" : "draw";
      for (const _ of renderer[action](time)) { /* finish this frame */ }
      const data = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data);
      if (canvas.width !== 300 || canvas.height !== 150 || gl.getError()) throw Error("Shared canvas changed");
      player[action](time);
      worst = Math.max(worst, compare(data, pixels(player)).max);
    }
  };
  await prepare();
  compareViews(0, true);
  compareViews(1 / 60);
  const gone = views.shift()!;
  gone.scene.renderer.view("");
  gone.scene.renderer.drop(gone.name);
  gone.player.close();
  compareViews(2 / 60);
  const extension = gl.getExtension("WEBGL_lose_context")!;
  canvas.addEventListener("webglcontextlost", (event) => event.preventDefault());
  extension.loseContext();
  await wait(100);
  if (!gl.isContextLost()) throw Error("Context still available");
  const restored = new Promise((done) => canvas.addEventListener("webglcontextrestored", done, { once: true }));
  extension.restoreContext();
  await restored;
  programs.clear();
  for (const scene of scenes) scene.renderer = open();
  await prepare();
  compareViews(0.1, true);
  for (const { player } of views) player.close();
  if (![...programs.values()].every((program) => api.isLinked(gl, program))) throw Error("Still compiling");
  // Abandon a new view before its compile completes. Its programs must stay with the owner until linked.
  const last = open();
  const plan = plans[0]!;
  const before = programs.size;
  const query = gl.getProgramParameter;
  gl.getProgramParameter = (program, name) => name === 0x91b1 ? false : query.call(gl, program, name);
  last.view("pending");
  last.compile({ ...plan, shaders: plan.shaders.map((source) => source + "\n ") });
  last.view("");
  last.drop("pending");
  if (programs.size <= before || !last.preparing()) throw Error("Lost pending program");
  gl.getProgramParameter = query;
  while (last.preparing()) await frames(1);
  for (const program of programs.values()) gl.deleteProgram(program);
  gl.getExtension("WEBGL_lose_context")!.loseContext();
  return worst;
}

async function recovery(plan: Plan) {
  const player = await still(plan);
  player.seek(2.5);
  const before = pixels(player);
  const extension = player.canvas.getContext("webgl2")!.getExtension("WEBGL_lose_context")!;
  extension.loseContext();
  await wait(100);
  const lost = player.canvas.getContext("webgl2")!.isContextLost();
  // In sight, so that it comes back by itself. Paused, so that it comes back to the same second.
  player.pause();
  player.canvas.parentElement!.style.left = "0";
  await wait(100);
  const drawn = countDraws(() => extension.restoreContext());
  // Until it has been quiet for a while.
  await drawn;
  while ((await countDraws()) > 0);
  player.draw(player.time);
  const result = { lost, ...compare(before, pixels(player)) };
  player.close();
  return result;
}

/** `mount` of this side, or that of a script of `buildPlayers`. */
const mountOf = (script?: string): typeof mount => (script ? new Function(`${script};return Player.mount`)() : mount);

/** With `steps`: how far the player is from the CSS animation that it goes with, in seconds, at each point of its life. */
async function guided(plan: Plan, script?: string) {
  const mount = mountOf(script);
  const element = frameOf(SMALL, false);
  const sheet = document.createElement("style");
  sheet.textContent = "@keyframes bench{to{opacity:.5}}";
  const banner = document.createElement("div");
  banner.style.animation = "bench 3s linear";
  element.append(sheet, banner);
  const [animation] = banner.getAnimations() as [Animation];
  const seconds = () => (animation.currentTime as number) / 1000;
  const player = mount(element, plan, { steps: element, adapt: false });
  const gap = () => Math.abs(player.time - seconds());
  // As if the page had been going for a while when the first picture is ready.
  animation.currentTime = 1000;
  await player.ready;
  await frames(5);
  const late = gap();
  animation.currentTime = 2200;
  await frames(5);
  const ahead = gap();
  animation.currentTime = 300;
  await frames(5);
  const back = gap();
  animation.currentTime = 2800;
  await animation.finished;
  await frames(5);
  const end = player.time;
  const after = await countDraws();
  player.draw(player.time);
  const picture = compare(pixels(player), await pictureAt(plan, 3));
  animation.play();
  await frames(8);
  const replay = gap();
  player.dispose();
  // Without an animation in there it plays alone.
  banner.remove();
  const other = mount(element, plan, { steps: element, adapt: false });
  await other.ready;
  await wait(500);
  const alone = other.time;
  other.dispose();
  element.remove();
  return { late, ahead, back, end, after, alone, picture, replay };
}

/** Goes away while the card says that it still prepares its programs, and says when its context is let go. */
async function leaves(plan: Plan, script?: string) {
  const mount = mountOf(script);
  const { prototype } = WebGL2RenderingContext;
  const { getProgramParameter } = prototype;
  const COMPLETION_STATUS = 0x91b1;
  prototype.getProgramParameter = function (program, name) {
    return name === COMPLETION_STATUS ? false : getProgramParameter.call(this, program, name);
  };
  const element = frameOf(SMALL, false);
  try {
    const player = mount(element, plan);
    const gl = player.canvas.getContext("webgl2")!;
    await frames(5);
    player.dispose();
    const left = element.childElementCount;
    await wait(600);
    const early = gl.isContextLost();
    prototype.getProgramParameter = getProgramParameter;
    await wait(600);
    return { left, early, lost: gl.isContextLost() };
  } finally {
    prototype.getProgramParameter = getProgramParameter;
    element.remove();
  }
}

/** The numbers of WebGL that this browser does not know by those names. */
function misnamed(numbers: Readonly<Record<string, number>>) {
  const gl = document.createElement("canvas").getContext("webgl2")!;
  const known = [gl, gl.getExtension("KHR_parallel_shader_compile")] as unknown as (Record<string, number> | null)[];
  return Object.keys(numbers).filter((name) => !known.some((names) => names?.[name] === numbers[name]));
}

/** The first plan can be replaced before the first animation frame. */
async function replaced(first: Plan, last: Plan) {
  const element = frameOf(SMALL);
  const player = mount(element, first);
  try {
    const changed = player.update(last);
    await player.ready;
    player.draw(0);
    const shown = pixels(player);
    await changed;
    return compare(shown, await pictureAt(last, 0));
  } finally {
    player.dispose();
    element.remove();
  }
}

/** Whether a playing picture goes after the pointer and the scroll of the page. */
async function follows(plan: Plan) {
  const element = frameOf(SMALL, false);
  const filler = document.createElement("div");
  filler.style.height = "3000px";
  document.body.append(filler);
  const player = mount(element, plan);
  await player.ready;
  await wait(300);
  const { pointer } = player.inputs;
  const before = pointer[2];
  element.hidden = true;
  dispatchEvent(new PointerEvent("pointermove", { clientX: 20, clientY: 10 }));
  element.hidden = false;
  await frames(5);
  dispatchEvent(new PointerEvent("pointermove", { clientX: 480, clientY: 90, pointerType: "mouse" }));
  await wait(1200);
  const there = [...pointer];
  scrollTo(0, 180);
  document.documentElement.dispatchEvent(new PointerEvent("pointerleave"));
  await wait(1200);
  const result = { before, there, after: pointer[2], scroll: player.inputs.scroll };
  player.dispose();
  element.remove();
  filler.remove();
  scrollTo(0, 0);
  return result;
}

/** What an exported page shows at `time`, as base64, against this side. */
async function against(plan: Plan, time: number, picture: string) {
  const bytes = Uint8Array.from(atob(picture), (c) => c.charCodeAt(0));
  return compare(bytes, await pictureAt(plan, time));
}

// Backgrounds and effects.

const TINY: Size = [320, 180];

export interface ControlTest {
  name: string;
  /** Plans that should not look the same, with the control at different values. */
  plans: Plan[];
}

/** Whether it moves and closes, and which controls change nothing. Rejects if a shader does not compile. */
async function judge(plan: Plan, controls: ControlTest[]) {
  const player = await still(plan, TINY);
  const { loop } = plan;
  const step = 1 / 60;
  player.seek(0);
  const first = pixels(player);
  const around: Uint8Array[] = [];
  // Each one with its own past, a turn later: the last steps of the loop and the first of the next.
  for (const at of [loop - 2 * step, loop - step, loop, loop + step]) {
    player.seek(at);
    around.push(pixels(player));
  }
  const [a, b, c, d] = around as [Uint8Array, Uint8Array, Uint8Array, Uint8Array];
  const jumps = [worstTile(a, b, TINY[0]), worstTile(b, c, TINY[0]), worstTile(c, d, TINY[0])];
  let moves = false;
  for (const part of [0.37, 0.5]) {
    player.seek(loop * part);
    moves ||= compare(first, pixels(player)).over > 0.001;
  }

  const dead: string[] = [];
  const inert: Inputs = { pointer: [0.5, 0.5, 0], scroll: 0, value: undefined };
  // Some controls only say how it answers to a person.
  const visited: Inputs = { pointer: [0.3, 0.65, 1], scroll: 0.6, value: 0.6 };
  for (const { name, plans } of controls) {
    let changes = false;
    for (const inputs of [inert, visited]) {
      for (const time of [plan.still, loop * 0.7]) {
        if (changes) break;
        let last: Uint8Array | undefined;
        for (const each of plans) {
          await player.update(each);
          Object.assign(player.inputs, inputs);
          player.seek(time);
          const picture = pixels(player);
          changes ||= last !== undefined && compare(last, picture).over > 0.001;
          last = picture;
        }
      }
    }
    if (!changes) dead.push(name);
  }
  player.close();
  return { lap: compare(first, c), jumps, moves, dead };
}

const toPng = (canvas: HTMLCanvasElement) => {
  const url = canvas.toDataURL("image/png");
  return url.slice(url.indexOf(",") + 1);
};

async function picture(plan: Plan, time: number, size: Size) {
  const player = await still(plan, size);
  await player.seekExact(time);
  const png = toPng(player.canvas);
  player.close();
  return png;
}

export interface Cell {
  label: string;
  plan: Plan;
  time: number;
}

/** Every variant on a desktop and on a phone, side by side. */
async function sheet(cells: Cell[]) {
  const [desktop, phone]: Size[] = [[1280, 720], [390, 844]];
  const [height, gap, title] = [450, 12, 34];
  const wide = [desktop!, phone!].map(([w, h]) => Math.round((w * height) / h));
  const cell = [wide[0]! + wide[1]! + 2 * gap, height + title + gap] as const;
  const columns = cells.length > 1 ? 2 : 1;
  const canvas = document.createElement("canvas");
  canvas.width = cell[0] * columns + gap;
  canvas.height = cell[1] * Math.ceil(cells.length / columns) + gap;
  const paper = canvas.getContext("2d")!;
  paper.fillStyle = "#111";
  paper.fillRect(0, 0, canvas.width, canvas.height);
  paper.fillStyle = "#ddd";
  paper.font = "18px system-ui, sans-serif";
  paper.imageSmoothingQuality = "high";
  for (const [i, { label, plan, time }] of cells.entries()) {
    const x = gap + (i % columns) * cell[0];
    const y = gap + Math.floor(i / columns) * cell[1];
    paper.fillText(label, x, y + 20);
    let left = x;
    for (const [j, size] of [desktop!, phone!].entries()) {
      const player = await still(plan, size);
      await player.seekExact(time);
      paper.drawImage(player.canvas, left, y + title, wide[j]!, height);
      player.close();
      left += wide[j]! + gap;
    }
  }
  return toPng(canvas);
}

/** Hands over one loop, frame by frame, drawn at 60 whatever the video has. */
async function video(plan: Plan, size: Size, fps: number) {
  const { give } = window as unknown as { give(jpeg: string): Promise<void> };
  const player = await still(plan, size);
  await player.seekExact(0);
  const count = Math.round(plan.loop * fps);
  const steps = Math.max(1, Math.round(60 / fps));
  for (let i = 0; i < count; i++) {
    const url = player.canvas.toDataURL("image/jpeg", 0.97);
    await give(url.slice(url.indexOf(",") + 1));
    for (let j = 1; j <= steps; j++) await player.drawExact((i + j / steps) / fps);
  }
  player.close();
  return count;
}

const bench = {
  adapts, button, once, scaled, fallback: fallbackOf,
  players: () => players,
  rates, same, lap, halo, change, idle, reduced, mounts, sharedViews, recovery, replaced, follows, guided, leaves, misnamed, against,
  judge, picture, sheet, video,
  ...media,
};
export type Bench = typeof bench;
Object.assign(window, { bench });
