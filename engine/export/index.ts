/** From a plan to a file: `the-backgrounds/export`. The scripts that `playerOf` takes come from `player.ts`, apart, because it needs Vite. */
export { creditsOf } from "./credits.ts";
export { createEasel, type Easel } from "./easel.ts";
export { fallbackOf } from "./fallback.ts";
export { exportGlsl } from "./glsl.ts";
export { exportHtml, type HtmlOptions, inScript, playerOf, settingsOf } from "./html.ts";
export { type Packed, packMedia } from "./media.ts";
export type { Players } from "./player.ts";
export { exportReact, type ReactOptions } from "./react.ts";
export { exportScript, type ScriptOptions, scriptLine } from "./script.ts";
