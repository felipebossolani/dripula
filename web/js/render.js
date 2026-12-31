import { COLS, GHOST, GHOST_NAMES, PHASE, ROWS, TILE, UNIT } from "./engine.js";
import { createSprites } from "./sprites.js";

// The board is drawn at three screen pixels per art pixel and scaled down by CSS.
const ART = 16;
const ZOOM = 3;
const SIZE = ART * ZOOM;

const FLOOR = "#0a0c14";
// One kind of bluish stone per wing: Crypt, Dungeon, Library, Ballroom, Tower.
const STONES = [
  { base: "#1b2336", light: "#3d4f78", dark: "#121829" },
  { base: "#182b33", light: "#38606d", dark: "#0f1e24" },
  { base: "#25223c", light: "#544c84", dark: "#19172b" },
  { base: "#2a2140", light: "#66508f", dark: "#1c162c" },
  { base: "#222a3a", light: "#5f7194", dark: "#171d2a" },
];
const MOON_WARNING = 120;
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// A repeatable spread of decorations: the same castle always looks the same.
const scatter = (x, y) => (Math.imul(x * 73 + y * 151 + 7, 2654435761) >>> 0) % 100;

export function createRenderer(canvas) {
  canvas.width = COLS * SIZE;
  canvas.height = ROWS * SIZE;
  const ctx = canvas.getContext("2d");
  const sprites = createSprites();
  const walls = document.createElement("canvas");
  walls.width = canvas.width;
  walls.height = canvas.height;
  let wallsKey = "";
  const facing = {};
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let popups = [];

  function drawWalls(tiles, palette) {
    const key = palette + tiles.join("");
    const stone = STONES[palette];
    if (key === wallsKey) return;
    wallsKey = key;
    const w = walls.getContext("2d");
    w.fillStyle = FLOOR;
    w.fillRect(0, 0, walls.width, walls.height);
    const isWall = (x, y) => x < 0 || y < 0 || x >= COLS || y >= ROWS || tiles[y * COLS + x] === TILE.WALL;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const px = x * SIZE;
        const py = y * SIZE;
        const kind = tiles[y * COLS + x];
        if (kind === TILE.DOOR) {
          w.fillStyle = "#8a94ad";
          for (let bar = 0; bar < 4; bar++) w.fillRect(px + 3 + bar * 12, py + 12, 6, SIZE - 24);
          w.fillRect(px, py + 18, SIZE, 6);
        }
        if (kind !== TILE.WALL) continue;
        w.fillStyle = stone.base;
        w.fillRect(px, py, SIZE, SIZE);
        // Two rows of bricks, offset from each other.
        w.fillStyle = stone.dark;
        w.fillRect(px, py + 21, SIZE, 3);
        w.fillRect(px + (x % 2 ? 12 : 30), py, 3, 21);
        w.fillRect(px + (x % 2 ? 33 : 9), py + 24, 3, 24);
        w.fillStyle = stone.light;
        if (!isWall(x, y - 1)) w.fillRect(px, py, SIZE, 3);
        if (!isWall(x, y + 1)) w.fillRect(px, py + SIZE - 3, SIZE, 3);
        if (!isWall(x - 1, y)) w.fillRect(px, py, 3, SIZE);
        if (!isWall(x + 1, y)) w.fillRect(px + SIZE - 3, py, 3, SIZE);
        const mirrored = Math.min(x, COLS - 1 - x);
        if (isWall(x, y - 1) && isWall(x, y + 1) && scatter(mirrored, y) < 12) drawCandle(w, px, py, stone.dark);
      }
    }
  }

  // A candle in a niche.
  function drawCandle(w, px, py, dark) {
    const x = px + SIZE / 2;
    w.fillStyle = dark;
    w.fillRect(x - 9, py + 9, 18, 33);
    w.fillStyle = "rgb(255 200 110 / 14%)";
    w.fillRect(x - 15, py + 6, 30, 27);
    w.fillStyle = "#d8cdb4";
    w.fillRect(x - 3, py + 24, 6, 15);
    w.fillStyle = "#ffcf70";
    w.fillRect(x - 3, py + 15, 6, 9);
    w.fillStyle = "#fff3cf";
    w.fillRect(x - 1.5, py + 18, 3, 6);
  }

  // More scent: wider, brighter and more solid.
  function drawTrail(scent) {
    const width = (s) => 9 + Math.round((s / 255) * 24);
    const color = (s) => {
      const k = s / 255;
      return `rgb(${70 + Math.round(110 * k)} ${8 + Math.round(6 * k)} ${20 + Math.round(14 * k)})`;
    };
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const here = scent[y * COLS + x];
        if (!here) continue;
        const cx = x * SIZE + SIZE / 2;
        const cy = y * SIZE + SIZE / 2;
        const w = width(here);
        ctx.fillStyle = color(here);
        ctx.fillRect(cx - w / 2, cy - w / 2, w, w);
        // Half a stroke towards every neighbor that also smells.
        for (const [dx, dy] of STEP) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= COLS || !scent[ny * COLS + nx]) continue;
          if (dx) ctx.fillRect(dx > 0 ? cx : x * SIZE, cy - w / 2, SIZE / 2, w);
          else ctx.fillRect(cx - w / 2, dy > 0 ? cy : y * SIZE, w, SIZE / 2);
        }
      }
    }
  }

  function drawDrops(drops, time) {
    const pulse = calm.matches ? 0.25 : 0.22 + 0.08 * Math.sin(time / 400);
    for (let i = 0; i < drops.length; i++) {
      if (!drops[i]) continue;
      const x = (i % COLS) * SIZE + SIZE / 2;
      const y = Math.floor(i / COLS) * SIZE + SIZE / 2;
      if (drops[i] === 2) {
        drawMoon(x, y, pulse);
        continue;
      }
      ctx.fillStyle = `rgb(255 64 85 / ${pulse})`;
      ctx.beginPath();
      ctx.arc(x, y + 1, 14, 0, Math.PI * 2);
      ctx.fill();
      teardrop(x, y, 1.45, "#ffe3dc");
      teardrop(x, y + 1, 0.95, "#ff4055");
    }
  }

  function drawMoon(x, y, pulse) {
    const disc = (radius, color, dx = 0) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + dx, y, radius, 0, Math.PI * 2);
      ctx.fill();
    };
    disc(25, `rgb(255 64 85 / ${pulse})`);
    disc(18, "#ffe3dc");
    disc(15, "#e02840");
    ctx.fillStyle = "#a3142c";
    ctx.fillRect(x - 8, y - 6, 6, 6);
    ctx.fillRect(x + 2, y + 2, 6, 6);
    ctx.fillRect(x + 3, y - 9, 3, 3);
  }

  function teardrop(x, y, scale, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x - 2 * scale, y - 7 * scale, 4 * scale, 4 * scale);
    ctx.fillRect(x - 4 * scale, y - 3 * scale, 8 * scale, 3 * scale);
    ctx.fillRect(x - 5 * scale, y, 10 * scale, 4 * scale);
    ctx.fillRect(x - 3 * scale, y + 4 * scale, 6 * scale, 2 * scale);
  }

  // Walkers cross the passage by leaving one edge while entering the other.
  function drawWalker(name, image, { tile, dir, progress }, bob) {
    if (dir === 1) facing[name] = 1;
    if (dir === 3) facing[name] = -1;
    const size = image.width * (ZOOM + 1);
    const [dx, dy] = STEP[dir];
    const x = ((tile % COLS) + (dx * progress) / UNIT) * SIZE + SIZE / 2;
    const y = (Math.floor(tile / COLS) + (dy * progress) / UNIT) * SIZE + SIZE / 2 + bob;
    for (const shift of [-canvas.width, 0, canvas.width]) {
      if (x + shift < -SIZE || x + shift > canvas.width + SIZE) continue;
      ctx.save();
      ctx.translate(Math.round(x + shift), Math.round(y));
      if (facing[name] === -1) ctx.scale(-1, 1);
      ctx.drawImage(image, -size / 2, -size / 2, size, size);
      ctx.restore();
    }
  }

  function ghostImage(name, ghost, view) {
    if (ghost.state === GHOST.BITTEN) return sprites.eyes;
    if (!ghost.scared) return sprites[name].normal;
    // Near the end the ghosts fade in and out of their pale look, about twice a second.
    const ending = view.moon <= MOON_WARNING && (calm.matches || Math.floor(view.moon / 15) % 2 === 0);
    return ending ? sprites[name].calming : sprites[name].scared;
  }

  // What is left of the moon, as a ring around the vampire.
  function drawMoonRing(center, view, moonLength) {
    const [x, y] = center;
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgb(255 227 220 / 35%)";
    ctx.beginPath();
    ctx.arc(x, y, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#ff4055";
    ctx.beginPath();
    ctx.arc(x, y, 44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (view.moon / moonLength));
    ctx.stroke();
  }

  // The Sniffer has caught a scent.
  function drawAlert([x, y]) {
    ctx.fillStyle = FLOOR;
    ctx.fillRect(x - 6, y - 60, 12, 30);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x - 3, y - 57, 6, 15);
    ctx.fillRect(x - 3, y - 39, 6, 6);
  }

  // Caught: the vampire leaves as a bat.
  function drawBat(vampire, view) {
    const gone = view.phase === PHASE.OVER ? 1 : 1 - Math.min(view.timer / 60, 1);
    if (gone === 1) return;
    ctx.globalAlpha = 1 - gone * 0.8;
    drawWalker("bat", sprites.bat, vampire, calm.matches ? 0 : -gone * SIZE * 1.5);
    ctx.globalAlpha = 1;
  }

  const centerOf = ({ tile, dir, progress }) => [
    ((tile % COLS) + (STEP[dir][0] * progress) / UNIT) * SIZE + SIZE / 2,
    (Math.floor(tile / COLS) + (STEP[dir][1] * progress) / UNIT) * SIZE + SIZE / 2,
  ];

  function drawPopups(time) {
    popups = popups.filter((p) => p.until > time);
    ctx.font = "bold 34px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.lineWidth = 8;
    ctx.strokeStyle = FLOOR;
    ctx.fillStyle = "#ffffff";
    for (const p of popups) {
      const lift = calm.matches ? 0 : (1 - (p.until - time) / 900) * 24;
      const x = Math.min(Math.max(p.x, 60), canvas.width - 60);
      ctx.strokeText(p.text, x, p.y - lift);
      ctx.fillText(p.text, x, p.y - lift);
    }
  }

  let moonLength = 1;

  return {
    clearPopups() { popups = []; },
    popup(tile, text, time) {
      popups.push({ x: (tile % COLS) * SIZE + SIZE / 2, y: Math.floor(tile / COLS) * SIZE + SIZE / 2, text, until: time + 900 });
    },
    // `wholeTrail` paints everything the vampire bled this night instead of the living scent.
    draw(view, board, time, { wholeTrail = false } = {}) {
      ctx.imageSmoothingEnabled = false;
      drawWalls(board.tiles, view.palette);
      ctx.drawImage(walls, 0, 0);
      drawTrail(wholeTrail ? board.trail : board.scent);
      drawDrops(board.drops, time);
      const vampire = { tile: view.vampireTile, dir: view.vampireDir, progress: view.vampireProgress };
      moonLength = view.moon ? Math.max(moonLength, view.moon) : 1;
      if (view.moon) drawMoonRing(centerOf(vampire), view, moonLength);
      const step = Math.floor(view.tick / 8) % 2 && !calm.matches ? -ZOOM : 0;
      view.ghosts.forEach((ghost, i) => {
        const name = GHOST_NAMES[i];
        drawWalker(name, ghostImage(name, ghost, view), ghost, step);
      });
      const sniffer = view.ghosts[0];
      if (sniffer.tracking && !sniffer.scared && sniffer.state === GHOST.ROAMING) drawAlert(centerOf(sniffer));
      if (view.phase === PHASE.CAUGHT || view.phase === PHASE.OVER) drawBat(vampire, view);
      else drawWalker("vampire", sprites.vampire, vampire, view.vampireMoving ? step : 0);
      drawPopups(time);
    },
  };
}

// Fits the board in its frame without changing its shape.
export function fitBoard(canvas) {
  const frame = canvas.parentElement;
  const scale = Math.min(frame.clientWidth / COLS, frame.clientHeight / ROWS);
  canvas.style.width = `${Math.floor(scale * COLS)}px`;
  canvas.style.height = `${Math.floor(scale * ROWS)}px`;
}
