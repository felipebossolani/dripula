// Draws web/og.png, the picture links show: a real castle and trail from a run by the bot.
import { readFileSync, writeFileSync } from "node:fs";
import { openBrowser } from "../tests/browser.mjs";
import { installBot } from "./playtest.mjs";
import { serve } from "./serve.mjs";

const SEED = 1897;
const copy = JSON.parse(readFileSync(new URL("../web/i18n/en.json", import.meta.url), "utf8"));

// Short lines, broken between words.
const lines = [];
for (const word of copy["title.tagline"].split(" ")) {
  const line = `${lines.at(-1) ?? ""} ${word}`.trim();
  if (lines.length && line.length <= 24) lines[lines.length - 1] = line;
  else lines.push(word);
}

const server = await serve(0);
const origin = `http://localhost:${server.address().port}`;
const browser = await openBrowser();
const page = await browser.newPage(1280, 720);
await page.goto(`${origin}/?seed=${SEED}&lang=en`);
await installBot(page, origin);
await page.evaluate(`document.getElementById("play-daily").click()`);
await page.evaluate("forward((v) => v.dropsLeft < 90 && v.phase === 1)");
const data = await page.evaluate(`(async () => {
  const { createRenderer } = await import("${origin}/js/render.js");
  const { drawFrame } = await import("${origin}/js/card.js");
  const board = document.createElement("canvas");
  createRenderer(board).draw(dripula.game.view(), dripula.game.board(), 0, { wholeTrail: true });
  const lines = ${JSON.stringify(lines)}.map((text) => [text, 38, "#dfe4f2", 400]);
  return drawFrame(board, lines).toDataURL("image/png");
})()`);
writeFileSync(new URL("../web/og.png", import.meta.url), Buffer.from(data.split(",")[1], "base64"));
await browser.close();
server.close();
server.closeAllConnections();
