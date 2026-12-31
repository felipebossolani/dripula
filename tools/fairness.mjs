// Plays night 1 of many seeds with the bot and counts how many it survives.
import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { CAMPAIGN_NIGHTS, loadEngine, MODE, PHASE } from "../web/js/engine.js";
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

function report(label, results) {
  const wins = results.filter((r) => r.won);
  const flawless = wins.filter((r) => r.view.lives >= 3).length;
  const drops = results.map((r) => r.drops).sort((a, b) => a - b);
  const seconds = wins.map((r) => r.view.tick / 60).sort((a, b) => a - b);
  const stuck = results.filter((r) => r.timeout).length;
  console.log(`${label}: bot won ${wins.length} of ${results.length} (${flawless} without losing a life, ${stuck} timeouts)`);
  console.log(`  drops ${drops[0]} to ${drops.at(-1)}, median win ${Math.round(seconds[seconds.length >> 1] ?? 0)} s`);
}

function play(game, options) {
  let drops = 0;
  const { won, timeout, view } = playNight(game, (g) => {
    g.start(options);
    drops = g.view().dropsLeft;
  });
  return { won, timeout, view, ...options, drops };
}

// Splits the games between worker threads; the results do not depend on how many there are.
async function playAll(games) {
  const workers = Math.max(1, Math.min(8, availableParallelism() - 2));
  const parts = await Promise.all(Array.from({ length: workers }, (_, w) => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { games: games.filter((_, i) => i % workers === w) } });
    worker.once("message", resolve);
    worker.once("error", reject);
  })));
  return games.map((_, i) => parts[i % workers][Math.floor(i / workers)]);
}

if (!isMainThread && workerData?.games) {
  const game = (await nodeEngine()).newGame();
  parentPort.postMessage(workerData.games.map((options) => play(game, options)));
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const count = Number(process.argv[2] ?? 1000);
  const daily = await playAll(Array.from({ length: count }, (_, i) => ({ mode: MODE.DAILY, seed: i + 1, night: 1 })));
  report("daily castle, night 1", daily);
  const worst = daily.filter((r) => !r.won).sort((a, b) => b.view.dropsLeft - a.view.dropsLeft).slice(0, 5);
  console.log(`  hardest seeds: ${worst.map((r) => `${r.seed} (${r.view.dropsLeft} drops left)`).join(", ") || "none"}`);

  const campaign = await playAll(Array.from({ length: CAMPAIGN_NIGHTS }, (_, i) => ({ mode: MODE.CAMPAIGN, seed: 0, night: i + 1 })));
  report("campaign nights", campaign);
  console.log(`  lost: ${campaign.filter((r) => !r.won).map((r) => r.night).join(", ") || "none"}`);
}
