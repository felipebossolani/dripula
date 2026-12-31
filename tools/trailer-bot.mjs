// The bot that acts in the trailer: the usual careful player, but it hunts during a blood moon.
import { COLS, GHOST, PHASE, TILE } from "../web/js/engine.js";
import { botInput, distances, neighbor } from "./bot.mjs";

const HUNT_UNTIL = 40;

function trailerInput(view, board) {
  const prey = view.ghosts.filter((g) => g.scared && g.state === GHOST.ROAMING);
  if (view.moon < HUNT_UNTIL || !prey.length) return botInput(view, board);
  const here = view.vampireMoving ? neighbor(view.vampireTile, view.vampireDir) : view.vampireTile;
  const steps = distances(board.tiles, prey.map((g) => g.tile));
  let best = 0;
  let nearest = Infinity;
  for (let dir = 0; dir < 4; dir++) {
    const next = neighbor(here, dir);
    if (board.tiles[next] !== TILE.FLOOR || steps[next] >= nearest) continue;
    nearest = steps[next];
    best = dir + 1;
  }
  return best;
}

// Plays from the start and returns the input of every tick. `watch` sees each state.
export function perform(game, options, ticks, watch = () => {}) {
  game.start(options);
  const inputs = [];
  let tile = -1;
  while (inputs.length < ticks) {
    const view = game.view();
    watch(view, inputs.length);
    if (view.phase === PHASE.OVER || view.phase === PHASE.CLEARED) break;
    const think = view.phase === PHASE.PLAYING && (view.vampireTile !== tile || !view.vampireMoving);
    tile = view.vampireTile;
    const input = think ? trailerInput(view, game.board()) : 0;
    inputs.push(input);
    game.step(input);
  }
  return inputs;
}

export const tilesApart = (a, b) => Math.abs((a % COLS) - (b % COLS)) + Math.abs(Math.floor(a / COLS) - Math.floor(b / COLS));
