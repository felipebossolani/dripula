// A simple, honest player: walk to the nearest drop that no ghost can reach first, otherwise run.
// Used to spot unfair mazes and to play in the headless browser.
import { COLS, GHOST, ROWS, TILE, TILES } from "../web/js/engine.js";

const CRYPT_EXIT = 241;
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export function neighbor(tile, dir) {
  const x = (tile % COLS + STEP[dir][0] + COLS) % COLS;
  const y = (Math.floor(tile / COLS) + STEP[dir][1] + ROWS) % ROWS;
  return y * COLS + x;
}

export function distances(tiles, sources) {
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
export function botInput(view, board) {
  const { tiles } = board;
  // The exit from this tile is already taken, so plan from the next one.
  const here = view.vampireMoving ? neighbor(view.vampireTile, view.vampireDir) : view.vampireTile;
  const threats = view.ghosts.filter((g) => g.state !== GHOST.BITTEN && g.state !== GHOST.WAITING && !g.scared);
  const danger = distances(tiles, threats.map((g) => (g.state === GHOST.LEAVING ? CRYPT_EXIT : g.tile)));
  // Turning back only when nothing ahead is safe keeps the bot from dithering.
  const back = view.vampireMoving ? (view.vampireDir + 2) % 4 : -1;
  return (search(board, danger, here, back).drop ?? search(board, danger, here, -1).drop
    ?? search(board, danger, here, -1).escape) + 1;
}

// Walks outwards over tiles the vampire reaches well before any ghost. Finds the first step to
// the nearest drop, and to the place with the most room to spare.
function search({ tiles, drops }, danger, here, forbidden) {
  const first = new Int8Array(TILES).fill(-1);
  const steps = new Int32Array(TILES).fill(9999);
  const queue = [here];
  steps[here] = 0;
  let escape = 0;
  let room = -9999;
  for (let head = 0; head < queue.length; head++) {
    const tile = queue[head];
    if (tile !== here) {
      if (drops[tile]) return { drop: first[tile], escape };
      if (danger[tile] - steps[tile] > room) {
        room = danger[tile] - steps[tile];
        escape = first[tile];
      }
    }
    for (let dir = 0; dir < 4; dir++) {
      const next = neighbor(tile, dir);
      if (tiles[next] !== TILE.FLOOR || steps[next] !== 9999) continue;
      if (tile === here && dir === forbidden) continue;
      if (danger[next] <= steps[tile] + 3) {
        // Still remember the least bad way out when every exit is risky.
        if (tile === here && danger[next] - 100 > room) {
          room = danger[next] - 100;
          escape = dir;
        }
        continue;
      }
      steps[next] = steps[tile] + 1;
      first[next] = tile === here ? dir : first[tile];
      queue.push(next);
    }
  }
  return { escape };
}
