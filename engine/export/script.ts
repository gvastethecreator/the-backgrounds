import type { Plan } from "../player/plan.ts";
import { creditsOf } from "./credits.ts";
import { settingsOf } from "./html.ts";

export interface ScriptOptions {
  plan: Plan;
  /** The script that `playerOf` gives. */
  player: string;
  title: string;
  /** The name of the file. */
  file: string;
  fallback: string;
  /** Fills what the line is pasted in. Without it, goes behind all of the page. */
  section?: boolean;
  pauseButton?: boolean;
}

/** What is pasted in the page. */
export const scriptLine = (file: string): string => `<script src="${file}" defer></script>`;

/**
 * A script that puts the background in any page by itself. It leaves nothing in `window`, so there can be several, and lives in
 * a shadow root, so the styles of the page do not reach it.
 */
export function exportScript(
  { plan, player, title, file, fallback, section, pauseButton }: ScriptOptions,
): string {
  const place = section ? "absolute" : "fixed";
  const credits = creditsOf(plan);
  const comment = (text: string) => text.replaceAll("*/", "* /");
  return `/*
${comment(title)}, from the-backgrounds by gvaste.
${
    section
      ? "Paste this line inside the section that it fills:"
      : "Paste this line anywhere in the page:"
  }
${comment(scriptLine(file))}
From other code, \`document.querySelector('script[src*="${comment(file)}"]').player\` has pause(), play() and inputs.value.${credits && `
${credits}`}
*/
(() => {
const plan = ${settingsOf(plan)};
${player}
const script = document.currentScript;
${plan.media ? "// Its files are next to this one.\nfor (const file of Object.values(plan.media)) file.src = new URL(file.src, script.src).href;\n" : ""}const home = ${section ? "script.parentElement" : "document.body"};
${section ? 'if (getComputedStyle(home).position === "static") home.style.position = "relative";\n' : ""}// So that it stays over the background color of the page and under everything else.
home.style.isolation = "isolate";
const add = (outside, inside) => {
  const host = document.createElement("div");
  host.style.cssText = "all:initial;position:${place};" + outside;
  const layer = document.createElement("div");
  layer.style.cssText = inside;
  host.attachShadow({ mode: "open" }).append(layer);
  home.append(host);
  return layer;
};
const layer = add("inset:0;z-index:-1", ${JSON.stringify(`position:${place};inset:0;background:${fallback}`)});
try {
  script.player = Player.mount(layer, plan${
    pauseButton
      ? `, {
    pauseButton: add("right:0;bottom:0;z-index:${section ? 1 : 2147483647}", "position:absolute;inset:0"),
  }`
      : ""
  });
} catch (error) {
  // Without WebGL2 the still picture stays.
  console.warn(error);
}
})();
`;
}
