import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pages } from "./catalog.mjs";
import { ingredientById } from "./cups.mjs";
import { errorText } from "./cups-copy.mjs";
import { renderPage, renderSitemap } from "./render.mjs";
import { flourCopy, presentFlour, quickLines } from "./flour-copy.mjs";
import { fractionTable, gramTable, flourCompute, usCupGrams } from "./flour.mjs";

const page = pages.find((item) => item.id === "flour");

function show(raw, options = {}) {
  const out = flourCompute(raw, { ingredient: "ap", system: "us", direction: "cups", ...options });
  assert.equal(out.ok, true, `${raw} ${out.reason || ""}`);
  return presentFlour(out.result, "en");
}

test("flour cup weights stay on the existing engine", () => {
  assert.equal(ingredientById("ap").gUs, 120);
  assert.equal(ingredientById("bread").gUs, 120);
  assert.equal(ingredientById("whole").gUs, 113);
  assert.deepEqual(fractionTable().map((row) => row.cells[0]), ["30", "40", "60", "80", "90", "120"]);
  assert.equal(usCupGrams("ap"), "120");
  assert.deepEqual(
    gramTable().map((row) => [row.grams, row.cells[0], row.usda]),
    [
      [100, "0.83", "0.80"],
      [200, "1.67", "1.60"],
      [250, "2.08", "2.00"],
      [500, "4.17", "4.00"],
    ],
  );
});

test("expected flour conversions match the engine display", () => {
  const one = show("1 cup");
  assert.equal(one.hero, "120 g");
  assert.equal(one.tbsp, "16 tbsp");
  assert.equal(one.oz, "4.23 oz");
  assert.equal(one.ml, "236.59 ml");
  assert.deepEqual(one.compared.map((row) => row.value), ["120 g", "120 g", "113 g"]);
  assert.equal(show("1/4 cup").hero, "30 g");
  assert.equal(show("1/3 cup").hero, "40 g");
  assert.equal(show("1/2 cup").hero, "60 g");
  assert.equal(show("2/3 cup").hero, "80 g");
  assert.equal(show("3/4 cup").hero, "90 g");
  assert.equal(show("2 cups").hero, "240 g");
  assert.equal(show("1 cup", { ingredient: "bread" }).hero, "120 g");
  assert.equal(show("1 cup", { ingredient: "whole" }).hero, "113 g");
  assert.equal(show("1/4 cup", { ingredient: "whole" }).hero, "28.3 g");
  assert.equal(show("1/4 cup", { ingredient: "whole" }).fixed, "28.25");
  assert.equal(show("1 tbsp flour").hero, "7.5 g");
  assert.equal(show("1 tsp flour").hero, "2.5 g");
  assert.equal(show("30 g", { direction: "grams" }).hero, "1/4 (0.25) cup");
  assert.equal(show("100 g", { direction: "grams" }).hero, "0.83 cup");
  assert.equal(show("120 g", { direction: "grams" }).hero, "1 cup");
  assert.equal(show("200 g", { direction: "grams" }).hero, "1.67 cups");
  assert.equal(show("250 g", { direction: "grams" }).hero, "2.08 cups");
  assert.equal(show("250 g", { direction: "grams" }).scoop, "2 cups + 1 tbsp + 1 tsp");
  assert.equal(show("500 g", { direction: "grams" }).hero, "4.17 cups");
  assert.equal(show("1 cup", { system: "metric" }).hero, "126.80 g");
  assert.equal(show("1 cup", { system: "uk" }).hero, "144.11 g");
  assert.equal(show("1 cup", { ingredient: "whole", system: "metric" }).hero, "119.41 g");
  assert.equal(show("1 cup", { ingredient: "whole", system: "uk" }).hero, "135.71 g");
  assert.equal(presentFlour(flourCompute("1 杯", { ingredient: "whole", direction: "cups" }).result, "zh-cn").hero, "113 克");
  assert.equal(presentFlour(flourCompute("1 杯", { direction: "cups" }).result, "zh-tw").hero, "120 克");
});

test("flour page rejects other flours and over-limit input", () => {
  for (const raw of ["1 cup cake flour", "2 cups pastry flour", "1 cup rye", "1 杯 低筋"]) {
    const out = flourCompute(raw, { ingredient: "ap", direction: "cups" });
    assert.equal(out.ok, false, raw);
    assert.equal(out.reason, "guess", raw);
  }
  for (const raw of ["0", "", "abc"]) {
    const out = flourCompute(raw, { direction: "cups" });
    assert.equal(out.ok, false, raw);
    assert.match(errorText(out.reason, "en", out.limit, out.unit), /greater than 0/);
  }
  const grams = flourCompute("100001 g", { direction: "grams" });
  assert.match(errorText(grams.reason, "en", grams.limit, grams.unit), /100,000 g/);
  const cups = flourCompute("1001 cups", { direction: "cups" });
  assert.match(errorText(cups.reason, "en", cups.limit, cups.unit), /1,000 cups/);
  const typed = flourCompute("1 cup bread flour", { ingredient: "ap", direction: "cups" });
  assert.equal(typed.result.ingredient, "bread");
});

test("the flour page is published in three languages", () => {
  assert.equal(page.h1.en, "Flour Cups to Grams Converter");
  assert.equal(page.title.en, "1 Cup of Flour in Grams (and Grams to Cups)");
  assert.equal(page.description.en, "1 US cup of all-purpose flour is 120 g. Convert flour from cups to grams and grams to cups, with other sources' numbers.");
  assert.equal(page.h1["zh-cn"], "面粉的杯转克换算器");
  assert.equal(page.title["zh-cn"], "一杯面粉多少克？面粉杯与克互换");
  assert.equal(page.description["zh-cn"], "1 美制杯中筋面粉是 120 克。面粉杯换克、克换杯，并列出其他来源的数字。");
  assert.equal(page.h1["zh-tw"], "麵粉的杯轉克換算器");
  assert.equal(page.title["zh-tw"], "一杯麵粉幾克？麵粉杯與克互換");
  assert.equal(page.description["zh-tw"], "1 美制杯中筋麵粉是 120 克。麵粉杯換克、克換杯，並列出其他來源的數字。");
  const html = {
    en: renderPage(page, "en"),
    "zh-cn": renderPage(page, "zh-cn"),
    "zh-tw": renderPage(page, "zh-tw"),
  };
  assert.match(html.en, /<html lang="en">/);
  assert.match(html["zh-cn"], /<html lang="zh-CN">/);
  assert.match(html["zh-tw"], /<html lang="zh-TW">/);
  assert.match(html.en, /rel="canonical" href="https:\/\/doughcalc\.app\/en\/cups-to-grams-flour\/"/);
  assert.match(html.en, /hreflang="x-default" href="https:\/\/doughcalc\.app\/en\/cups-to-grams-flour\/"/);
  assert.match(html.en, /og:image/);
  assert.match(html.en, /favicon/);
  assert.doesNotMatch(html.en, /onsubmit=/);
  assert.match(html.en, /src="\/assets\/flour\.js"/);
  const flourJs = readFileSync(new URL("./flour.js", import.meta.url), "utf8");
  assert.match(flourJs, /form\.addEventListener\("submit"/);
  assert.match(flourJs, /event\.preventDefault\(\)/);
  assert.match(flourJs, /options\.addEventListener\("submit"/);
  assert.match(html.en, /120 g/);
  assert.match(html.en, /USDA lists 125 \/ 137 \/ 120/);
  assert.match(html.en, /4\.23 oz/);
  assert.match(html.en, /4 1\/4 oz/);
  assert.match(html.en, /spoon the flour lightly into the cup/);
  assert.match(html.en, /kingarthurbaking\.com\/learn\/ingredient-weight-chart/);
  assert.doesNotMatch(html.en, /heavier by|scooped cup is \d/i);
  assert.match(html.en, /What this does not cover/);
  assert.match(html.en, /What you type stays in this browser and is never sent\./);
  assert.equal(quickLines("en")[0], "1 US cup of all-purpose flour is 120 g on this page.");
  assert.equal(quickLines("en")[1], "All-purpose: 120 g per US cup (USDA 125 g)");
  assert.equal(quickLines("en")[2], "Bread flour: 120 g (USDA 137 g)");
  assert.equal(quickLines("en")[3], "Whole wheat: 113 g (USDA 120 g)");
  assert.equal(quickLines("zh-cn")[1], "中筋：每美制杯 120 克（USDA 125 克）");
  assert.equal(quickLines("zh-tw")[3], "全麥：113 克（USDA 120 克）");
  const steps = html.en.slice(html.en.indexOf('class="howto"'), html.en.indexOf('class="example"'));
  for (const label of ["All-purpose", "Bread", "Whole wheat", "1 cup", "Amount", "Cups to grams", "Grams to cups", "US cup", "Metric cup", "UK cup", "Result", "Copy result", "Print"]) {
    assert.ok(steps.includes(label), label);
  }
  assert.match(html["zh-cn"], /先选中筋、高筋或全麦。本页一开始是 1 杯中筋面粉。/);
  assert.match(html["zh-tw"], /先選中筋、高筋或全麥。本頁一開始是 1 杯中筋麵粉。/);
  assert.match(html.en, /value="1 cup"/);
  const flourMain = html.en.slice(html.en.indexOf("<main"), html.en.indexOf("</main>"));
  assert.doesNotMatch(flourMain, /recipe-scaler|oven/);
  const footer = html.en.slice(html.en.indexOf("<footer"), html.en.indexOf("</footer>") + 9);
  assert.doesNotMatch(footer, /cups-to-grams-flour/);
  assert.match(footer, /mailto:alan\.chang198807@gmail\.com/);
  assert.match(html.en, /href="\/en\/cups-to-grams-sugar\/"/);
  assert.match(html.en, /href="\/en\/tablespoons-teaspoons-to-grams\/"/);
  assert.match(html.en, /href="\/en\/grams-to-cups-converter\/"/);
  assert.match(renderPage(pages.find((item) => item.id === "home"), "en"), />Flour Cups to Grams Converter</);
  assert.match(renderPage(pages.find((item) => item.id === "sugar"), "en"), /cups-to-grams-flour/);
  assert.match(renderPage(pages.find((item) => item.id === "spoons"), "en"), /cups-to-grams-flour/);
  assert.match(renderPage(pages.find((item) => item.id === "cups"), "en"), /cups-to-grams-flour/);
  const sitemap = renderSitemap();
  assert.equal(sitemap.split("<loc>").length - 1, 88);
  assert.doesNotMatch(sitemap, /<loc>https:\/\/doughcalc\.app\/zh-cn\/bei-zhuan-ke-mianfen\/<\/loc>/);
  assert.doesNotMatch(sitemap, /<loc>https:\/\/doughcalc\.app\/zh-tw\/bei-zhuan-ke-mianfen\/<\/loc>/);
  assert.match(flourCopy.en.level, /spoon the flour lightly/);
});
