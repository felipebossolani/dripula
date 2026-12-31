// Plays in headless Chrome with real key presses and leaves screenshots in tests/out/.
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { openBrowser, sleep } from "../tests/browser.mjs";
import { botInput } from "./bot.mjs";
import { serve } from "./serve.mjs";

const OUT = fileURLToPath(new URL("../tests/out/", import.meta.url));
const KEYS = ["", "ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
const SIZES = [[1280, 720, false], [390, 844, true]];
const LANGUAGE = process.argv[2] ?? "en";
const SECONDS = Number(process.argv[3] ?? 10);

mkdirSync(OUT, { recursive: true });
const server = await serve(0);

const STATE = `(() => {
  const view = dripula.game.view();
  const { tiles, drops } = dripula.game.board();
  return { view, tiles: [...tiles], drops: [...drops] };
})()`;

async function play([width, height, mobile]) {
  // One browser each: Chrome stops animating pages in the background.
  const browser = await openBrowser();
  const page = await browser.newPage(width, height, { mobile });
  const shot = (name) => page.screenshot(`${OUT}${name}-${width}.png`);
  await page.goto(`http://localhost:${server.address().port}/?lang=${LANGUAGE}`);
  await sleep(200);
  await shot("title");
  await page.evaluate(`document.getElementById("start").click()`);
  const end = Date.now() + SECONDS * 1000;
  let half = false;
  while (Date.now() < end) {
    const { view, tiles, drops } = await page.evaluate(STATE);
    const input = botInput(view, { tiles, drops }, [view.snifferTile]);
    if (input) await page.key(KEYS[input]);
    if (!half && Date.now() > end - SECONDS * 500) {
      half = true;
      await shot("play-early");
    }
    await sleep(25);
  }
  await shot("play");
  const { view } = await page.evaluate(STATE);
  await page.key("KeyP");
  await sleep(100);
  await shot("paused");
  console.log(width, JSON.stringify(view), "errors:", page.errors);
  await browser.close();
}

await Promise.all(SIZES.map(play));
server.close();
server.closeAllConnections();
