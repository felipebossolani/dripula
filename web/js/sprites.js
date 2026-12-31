// Original pixel art, written as text. Each letter is a color; a dot is transparent.

const VAMPIRE_COLORS = { K: "#2b2540", P: "#f4ecdc", p: "#cdbfae", E: "#1a1426", C: "#5a4a9c", c: "#8d7cd0", W: "#ffffff" };

// Left half only; the right half is mirrored.
const VAMPIRE_HALF = [
  "........",
  "....KKKK",
  "...KKKKK",
  "C..KPKKK",
  "CC.KPPPK",
  "CcCPPPPP",
  ".CcPPEPP",
  ".CcPPEPP",
  "..CcPPPP",
  "..CCpPWp",
  ".CCCcpPP",
  ".CCCCcWW",
  "CCCCCCcW",
  "CCCCCCCc",
  "CC.CCC.C",
  "C...C...",
];

const SNIFFER_COLORS = { T: "#6fae6a", t: "#4c8450", W: "#ffffff", E: "#10131f", N: "#cfe8c4" };

// Faces right: a low hound with a long snout.
const SNIFFER = [
  "................",
  "................",
  "..tt............",
  ".tttT...........",
  ".tttTTT.........",
  ".ttTTTTTT.......",
  "tttTTWWTTTT.....",
  "tTTTTWETTTTTT...",
  "TTTTTTTTTTTTTNN.",
  "TTTTTTTTTTTTTNN.",
  "TTTTTTTTTTTTT...",
  "TTTTTTTTTt......",
  "TTTTTTTTTT......",
  "tTTTTTTTT.......",
  "tT.TTT.TT.......",
  "t...T...T.......",
];

const LOGO = {
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  I: ["###", ".#.", ".#.", ".#.", ".#.", ".#.", "###"],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
};

const mirror = (rows) => rows.map((row) => row + [...row].reverse().join(""));

function canvas(width, height) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c;
}

// Draws the art with a one-pixel outline, so it stands out on stone, trail and floor.
function sprite(rows, colors, outline) {
  const size = rows.length;
  const c = canvas(size + 2, size + 2);
  const ctx = c.getContext("2d");
  const solid = (x, y) => (rows[y]?.[x] ?? ".") !== ".";
  for (let y = -1; y <= size; y++) {
    for (let x = -1; x <= size; x++) {
      if (solid(x, y)) ctx.fillStyle = colors[rows[y][x]];
      else if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) ctx.fillStyle = outline;
      else continue;
      ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  return c;
}

export function createSprites() {
  return {
    vampire: sprite(mirror(VAMPIRE_HALF), VAMPIRE_COLORS, "#d9d0ff"),
    sniffer: sprite(SNIFFER, SNIFFER_COLORS, "#0a0c14"),
  };
}

export function drawLogo(target) {
  const letters = [..."DRIPULA"].map((l) => LOGO[l]);
  const width = letters.reduce((sum, rows) => sum + rows[0].length + 1, -1);
  target.width = width;
  target.height = 11;
  const ctx = target.getContext("2d");
  let left = 0;
  letters.forEach((rows, index) => {
    rows.forEach((row, y) => [...row].forEach((pixel, x) => {
      if (pixel !== "#") return;
      ctx.fillStyle = "#f1ead9";
      ctx.fillRect(left + x, y, 1, 1);
    }));
    // Every other letter drips.
    if (index % 2 === 0) {
      const length = 1 + (index % 3);
      ctx.fillStyle = "#ff4055";
      ctx.fillRect(left, 6, 1, 1 + length);
    }
    left += rows[0].length + 1;
  });
}
