// Prints castles as text: node tools/show-maze.mjs 20260101 2 3
import { COLS, MODE, ROWS } from "../web/js/engine.js";
import { nodeEngine } from "./fairness.mjs";

const game = (await nodeEngine()).newGame();
const rows = Array.from({ length: ROWS }, () => []);
for (const seed of process.argv.slice(2)) {
  game.start({ mode: MODE.DAILY, seed: Number(seed), night: 1 });
  const { tiles, drops } = game.board();
  for (let y = 0; y < ROWS; y++) {
    let line = "";
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      line += ["█", drops[i] === 2 ? "o" : drops[i] ? "·" : " ", "c", "-"][tiles[i]];
    }
    rows[y].push(line);
  }
}
console.log(rows.map((r) => r.join("   ")).join("\n"));
