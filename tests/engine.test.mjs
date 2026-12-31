import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { loadEngine, MODE, PHASE, TILES } from "../web/js/engine.js";

const engine = await loadEngine(readFileSync(new URL("../web/game.wasm", import.meta.url)));

// A repeatable input stream with no relation to the maze.
function* inputs(seed, ticks) {
  let state = seed;
  for (let i = 0; i < ticks; i++) {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    yield i % 9 === 0 ? (state >>> 16) % 5 : 0;
  }
}

function run(game, seed, ticks) {
  game.start({ mode: MODE.DAILY, seed, night: 1 });
  for (const input of inputs(seed, ticks)) game.step(input);
  const { tiles, drops, scent } = game.board();
  return JSON.stringify([game.view(), [...tiles], [...drops], [...scent]]);
}

test("two games in one module never touch each other", () => {
  const a = engine.newGame();
  const b = engine.newGame();
  for (let seed = 1; seed <= 20; seed++) {
    const first = run(a, seed, 5000);
    run(b, seed + 100, 3000);
    assert.equal(run(b, seed, 5000), first);
  }
});

test("a new game is ready, full of drops and without a trail", () => {
  const game = engine.newGame();
  game.start({ mode: MODE.DAILY, seed: 20260101, night: 1 });
  const view = game.view();
  const board = game.board();
  assert.equal(view.phase, PHASE.READY);
  assert.equal(board.tiles.length, TILES);
  assert.equal(board.drops.filter(Boolean).length, view.dropsLeft);
  assert.ok(view.dropsLeft > 120);
  assert.ok(board.scent.every((s) => s === 0));
});
