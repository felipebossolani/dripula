import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { serve } from "../tools/serve.mjs";
import { LANGUAGES } from "../web/js/i18n.js";
import { openBrowser } from "./browser.mjs";

let server;
let browser;
let origin;
before(async () => {
  server = await serve(0);
  origin = `http://localhost:${server.address().port}`;
  browser = await openBrowser();
});
after(async () => {
  server?.close();
  server?.closeAllConnections();
  await browser?.close();
});

// Every visible text box must hold its text, and stay inside the page.
const OVERFLOWS = `(() => {
  const bad = [];
  for (const el of document.querySelectorAll("[data-i18n], #banner, button, h2, h3, #hud, .stat, .big, .muted, .credits, #share-status")) {
    const box = el.getBoundingClientRect();
    if (!box.width) continue;
    const spills = el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline";
    if (spills || box.left < -0.5 || box.right > innerWidth + 0.5) bad.push((el.id || el.dataset.i18n) + ": " + el.textContent.trim());
  }
  if (document.documentElement.scrollWidth > innerWidth) bad.push("page");
  return bad;
})()`;

const SCREENS = () => `[...document.querySelectorAll(".screen")].map((s) => s.id.replace("screen-", ""))`;

for (const language of LANGUAGES) {
  test(`no text overflows at 360 px in ${language}`, async () => {
    const page = await browser.newPage(360, 640, { mobile: true });
    await page.goto(`${origin}/?lang=${language}`);
    assert.equal(await page.evaluate("document.documentElement.lang"), language);
    await page.evaluate(`dripula.finish({ ...dripula.game.view(), score: 9999999, night: 100, seed: 4294967295 }, true); dripula.endReplay()`);
    for (const screen of await page.evaluate(SCREENS())) {
      await page.evaluate(`document.body.dataset.screen = "${screen}"`);
      assert.deepEqual(await page.evaluate(OVERFLOWS), [], screen);
    }
    for (const key of await page.evaluate(`fetch("i18n/en.json").then((r) => r.json()).then((c) => Object.keys(c).filter((k) => /^(banner|night)\\./.test(k)))`)) {
      const overflow = await page.evaluate(`(async () => {
        const copy = await (await fetch("i18n/${language}.json")).json();
        const probe = document.getElementById("banner").cloneNode();
        probe.id = "";
        probe.hidden = false;
        probe.dataset.i18n = "${key}";
        probe.textContent = copy["${key}"];
        document.getElementById("board-frame").append(probe);
        const bad = ${OVERFLOWS};
        probe.remove();
        return bad;
      })()`);
      assert.deepEqual(overflow, [], key);
    }
    assert.deepEqual(page.errors, []);
  });
}

test("the language switch works without a reload and is remembered", async () => {
  const page = await browser.newPage(390, 844, { mobile: true });
  await page.goto(`${origin}/`);
  await page.evaluate(`window.sameDocument = true; document.querySelector('#screen-title [data-language="es"]').click()`);
  assert.equal(await page.evaluate("document.documentElement.lang"), "es");
  assert.equal(await page.evaluate("window.sameDocument"), true);
  assert.equal(await page.evaluate(`document.querySelector('meta[name="description"]').content.startsWith("Eres")`), true);
  await page.goto(`${origin}/?again`);
  assert.equal(await page.evaluate("document.documentElement.lang"), "es");
  await page.evaluate("localStorage.clear()");
});

test("a swipe steers, and the page neither scrolls nor pauses", async () => {
  const page = await browser.newPage(390, 844, { mobile: true });
  await page.goto(`${origin}/?seed=1`);
  await page.evaluate(`document.getElementById("play-daily").click()`);
  await page.waitFor("dripula.game.view().phase === 1 && dripula.game.view().vampireDir === 3");
  await page.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 150, y: 700 }] });
  await page.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 200, y: 705 }] });
  await page.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitFor("dripula.game.view().vampireDir === 1");
  assert.equal(await page.evaluate("document.body.dataset.screen"), "playing");
});

test("credits have safe links and large targets, and hide during play", async () => {
  const page = await browser.newPage(360, 640, { mobile: true });
  await page.goto(`${origin}/`);
  for (const screen of ["title", "over"]) {
    await page.evaluate(`document.body.dataset.screen = "${screen}"`);
    const links = await page.evaluate(`[...document.querySelectorAll("#screen-${screen} .credits a")].map((a) => {
      const box = a.getBoundingClientRect();
      return [a.href, a.target, a.rel, box.width >= 44 && box.height >= 44, Boolean(a.getAttribute("aria-label"))];
    })`);
    assert.deepEqual(links, [
      ["https://x.com/felipebossolani", "_blank", "noopener", true, true],
      ["https://github.com/felipebossolani", "_blank", "noopener", true, true],
    ]);
  }
  await page.evaluate(`document.body.dataset.screen = "playing"`);
  assert.ok(await page.evaluate(`[...document.querySelectorAll(".credits a")].every((a) => a.getBoundingClientRect().width === 0)`));
});

test("every button is at least 44 px tall", async () => {
  const page = await browser.newPage(360, 640, { mobile: true });
  await page.goto(`${origin}/`);
  for (const screen of await page.evaluate(SCREENS())) {
    await page.evaluate(`document.body.dataset.screen = "${screen}"`);
    const small = await page.evaluate(`[...document.querySelectorAll("button")].filter((b) => b.offsetParent && b.offsetHeight < 44).map((b) => b.textContent)`);
    assert.deepEqual(small, [], screen);
  }
});

test("clearing a campaign night unlocks the next one", async () => {
  const page = await browser.newPage(390, 844, { mobile: true });
  await page.goto(`${origin}/`);
  await page.evaluate(`localStorage.setItem("dripula.campaign", "3")`);
  await page.goto(`${origin}/?reload`);
  const enabled = () => page.evaluate(`document.querySelectorAll(".nights button:not(:disabled)").length`);
  assert.equal(await enabled(), 3);
  await page.evaluate(`localStorage.setItem("dripula.campaign", "garbage")`);
  await page.goto(`${origin}/?reload2`);
  assert.equal(await enabled(), 1);
  await page.evaluate("localStorage.clear()");
});

test("game over plays the trail back, then offers a signed 1200 x 675 image", async () => {
  const page = await browser.newPage(390, 844, { mobile: true });
  await page.goto(`${origin}/?seed=5`);
  await page.evaluate(`document.getElementById("play-daily").click()`);
  await page.evaluate("for (let i = 0; i < 100000 && dripula.game.view().phase !== 4; i++) dripula.step(i % 40 === 0 ? 1 + (i / 40) % 4 : 0)");
  assert.equal(await page.evaluate("document.body.dataset.screen"), "replay");
  await page.waitFor(`document.body.dataset.screen === "over"`, 13000);
  assert.deepEqual(await page.evaluate("dripula.replayGame.view()"), await page.evaluate("dripula.game.view()"));
  assert.deepEqual(await page.evaluate("[dripula.card().width, dripula.card().height]"), [1200, 675]);
  assert.deepEqual(page.errors, []);
});

test("sharing sends the picture and the text when the device can", async () => {
  const page = await browser.newPage(390, 844, { mobile: true });
  await page.goto(`${origin}/?seed=5&lang=pt-BR`);
  await page.evaluate(`
    navigator.canShare = () => true;
    navigator.share = async (data) => { window.shared = data; };
    dripula.finish({ ...dripula.game.view(), score: 1234 }, false);
    dripula.endReplay();
    document.getElementById("share").click();
  `);
  await page.waitFor("window.shared");
  assert.equal(await page.evaluate("shared.files[0].type"), "image/png");
  const text = await page.evaluate("shared.text");
  assert.match(text, /1\.234 pontos/);
  assert.match(text, /\?seed=5&lang=pt-BR\npor @felipebossolani$/);
});

test("reduced motion skips the replay", async () => {
  const page = await browser.newPage(390, 844, { reducedMotion: true });
  await page.goto(`${origin}/`);
  await page.evaluate("dripula.finish(dripula.game.view(), false)");
  assert.equal(await page.evaluate("document.body.dataset.screen"), "over");
});
