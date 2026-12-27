import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pages } from "./catalog.mjs";
import { noteText, quickLines, scaleCopy } from "./scale-copy.mjs";
import {
  VANILLA,
  checkMultiplier,
  checkPan,
  checkServings,
  factorForMode,
  formatFactor,
  panFactor,
  preferSavedScaleMode,
  round6to13,
  round9to13,
  scaleLine,
  scaleRecipe,
} from "./scale.mjs";
import { renderPage, renderSitemap } from "./render.mjs";

const page = pages.find((item) => item.id === "scale");

test("pan factors stay exact and are not the ATK chart", () => {
  assert.equal(formatFactor(round9to13()), "1.839");
  assert.equal(formatFactor(round6to13()), "4.138");
  assert.notEqual(formatFactor(round9to13()), "1.800");
  assert.notEqual(formatFactor(round6to13()), "4.000");
  assert.equal(formatFactor(panFactor({ shape: "round", a: 8, unit: "in" }, { shape: "round", a: 9, unit: "in" })), "1.266");
  const cm = panFactor({ shape: "round", a: 22.86, unit: "cm" }, { shape: "rect", a: 33.02, b: 22.86, unit: "cm" });
  assert.equal(formatFactor(cm), formatFactor(round9to13()));
});

test("the default sample and the named edge cases scale as specified", () => {
  const sample = scaleRecipe(`2 1/4 cups (270 g) all-purpose flour
1/2 cup (113 g) butter, softened
2 large eggs
350°F oven`, 1.5);
  assert.deepEqual(sample.lines.map((line) => line.text), [
    "3 3/8 cups (405 g) all-purpose flour",
    "3/4 cup (170 g) butter, softened",
    "3 large eggs",
    "350°F oven",
  ]);
  assert.equal(sample.lines[3].reason, "temperature");
  assert.equal(scaleLine("1/2 cup (113 g) butter, softened", 2).text, "1 cup (226 g) butter, softened");
  assert.notEqual(scaleLine("1/2 cup (113 g) butter, softened", 2).text.includes("227"), true);
  const can = scaleLine("1 (14-ounce) can tomatoes", 2);
  assert.equal(can.text, "2 (14-ounce) can tomatoes");
  const eggs = scaleLine("2 large eggs", 0.75);
  assert.equal(eggs.text, "1.5 large eggs");
  assert.equal(eggs.note, "≈ 75 g beaten egg (1 large egg ≈ 50 g, King Arthur)");
  assert.equal(scaleLine("1-2 teaspoons salt", 2).text, "2-4 teaspoons salt");
  assert.equal(scaleLine("1 to 2 tablespoons sugar", 1.5).text, "1 1/2 to 3 tablespoons sugar");
  assert.equal(scaleLine("Pinch of nutmeg", 2).reason, "pinch");
  assert.equal(scaleLine("salt to taste", 2).reason, "taste");
  assert.equal(scaleLine("1. Stir the flour", 2).reason, "step");
  assert.equal(scaleLine("20 minutes", 2).reason, "time");
  assert.equal(scaleLine("9-inch round pan", 2).reason, "pan");
  assert.equal(scaleLine("½ cup milk", 2).text, "1 cup milk");
  assert.equal(scaleLine("1½ cups sugar", 2).text, "3 cups sugar");
  assert.equal(scaleLine("1,5 cups milk", 2).text, "3 cups milk");
  assert.equal(scaleLine("1 cup + 2 tablespoons flour", 2).text, "2 cups + 4 tablespoons flour");
  const apples = scaleLine("3 apples", 1.5);
  assert.equal(apples.text, "4.5 apples");
  assert.equal(apples.status, "check");
  assert.equal(apples.note, "not a whole number — check the recipe");
});

test("the vanilla cake sample is 8 scaled lines and 3 unchanged lines", () => {
  const scaled = scaleRecipe(VANILLA, round9to13());
  assert.equal(scaled.lines.filter((line) => line.status === "scaled").length, 8);
  assert.equal(scaled.lines.filter((line) => line.status === "unchanged").length, 3);
  assert.equal(scaled.lines[0].text, "3 2/3 cups (441 g) all-purpose flour");
  assert.equal(scaled.lines[8].reason, "temperature");
  assert.equal(scaled.lines[9].reason, "time");
  assert.equal(scaled.lines[10].reason, "pan");
});

test("blank recipes are quiet and over-limit input does not scale", () => {
  assert.equal(scaleRecipe("", 1.5).ok, true);
  assert.equal(scaleRecipe("   ", 1.5).lines.length, 0);
  assert.equal(scaleRecipe("Pinch of nutmeg", 2).ok, true);
  assert.equal(checkMultiplier(0.09).ok, false);
  assert.equal(checkMultiplier(21).ok, false);
  assert.equal(checkMultiplier(0.1).ok, true);
  assert.equal(checkMultiplier(20).ok, true);
  assert.equal(checkServings(0, 4).ok, false);
  assert.equal(checkServings(4, 1001).ok, false);
  assert.equal(checkPan({ shape: "round", unit: "in", a: 1 }).ok, false);
  assert.equal(checkPan({ shape: "round", unit: "in", a: 41 }).ok, false);
  assert.equal(checkPan({ shape: "round", unit: "cm", a: 5 }).ok, true);
  assert.equal(checkPan({ shape: "round", unit: "cm", a: 4 }).ok, false);
  assert.equal(scaleRecipe(`${"flour\n".repeat(201)}`, 1.5).ok, false);
  assert.equal(scaleRecipe("a".repeat(20001), 1.5).ok, false);
  assert.equal(formatFactor(checkServings(12, 6).factor), "0.500");
});

test("a saved multiplier stays a multiplier when pan fields are also present", () => {
  const state = {
    mode: "multiplier",
    multiplier: 2,
    original: 12,
    needed: 18,
    from: { shape: "round", unit: "in", a: 9, b: Number.NaN },
    to: { shape: "rect", unit: "in", a: 13, b: 9 },
  };
  assert.equal(preferSavedScaleMode("multiplier"), "multiplier");
  assert.equal(factorForMode(state).factor, 2);
  assert.equal(formatFactor(factorForMode({ ...state, mode: "pan" }).factor), "1.839");
  assert.notEqual(formatFactor(factorForMode(state).factor), "1.839");
  const html = renderPage(page, "en");
  const scaleModeAt = html.indexOf('name="scaleMode"');
  const toBAt = html.indexOf('name="to-b"');
  const recipeAt = html.indexOf('name="recipe"');
  assert.ok(toBAt > 0 && scaleModeAt > toBAt);
  assert.ok(recipeAt > scaleModeAt);
  assert.match(html, /name="scaleMode" value="multiplier"/);
  assert.match(html, /name="fromShape"/);
  assert.match(html, /name="toUnit"/);
});

test("the scaler page uses the approved titles and keeps the first answer", () => {
  const html = Object.fromEntries(["en", "zh-cn", "zh-tw"].map((lang) => [lang, renderPage(page, lang)]));
  assert.match(html.en, /<h1>Recipe Scaler<\/h1>/);
  assert.match(html.en, /<title>Recipe Scaler: Scale a Recipe by Servings or Pan Size<\/title>/);
  assert.match(html.en, /Scale a recipe up or down by a multiplier, servings or pan size\. Paste your ingredients; nothing leaves your browser\./);
  assert.match(html["zh-cn"], /<h1>食谱份量缩放器<\/h1>/);
  assert.match(html["zh-cn"], /<title>食谱缩放：按份数或烤模大小调整份量<\/title>/);
  assert.match(html["zh-tw"], /<h1>食譜份量縮放器<\/h1>/);
  assert.match(html["zh-tw"], /<title>食譜縮放：依份數或烤模大小調整份量<\/title>/);
  assert.match(html.en, /<html lang="en"/);
  assert.match(html["zh-cn"], /<html lang="zh-CN"/);
  assert.match(html["zh-tw"], /<html lang="zh-TW"/);
  assert.match(html.en, /rel="canonical" href="https:\/\/doughcalc\.app\/en\/recipe-scaler\/"/);
  assert.match(html.en, /hreflang="x-default" href="https:\/\/doughcalc\.app\/en\/recipe-scaler\/"/);
  assert.match(html.en, /×1\.500/);
  assert.match(html.en, /3(?:&nbsp;| )3\/8 cups \(405 g\) all-purpose flour/);
  assert.match(html["zh-tw"], /×1\.500/);
  assert.match(html["zh-cn"], /中筋面粉 3(?:&nbsp;| )3\/8 杯（405 克）/);
  assert.equal(html["zh-cn"].includes("all-purpose flour"), false);
  assert.equal(html["zh-tw"].includes("350°F oven"), false);
  assert.doesNotMatch(html.en, /onsubmit=/);
  assert.match(html.en, /src="\/assets\/scale\.js"/);
  const scaleJs = readFileSync(new URL("./scale.js", import.meta.url), "utf8");
  assert.match(scaleJs, /form\.addEventListener\("submit"/);
  assert.match(scaleJs, /recipeForm\.addEventListener\("submit"/);
  assert.match(scaleJs, /event\.preventDefault\(\)/);
  assert.match(html.en, /What you type stays in this browser and is never sent\./);
  assert.match(html.en, /The two pans must be the same depth\./);
  assert.match(html.en, /Baking time is not scaled\. King Arthur reports it can be 5%–50% shorter/);
  assert.match(html.en, /no non-linear rule for yeast or leavening/);
  assert.match(html.en, /Where the numbers come from/);
  assert.match(html.en, /What this does not cover/);
  assert.match(html.en, /href="\/en\/oven-temperature-converter\/"/);
  assert.match(html.en, /href="\/en\/grams-to-cups-converter\/"/);
  assert.equal((html.en.match(/<tr><th scope="row">/g) || []).length, 7);
  assert.equal(quickLines("en")[0], "A 9-inch round pan scaled to a 13×9 pan is ×1.839 on this page.");
  assert.equal(quickLines("zh-cn")[0], "9 英寸圆模缩放到 13×9 烤模，本页系数是 1.839。");
  assert.equal(quickLines("zh-tw")[0], "9 吋圓模縮放到 13×9 烤模，本頁係數是 1.839。");
  for (const sentence of scaleCopy.en.steps) assert.equal(html.en.includes(sentence), true, sentence);
  for (const sentence of scaleCopy["zh-cn"].steps) assert.equal(html["zh-cn"].includes(sentence), true, sentence);
  for (const sentence of scaleCopy["zh-tw"].steps) assert.equal(html["zh-tw"].includes(sentence), true, sentence);
  for (const label of ["Multiplier", "Servings", "Pan size", "Original servings", "Needed servings", "Original pan", "New pan", "Round", "Square", "Rectangular", "Recipe", "Copy result", "Reset", "Print"]) {
    assert.equal(html.en.includes(label), true, label);
  }
  assert.equal(noteText(scaleLine("2 large eggs", 0.75), "zh-cn").includes("75"), true);
  const home = renderPage(pages.find((item) => item.id === "home"), "en");
  assert.match(home, /href="\/en\/recipe-scaler\/"/);
  assert.match(home, />Recipe Scaler</);
  const flour = renderPage(pages.find((item) => item.id === "flour"), "en");
  assert.doesNotMatch(flour.slice(flour.indexOf("<main"), flour.indexOf("</main>")), /recipe-scaler/);
  const sitemap = renderSitemap();
  assert.equal(sitemap.split("<loc>").length - 1, 88);
  assert.match(sitemap, /recipe-scaler\/<\/loc>/);
  assert.doesNotMatch(sitemap, /shipu-suofang/);
});
