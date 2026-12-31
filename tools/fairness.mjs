// Plays night 1 of many seeds with the bot and counts how many it survives.
import { readFileSync } from "node:fs";
import { loadEngine, PHASE } from "../web/js/engine.js";
import { botInput } from "./bot.mjs";

const TICK_LIMIT = 60 * 60 * 5;

export function playNight(game, start) {
  start(game);
  let tile = -1;
  for (let tick = 0; tick < TICK_LIMIT; tick++) {
    const view = game.view();
    if (view.phase === PHASE.OVER) return { won: false, view };
    if (view.phase === PHASE.CLEARED) return { won: true, view };
    // Think once per tile, or while standing still.
    const think = view.phase === PHASE.PLAYING && (view.vampireTile !== tile || !view.vampireMoving);
    tile = view.vampireTile;
    game.step(think ? botInput(view, game.board()) : 0);
  }
  return { won: false, timeout: true, view: game.view() };
}

export async function nodeEngine() {
  return loadEngine(readFileSync(new URL("../web/game.wasm", import.meta.url)));
}
