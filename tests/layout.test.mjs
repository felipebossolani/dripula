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
  for (const el of document.querySelectorAll("[data-i18n], #banner, button, #hud, .stat")) {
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
    for (const screen of await page.evaluate(SCREENS())) {
      await page.evaluate(`document.body.dataset.screen = "${screen}"`);
      assert.deepEqual(await page.evaluate(OVERFLOWS), [], screen);
    }
    for (const key of await page.evaluate(`fetch("i18n/en.json").then((r) => r.json()).then((c) => Object.keys(c).filter((k) => k.startsWith("banner.")))`)) {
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
