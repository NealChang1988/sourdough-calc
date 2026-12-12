import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pages } from "./catalog.mjs";
import { convert } from "./cups.mjs";
import { present } from "./cups-copy.mjs";
import { flourCompute } from "./flour.mjs";
import { presentFlour } from "./flour-copy.mjs";
import { renderPage } from "./render.mjs";
import { spoonCompute } from "./spoons.mjs";
import { presentSpoon } from "./spoons-copy.mjs";
import { sugarCompute } from "./sugar.mjs";
import { presentSugar } from "./sugar-copy.mjs";

const css = readFileSync(new URL("./site.css", import.meta.url), "utf8");
const prefs = readFileSync(new URL("./prefs.js", import.meta.url), "utf8");
const calc = readFileSync(new URL("./calc.js", import.meta.url), "utf8");

function page(id) {
  return pages.find((item) => item.id === id);
}

test("only the selected US or Metric button uses the filled style", () => {
  assert.match(css, /button\[data-set-unit\]\s*\{[^}]*background:\s*transparent/);
  assert.match(css, /button\[data-set-unit\]\[aria-pressed="true"\]\s*\{[^}]*background:\s*var\(--accent\)/);
  const unitRule = css.indexOf("button[data-set-unit] {");
  const pressedRule = css.indexOf('button[data-set-unit][aria-pressed="true"]');
  assert.ok(unitRule > 0 && pressedRule > unitRule);
});

test("converter pages keep an in-page standard and the global buttons drive it", () => {
  for (const id of ["cups", "butter", "flour", "sugar"]) {
    const html = renderPage(page(id), "en");
    assert.match(html, /name="system"/, id);
    assert.match(html, /value="metric"/, id);
    assert.match(html, /data-set-unit="metric"/, id);
  }
  const spoons = renderPage(page("spoons"), "en");
  assert.match(spoons, /name="spoon"/);
  assert.match(spoons, /value="metric"/);
  assert.match(prefs, /function setStandard/);
  assert.match(prefs, /name="system"/);
  assert.match(prefs, /name="spoon"/);
  const usCups = present(convert({ ingredient: "ap", system: "us", direction: "grams", amount: 250 }), "en").main;
  const metricCups = present(convert({ ingredient: "ap", system: "metric", direction: "grams", amount: 250 }), "en").main;
  assert.notEqual(usCups, metricCups);
  assert.notEqual(
    presentFlour(flourCompute("1 cup", { ingredient: "ap", system: "us", direction: "cups" }).result, "en").hero,
    presentFlour(flourCompute("1 cup", { ingredient: "ap", system: "metric", direction: "cups" }).result, "en").hero,
  );
  assert.notEqual(
    presentSugar(sugarCompute("1 cup", { ingredient: "sugar", system: "us", direction: "cups" }).result, "en").hero,
    presentSugar(sugarCompute("1 cup", { ingredient: "sugar", system: "metric", direction: "cups" }).result, "en").hero,
  );
  assert.notEqual(
    presentSpoon(spoonCompute("1 tbsp", { ingredient: "sugar", spoon: "us", defaultUnit: "tbsp" }), "en").hero,
    presentSpoon(spoonCompute("1 tbsp", { ingredient: "sugar", spoon: "metric", defaultUnit: "tbsp" }), "en").hero,
  );
});

test("recipe scaler and starter feeding do not keep a dead global unit toggle", () => {
  for (const id of ["scale", "feed"]) {
    const html = renderPage(page(id), "en");
    assert.doesNotMatch(html, /data-set-unit/, id);
    assert.match(html, /id="clear-inputs"/, id);
    assert.match(html, /<h2>Share this tool<\/h2>/, id);
  }
  assert.match(renderPage(page("scale"), "en"), /data-unit="from"/);
  assert.match(renderPage(page("feed"), "en"), /id="feed-calc"/);
});

test("home and hydration show the flour field before the featured cards and the long intro", () => {
  const home = renderPage(page("home"), "en");
  const flourAt = home.indexOf('name="flour"');
  const featuredAt = home.indexOf('class="featured-grid"');
  const introAt = home.indexOf("Flour is 100%");
  assert.ok(flourAt > 0 && featuredAt > flourAt && introAt > flourAt);
  assert.match(home, /<main id="main" class="fold-calc">/);
  const hydration = renderPage(page("hub-hydration"), "en");
  const hydrationFlour = hydration.indexOf('name="flour"');
  const hydrationIntro = hydration.indexOf("Hydration is water weight");
  assert.ok(hydrationFlour > 0 && hydrationIntro > hydrationFlour);
  assert.match(hydration, /class="fold-calc"/);
  assert.match(css, /form#calc,\s*#ball-weight/);
  assert.match(css, /main:is\(:has\(#calc\), :has\(#ball-weight\), :has\(\.cups-tool\)\) > p:not\(\.standard-hint\) \{ order: 1; \}/);
  assert.match(css, /section:not\(\.result\):not\(\.ball-weight\)/);
  assert.doesNotMatch(css, /(?:^|\n)\s*main > p \{ order: 1; \}/);
});

test("bread dough is a directory without calculator controls", () => {
  const html = renderPage(page("hub-bread"), "en");
  assert.match(html, /class="link-list"/);
  assert.match(html, /<h2>Share this tool<\/h2>/);
  assert.doesNotMatch(html, /<h2>Take this recipe<\/h2>/);
  assert.doesNotMatch(html, /data-set-unit/);
  assert.doesNotMatch(html, /id="clear-inputs"/);
  assert.doesNotMatch(html, /id="reset-defaults"/);
  assert.doesNotMatch(html, /Settings are saved automatically/);
  assert.match(html, /<footer/);
});

test("calculator weight entry goes through the unit-aware parser", () => {
  assert.match(calc, /commitWeightText/);
  assert.match(prefs, /#bw-summary/);
  assert.match(prefs, /shareQuery/);
});
