import type { Cut } from "./video.ts";

/** How long a clip is, in frames that fit exactly in its seconds. The shortest is a tenth of a second. */
export function lengthOf({ from, to, fade, speed = 1 }: Pick<Cut, "from" | "to" | "fade" | "speed">, fps: number) {
  const whole = (to - from) / speed;
  const melted = Math.min(Math.max(0, fade ?? Math.min(1, whole / 4)), whole / 2);
  const frames = Math.max(Math.ceil(fps / 10), Math.round((whole - melted) * fps));
  return { frames, seconds: frames / fps, melted: Math.round(melted * fps) };
}
