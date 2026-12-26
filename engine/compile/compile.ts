import type { Background, Effect, Glsl, PassDefinition, Point, Scene, Use, Values } from "../contract.ts";
import type { MediaFile, Pass, Plan } from "../player/plan.ts";
import { minify, PRESENT, withLibrary } from "./glsl.ts";
import { SAMPLE, SAMPLE_SIZE } from "./sample.ts";
import { clamp, inShader, linearOf, stopsOf, valuesOf } from "./values.ts";

/** A piece ready to be written: its options are chosen and its values settled. */
interface Settled {
  id: string;
  definition: Background | Effect;
  values: Values;
  seed: number;
}

/**
 * A shader being written: a picture and the steps joined to it so far. All of it is a function of
 * the place, so what moves the picture only has to change the place before the steps it moves.
 */
interface Draft {
  pieces: number;
  code: string;
  /** From the place on screen to the one of the first step, the last effect first. */
  moves: string;
  /** The variable with the place of the last step. */
  at: string;
  body: string;
  values: Pass["values"];
  reads: Pass["reads"];
}

export interface CompileOptions {
  /** Off, every effect gets a pass of its own. The picture is the same. */
  fuse?: boolean;
}

export function compile(scene: Scene, { fuse = true }: CompileOptions = {}): Plan {
  const uses = [scene.background, ...scene.effects];
  if (new Set(uses.map(({ id }) => id)).size < uses.length) {
    throw new Error("Two pieces of the scene share an id.");
  }
  const settle = (use: Use<Background | Effect>): Settled => ({
    id: use.id,
    definition: use.definition,
    values: valuesOf(use),
    seed: scene.background.seed ?? 0,
  });
  const background = settle(scene.background);
  const effects = scene.effects.map((use) => ({
    ...settle(use),
    definition: use.definition,
    mix: use.mix ?? 1,
  }));

  const shaders: string[] = [];
  const passes: Pass[] = [];
  const media: Record<string, MediaFile> = {};
  /** The images that change by themselves: a video, and a pass that would be drawn once if it did not read it. */
  const lively = new Set<string>();

  const push = (code: string, pass: Omit<Pass, "shader">) => {
    const source = minify(withLibrary(code));
    if (!shaders.includes(source)) shaders.push(source);
    passes.push({ shader: shaders.indexOf(source), ...pass });
  };

  /** The image of a file of the person, or of the sample while there is none. */
  const imageOfFile = ({ id }: Settled, name: string, file: MediaFile) => {
    const image = file.src ? `file:${id}/${name}` : "file:sample";
    if (file.src) media[image] = file;
    else if (!passes.some(({ output }) => output === image)) {
      push(SAMPLE, { values: {}, reads: {}, output: image, size: 540, once: true });
    }
    if (file.seconds) lively.add(image);
    return image;
  };

  /** The passes a piece draws before its final step. */
  const prepare = (piece: Settled, input?: string) => {
    for (const pass of piece.definition.passes ?? []) {
      const { code, values, files } = write(piece, pass.glsl, "p_", imageOfFile);
      const { samplers, reads: own } = connect(piece, pass.reads, "p_", input);
      const reads = { ...own, ...files };
      const output = imageOf(piece, pass.name);
      if (pass.once && !still(piece, pass, code)) {
        throw new Error(
          `"${pass.name}" of ${piece.definition.label} is drawn once, so nothing in it can move.`,
        );
      }
      const once = pass.once && !Object.values(reads).some((image) => lively.has(image));
      if (pass.once && !once) lively.add(output);
      push(`${samplers}${code}\nvoid main() { result = p_main(gl_FragCoord.xy / uSize); }`, {
        values,
        reads,
        output,
        ...(pass.size && { size: pass.size }),
        ...(pass.cell && { cell: pass.cell(piece.values) }),
        ...(pass.memory && { memory: pass.memory }),
        ...(once && { once }),
      });
    }
  };

  /** Joins the final code of a piece to the shader being written, with a value of the system. */
  const join = (
    draft: Draft,
    piece: Settled,
    [name, value]: [name: string, value: number],
    glsl: Glsl,
    input?: string,
  ) => {
    const prefix = `${String.fromCharCode(97 + draft.pieces++)}_`;
    const { code, values, files } = write(piece, glsl, prefix, imageOfFile);
    const { samplers, reads } = connect(piece, piece.definition.reads, prefix, input);
    draft.code += `uniform float ${prefix}${name};${samplers}${code}\n`;
    Object.assign(draft.values, values, { [prefix + name]: value });
    Object.assign(draft.reads, reads, files);
    return prefix;
  };

  const finish = (draft: Draft, output?: string) => {
    push(
      `${draft.code}${output ? "" : PRESENT}
      void main() {
        vec2 ${draft.at} = gl_FragCoord.xy / uSize;
        ${draft.moves}${draft.body}
        result = ${output ? "color" : "present(color)"};
      }`,
      { values: draft.values, reads: draft.reads, ...(output && { output }) },
    );
  };

  prepare(background);
  const start = (code = "", body = "", reads: Draft["reads"] = {}): Draft => ({
    pieces: 0, code, body, reads, moves: "", at: "uv", values: {},
  });
  let draft = start();
  const brightness = clamp(scene.background.brightness ?? 100, 0, 200) / 100;
  const ground = join(draft, background, ["brightness", brightness], scene.background.definition.glsl);
  draft.body = `vec4 color = ${ground}background(uv); color.rgb *= ${ground}brightness;`;

  let pictures = 0;
  for (const effect of effects) {
    const { definition } = effect;
    const { label, passes: before = [], move, glsl } = definition;
    if (!move && !glsl) throw new Error(`${label} has neither \`move\` nor \`glsl\`.`);

    // An effect that samples the picture needs it finished. Two images taking turns are enough.
    let picture: string | undefined;
    if (!fuse || [definition, ...before].some(readsInput)) {
      picture = `picture${pictures++ % 2}`;
      finish(draft, picture);
      draft = start("uniform sampler2D uPicture;", "vec4 color = texture(uPicture, uv);", {
        uPicture: picture,
      });
    }
    prepare(effect, picture);

    const [moving, coloring] = [move, glsl].map((code) =>
      typeof code === "function" ? code(effect.values) : code,
    );
    const code = `${moving ?? ""}\n${coloring ?? ""}`;
    const own = join(draft, effect, ["mix", clamp(effect.mix, 0, 1)], code, picture);
    if (moving) {
      const from = `${own}uv`;
      const to = `${own}move(${from})`;
      draft.moves = `vec2 ${draft.at} = mirror(${mixesItself(moving) ? to : `mix(${from}, ${to}, ${own}mix)`});${draft.moves}`;
      draft.at = from;
    }
    if (coloring) {
      const after = `${own}effect(color, ${draft.at})`;
      draft.body += `color = ${mixesItself(coloring) ? after : `mix(color, ${after}, ${own}mix)`};`;
    }
  }
  finish(draft);

  return {
    shaders,
    passes,
    loop: scene.loop ?? lengthOf(background) ?? scene.background.definition.loop,
    still: scene.still ?? scene.background.definition.still,
    ...(Object.keys(media).length && { media }),
    ...(scene.background.definition.clock?.(background.values) && { clock: true }),
    // A memory that feeds another needs its own past settled first, so they add up.
    settle: [background, ...effects].reduce(
      (total, { definition, values }) => total + (definition.settle?.(values) ?? 0),
      0,
    ),
  };

  /** The background is part of an effect's image name: changing it starts the memories afresh. */
  function imageOf(piece: Settled, pass: string) {
    return piece === background ? `${piece.id}/${pass}` : `${background.id}/${piece.id}/${pass}`;
  }

  function connect(
    piece: Settled,
    wanted: Record<string, string> = {},
    prefix: string,
    input?: string,
  ) {
    const reads: Pass["reads"] = {};
    let samplers = "";
    for (const [name, source] of Object.entries(wanted)) {
      const pass = piece.definition.passes?.find((candidate) => candidate.name === source);
      const image = source === "input" ? input : pass && imageOf(piece, source);
      if (!image) {
        throw new Error(`${piece.definition.label} reads "${source}", which does not exist.`);
      }
      reads[prefix + name] = image;
      samplers += `uniform sampler2D ${prefix}${name};`;
      if (pass?.memory) samplers += `uniform float ${prefix}${name}Age;`;
    }
    return { samplers, reads };
  }
}

/** Seconds of the first video of a piece. */
const lengthOf = ({ definition, values }: Settled) =>
  Object.entries(definition.controls)
    .filter(([, { kind }]) => kind === "media")
    .map(([name]) => (values[name] as MediaFile).seconds)
    .find(Boolean);

const readsInput = ({ reads = {} }: Pick<PassDefinition, "reads">) =>
  Object.values(reads).includes("input");

/** Whether a pass that is drawn once has nothing that moves, neither its own nor in what it reads. */
const still = ({ definition }: Settled, { reads = {}, memory }: PassDefinition, code: string) =>
  !memory &&
  !/\bu(Phase|Pointer|Scroll|Value)\b/.test(code) &&
  Object.values(reads).every((name) =>
    definition.passes!.some((pass) => pass.name === name && pass.once),
  );

const mixesItself = (glsl: string) => /\$mix\b/.test(glsl);

/** Names the compiler gives, which a control cannot have. */
const TAKEN = ["seed", "mix", "brightness", "uv", "main", "background", "move", "effect"];

/** The GLSL of a piece with its own prefix, after the uniforms that it uses, and only those. */
function write(
  piece: Settled,
  glsl: Glsl,
  prefix: string,
  imageOfFile: (piece: Settled, name: string, file: MediaFile) => string,
) {
  const { definition, values: chosen, seed } = piece;
  const text = typeof glsl === "string" ? glsl : glsl(chosen);
  const values: Pass["values"] = {};
  const files: Pass["reads"] = {};
  let head = "";
  const uniform = (type: string, name: string, value: number | number[], size = "") => {
    values[prefix + name] = value;
    head += `uniform ${type} ${prefix}${name}${size};`;
  };

  for (const [name, control] of Object.entries(definition.controls)) {
    if (TAKEN.includes(name)) throw new Error(`"${name}" cannot be the name of a control.`);
    if (!new RegExp(`\\$${name}(Size)?\\b`).test(text)) continue;
    const value = chosen[name]!;
    if (control.kind === "number") uniform("float", name, inShader(control, Number(value)));
    else if (control.kind === "color") uniform("vec3", name, linearOf(String(value)));
    else if (control.kind === "point") {
      uniform("vec2", name, (value as Point).map((side) => side / 100));
    } else if (control.kind === "media") {
      const file = value as MediaFile;
      const own = prefix + name;
      files[own] = imageOfFile(piece, name, file);
      const size = file.src ? `textureSize(${own}, 0)` : SAMPLE_SIZE.join();
      head += `uniform sampler2D ${own};`;
      if (text.includes(`$${name}Size(`)) head += `vec2 ${own}Size() { return vec2(${size}); }`;
    } else if (control.kind === "palette") {
      const stops = stopsOf(value as Parameters<typeof stopsOf>[0]);
      const count = stops.length / 4;
      uniform("vec4", `${name}Stops`, stops, `[${count}]`);
      head += `vec3 ${prefix}${name}(float at) {
        vec4 last = ${prefix}${name}Stops[0];
        vec3 lab = last.xyz;
        for (int i = 1; i < ${count}; i++) {
          vec4 stop = ${prefix}${name}Stops[i];
          lab = mix(lab, stop.xyz, clamp((at - last.w) / max(stop.w - last.w, 1e-4), 0., 1.));
          last = stop;
        }
        return fromOklab(lab);
      }`;
    } else {
      throw new Error(`"${name}" is a choice: read it in a function, \`glsl: ({ ${name} }) => …\`.`);
    }
  }
  if (/\$seed\(/.test(text)) {
    uniform("float", "seedValue", seed);
    head += `uint ${prefix}seed(int channel) {
      return hash(uvec2(${prefix}seedValue, channel));
    }`;
  }
  return { code: `${head}${text.replaceAll("$", prefix)}`, values, files };
}
