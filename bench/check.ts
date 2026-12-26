/**
 * `node bench/check.ts plasma bloom`, or without names for everything in `shaders/`.
 * Says of each one if it compiles, what its export weighs, if its loop closes and which controls do nothing.
 */
import { buildPlayers } from "../engine/export/player.ts";
import { bundlePage, launch, open } from "./browser.ts";
import { withGpu } from "./gpu.ts";
import { inspect } from "./inspect.ts";
import { allPieces, isEffect, loadBackground, loadEffect } from "./pieces.ts";

const asked = process.argv.slice(2);
const ids = asked.length ? asked : allPieces();
const pieces = await Promise.all(
  ids.map(async (id) =>
    isEffect(id)
      ? { id, piece: await loadEffect(id), ground: await loadBackground("lights") }
      : { id, piece: await loadBackground(id), ground: undefined },
  ),
);
const [players, code] = await Promise.all([buildPlayers(), bundlePage()]);

for (const { id, piece, ground } of pieces) {
  // A turn for each, so that a long list does not leave the others waiting.
  const findings = await withGpu(async () => {
    const browser = await launch();
    try {
      return await inspect(await open(browser, code), id, piece, players, ground);
    } finally {
      await browser.close();
    }
  });
  for (const { check, pass, detail } of findings) {
    console.log(`${pass ? "ok  " : "FAIL"} ${id} ${check}: ${detail}`);
    if (!pass) process.exitCode = 1;
  }
}
