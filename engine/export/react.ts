import type { Plan } from "../player/plan.ts";
import { creditsOf } from "./credits.ts";
import { settingsOf } from "./html.ts";

export interface ReactOptions {
  plan: Plan;
  /** The script that `playerOf` gives. */
  player: string;
  title: string;
  /** The name of the component, in capitals as React wants it. */
  name: string;
  fallback: string;
  /** Fills its parent. Without it, goes behind all of the page. */
  section?: boolean;
  pauseButton?: boolean;
}

/** One file with a component, its types and nothing to install. */
export function exportReact(
  { plan, player, title, name, fallback, section, pauseButton }: ReactOptions,
): string {
  const credits = creditsOf(plan);
  const place = section ? "absolute" : "fixed";
  return `// @ts-nocheck: the player is minified. The types of the component still count where it is used.
/* eslint-disable */
"use client";

import { type CSSProperties, useEffect, useRef } from "react";

export interface ${name}Props {
  className?: string;
  /** Goes over its own, which are \`position: ${place}\`, \`inset: 0\` and \`zIndex: -1\`. */
  style?: CSSProperties;
  paused?: boolean;
  /** Pictures per second at most. Without it, those of the screen. */
  maxFps?: number;
  /** A number of yours for the backgrounds that answer to one. */
  value?: number;
}

/**
 * ${title.replaceAll("*/", "* /")}, from the-backgrounds by gvaste. ${
    section
      ? "It fills its parent, which needs `position: relative` and `isolation: isolate`."
      : "It goes behind all of the page."
  }${credits && `
 * ${credits}`}
 */
export default function ${name}({ className, style, paused = false, maxFps, value }: ${name}Props) {
  const layer = useRef<HTMLDivElement>(null);
  const corner = useRef<HTMLDivElement>(null);
  const player = useRef(null);
  const latest = useRef({ paused, value });
  latest.current = { paused, value };

  useEffect(() => {
    let own;
    try {
      own = Player.mount(layer.current, plan, {
        paused: latest.current.paused,
        maxFps,${pauseButton ? "\n        pauseButton: corner.current," : ""}
      });
    } catch (error) {
      // Without WebGL2 the still picture stays.
      console.warn(error);
      return;
    }
    own.inputs.value = latest.current.value;
    player.current = own;
    return () => {
      player.current = null;
      own.dispose();
    };
  }, [maxFps]);

  useEffect(() => {
    if (paused) player.current?.pause();
    else player.current?.play();
  }, [paused]);

  useEffect(() => {
    const own = player.current;
    if (!own || own.inputs.value === value) return;
    own.inputs.value = value;
    // While it plays, the next picture already has it.
    if (paused) own.ready.then(() => player.current === own && own.draw(own.time));
  }, [value, paused]);

  return (
    <>
      <div ref={layer} className={className} style={{ ...PLACE, ...style }} aria-hidden />${
    pauseButton
      ? `
      <div ref={corner} style={{ position: "${place}", right: 0, bottom: 0, zIndex: 1 }} />`
      : ""
  }
    </>
  );
}

const PLACE: CSSProperties = {
  position: "${place}",
  inset: 0,
  zIndex: -1,
  background: ${JSON.stringify(fallback)},
};

const plan = ${settingsOf(plan)};

${player}
`;
}
