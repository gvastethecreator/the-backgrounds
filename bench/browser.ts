/** A browser that nobody sees, with the functions of `page.ts` in `window.bench`. */
import { resolve } from "node:path";
import { type Browser, type BrowserContextOptions, chromium, type Page } from "playwright-core";
import { build } from "vite";
import { playerSource } from "../engine/export/player.ts";
import type { Bench } from "./page.ts";

export async function bundlePage(): Promise<string> {
  const result = await build({
    configFile: false,
    logLevel: "error",
    plugins: [playerSource()],
    build: {
      write: false,
      target: "es2022",
      minify: false,
      lib: {
        entry: resolve(import.meta.dirname, "page.ts"),
        name: "BenchPage",
        formats: ["iife"],
        fileName: "page",
      },
    },
  });
  const [{ output }] = result as unknown as [{ output: { code: string }[] }];
  return output[0]!.code;
}

/** Direct3D is only in Windows. Anywhere else, the browser chooses. */
const angle = process.platform === "win32" ? ["--use-angle=d3d11"] : [];

export const launch = () => chromium.launch({ args: [...angle, "--enable-gpu"] });

/** `address`: of a page that is already served, for what a browser only does in one. */
export async function open(
  browser: Browser,
  code: string,
  options: BrowserContextOptions = {},
  address?: string,
) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...options });
  const page = await context.newPage();
  page.on("pageerror", (error) => console.error("page:", error.message));
  page.on("console", (message) => {
    if (message.type() !== "log") console.error(`${message.type()}:`, message.text());
  });
  if (address) await page.goto(address);
  await page.setContent("<!doctype html><body style='margin:0;background:#111'>");
  await page.addScriptTag({ content: code });
  return page;
}

type Result<T extends keyof Bench> = Bench[T] extends (...args: never[]) => infer R
  ? Promise<Awaited<R>>
  : never;

/** Calls a function of `page.ts` from here. */
export const run = <T extends keyof Bench>(page: Page, name: T, ...args: Parameters<Bench[T]>) =>
  page.evaluate(
    ([name, args]) =>
      (window as unknown as { bench: Record<string, (...args: unknown[]) => unknown> }).bench[name]!(
        ...args,
      ),
    [name, args] as [string, unknown[]],
  ) as Result<T>;
