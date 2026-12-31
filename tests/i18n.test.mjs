import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { LANGUAGES, pickLanguage } from "../web/js/i18n.js";

const web = new URL("../web/", import.meta.url);
const read = (path) => readFileSync(new URL(path, web), "utf8");
const copy = Object.fromEntries(LANGUAGES.map((l) => [l, JSON.parse(read(`i18n/${l}.json`))]));
const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

test("every language has the same keys, none empty", () => {
  const keys = Object.keys(copy.en).sort();
  for (const l of LANGUAGES) {
    assert.deepEqual(Object.keys(copy[l]).sort(), keys, l);
    for (const key of keys) assert.ok(copy[l][key].trim(), `${l} ${key}`);
  }
});

test("placeholders match across languages", () => {
  for (const key of Object.keys(copy.en)) {
    for (const l of LANGUAGES) assert.deepEqual(placeholders(copy[l][key]), placeholders(copy.en[key]), `${l} ${key}`);
  }
});

test("every key the page asks for exists", () => {
  const html = read("index.html");
  const used = [...html.matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map((m) => m[1]);
  for (const file of readdirSync(new URL("js/", web))) {
    const source = read(`js/${file}`);
    used.push(...[...source.matchAll(/"([a-z0-9]+\.[a-z][\w.]*)"/g)].map((m) => m[1]).filter((k) => !/\.(js|json|wasm|png|lang)$/.test(k) && !k.startsWith("dripula.")));
  }
  assert.ok(used.length > 0);
  for (const key of used) assert.ok(key in copy.en, key);
});

test("no copy is hardcoded in the page", () => {
  const body = read("index.html").split("<body")[1].replace(/<script[\s\S]*?<\/script>/g, "");
  const text = body.slice(body.indexOf(">") + 1).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  assert.equal(text, "");
});

test("the initial language follows url, saved choice, browser, English", () => {
  assert.equal(pickLanguage("?lang=es", "pt-BR", ["en"]), "es");
  assert.equal(pickLanguage("", "pt-BR", ["es"]), "pt-BR");
  assert.equal(pickLanguage("", null, ["fr-FR", "pt-PT"]), "pt-BR");
  assert.equal(pickLanguage("?lang=xx", null, ["de"]), "en");
});
