// Runs inside the page. Draws the trailer from the real simulation, with the game's own drawing,
// copy and sounds. tools/trailer.mjs asks for scenes, texts and sound apart: only the texts change
// with the language.
const [{ createAudio, nearestDanger }, engineModule, i18n, { createRenderer }, { drawLogo, createSprites }] = await Promise.all(
  ["audio", "engine", "i18n", "render", "sprites"].map((name) => import(`${location.origin}/js/${name}.js`)),
);
const { COLS, EVENT, loadEngine, ROWS, UNIT } = engineModule;
const { formatNumber, t } = i18n;

const WIDTH = 1080;
const HEIGHT = 1350;
const FPS = 60;
const HEADER = 270;
const TILE = 48;
// Frames the finished castle stays on screen.
const HOLD = 60;
const SAMPLE_RATE = 48000;
const INK = "#0a0c14";
const BONE = "#f1ead9";
const MUTED = "#9aa6c4";
const FONT = 'ui-monospace, "Cascadia Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace';
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];

const canvas = document.createElement("canvas");
canvas.width = WIDTH;
canvas.height = HEIGHT;
const ctx = canvas.getContext("2d", { willReadFrequently: true });
const logo = document.createElement("canvas");
drawLogo(logo);

function wrap(text, size, width) {
  ctx.font = `700 ${size}px ${FONT}`;
  const lines = [""];
  for (const word of text.split(" ")) {
    const line = `${lines.at(-1)} ${word}`.trim();
    if (ctx.measureText(line).width <= width) lines[lines.length - 1] = line;
    else lines.push(word);
  }
  return lines;
}

// The largest size at which the caption fits in three lines.
function caption(text) {
  let size = 58;
  while (wrap(text, size, WIDTH - 96).length > 3) size -= 2;
  const lines = wrap(text, size, WIDTH - 96);
  const step = size * 1.25;
  ctx.fillStyle = BONE;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, i) => ctx.fillText(line, WIDTH / 2, HEADER / 2 + (i - (lines.length - 1) / 2) * step));
}

function vampireAt(view) {
  const [dx, dy] = STEP[view.vampireDir];
  return [
    ((view.vampireTile % COLS) + (dx * view.vampireProgress) / UNIT) * TILE + TILE / 2,
    (Math.floor(view.vampireTile / COLS) + (dy * view.vampireProgress) / UNIT) * TILE + TILE / 2,
  ];
}

const clamp = (value, low, high) => Math.min(Math.max(value, low), high);

// Shows part of the board, `zoom` times larger than the size at which all of it fits.
function drawBoard(board, zoom, [x, y]) {
  const height = HEIGHT - HEADER;
  const scale = (height / board.height) * zoom;
  const w = Math.min(WIDTH / scale, board.width);
  const h = height / scale;
  const left = clamp(x - w / 2, 0, board.width - w);
  const top = clamp(y - h / 2, 0, board.height - h);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(board, left, top, w, h, (WIDTH - w * scale) / 2, HEADER, w * scale, height);
}

function drawEnding(progress) {
  const pixel = 24;
  const width = logo.width * pixel;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(logo, (WIDTH - width) / 2, 250, width, logo.height * pixel);
  const sprites = createSprites();
  const size = 126;
  const cast = [sprites.warden.normal, sprites.coward.normal, sprites.ambusher.normal, sprites.sniffer.normal, sprites.vampire];
  // The trail runs behind the vampire, and the ghosts come after it.
  const walk = (1 - progress) * -90;
  const base = 700;
  ctx.fillStyle = "#8f0d2c";
  ctx.fillRect(0, base + 48, 860 + walk, 30);
  cast.forEach((image, i) => {
    const bob = Math.floor(progress * 24 + i) % 2 ? -6 : 0;
    ctx.drawImage(image, 90 + i * 190 + walk + (i === 4 ? 20 : 0), base + bob, size, size);
  });
  ctx.imageSmoothingEnabled = true;
}

function endingText() {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const line = (text, y, size, color) => {
    let fitted = size;
    do ctx.font = `700 ${fitted--}px ${FONT}`; while (ctx.measureText(text).width > WIDTH - 96);
    ctx.fillStyle = color;
    ctx.fillText(text, WIDTH / 2, y);
  };
  line(t("meta.title").split(": ")[1], 600, 50, BONE);
  line("felipebossolani.github.io/dripula", 960, 50, "#ffffff");
  line(t("about.blood"), 1060, 38, MUTED);
  line(t("credits.by"), 1120, 38, MUTED);
  line("@felipebossolani", 1180, 38, MUTED);
}

// The game's sounds, played into a file: the audio clock follows the frames instead of real time.
function offlineAudio(seconds) {
  const context = new OfflineAudioContext(1, Math.ceil(seconds * SAMPLE_RATE), SAMPLE_RATE);
  let now = 0;
  const clocked = new Proxy(context, {
    get(target, key) {
      if (key === "currentTime") return now;
      if (key === "state") return "running";
      const value = target[key];
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  window.AudioContext = function AudioContext() { return clocked; };
  const audio = createAudio();
  audio.wake();
  return { audio, context, at: (time) => { now = time; } };
}

// A low, slow drone under everything, so the castle never sounds empty.
function addDrone(context, seconds) {
  const out = context.createGain();
  out.gain.setValueAtTime(0, 0);
  out.gain.linearRampToValueAtTime(0.05, 1);
  out.gain.setValueAtTime(0.05, seconds - 1.5);
  out.gain.linearRampToValueAtTime(0, seconds);
  out.connect(context.destination);
  for (const pitch of [55, 55.4, 82.4, 110.3, 130.8]) {
    const oscillator = context.createOscillator();
    oscillator.type = "triangle";
    oscillator.frequency.value = pitch;
    oscillator.connect(out);
    oscillator.start();
  }
}

// Not `toBlob`: Chrome runs that only when it is idle, which takes up to a second per frame.
function pictureOf(type) {
  const text = atob(canvas.toDataURL(type, 1).split(",")[1]);
  return Uint8Array.from(text, (letter) => letter.charCodeAt(0));
}

async function send(path, body) {
  // Plain bytes carry no content type, so the browser asks for no permission first.
  const response = await fetch(path, { method: "POST", body });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
}

// Runs one scene. `show` is called once per frame, after its ticks; `hear` once per audible tick.
async function playScene(game, scene, { show = () => {}, hear = () => {} }) {
  if (!scene.options) {
    for (let frame = 0; frame < scene.frames; frame++) {
      if (frame === 6) hear({ events: EVENT.CLEARED }, Infinity, frame);
      await show(frame);
    }
    return;
  }
  game.start(scene.options);
  let tick = 0;
  const step = () => game.step(scene.inputs[tick++] ?? 0);
  while (tick < scene.from) step();
  const moving = scene.frames - HOLD;
  for (let frame = 0; frame < scene.frames; frame++) {
    if (scene.whole) {
      const target = Math.round(scene.inputs.length * Math.min(1, frame / moving));
      while (tick < target) step();
      // A soft drip now and then while the whole night is painted.
      if (frame % 8 === 0 && frame < moving) hear({ events: EVENT.DROP }, Infinity, frame);
      await show(frame, 0);
    } else {
      const before = game.view().score;
      step();
      const view = game.view();
      hear(view, nearestDanger(view, COLS), frame);
      await show(frame, view.events & EVENT.BITE ? view.score - before : 0);
    }
  }
}

const newGame = async () => (await loadEngine()).newGame();

// Sends every frame of one scene, without any text.
window.drawScene = async (scene, url) => {
  const game = await newGame();
  const board = document.createElement("canvas");
  const renderer = createRenderer(board);
  let camera = null;
  let pending = Promise.resolve();
  await playScene(game, scene, {
    async show(frame, points) {
      const now = (frame * 1000) / FPS;
      ctx.fillStyle = INK;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      if (scene.options) {
        const view = game.view();
        // A drop eaten in the same tick is not part of the bite.
        if (points) renderer.popup(view.vampireTile, formatNumber(points - (points % 200)), now);
        renderer.draw(view, game.board(), now, { wholeTrail: scene.whole });
        const [x, y] = vampireAt(view);
        camera ??= [x, y];
        // Through a secret passage the camera cuts; otherwise it glides.
        const glide = Math.abs(x - camera[0]) > 200 ? 1 : 0.08;
        camera = [camera[0] + (x - camera[0]) * glide, camera[1] + (y - camera[1]) * glide];
        drawBoard(board, scene.zoom, camera);
      } else {
        drawEnding(Math.min(1, frame / 90));
      }
      const picture = pictureOf("image/jpeg");
      await pending;
      pending = send(url, picture);
    },
  });
  await pending;
};

// Sends the words of one scene on a transparent picture.
window.drawText = async (scene, language, url) => {
  await i18n.setLanguage(language);
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  if (scene.options) caption(t(scene.caption));
  else endingText();
  await send(url, pictureOf("image/png"));
};

// Sends the sound of the whole trailer as raw 32-bit samples.
window.makeSound = async (scenes, url) => {
  const game = await newGame();
  const seconds = scenes.reduce((sum, scene) => sum + scene.frames, 0) / FPS;
  const sound = offlineAudio(seconds);
  let start = 0;
  for (const scene of scenes) {
    await playScene(game, scene, {
      hear(view, distance, frame) {
        sound.at((start + frame) / FPS);
        sound.audio.hear(view, distance);
      },
    });
    start += scene.frames;
  }
  addDrone(sound.context, seconds);
  const samples = (await sound.context.startRendering()).getChannelData(0);
  await send(url, samples.slice());
};
