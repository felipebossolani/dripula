import { loadEngine, PHASE } from "./engine.js";
import { formatNumber, initI18n, t } from "./i18n.js";
import { createInput } from "./input.js";
import { createRenderer, fitBoard } from "./render.js";
import { drawLogo } from "./sprites.js";

const TICK_MS = 1000 / 60;
const HUNGER_MAX = 1000;
const BANNERS = {
  [PHASE.READY]: "banner.ready",
  [PHASE.CAUGHT]: "banner.caught",
  [PHASE.CLEARED]: "banner.cleared",
};

const $ = (id) => document.getElementById(id);
const setScreen = (name) => { document.body.dataset.screen = name; };
const screen = () => document.body.dataset.screen;

async function boot() {
  await initI18n();
  for (const logo of document.querySelectorAll(".logo")) drawLogo(logo);

  const engine = await loadEngine();
  const game = engine.newGame();
  game.start(1);

  const canvas = $("board");
  const renderer = createRenderer(canvas);
  const resize = () => fitBoard(canvas);
  addEventListener("resize", resize);

  const togglePause = () => {
    if (screen() === "playing") {
      setScreen("paused");
      $("resume").focus();
    } else if (screen() === "paused") {
      resume();
    }
  };
  const input = createInput({ onPause: togglePause, isPlaying: () => screen() === "playing" });

  function resume() {
    input.clear();
    setScreen("playing");
    document.activeElement?.blur();
  }

  function play() {
    game.start(1);
    resume();
  }

  $("start").addEventListener("click", play);
  $("resume").addEventListener("click", resume);
  $("quit").addEventListener("click", () => {
    setScreen("title");
    $("start").focus();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && screen() === "playing") togglePause();
  });

  let last = performance.now();
  let owed = 0;
  function frame(now) {
    // After a stall, slow down instead of racing to catch up.
    owed = Math.min(owed + now - last, TICK_MS * 5);
    last = now;
    while (owed >= TICK_MS) {
      owed -= TICK_MS;
      if (screen() === "playing") game.step(input.take());
    }
    const view = game.view();
    renderer.draw(view, game.board(), now);
    updateHud(view);
    requestAnimationFrame(frame);
  }

  setScreen("title");
  resize();
  requestAnimationFrame(frame);
  // For the headless playtest; the page itself never reads it.
  window.dripula = { game };
}

function updateHud(view) {
  setText("hud-night", formatNumber(view.night));
  setText("hud-drops", formatNumber(view.dropsLeft));
  const hunger = Math.round((view.hunger / HUNGER_MAX) * 100);
  $("hud-hunger-fill").style.width = `${hunger}%`;
  $("hud-hunger").setAttribute("aria-valuenow", hunger);
  const key = BANNERS[view.phase];
  $("banner").hidden = !key || screen() !== "playing";
  if (key) setText("banner", t(key));
}

function setText(id, text) {
  if ($(id).textContent !== text) $(id).textContent = text;
}

boot().catch((error) => {
  console.error(error);
  setScreen("error");
});
