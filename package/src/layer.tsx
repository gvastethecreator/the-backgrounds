import { type CSSProperties, type ReactElement, useEffect, useRef } from "react";
import type { Player, PlayerOptions } from "../../engine/player/mount.ts";
import type { Plan } from "../../engine/player/plan.ts";

/** What the component of every background takes, besides its own controls. */
export interface LayerProps extends Pick<PlayerOptions, "maxFps" | "maxPixels" | "adapt" | "paused"> {
  className?: string | undefined;
  /**
   * Goes over its own, which fills the parent: `position: absolute`, `inset: 0` and `zIndex: -1`. With
   * `position: "fixed"` it goes behind all of the page.
   */
  style?: CSSProperties | undefined;
  /** CSS background in sight until the first picture, and when WebGL2 is missing. Without it, a color of its own. */
  fallback?: string | undefined;
  /** A button in the lower right corner to stop it. */
  pauseButton?: boolean | undefined;
}

interface Playing extends LayerProps {
  mount: (element: HTMLElement, plan: Plan, options: PlayerOptions) => Player;
  /** Makes the plan. Only in the browser, and it may throw. */
  plan: () => Plan;
  /** Another one means another plan. */
  mark: unknown;
}

/** A background is not worth an error in the page: without it, the fallback stays. */
const warn = (error: unknown) => console.warn(error);

export function Layer({
  mount, plan, mark, className, style, fallback, paused = false, pauseButton = false, maxFps, maxPixels, adapt,
}: Playing): ReactElement {
  const layer = useRef<HTMLDivElement>(null);
  const corner = useRef<HTMLDivElement>(null);
  const player = useRef<Player>(undefined);
  /** Only after it could not begin. */
  const retry = useRef<() => void>(undefined);
  const latest = useRef({ plan, paused });
  useEffect(() => {
    latest.current = { plan, paused };
  });

  useEffect(() => {
    let own: Player | undefined;
    let gone = false;
    const begin = () => {
      if (gone || own) return;
      try {
        own = mount(layer.current!, latest.current.plan(), {
          paused: latest.current.paused,
          ...(maxFps && { maxFps }),
          ...(maxPixels && { maxPixels }),
          ...(adapt !== undefined && { adapt }),
          ...(pauseButton && { pauseButton: corner.current! }),
        });
        own.ready.catch(warn);
        player.current = own;
      } catch (error) {
        warn(error);
        // With other props it may be right.
        retry.current = begin;
      }
    };
    // Strict mode puts it, takes it away and puts it again at once: only the last one asks for the graphics card.
    queueMicrotask(begin);
    return () => {
      gone = true;
      player.current = retry.current = undefined;
      own?.dispose();
    };
  }, [mount, maxFps, maxPixels, adapt, pauseButton]);

  useEffect(() => {
    if (paused) player.current?.pause();
    else player.current?.play();
  }, [paused]);

  useEffect(() => {
    retry.current?.();
    try {
      player.current?.update(latest.current.plan()).catch(warn);
    } catch (error) {
      warn(error);
    }
  }, [mark]);

  return (
    <>
      <div
        ref={layer}
        className={className}
        style={{ position: "absolute", inset: 0, zIndex: -1, background: fallback, ...style }}
        aria-hidden
      />
      {pauseButton && (
        <div ref={corner} style={{ position: style?.position ?? "absolute", right: 0, bottom: 0, zIndex: 1 }} />
      )}
    </>
  );
}
