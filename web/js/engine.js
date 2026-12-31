// The bridge to the Blood simulation. Everything here is numbers.

export const COLS = 21;
export const ROWS = 27;
export const TILES = COLS * ROWS;

export const TILE = { WALL: 0, FLOOR: 1, CRYPT: 2, DOOR: 3 };
export const PHASE = { READY: 0, PLAYING: 1, CAUGHT: 2, CLEARED: 3, OVER: 4, WON: 5 };
export const EVENT = { DROP: 1, CAUGHT: 2, CLEARED: 4, MOON: 8, BITE: 16, EXTRA_LIFE: 32, MOON_ENDING: 64, OVER: 128, WON: 256 };
export const MODE = { DAILY: 0, CAMPAIGN: 1 };
export const CAMPAIGN_NIGHTS = 20;
export const GHOST = { WAITING: 0, LEAVING: 1, ROAMING: 2, BITTEN: 3 };
export const GHOST_NAMES = ["sniffer", "ambusher", "warden", "coward"];
export const UNIT = 256;

// Same order as `dripula_view` in src/exports.blood.
const FIELDS = [
  "tick", "phase", "timer", "night", "events", "score", "lives", "hunger", "dropsLeft", "moon", "chasing",
  "vampireTile", "vampireDir", "vampireProgress", "vampireMoving",
  "mode", "seed", "nameKey", "palette",
];
const GHOST_FIELDS = ["tile", "dir", "progress", "state", "scared", "tracking"];
const VIEW_LENGTH = FIELDS.length + GHOST_NAMES.length * GHOST_FIELDS.length;

export async function loadEngine(source) {
  const bytes = source ?? (await (await fetch(new URL("../game.wasm", import.meta.url))).arrayBuffer());
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const wasm = instance.exports;
  wasm.__wasm_call_ctors?.();
  return { version: wasm.dripula_version(), newGame: () => new Game(wasm) };
}

class Game {
  constructor(wasm) {
    this.wasm = wasm;
    this.state = alloc(wasm, wasm.dripula_state_size());
    this.viewPtr = alloc(wasm, VIEW_LENGTH * 4);
    this.tilesPtr = alloc(wasm, TILES * 4);
  }

  start({ mode, seed, night }) {
    this.wasm.dripula_start(this.state, mode, seed, night);
  }

  step(input) {
    this.wasm.dripula_step(this.state, input);
  }

  view() {
    this.wasm.dripula_view(this.state, this.viewPtr, VIEW_LENGTH);
    const values = new Uint32Array(this.wasm.memory.buffer, this.viewPtr, VIEW_LENGTH);
    const pick = (names, at) => Object.fromEntries(names.map((name, i) => [name, values[at + i]]));
    const view = pick(FIELDS, 0);
    view.ghosts = GHOST_NAMES.map((_, i) => pick(GHOST_FIELDS, FIELDS.length + i * GHOST_FIELDS.length));
    return view;
  }

  board() {
    const at = (layer) => this.tilesPtr + layer * TILES;
    this.wasm.dripula_tiles(this.state, at(0), TILES, at(1), TILES, at(2), TILES, at(3), TILES);
    const layer = (i) => new Uint8Array(this.wasm.memory.buffer, at(i), TILES);
    return { tiles: layer(0), drops: layer(1), scent: layer(2), trail: layer(3) };
  }
}

function alloc(wasm, size) {
  const ptr = wasm.blood_alloc(size, 16) >>> 0;
  if (ptr === 0) throw new Error("out of memory");
  return ptr;
}
