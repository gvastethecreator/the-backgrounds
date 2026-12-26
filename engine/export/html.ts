import type { PlayerOptions } from "../player/mount.ts";
import type { Plan } from "../player/plan.ts";
import { creditsOf } from "./credits.ts";
import type { Players } from "./player.ts";

export interface HtmlOptions {
  plan: Plan;
  /** The script that `playerOf` gives. */
  player: string;
  title: string;
  /** CSS background in sight until the first picture, and when WebGL2 is missing: see `fallback.ts`. */
  fallback: string;
  /** Inside a section of the page, which moves with it. Without it, fixed behind all of the page. */
  section?: boolean;
  /** A button in the corner to stop it. */
  pauseButton?: boolean;
  /** The other options of the player that are not the usual ones. */
  options?: Pick<PlayerOptions, "maxPixels" | "maxFps" | "adapt">;
}

/** The one that a scene needs, of those of `buildPlayers` or, in a program made with Vite, of `virtual:player`. */
export const playerOf = ({ media }: Plan, players: Players): string =>
  media ? players.media : players.plain;

/** The plan as a JavaScript object. One pass per line, so its values can be found and changed by hand. */
export function settingsOf(plan: Plan): string {
  const { shaders, passes, media, ...timing } = plan;
  return `{
  ...${JSON.stringify(timing)},
  passes: [
    ${passes.map((pass) => JSON.stringify(pass)).join(",\n    ")}
  ],
  shaders: [
    ${shaders.map((shader) => JSON.stringify(shader)).join(",\n    ")}
  ]${media ? `,\n  media: ${JSON.stringify(media)}` : ""}
}`;
}

/** One page that plays the plan. It needs no network, except for the files that `packMedia` puts next to it. */
export function exportHtml(
  { plan, player, title, fallback, section, pauseButton, options = {} }: HtmlOptions,
): string {
  const chosen = [
    ...Object.entries(options).map(([name, value]) => `${name}: ${value}`),
    ...(pauseButton
      ? [`pauseButton: ${section ? 'document.querySelector("section")' : "document.body"}`]
      : []),
  ];
  const credits = creditsOf(plan);
  return `<!doctype html>
<html lang="en">
${credits && `<!-- ${credits} -->
`}<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${title.replace(/[&<]/g, (c) => (c === "&" ? "&amp;" : "&lt;"))}</title>
<style>
${section ? `body{margin:0}
section{position:relative;isolation:isolate;min-height:100vh}
` : ""}#background{position:${
    section ? "absolute" : "fixed"
  };inset:0;z-index:-1;background:${fallback.replaceAll("<", "")}}
</style>
${section ? `<section>
<div id="background"></div>
<!-- What goes over it. -->
</section>` : '<div id="background"></div>'}
<script>
const plan = ${inScript(settingsOf(plan))};
</script>
<script>${inScript(player)}
// player.pause() stops it and player.play() goes on.
const player = Player.mount(document.getElementById("background"), plan${
    chosen.length ? `, { ${chosen.join(", ")} }` : ""
  });
</script>
</html>
`;
}

/** Nothing inside a script may look like the end of it, or like a comment. */
export const inScript = (code: string) =>
  code.replace(/<(?=\/script|!--)/gi, "\\x3c");
