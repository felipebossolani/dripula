import { CAMPAIGN_NIGHTS, EVENT, loadEngine, MODE, PHASE } from "./engine.js";
import { currentLanguage, formatDate, formatNumber, initI18n, onLanguageChange, setLanguage, t } from "./i18n.js";
import { createInput } from "./input.js";
import { createRenderer, fitBoard } from "./render.js";
import { dailySeed, parseSeed } from "./seed.js";
import { share } from "./share.js";
import { drawLifeIcon, drawLogo, drawPortrait } from "./sprites.js";
import { load, save } from "./storage.js";

const TICK_MS = 1000 / 60;
const HUNGER_MAX = 1000;
const NIGHTS_PER_WING = 4;
const WINGS = CAMPAIGN_NIGHTS / NIGHTS_PER_WING;

const $ = (id) => document.getElementById(id);
const screen = () => document.body.dataset.screen;

function setText(id, text) {
  if ($(id).textContent !== text) $(id).textContent = text;
}

function show(name) {
  document.body.dataset.screen = name;
  const panel = $(`screen-${name}`);
  if (!panel) {
    document.activeElement?.blur();
    return;
  }
  panel.scrollTop = 0;
  (panel.querySelector(".primary") ?? panel.querySelector("button"))?.focus({ preventScroll: true });
}

function fillTemplates() {
  for (const name of ["credits", "languages"]) {
    for (const slot of document.querySelectorAll(`.${name}-slot`)) slot.append($(`${name}-template`).content.cloneNode(true));
  }
  for (const logo of document.querySelectorAll(".logo")) drawLogo(logo);
  for (const portrait of document.querySelectorAll("[data-sprite]")) drawPortrait(portrait, portrait.dataset.sprite);
  drawLifeIcon($("life-icon"));
}

// Highest campaign night the player may start from.
function unlockedNight() {
  const saved = Number.parseInt(load("campaign"), 10);
  return Math.min(Math.max(saved || 1, 1), CAMPAIGN_NIGHTS);
}

async function boot() {
  fillTemplates();
  await initI18n();

  const engine = await loadEngine();
  const game = engine.newGame();
  const linkedSeed = parseSeed(new URLSearchParams(location.search).get("seed"));
  let options = { mode: MODE.DAILY, seed: linkedSeed ?? dailySeed(new Date()), night: 1 };
  let result = null;
  let shareStatus = null;
  game.start(options);

  const canvas = $("board");
  const renderer = createRenderer(canvas);

  const togglePause = () => {
    if (screen() === "playing") show("paused");
    else if (screen() === "paused") resume();
  };
  const input = createInput({ surface: $("stage"), onPause: togglePause, isPlaying: () => screen() === "playing" });

  function resume() {
    input.clear();
    show("playing");
  }

  function play(next) {
    options = next;
    game.start(options);
    resume();
  }

  const playDaily = (seed) => play({ mode: MODE.DAILY, seed, night: 1 });
  const playCampaign = (night) => play({ mode: MODE.CAMPAIGN, seed: 0, night });

  function buildCampaign() {
    const unlocked = unlockedNight();
    $("wings").replaceChildren(...Array.from({ length: WINGS }, (_, wing) => {
      const section = document.createElement("section");
      const title = document.createElement("h3");
      title.textContent = t(`wing.${wing + 1}`);
      const list = document.createElement("div");
      list.className = "nights";
      for (let i = 1; i <= NIGHTS_PER_WING; i++) {
        const night = wing * NIGHTS_PER_WING + i;
        const button = document.createElement("button");
        const number = document.createElement("b");
        number.textContent = formatNumber(night);
        button.append(number, ` ${t(`night.${night}`)}`);
        button.disabled = night > unlocked;
        button.addEventListener("click", () => playCampaign(night));
        list.append(button);
      }
      section.append(title, list);
      return section;
    }));
    setText("campaign-progress", t("campaign.progress", { night: formatNumber(unlocked), total: formatNumber(CAMPAIGN_NIGHTS) }));
  }

  function refreshTitle() {
    const today = new Date();
    const seed = linkedSeed ?? dailySeed(today);
    const shared = seed !== dailySeed(today);
    setText("daily-name", t(shared ? "title.shared" : "title.daily"));
    setText("daily-seed", shared ? t("castle.seed", { seed }) : `${formatDate(today)} · #${seed}`);
    $("play-today").hidden = !shared;
  }

  function refreshOver() {
    if (!result) return;
    const { view, nights, won } = result;
    setText("over-title", t(won ? "over.won" : "over.title"));
    setText("over-score", t("over.score", { score: formatNumber(view.score) }));
    setText("over-nights", t("over.nights", { nights: formatNumber(nights) }));
    setText("over-castle", view.mode === MODE.DAILY ? t("castle.seed", { seed: view.seed }) : t(`night.${view.nameKey}`));
    setText("share-status", shareStatus ? t(shareStatus) : "");
  }

  function refreshCopy() {
    for (const button of document.querySelectorAll("[data-language]")) {
      button.setAttribute("aria-pressed", button.dataset.language === currentLanguage());
    }
    refreshTitle();
    buildCampaign();
    refreshOver();
  }

  function go(name) {
    if (name === "title" || name === "campaign") refreshCopy();
    show(name);
  }

  function finish(view, won) {
    // Nights before the starting one were not played in this run.
    result = { view, won, nights: view.night - options.night + (won ? 1 : 0) };
    shareStatus = null;
    refreshOver();
    show("over");
  }

  function tick(now, direction) {
    const before = game.view();
    game.step(direction);
    const after = game.view();
    if (after.events & EVENT.BITE) {
      // Bites are worth multiples of 200; a drop eaten in the same tick is not part of it.
      const points = after.score - before.score;
      renderer.popup(after.vampireTile, formatNumber(points - (points % 200)), now);
    }
    if (after.events & EVENT.EXTRA_LIFE) renderer.popup(after.vampireTile, t("popup.extra_life"), now);
    if (after.events & EVENT.CLEARED && after.mode === MODE.CAMPAIGN) {
      save("campaign", Math.max(unlockedNight(), Math.min(after.night + 1, CAMPAIGN_NIGHTS)));
    }
    if (after.events & (EVENT.OVER | EVENT.WON)) finish(after, Boolean(after.events & EVENT.WON));
  }

  $("play-daily").addEventListener("click", () => playDaily(linkedSeed ?? dailySeed(new Date())));
  $("play-today").addEventListener("click", () => playDaily(dailySeed(new Date())));
  $("resume").addEventListener("click", resume);
  $("pause").addEventListener("click", togglePause);
  $("again").addEventListener("click", () => {
    const night = result?.view.mode === MODE.CAMPAIGN && !result.won ? result.view.night : options.night;
    play({ ...options, night });
  });
  $("share").addEventListener("click", async () => {
    shareStatus = await share(result.view, result.nights);
    refreshOver();
  });
  for (const button of document.querySelectorAll("[data-go]")) button.addEventListener("click", () => go(button.dataset.go));
  for (const button of document.querySelectorAll("[data-language]")) {
    button.addEventListener("click", () => setLanguage(button.dataset.language, { remember: true }));
  }
  onLanguageChange(refreshCopy);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && screen() === "playing") togglePause();
  });
  const resize = () => fitBoard(canvas);
  addEventListener("resize", resize);

  let last = performance.now();
  let owed = 0;
  function frame(now) {
    // After a stall, slow down instead of racing to catch up.
    owed = Math.min(owed + now - last, TICK_MS * 5);
    last = now;
    while (owed >= TICK_MS) {
      owed -= TICK_MS;
      if (screen() === "playing") tick(now, input.take());
    }
    const view = game.view();
    renderer.draw(view, game.board(), now);
    updateHud(view);
    requestAnimationFrame(frame);
  }

  refreshCopy();
  show("title");
  resize();
  requestAnimationFrame(frame);
  // For the headless tests; the page itself never reads it.
  window.dripula = { game, finish, step: (direction) => tick(performance.now(), direction) };
}

function bannerFor(view) {
  if (view.phase === PHASE.READY) return view.nameKey ? t(`night.${view.nameKey}`) : t("banner.ready");
  if (view.phase === PHASE.CAUGHT) return t("banner.caught");
  if (view.phase === PHASE.CLEARED) return t("banner.cleared");
  return "";
}

function updateHud(view) {
  setText("hud-night", formatNumber(view.night));
  setText("hud-score", formatNumber(view.score));
  setText("hud-lives", formatNumber(view.lives));
  const hunger = Math.round((view.hunger / HUNGER_MAX) * 100);
  $("hud-hunger-fill").style.width = `${hunger}%`;
  $("hud-hunger").setAttribute("aria-valuenow", hunger);
  const banner = bannerFor(view);
  $("banner").hidden = !banner || screen() !== "playing";
  setText("banner", banner);
}

boot().catch((error) => {
  console.error(error);
  document.body.dataset.screen = "error";
});
