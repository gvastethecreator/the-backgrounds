/** From a plan to a file: `the-backgrounds/export`. The scripts that `playerOf` takes come from `player.ts`, apart, because it needs Vite. */
export { creditsOf } from "./credits.js";
export { createEasel, type Easel } from "./easel.js";
export { fallbackOf } from "./fallback.js";
export { exportGlsl } from "./glsl.js";
export { exportHtml, type HtmlOptions, inScript, playerOf, settingsOf } from "./html.js";
export { type Packed, packMedia } from "./media.js";
export type { Players } from "./player.js";
export { exportReact, type ReactOptions } from "./react.js";
export { exportScript, type ScriptOptions, scriptLine } from "./script.js";
