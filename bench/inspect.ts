/** What must be true of any background or effect before a person looks at it. */
import { gzipSync } from "node:zlib";
import type { Page } from "playwright-core";
import { compile } from "../engine/compile/compile.ts";
import type { Background, Control, Effect, Point, Scene, Value } from "../engine/contract.ts";
import { exportHtml, playerOf } from "../engine/export/html.ts";
import type { Plan } from "../engine/player/plan.ts";
import { run } from "./browser.ts";
import type { Players } from "../engine/export/player.ts";
import { chart } from "./files.ts";
import type { ControlTest } from "./page.ts";
import { effectOf, groundOf, sceneOf } from "./pieces.ts";

/** An exported scene, everything included. */
const HEAVIEST = 10 * 1024;

export const gzipped = (text: string) => gzipSync(text, { level: 9 }).length;
export const kb = (bytes: number) => `${(bytes / 1024).toFixed(2)} KB`;

export interface Finding {
  piece: string;
  check: "compiles" | "weight" | "loop" | "controls" | "main";
  pass: boolean;
  detail: string;
}

/** What to look at: a scene, and how to change the piece in it that is being checked. */
interface Case {
  label: string;
  values: Record<string, Value>;
  scene(values: Record<string, Value>, seed?: number): Scene;
}

export function casesOf(id: string, piece: Background | Effect, ground?: Background): Case[] {
  if (ground) {
    const effect = piece as Effect;
    return Object.entries(effect.variants).map(([name, variant]) => ({
      label: name,
      values: variant.values as Record<string, Value>,
      scene: (values) => 
        sceneOf("ground", ground, groundOf(ground, variant.tone), {}, [effectOf(id, effect, name, values)]),
    }));
  }
  const background = piece as Background;
  return Object.entries(background.variants).map(([name, variant]) => ({
    label: name,
    values: variant.values as Record<string, Value>,
    scene: (values, seed) => sceneOf(id, background, name, values, [], seed),
  }));
}

const middle = (control: Control) => {
  if (control.kind === "color") return "#ff4000";
  if (control.kind === "point") return [50, 50] as const;
  if (control.kind !== "number") return control.default;
  const { min, max, step } = control;
  return min + Math.round((max - min) / 2 / step) * step;
};

/** A photo, for the controls that take one. */
const PHOTO = chart(300, 200);
const filled = ({ controls }: Background | Effect, src: string) =>
  Object.fromEntries(Object.entries(controls).flatMap(([name, { kind }]) => (kind === "media" ? [[name, { src }]] : [])));

/** Values that should not look the same. With a name if there are several groups of them. */
function sides(control: Control, now: Value): [values: Value[], name?: string][] {
  if (control.kind === "number") return [[[control.min, middle(control), control.max]]];
  if (control.kind === "color") return [[["#000000", "#ff4000", "#ffffff"]]];
  if (control.kind === "choice") {
    return Object.keys(control.options)
      .filter((option) => option !== now)
      .map((option) => [[now, option], option]);
  }
  if (control.kind === "point") {
    const [x, y] = now as Point;
    return [
      [[0, 50, 100].map((other): Point => [other, y]), "x"],
      [[0, 50, 100].map((other): Point => [x, other]), "y"],
    ];
  }
  if (control.kind === "media") return [[[control.default, PHOTO]]];
  const stops = now as typeof control.default;
  return [[[stops, stops.map(([at], i) => [at, stops.at(-1 - i)![1]] as const)]]];
}

function testsOf(piece: Background | Effect, { values, scene }: Case, alone: boolean): ControlTest[] {
  const tests = Object.entries(piece.controls).flatMap(([name, control]) =>
    sides(control, values[name] ?? control.default).map(([all, which]) => ({
      name: which ? `${name}: ${which}` : name,
      plans: all.map((value) => compile(scene({ ...values, [name]: value }))),
    })),
  );
  const seeded = [0, 1].map((seed) => compile(scene(values, seed)));
  if (alone && seeded[0]!.passes.some((pass) => Object.keys(pass.values).some((name) => name.endsWith("_seedValue")))) {
    tests.push({ name: "seed", plans: seeded });
  }
  return tests;
}

const messageOf = (error: unknown) => (error as Error).message.split("\n").slice(0, 4).join(" / ");

export async function inspect(
  page: Page,
  id: string,
  piece: Background | Effect,
  players: Players,
  ground?: Background,
): Promise<Finding[]> {
  const findings: Finding[] = [];
  const add = (check: Finding["check"], pass: boolean, detail: string) =>
    findings.push({ piece: id, check, pass, detail });
  const cases = casesOf(id, piece, ground);

  const weights: (readonly [number, string])[] = [];
  for (const { label, values, scene } of cases) {
    const plan = compile(scene(values));
    let fallback;
    try {
      fallback = await run(page, "fallback", plan);
    } catch (error) {
      add("compiles", false, `${label}: ${messageOf(error)}`);
      return findings;
    }
    const weigh = (plan: Plan, label: string) =>
      weights.push([gzipped(exportHtml({ plan, player: playerOf(plan, players), title: piece.label, fallback })), label]);
    weigh(plan, label);
    // Without the file itself, which is of whoever brings it.
    const own = filled(piece, "image.webp");
    if (Object.keys(own).length) weigh(compile(scene({ ...values, ...own })), `${label} with a file`);
  }
  const [heaviest, which] = weights.reduce((a, b) => (b[0] > a[0] ? b : a));

  // Choices that a variant does not have can hide a control, and so can a neighbor at 0.
  const defaults = Object.entries(piece.controls);
  cases.push({ ...cases[0]!, label: "all halfway", values: Object.fromEntries(defaults.map(([name, c]) => [name, middle(c)])) });

  let dead: Set<string> | undefined;
  const loops: string[] = [];
  let closes = true;
  for (const each of cases) {
    const own = each.label !== "all halfway";
    if (!own && !dead?.size) break;
    const tests = testsOf(piece, each, !ground).filter(({ name }) => !dead || dead.has(name));
    let seen;
    try {
      seen = await run(page, "judge", compile(each.scene(each.values)), tests);
    } catch (error) {
      add("compiles", false, `${each.label}: ${messageOf(error)}`);
      return findings;
    }
    // A choice has other neighbors in other variants: it is dead only where it was tried.
    dead = new Set(seen.dead);
    if (!own) continue;
    const [before, seam, after] = seen.jumps as [number, number, number];
    const smooth = seam <= 1.5 * Math.max(before, after) + 0.5;
    const again = seen.lap.p99 <= 2;
    if (!smooth || !again || !seen.moves) closes = false;
    loops.push(
      `${each.label}: ${!seen.moves ? "nothing moves" : !again ? `another picture after a turn (${seen.lap.p99}/255)` : !smooth ? `jumps ${seam.toFixed(1)} at the end, ${Math.max(before, after).toFixed(1)} around it` : "closes"}`,
    );
  }
  add("compiles", true, `${weights.length} variants`);
  add("weight", heaviest <= HEAVIEST, `${kb(heaviest)} with gzip, the heaviest (${which})`);
  add("loop", closes, loops.join("; "));
  add("controls", !dead!.size, dead!.size ? `change nothing: ${[...dead!].join(", ")}` : "all of them change the picture");
  const marked = Object.entries(piece.controls).filter(([, { main }]) => main).map(([name]) => name);
  const few = marked.length === 2 || (!ground && marked.length === 3);
  add("main", few, few ? marked.join(", ") : `${marked.length} with \`main()\`: mark two${ground ? "" : " or three"}`);
  return findings;
}
