import { z } from "zod";

export const FORMAT = "the-backgrounds-project";
/**
 * Raise it only when an older app would misread the file: a changed meaning, or something it must not skip. A new optional field
 * does not need it. `open.ts` then converts the previous number.
 */
export const SCHEMA = 1;

export const MAX_EFFECTS = 16;
/** Where the background is seen: alone, or behind the page on each screen. */
export const VIEWS = ["fill", "desktop", "phone", "both"] as const;
/** `auto`: the one that reads best on what is behind the text. */
export const INKS = ["auto", "light", "dark"] as const;

// Loose objects: a field this version does not know is kept and saved again.
const object = z.looseObject;
const text = z.string().max(200);
const id = z.string().min(1).max(100);
const color = z.string().regex(/^#[0-9a-f]{6}$/i, "Expected a color like #1c1f1e");

const value = z.union([
  z.number(),
  text,
  // A place. What is out of range moves to the edge when it is drawn.
  z.tuple([z.number(), z.number()]),
  z
    .array(z.tuple([z.number().min(0).max(1), color]))
    .min(2)
    .max(64),
  // A photo or a video of the person: by which id this browser keeps it and the name that it had, never the file itself.
  object({
    src: text,
    name: text.optional(),
    seconds: z.number().positive().optional(),
    clip: object({
      source: text,
      from: z.number().min(0),
      to: z.number().positive(),
      speed: z.number().min(0.25).max(2),
      fade: z.number().min(0).max(60).optional(),
    })
      .refine(({ from, to }) => from < to, "The part of a video ends before it begins")
      .optional(),
  }),
]);
/** Every value, not only what differs from the variant, so a new default never moves a saved project. */
const values = z.record(z.string(), value);
const version = z.int().min(1);

export const effectSchema = object({
  /** Its own, which stays with it when it moves: two of the same effect are two. */
  id,
  effect: object({ id, version, variant: text }),
  values,
  /** How much of it shows, from 0 to 1. */
  mix: z.number().min(0).max(1),
  visible: z.boolean(),
});

export const projectSchema = object({
  format: z.literal(FORMAT),
  schema: z.literal(SCHEMA),
  /** The app version that saved it. For people only. */
  app: text,
  id: z.uuid(),
  name: text,
  background: object({
    id,
    version,
    variant: text,
    values,
    seed: z.int().min(0).max(0xffffff),
    /** Percentage. */
    brightness: z.number().min(0).max(200),
  }),
  /** In the order they run. */
  effects: z
    .array(effectSchema)
    .max(MAX_EFFECTS)
    .refine(
      (effects) => new Set(effects.map((each) => each.id)).size === effects.length,
      "Two effects have the same id",
    ),
  /** How much of all the effects shows, from 0 to 1. Each one keeps its own. Without it, all. */
  effectsMix: z.number().min(0).max(1).optional(),
  loop: object({ seconds: z.number().min(0.5).max(120), fps: z.int().min(1).max(120) }),
  /** The picture alone, in pixels: what "Fill" shows and what will be exported. */
  frame: object({ width: z.int().min(16).max(8192), height: z.int().min(16).max(8192) }),
  /** The page to try it with. It never goes into an export. */
  page: object({
    brand: text,
    links: z.array(text).max(6),
    title: text,
    text: z.string().max(1000),
    action: text,
    other: text,
    ink: z.enum(INKS),
  }),
  view: z.enum(VIEWS),
});

/** Read-only all the way down, and without the "any other field" of loose objects, which would hide typing mistakes. */
type Document<T> = T extends readonly unknown[]
  ? { readonly [K in keyof T]: Document<T[K]> }
  : T extends object
    ? {
        readonly [
          K in keyof T as string extends K ? (unknown extends T[K] ? never : K) : K
        ]: Document<T[K]>;
      }
    : T;

export type Project = Document<z.infer<typeof projectSchema>>;
export type BackgroundUse = Project["background"];
export type EffectUse = Project["effects"][number];
export type View = Project["view"];
export type Page = Project["page"];
