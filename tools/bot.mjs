// A simple, honest player: walk to the nearest drop that no ghost can reach first, otherwise run.
// Used to spot unfair mazes and to play in the headless browser.
import { COLS, ROWS, TILE, TILES } from "../web/js/engine.js";

const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export function neighbor(tile, dir) {
  const x = (tile % COLS + STEP[dir][0] + COLS) % COLS;
  const y = (Math.floor(tile / COLS) + STEP[dir][1] + ROWS) % ROWS;
  return y * COLS + x;
}

function distances(tiles, sources) {
  const steps = new Int32Array(TILES).fill(9999);
  const queue = [...sources];
  for (const s of queue) steps[s] = 0;
  for (let head = 0; head < queue.length; head++) {
    for (let dir = 0; dir < 4; dir++) {
      const next = neighbor(queue[head], dir);
      if (tiles[next] !== TILE.FLOOR || steps[next] !== 9999) continue;
      steps[next] = steps[queue[head]] + 1;
      queue.push(next);
    }
  }
  return steps;
}

// Returns the input for the next tick: 0, or a direction plus one.
export function botInput(view, board, threats) {
  const { tiles, drops } = board;
  const here = view.vampireProgress > 0 ? neighbor(view.vampireTile, view.vampireDir) : view.vampireTile;
  const danger = distances(tiles, threats);
  const first = new Int8Array(TILES).fill(-1);
  const steps = new Int32Array(TILES).fill(9999);
  const queue = [here];
  steps[here] = 0;
  for (let head = 0; head < queue.length; head++) {
    const tile = queue[head];
    if (drops[tile] && tile !== here) return first[tile] + 1;
    for (let dir = 0; dir < 4; dir++) {
      const next = neighbor(tile, dir);
      if (tiles[next] !== TILE.FLOOR || steps[next] !== 9999) continue;
      if (danger[next] <= steps[tile] + 3) continue;
      steps[next] = steps[tile] + 1;
      first[next] = tile === here ? dir : first[tile];
      queue.push(next);
    }
  }
  let best = -1;
  let farthest = -1;
  for (let dir = 0; dir < 4; dir++) {
    const next = neighbor(here, dir);
    if (tiles[next] === TILE.FLOOR && danger[next] > farthest) {
      best = dir;
      farthest = danger[next];
    }
  }
  return best + 1;
}
