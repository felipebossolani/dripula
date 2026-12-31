// The bridge to the Blood simulation. Everything here is numbers.

export const COLS = 21;
export const ROWS = 27;
export const TILES = COLS * ROWS;

export const TILE = { WALL: 0, FLOOR: 1, CRYPT: 2, DOOR: 3 };
export const PHASE = { READY: 0, PLAYING: 1, CAUGHT: 2, CLEARED: 3 };
export const EVENT = { DROP: 1, CAUGHT: 2, CLEARED: 4 };
export const UNIT = 256;

// Same order as `dripula_view` in src/exports.blood.
const FIELDS = [
  "tick", "phase", "timer", "night", "events", "hunger", "dropsLeft",
  "vampireTile", "vampireDir", "vampireProgress", "vampireMoving",
  "snifferTile", "snifferDir", "snifferProgress", "snifferTracking", "snifferPost",
];

export async function loadEngine(source) {
  const bytes = source ?? (await (await fetch(new URL("../game.wasm", import.meta.url))).arrayBuffer());
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const wasm = instance.exports;
  wasm.__wasm_call_ctors?.();
  return { newGame: () => new Game(wasm) };
}

class Game {
  constructor(wasm) {
    this.wasm = wasm;
    this.state = alloc(wasm, wasm.dripula_state_size());
    this.viewPtr = alloc(wasm, FIELDS.length * 4);
    this.tilesPtr = alloc(wasm, TILES * 3);
  }

  start(night) {
    this.wasm.dripula_start(this.state, night);
  }

  step(input) {
    this.wasm.dripula_step(this.state, input);
  }

  view() {
    this.wasm.dripula_view(this.state, this.viewPtr, FIELDS.length);
    const values = new Uint32Array(this.wasm.memory.buffer, this.viewPtr, FIELDS.length);
    return Object.fromEntries(FIELDS.map((name, i) => [name, values[i]]));
  }

  board() {
    const at = (layer) => this.tilesPtr + layer * TILES;
    this.wasm.dripula_tiles(this.state, at(0), TILES, at(1), TILES, at(2), TILES);
    const layer = (i) => new Uint8Array(this.wasm.memory.buffer, at(i), TILES);
    return { tiles: layer(0), drops: layer(1), scent: layer(2) };
  }
}

function alloc(wasm, size) {
  const ptr = wasm.blood_alloc(size, 16) >>> 0;
  if (ptr === 0) throw new Error("out of memory");
  return ptr;
}
