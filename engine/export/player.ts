import { extname, resolve } from "node:path";
import { build, type Plugin } from "vite";

const PLAYER = resolve(import.meta.dirname, "../player");
/** `.ts` here, and `.js` where this is installed. */
const KIND = extname(import.meta.filename);

/** What an export carries: the player alone, or with what reads the files of the person. */
export interface Players {
  plain: string;
  media: string;
}

export interface PlayersOptions {
  /** Whether they know the option `steps` of `mount`. Off, unless told otherwise: no page of `exportHtml` and the others uses it. */
  steps?: boolean;
  /** Include createRenderer and isLinked for views on a shared WebGL2 canvas. */
  shared?: boolean;
}

/** What WebGL calls these numbers. A script cannot make the names shorter, and there are so many that they weigh. */
export const NUMBERS: Readonly<Record<string, number>> = {
  CLAMP_TO_EDGE: 33071, COLOR_ATTACHMENT0: 36064, COLOR_BUFFER_BIT: 16384, COMPLETION_STATUS_KHR: 37297, DRAW_FRAMEBUFFER: 36009,
  FRAGMENT_SHADER: 35632,
  FRAMEBUFFER: 36160, HALF_FLOAT: 5131, LINEAR: 9729, LINEAR_MIPMAP_LINEAR: 9987, LINK_STATUS: 35714, NEAREST: 9728,
  READ_FRAMEBUFFER: 36008, RGBA: 6408, RGBA16F: 34842, SIGNALED: 37145, SRGB8_ALPHA8: 35907, SYNC_GPU_COMMANDS_COMPLETE: 37143,
  SYNC_STATUS: 37140, TEXTURE0: 33984, TEXTURE_2D: 3553, TEXTURE_MIN_FILTER: 10241, TEXTURE_WRAP_S: 10242, TEXTURE_WRAP_T: 10243,
  TRIANGLES: 4, UNSIGNED_BYTE: 5121, VERTEX_SHADER: 35633,
};

/** Writes those numbers in the player. A name that is not in the list stays, and works too. */
export const numbers = (): Plugin => ({
  name: "webgl-numbers",
  enforce: "pre",
  transform: (code) => ({
    code: code.replace(/\b(?:gl|parallel)\.([A-Z]\w+)\b/g, (whole, name: string) => String(NUMBERS[name] ?? whole)),
    map: null,
  }),
});

export async function buildPlayers({ steps = false, shared = false }: PlayersOptions = {}): Promise<Players> {
  const [plain, media] = await Promise.all([buildPlayer(false, steps, shared), buildPlayer(true, steps, shared)]);
  return { plain, media };
}

/** `player/mount.ts` as one small script that leaves `Player` behind. */
async function buildPlayer(media: boolean, steps: boolean, shared: boolean): Promise<string> {
  const result = await build({
    configFile: false,
    logLevel: "error",
    plugins: [numbers()],
    define: { WITH_MEDIA: String(media), WITH_STEPS: String(steps), WITH_SHARED: String(shared) },
    build: {
      write: false,
      target: "es2022",
      lib: { entry: `${PLAYER}/${shared ? "index" : "mount"}${KIND}`, name: "Player", formats: ["iife"], fileName: "player" },
      // Without a mark that says it is a module, which nobody reads and every export would carry.
      rolldownOptions: { output: { generatedCode: { symbols: false } } },
    },
  });
  const [{ output }] = result as unknown as [{ output: { code: string }[] }];
  return output[0]!.code.trim();
}

/** For the Vite of a program that exports: `import players from "virtual:player"` gives those scripts as text. */
export function playerSource(options?: PlayersOptions): Plugin {
  const id = "\0virtual:player";
  return {
    name: "player-source",
    // `pnpm dev` would put what is installed in one file, and the workers would not be found next to it.
    config: () => ({ optimizeDeps: { exclude: ["the-backgrounds"] } }),
    resolveId: (source) => (source === "virtual:player" ? id : undefined),
    async load(asked) {
      if (asked !== id) return;
      for (const file of ["index", "mount", "renderer", "media", "card"]) this.addWatchFile(`${PLAYER}/${file}${KIND}`);
      return `export default ${JSON.stringify(await buildPlayers(options))};`;
    },
  };
}
