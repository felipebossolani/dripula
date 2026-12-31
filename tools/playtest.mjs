// Plays in headless Chrome and leaves screenshots in tests/out/. A bot presses real keys; to
// reach rare moments quickly, the same bot also fast-forwards the simulation inside the page.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { openBrowser, sleep } from "../tests/browser.mjs";
import { botInput } from "./bot.mjs";
import { serve } from "./serve.mjs";

const OUT = fileURLToPath(new URL("../tests/out/", import.meta.url));
const BOT = readFileSync(new URL("./bot.mjs", import.meta.url), "utf8");
const KEYS = ["", "ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
const SIZES = [[1280, 720, false], [390, 844, true]];
const LANGUAGE = process.argv[2] ?? "en";

const STATE = `(() => {
  const view = dripula.game.view();
  const { tiles, drops } = dripula.game.board();
  return { view, tiles: [...tiles], drops: [...drops] };
})()`;

export async function installBot(page, origin) {
  const source = JSON.stringify(BOT.replace("../web/js/engine.js", `${origin}/js/engine.js`));
  await page.evaluate(`(async () => {
    const { botInput } = await import(URL.createObjectURL(new Blob([${source}], { type: "text/javascript" })));
    window.forward = (until, limit = 60000) => {
      let tile = -1;
      for (let i = 0; i < limit; i++) {
        const view = dripula.game.view();
        if (until(view)) return true;
        const think = view.phase === 1 && (view.vampireTile !== tile || !view.vampireMoving);
        tile = view.vampireTile;
        dripula.step(think ? botInput(view, dripula.game.board()) : 0);
      }
      return false;
    };
  })()`);
}

async function playWithKeys(page, seconds) {
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    const { view, tiles, drops } = await page.evaluate(STATE);
    const input = botInput(view, { tiles, drops });
    if (input) await page.key(KEYS[input]);
    await sleep(25);
  }
}

async function play(origin, [width, height, mobile]) {
  // One browser each: Chrome stops animating pages in the background.
  const browser = await openBrowser();
  const page = await browser.newPage(width, height, { mobile });
  const shot = async (name) => {
    await sleep(120);
    await page.screenshot(`${OUT}${name}-${width}.png`);
  };
  const reached = {};
  const forward = async (name, until) => { reached[name] = await page.evaluate(`forward(${until})`); };
  await page.goto(`${origin}/?lang=${LANGUAGE}`);
  await installBot(page, origin);
  await shot("title");
  for (const name of ["campaign", "help", "about"]) {
    await page.evaluate(`document.querySelector('#screen-title [data-go="${name}"]').click()`);
    await shot(name);
    await page.evaluate(`document.querySelector('#screen-${name} [data-go="title"]').click()`);
  }
  await page.evaluate(`document.getElementById("play-daily").click()`);
  await playWithKeys(page, 6);
  await shot("play");
  await page.key("KeyP");
  await shot("paused");
  await page.key("KeyP");
  await forward("moon", "(v) => v.moon > 300 && v.moon < 400");
  await shot("moon");
  await forward("ending", "(v) => v.moon > 40 && v.moon < 110");
  await shot("ending");
  await forward("hungry", "(v) => v.hunger > 700 && v.moon === 0 && v.phase === 1");
  await shot("hungry");
  await forward("over", "(v) => v.phase === 4");
  await sleep(1500);
  await shot("replay");
  await page.waitFor(`document.body.dataset.screen === "over"`, 13000);
  await shot("over");
  const png = await page.evaluate(`dripula.card().toDataURL("image/png")`);
  writeFileSync(`${OUT}card-${width}.png`, Buffer.from(png.split(",")[1], "base64"));
  console.log(width, "reached", JSON.stringify(reached), "errors", page.errors);
  await browser.close();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(OUT, { recursive: true });
  const server = await serve(0);
  const origin = `http://localhost:${server.address().port}`;
  await Promise.all(SIZES.map((size) => play(origin, size)));
  server.close();
  server.closeAllConnections();
}
