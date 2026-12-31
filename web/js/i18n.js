// All copy lives in web/i18n/*.json. The simulation never sees a language.

export const LANGUAGES = ["en", "pt-BR", "es"];
const STORAGE_KEY = "dripula.lang";

let language = "en";
let messages = {};

export function matchLanguage(tag) {
  const base = String(tag ?? "").toLowerCase().split("-")[0];
  return LANGUAGES.find((l) => l.toLowerCase().split("-")[0] === base);
}

// ?lang=, then the saved choice, then the browser, then English.
export function pickLanguage(search, saved, browser) {
  const wanted = [new URLSearchParams(search).get("lang"), saved, ...(browser ?? [])];
  for (const tag of wanted) {
    const match = matchLanguage(tag);
    if (match) return match;
  }
  return "en";
}

function savedLanguage() {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}

export async function initI18n() {
  const loaded = await Promise.all(LANGUAGES.map(async (l) => {
    const response = await fetch(new URL(`../i18n/${l}.json`, import.meta.url));
    return [l, await response.json()];
  }));
  messages = Object.fromEntries(loaded);
  setLanguage(pickLanguage(location.search, savedLanguage(), navigator.languages));
}

export function setLanguage(next) {
  language = next;
  document.documentElement.lang = next;
  for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll("[data-i18n-label]")) el.setAttribute("aria-label", t(el.dataset.i18nLabel));
}

export function currentLanguage() { return language; }

export function t(key, values = {}) {
  const text = messages[language]?.[key];
  if (text === undefined) throw new Error(`missing copy: ${language} ${key}`);
  return text.replace(/\{(\w+)\}/g, (_, name) => values[name]);
}

export function formatNumber(n) { return new Intl.NumberFormat(language).format(n); }
