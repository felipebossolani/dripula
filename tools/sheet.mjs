// Joins screenshots side by side: node tools/sheet.mjs out.png a.png b.png ...
import { readFileSync } from "node:fs";
import { openBrowser } from "../tests/browser.mjs";

const [out, ...files] = process.argv.slice(2);
const images = files.map((f) => `<img src="data:image/png;base64,${readFileSync(f).toString("base64")}">`).join("");
const browser = await openBrowser();
const page = await browser.newPage(800, 600);
await page.evaluate(`document.body.style = "margin:0;display:flex;gap:10px;background:#fff;width:max-content"; document.body.innerHTML = ${JSON.stringify(images)}`);
await page.waitFor(`[...document.images].every((i) => i.complete)`);
const [width, height] = await page.evaluate(`[document.body.offsetWidth, document.body.offsetHeight]`);
await page.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
await page.screenshot(out);
await browser.close();
