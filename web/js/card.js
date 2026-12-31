// The picture people post: the castle painted with the whole trail, and the result beside it.
import { COLS, MODE, ROWS } from "./engine.js";
import { formatNumber, t } from "./i18n.js";
import { drawLogo } from "./sprites.js";

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 675;
const MARGIN = 40;
const FONT = 'ui-monospace, "Cascadia Mono", Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace';
const HANDLE = "@felipebossolani";

// `lines` is a list of [text, size, color, weight]. tools/og-image.mjs uses this too.
export function drawFrame(board, lines) {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0a0c14";
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  const boardWidth = Math.round((CARD_HEIGHT * COLS) / ROWS);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(board, 0, 0, boardWidth, CARD_HEIGHT);

  const left = boardWidth + MARGIN;
  const width = CARD_WIDTH - left - MARGIN;
  const logo = document.createElement("canvas");
  drawLogo(logo);
  ctx.imageSmoothingEnabled = false;
  const pixel = Math.floor(width / logo.width);
  ctx.drawImage(logo, left, 64, logo.width * pixel, logo.height * pixel);

  ctx.textBaseline = "top";
  let y = 64 + logo.height * pixel + 44;
  for (const [text, size, color, weight] of lines) {
    let fitted = size;
    do {
      ctx.font = `${weight} ${fitted}px ${FONT}`;
      fitted -= 1;
    } while (ctx.measureText(text).width > width && fitted > 12);
    ctx.fillStyle = color;
    ctx.fillText(text, left, y);
    y += size * 1.45;
  }

  // Signature: the X mark and the handle.
  const base = CARD_HEIGHT - 76;
  ctx.strokeStyle = "#f1ead9";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(left + 3, base + 3);
  ctx.lineTo(left + 27, base + 27);
  ctx.moveTo(left + 27, base + 3);
  ctx.lineTo(left + 3, base + 27);
  ctx.stroke();
  ctx.font = `600 28px ${FONT}`;
  ctx.fillStyle = "#f1ead9";
  ctx.fillText(HANDLE, left + 44, base);
  return canvas;
}

export function drawResultCard(board, { view, nights }) {
  const castle = view.mode === MODE.DAILY ? t("castle.seed", { seed: view.seed }) : t(`night.${view.nameKey}`);
  return drawFrame(board, [
    [t("over.score", { score: formatNumber(view.score) }), 54, "#ffffff", 700],
    [t("over.nights", { nights: formatNumber(nights) }), 30, "#dfe4f2", 400],
    [castle, 30, "#9aa6c4", 400],
  ]);
}

export function toPng(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no image"))), "image/png");
  });
}
