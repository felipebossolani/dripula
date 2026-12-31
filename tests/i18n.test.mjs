import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { LANGUAGES, pickLanguage } from "../web/js/i18n.js";
import { dailySeed, parseSeed } from "../web/js/seed.js";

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
  // Language names are written in their own language everywhere.
  const text = body.slice(body.indexOf(">") + 1).replace(/<button[^>]*data-language[\s\S]*?<\/button>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  assert.equal(text, "");
});

test("the initial language follows url, saved choice, browser, English", () => {
  assert.equal(pickLanguage("?lang=es", "pt-BR", ["en"]), "es");
  assert.equal(pickLanguage("", "pt-BR", ["es"]), "pt-BR");
  assert.equal(pickLanguage("", null, ["fr-FR", "pt-PT"]), "pt-BR");
  assert.equal(pickLanguage("?lang=xx", null, ["de"]), "en");
});

test("social preview tags repeat the English copy", () => {
  const html = read("index.html");
  const contents = (pattern) => [...html.matchAll(pattern)].map((m) => m[1]);
  const descriptions = contents(/<meta (?:name|property)="(?:og:|twitter:)?description" content="([^"]+)"/g);
  const titles = contents(/<meta (?:name|property)="(?:og|twitter):title" content="([^"]+)"/g);
  assert.deepEqual(descriptions, Array(3).fill(copy.en["meta.description"]));
  assert.deepEqual(titles, Array(2).fill(copy.en["meta.title"]));
});

test("every wing and night has a name", () => {
  for (let i = 1; i <= 5; i++) assert.ok(copy.en[`wing.${i}`]);
  for (let i = 1; i <= 20; i++) assert.ok(copy.en[`night.${i}`]);
});

test("shared text ends with the author, in each language", () => {
  const endings = { en: "by @felipebossolani", "pt-BR": "por @felipebossolani", es: "por @felipebossolani" };
  for (const l of LANGUAGES) {
    for (const key of ["share.daily", "share.campaign"]) {
      assert.ok(copy[l][key].endsWith(`{link}\n${endings[l]}`), `${l} ${key}`);
    }
  }
});

test("no promotion names the game that inspired the genre", () => {
  const everything = [read("index.html"), ...LANGUAGES.map((l) => read(`i18n/${l}.json`))].join("\n");
  assert.ok(!/pac-?\s?man/i.test(everything));
});

test("seeds come from the UTC day or from any text", () => {
  assert.equal(dailySeed(new Date("2026-03-04T23:59:59Z")), 20260304);
  assert.equal(dailySeed(new Date("2026-03-04T23:59:59-05:00")), 20260305);
  assert.equal(parseSeed("42"), 42);
  assert.equal(parseSeed(null), null);
  assert.equal(parseSeed(" "), null);
  assert.equal(parseSeed("Bela"), parseSeed("bela"));
  assert.ok(parseSeed("99999999999") <= 0xffffffff);
});

test("the link preview image exists at its declared size", () => {
  const png = readFileSync(new URL("og.png", web));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 675]);
  assert.match(read("index.html"), /og:image" content="https:[^"]+\/og\.png"/);
});
