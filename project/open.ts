import { z } from "zod";
import type { Background, Control, Effect, Value } from "../engine/contract.ts";
import { find } from "./catalog.ts";
import type { Catalog } from "./catalog.ts";
import { valuesOfVariant } from "./create.ts";
import { FORMAT, SCHEMA, projectSchema } from "./schema.ts";
import type { Project } from "./schema.ts";

const MAX_TEXT = 5 * 1024 * 1024;

/** What the person should know about a project that did open. `path` is the place in the file, like `effects.2.values.size`. */
export type Notice =
  /** The number did not fit its range or its step. */
  | { kind: "adjusted"; path: string; from: number; to: number }
  /** The file does not say it, or names an option that is gone: the usual value takes its place. */
  | { kind: "filled"; path: string }
  /** Drawn by a newer version than the one it was saved with. */
  | { kind: "improved"; path: string; piece: string; from: number; to: number }
  /** Kept as it was, but it cannot be drawn. */
  | { kind: "unavailable"; path: string; piece: string; reason: "unknown" | "newer" };

export type Opened =
  | { ok: true; project: Project; notices: readonly Notice[] }
  /** Saved by a later app. Opening it would lose what this one does not understand. */
  | { ok: false; reason: "newer"; schema: number }
  | { ok: false; reason: "damaged"; path: string; message: string };

class Damaged extends Error {
  readonly path: string;
  constructor(path: string, message: string) {
    super(message);
    this.path = path;
  }
}

export const saveProject = (project: Project): string => `${JSON.stringify(project, null, 2)}\n`;

/** Reads a file nobody has checked. Either all of it opens or nothing does, and it never throws. */
export function openProject(text: string, catalog: Catalog): Opened {
  const notices: Notice[] = [];
  try {
    if (text.length > MAX_TEXT) throw new Damaged("", "The file is too large");
    const raw = parseJson(text);
    const { schema } = check(z.object({ format: z.literal(FORMAT), schema: z.int().min(1) }), raw);
    if (schema > SCHEMA) return { ok: false, reason: "newer", schema };
    const read: Project = check(projectSchema, raw, notices);

    const use = read.background;
    const behind = fit(use, use.values, "background", catalog.backgrounds, notices);
    const effects = read.effects.map((each, i) => {
      const { version, values } = fit(
        each.effect,
        each.values,
        `effects.${i}`,
        catalog.effects,
        notices,
      );
      return { ...each, effect: { ...each.effect, version }, values };
    });
    return { ok: true, project: { ...read, background: { ...use, ...behind }, effects }, notices };
  } catch (error) {
    if (!(error instanceof Damaged)) throw error;
    return { ok: false, reason: "damaged", path: error.path, message: error.message };
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new Damaged("", "The file is not valid JSON");
  }
}

/** With `notices`, numbers out of range move to the nearest limit, in `raw` itself. Anything else wrong is damage. */
function check<T extends z.ZodType>(schema: T, raw: unknown, notices?: Notice[]): z.output<T> {
  let result = schema.safeParse(raw);
  if (!result.success && notices) {
    for (const issue of result.error.issues) {
      const limit =
        issue.code === "too_big"
          ? issue.maximum
          : issue.code === "too_small"
            ? issue.minimum
            : null;
      const key = issue.path.at(-1);
      const parent = issue.path
        .slice(0, -1)
        .reduce<unknown>((at, step) => (at as Record<PropertyKey, unknown>)[step], raw);
      const from = key === undefined ? undefined : (parent as Record<PropertyKey, unknown>)[key];
      if (limit === null || key === undefined || typeof from !== "number") continue;
      (parent as Record<PropertyKey, unknown>)[key] = Number(limit);
      notices.push({ kind: "adjusted", path: issue.path.join("."), from, to: Number(limit) });
    }
    result = schema.safeParse(raw);
  }
  if (result.success) return result.data;
  const issue = result.error.issues[0]!;
  throw new Damaged(issue.path.join("."), issue.message);
}

/** The values of a piece as this app can draw them, and the version that draws them. */
export function fit<T extends Background | Effect>(
  { id, version, variant }: { id: string; version: number; variant: string },
  saved: Readonly<Record<string, Value>>,
  path: string,
  pieces: Readonly<Record<string, T>>,
  notices: Notice[],
): { version: number; values: Record<string, Value> } {
  const definition = find(pieces, { id, version });
  if (typeof definition === "string") {
    notices.push({ kind: "unavailable", path, piece: id, reason: definition });
    return { version, values: { ...saved } };
  }
  const improved = version < definition.version;
  if (improved)
    notices.push({ kind: "improved", path, piece: id, from: version, to: definition.version });
  const factory = valuesOfVariant(definition, variant);
  const values: Record<string, Value> = { ...saved };
  for (const [key, control] of Object.entries(definition.controls)) {
    const at = `${path}.values.${key}`;
    const value = Object.hasOwn(saved, key) ? saved[key] : undefined;
    const right = value !== undefined && hasKind(control, value);
    // An older version may have used the name for something else; in the same version it is a mistake in the file.
    if (value !== undefined && !right && !improved)
      throw new Damaged(at, `Expected a value for a ${control.kind}`);
    if (!right || (control.kind === "choice" && !Object.hasOwn(control.options, value as string))) {
      values[key] = factory[key]!;
      notices.push({ kind: "filled", path: at });
    } else if (control.kind === "number") {
      const to = fitNumber(value as number, control);
      if (to !== value) notices.push({ kind: "adjusted", path: at, from: value as number, to });
      values[key] = to;
    }
  }
  return { version: definition.version, values };
}

const COLOR = /^#[0-9a-f]{6}$/i;
const hasKind = ({ kind }: Control, value: Value): boolean =>
  kind === "media"
    ? typeof value === "object" && "src" in value
    : kind === "number"
    ? typeof value === "number"
    : kind === "palette" || kind === "point"
      ? Array.isArray(value) && (typeof value[0] === "number") === (kind === "point")
      : typeof value === "string" && (kind === "choice" || COLOR.test(value));

/** What cannot be animated goes in whole steps: half a turn would break the loop. */
export function fitNumber(
  value: number,
  { min, max, step, animatable }: Extract<Control, { kind: "number" }>,
): number {
  const to = Math.min(Math.max(value, min), max);
  if (animatable) return to;
  const whole = min + Math.round((to - min) / step) * step;
  return Math.abs(whole - to) > step * 1e-6 ? whole : to;
}
