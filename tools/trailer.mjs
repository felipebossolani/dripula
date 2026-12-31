// Renders the trailer into docs/media/, one video and one README preview per language.
//   node tools/trailer.mjs [language ...]
// Needs Google Chrome and ffmpeg (or FFMPEG=/path/to/ffmpeg).
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { openBrowser } from "../tests/browser.mjs";
import { MODE } from "../web/js/engine.js";
import { nodeEngine } from "./fairness.mjs";
import { serve } from "./serve.mjs";
import { perform } from "./trailer-bot.mjs";

const FFMPEG = process.env.FFMPEG ?? "ffmpeg";
const LANGUAGES = ["en", "pt-BR", "es"];
const FPS = 60;
const FADE = 10;
const TIME_LIMIT = 240000;
const INK = "0x0a0c14";
const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const MEDIA = path("../docs/media/");
const daily = (seed, night) => ({ mode: MODE.DAILY, seed, night });

// Castles found by searching a few thousand runs of the trailer bot. A change to the rules or to
// the bot changes these runs, so the scenes have to be looked at again after one.
const SCENES = [
  { options: daily(207, 17), from: 870, frames: 270, zoom: 1.7, caption: "title.tagline" },
  { options: daily(651, 13), from: 3825, frames: 300, zoom: 1.7, caption: "howto.sniffer" },
  { options: daily(268, 9), from: 4050, frames: 330, zoom: 1.35, caption: "howto.moon" },
  { options: daily(196, 1), from: 0, frames: 300, zoom: 1, whole: true, caption: "howto.trail" },
  { frames: 210 },
];
const LONGEST_RUN = 60 * 150;
const COLORS = ["-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"];

function ffmpeg(args, stdin = "ignore") {
  const child = spawn(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: [stdin, "inherit", "inherit"] });
  const done = new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (code) => (code ? reject(new Error(`ffmpeg failed: ${code}`)) : resolve()));
  });
  return { stdin: child.stdin, done };
}

// Takes what the pages send: `/scene/N` is a frame for encoder N, anything else is a file.
async function receive(work, origin, encoders) {
  const server = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    const [, kind, name] = request.url.split("/");
    if (kind === "file") writeFileSync(`${work}/${name}`, body);
    else if (!encoders[name].stdin.write(body)) await once(encoders[name].stdin, "drain");
    response.writeHead(200, { "access-control-allow-origin": origin }).end();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return server;
}

// One browser per job: Chrome slows down pages in the background.
async function inPage(origin, job) {
  const browser = await openBrowser();
  const page = await browser.newPage(1080, 1350);
  await page.goto(`${origin}/?lang=en`);
  const source = JSON.stringify(readFileSync(path("./trailer-page.js"), "utf8"));
  await page.evaluate(`import(URL.createObjectURL(new Blob([${source}], { type: "text/javascript" }))).then(() => true)`);
  await job((name, ...args) => page.evaluate(`${name}(...${JSON.stringify(args)})`));
  if (page.errors.length) throw new Error(page.errors.join("; "));
  await browser.close();
}

// Lays the words over every scene, fades between scenes, and joins them with the sound.
async function assemble(work, language) {
  const inputs = SCENES.flatMap((_, i) => ["-i", `${work}/scene-${i}.mp4`, "-i", `${work}/text-${language}-${i}.png`]);
  const parts = SCENES.map((scene, i) => {
    const fades = [];
    // The first frame is the thumbnail, so the video never opens on black.
    if (i > 0) fades.push(`fade=in:0:${FADE}:color=${INK}`);
    if (i < SCENES.length - 1) fades.push(`fade=out:${scene.frames - FADE}:${FADE}:color=${INK}`);
    return `[${i * 2}][${i * 2 + 1}]overlay=format=auto,${fades.join(",")}[s${i}]`;
  });
  const graph = `${parts.join(";")};${SCENES.map((_, i) => `[s${i}]`).join("")}concat=n=${SCENES.length},format=yuv420p,split[full][copy];`
    + `[copy]fps=15,scale=360:-1:flags=lanczos[small];[${SCENES.length * 2}]loudnorm=I=-16:TP=-1.5[sound]`;
  await ffmpeg([
    ...inputs, "-f", "f32le", "-ar", "48000", "-ac", "1", "-i", `${work}/sound.f32`, "-filter_complex", graph,
    "-map", "[full]", "-map", "[sound]", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-threads", "3", ...COLORS,
    "-ar", "48000", "-ac", "2", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", `${MEDIA}trailer.${language}.mp4`,
    "-map", "[small]", "-c:v", "libwebp_anim", "-quality", "60", "-compression_level", "4", "-loop", "0", `${MEDIA}trailer.${language}.webp`,
  ]).done;
}

const languages = process.argv.slice(2).length ? process.argv.slice(2) : LANGUAGES;
const unknown = languages.filter((language) => !LANGUAGES.includes(language));
if (unknown.length) throw new Error(`unknown language: ${unknown.join(", ")}`);
setTimeout(() => {
  console.error("too slow, giving up");
  process.exit(1);
}, TIME_LIMIT).unref();

mkdirSync(MEDIA, { recursive: true });
mkdirSync(path("../tests/out/"), { recursive: true });
const work = mkdtempSync(path("../tests/out/trailer-"));
const game = (await nodeEngine()).newGame();
const scenes = SCENES.map((scene) => (scene.options
  ? { ...scene, inputs: perform(game, scene.options, scene.whole ? LONGEST_RUN : scene.from + scene.frames) }
  : scene));

const site = await serve(0);
const origin = `http://localhost:${site.address().port}`;
const encoders = SCENES.map((_, i) => ffmpeg([
  "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", `${FPS}`, "-i", "-", "-vf", "scale=out_range=tv:out_color_matrix=bt709,format=yuv444p",
  "-c:v", "libx264", "-preset", "ultrafast", "-crf", "8", "-threads", "2", ...COLORS, `${work}/scene-${i}.mp4`,
], "pipe"));
const receiver = await receive(work, origin, encoders);
const upload = `http://localhost:${receiver.address().port}`;
await Promise.all([
  ...scenes.map((scene, i) => inPage(origin, async (call) => {
    await call("drawScene", scene, `${upload}/scene/${i}`);
    encoders[i].stdin.end();
    await encoders[i].done;
  })),
  inPage(origin, async (call) => {
    for (const language of languages) {
      for (const [i, scene] of scenes.entries()) await call("drawText", scene, language, `${upload}/file/text-${language}-${i}.png`);
    }
    await call("makeSound", scenes, `${upload}/file/sound.f32`);
  }),
]);
for (const server of [site, receiver]) {
  server.close();
  server.closeAllConnections();
}
await Promise.all(languages.map((language) => assemble(work, language)));
rmSync(work, { recursive: true });
console.log(`trailers ready: ${languages.join(", ")}`);
