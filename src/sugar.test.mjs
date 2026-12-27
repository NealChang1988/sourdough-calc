import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pages } from "./catalog.mjs";
import { ingredientById } from "./cups.mjs";
import { errorText } from "./cups-copy.mjs";
import { renderPage, renderSitemap } from "./render.mjs";
import { presentSugar, quickLines, sugarCopy } from "./sugar-copy.mjs";
import { fractionTable, gramTable, sugarCompute, usCupGrams } from "./sugar.mjs";

const page = pages.find((item) => item.id === "sugar");

function show(raw, options = {}) {
  const out = sugarCompute(raw, { ingredient: "sugar", system: "us", direction: "cups", ...options });
  assert.equal(out.ok, true, `${raw} ${out.reason || ""}`);
  return presentSugar(out.result, "en");
}

test("sugar cup weights stay on the existing engine", () => {
  assert.equal(ingredientById("sugar").gUs, 200);
  assert.equal(ingredientById("brown").gUs, 220);
  assert.equal(ingredientById("powdered").gUs, 120);
  assert.deepEqual(
    fractionTable().map((row) => row.cells[0]),
    ["50", "66.7", "100", "133.3", "150", "200"],
  );
  assert.deepEqual(usCupGrams("sugar"), "200");
  assert.deepEqual(
    gramTable().map((row) => [row.grams, row.cells[0]]),
    [
      [50, "1/4 (0.25)"],
      [100, "1/2 (0.50)"],
      [150, "3/4 (0.75)"],
      [200, "1"],
      [250, "1.25"],
      [500, "2.50"],
    ],
  );
});

test("expected sugar conversions match the engine display", () => {
  assert.equal(show("1 cup").hero, "200 g");
  assert.equal(show("1 cup").tbsp, "16 tbsp");
  assert.equal(show("1 cup").oz, "7.05 oz");
  assert.equal(show("1 cup").ml, "236.59 ml");
  assert.equal(show("1/4 cup").hero, "50 g");
  assert.equal(show("1/3 cup").hero, "66.7 g");
  assert.equal(show("1/3 cup").fixed, "66.67");
  assert.equal(show("1/2 cup").hero, "100 g");
  assert.equal(show("2/3 cup").hero, "133.3 g");
  assert.equal(show("2/3 cup").fixed, "133.33");
  assert.equal(show("3/4 cup").hero, "150 g");
  assert.equal(show("2 cups").hero, "400 g");
  assert.equal(show("1 cup", { ingredient: "brown" }).hero, "220 g");
  assert.equal(show("1 cup", { ingredient: "powdered" }).hero, "120 g");
  assert.equal(show("1 1/3 cups brown sugar").hero, "293.3 g");
  assert.equal(show("1 1/3 cups brown sugar").fixed, "293.33");
  assert.equal(show("1 tbsp sugar").hero, "12.5 g");
  assert.equal(show("1 tbsp sugar").fixed, "12.50");
  assert.equal(show("1 tsp sugar").hero, "4.2 g");
  assert.equal(show("1 tsp sugar").fixed, "4.17");
  assert.equal(show("50 g", { direction: "grams" }).hero, "1/4 (0.25) cup");
  assert.equal(show("100 g", { direction: "grams" }).hero, "1/2 (0.50) cup");
  assert.equal(show("150 g", { direction: "grams" }).hero, "3/4 (0.75) cup");
  assert.equal(show("200 g", { direction: "grams" }).hero, "1 cup");
  assert.equal(show("250 g", { direction: "grams" }).hero, "1.25 cups");
  assert.equal(show("500 g", { direction: "grams" }).hero, "2.50 cups");
  assert.equal(show("50 g", { ingredient: "brown", direction: "grams" }).hero, "0.23 cup");
  assert.equal(show("100 g", { ingredient: "powdered", direction: "grams" }).hero, "0.83 cup");
  assert.equal(show("1 cup", { system: "metric" }).hero, "211.34 g");
  assert.equal(show("1 cup", { system: "uk" }).hero, "240.19 g");
  assert.equal(show("1 cup", { ingredient: "brown", system: "metric" }).hero, "232.47 g");
  assert.equal(show("1 cup", { ingredient: "brown", system: "uk" }).hero, "264.21 g");
  assert.equal(show("1 cup", { ingredient: "powdered", system: "metric" }).hero, "126.80 g");
  assert.equal(show("1 cup", { ingredient: "powdered", system: "uk" }).hero, "144.11 g");
  const compared = show("1 cup").compared.map((row) => row.value);
  assert.deepEqual(compared, ["200 g", "220 g", "120 g"]);
  assert.equal(presentSugar(sugarCompute("1 杯", { ingredient: "brown", direction: "cups" }).result, "zh-cn").hero, "220 克");
  assert.equal(presentSugar(sugarCompute("1 杯", { direction: "cups" }).result, "zh-tw").hero, "200 克");
});

test("sugar page rejects guesses and over-limit input", () => {
  for (const raw of ["1 cup caster sugar", "1 cup superfine sugar", "2 cups turbinado", "1 杯 冰糖", "1 杯 糖霜"]) {
    const out = sugarCompute(raw, { ingredient: "sugar", direction: "cups" });
    assert.equal(out.ok, false, raw);
    assert.equal(out.reason, "guess", raw);
  }
  for (const raw of ["0", "", "abc", "0 cups", "0 g"]) {
    const out = sugarCompute(raw, { direction: raw.includes("g") ? "grams" : "cups" });
    assert.equal(out.ok, false, raw);
    assert.match(errorText(out.reason, "en", out.limit, out.unit), /greater than 0/);
  }
  const grams = sugarCompute("100001 g", { direction: "grams" });
  assert.match(errorText(grams.reason, "en", grams.limit, grams.unit), /100,000 g/);
  const cups = sugarCompute("1001 cups", { direction: "cups" });
  assert.match(errorText(cups.reason, "en", cups.limit, cups.unit), /1,000 cups/);
  const typed = sugarCompute("1 cup brown sugar", { ingredient: "sugar", direction: "cups" });
  assert.equal(typed.result.ingredient, "brown");
  assert.equal(presentSugar(typed.result, "en").hero, "220 g");
});

test("the sugar page is published in three languages", () => {
  assert.equal(page.h1.en, "Sugar Cups to Grams Converter");
  assert.equal(page.title.en, "1 Cup of Sugar in Grams (Granulated, Brown, Powdered)");
  assert.equal(page.description.en, "1 US cup of granulated sugar is 200 g. Convert cups, tablespoons and grams for white, brown and powdered sugar.");
  assert.equal(page.h1["zh-cn"], "糖的杯转克换算器");
  assert.equal(page.title["zh-cn"], "一杯糖多少克？细砂糖、红糖、糖粉杯转克");
  assert.equal(page.description["zh-cn"], "1 美制杯细砂糖是 200 克。换算细砂糖、红糖和糖粉的杯、汤匙和克。");
  assert.equal(page.h1["zh-tw"], "糖的杯轉克換算器");
  assert.equal(page.title["zh-tw"], "一杯糖幾克？細砂糖、紅糖、糖粉杯轉克");
  assert.equal(page.description["zh-tw"], "1 美制杯細砂糖是 200 克。換算細砂糖、紅糖和糖粉的杯、湯匙和克。");
  const html = {
    en: renderPage(page, "en"),
    "zh-cn": renderPage(page, "zh-cn"),
    "zh-tw": renderPage(page, "zh-tw"),
  };
  assert.match(html.en, /<html lang="en">/);
  assert.match(html["zh-cn"], /<html lang="zh-CN">/);
  assert.match(html["zh-tw"], /<html lang="zh-TW">/);
  assert.match(html.en, /rel="canonical" href="https:\/\/doughcalc\.app\/en\/cups-to-grams-sugar\/"/);
  assert.match(html.en, /hreflang="x-default" href="https:\/\/doughcalc\.app\/en\/cups-to-grams-sugar\/"/);
  assert.match(html.en, /og:image/);
  assert.match(html.en, /favicon/);
  assert.doesNotMatch(html.en, /onsubmit=/);
  assert.match(html.en, /src="\/assets\/sugar\.js"/);
  const sugarJs = readFileSync(new URL("./sugar.js", import.meta.url), "utf8");
  assert.match(sugarJs, /form\.addEventListener\("submit"/);
  assert.match(sugarJs, /event\.preventDefault\(\)/);
  assert.match(sugarJs, /options\.addEventListener\("submit"/);
  assert.match(html.en, /200 g/);
  assert.match(html.en, /King Arthur ingredient weight chart/);
  assert.match(html.en, /198/);
  assert.match(html.en, /213/);
  assert.match(html.en, /113/);
  assert.match(html.en, /1\.8×/);
  assert.match(html.en, /kingarthurbaking\.com\/learn\/ingredient-weight-chart/);
  assert.match(html.en, /fdc\.nal\.usda\.gov/);
  assert.match(html.en, /What this does not cover/);
  assert.match(html.en, /What you type stays in this browser and is never sent\./);
  assert.equal(quickLines("en")[0], "1 US cup of granulated sugar is 200 g on this page.");
  assert.equal(quickLines("en")[1], "Granulated: 200 g per US cup (King Arthur 198 g)");
  assert.equal(quickLines("en")[2], "Packed brown: 220 g (King Arthur 213 g)");
  assert.equal(quickLines("en")[3], "Unsifted powdered: 120 g (King Arthur 113 g)");
  assert.equal(quickLines("zh-cn")[1], "细砂糖：每美制杯 200 克（King Arthur 198 克）");
  assert.equal(quickLines("zh-tw")[2], "紅糖（壓實）：220 克（King Arthur 213 克）");
  const steps = html.en.slice(html.en.indexOf('class="howto"'), html.en.indexOf('class="example"'));
  for (const label of ["Granulated", "Packed brown", "Unsifted powdered", "1 cup", "Amount", "Cups to grams", "Grams to cups", "US cup", "Metric cup", "UK cup", "Result", "Copy result", "Print"]) {
    assert.ok(steps.includes(label), label);
    assert.ok(html.en.includes(`>${label}<`) || html.en.includes(`>${label}</`) || html.en.includes(` ${label}<`), label);
  }
  assert.match(html["zh-cn"], /先选细砂糖、红糖（压实）或糖粉（未过筛）。本页一开始是 1 杯细砂糖。/);
  assert.match(html["zh-tw"], /先選細砂糖、紅糖（壓實）或糖粉（未過篩）。本頁一開始是 1 杯細砂糖。/);
  assert.match(html.en, /value="1 cup"/);
  const sugarMain = html.en.slice(html.en.indexOf("<main"), html.en.indexOf("</main>"));
  assert.doesNotMatch(sugarMain, /flour-cups|recipe-scaler/);
  const footer = html.en.slice(html.en.indexOf("<footer"), html.en.indexOf("</footer>") + 9);
  assert.doesNotMatch(footer, /cups-to-grams-sugar/);
  assert.match(footer, /mailto:alan\.chang198807@gmail\.com/);
  assert.match(html.en, /href="\/en\/butter-conversion\/"/);
  assert.match(html.en, /href="\/en\/tablespoons-teaspoons-to-grams\/"/);
  assert.match(html.en, /href="\/en\/grams-to-cups-converter\/"/);
  const home = renderPage(pages.find((item) => item.id === "home"), "en");
  assert.match(home, />Sugar Cups to Grams Converter</);
  assert.match(renderPage(pages.find((item) => item.id === "butter"), "en"), /cups-to-grams-sugar/);
  assert.match(renderPage(pages.find((item) => item.id === "spoons"), "en"), /cups-to-grams-sugar/);
  assert.match(renderPage(pages.find((item) => item.id === "cups"), "en"), /cups-to-grams-sugar/);
  const sitemap = renderSitemap();
  assert.equal(sitemap.split("<loc>").length - 1, 88);
  assert.doesNotMatch(sitemap, /<loc>https:\/\/doughcalc\.app\/zh-cn\/bei-zhuan-ke-tang\/<\/loc>/);
  assert.doesNotMatch(sitemap, /<loc>https:\/\/doughcalc\.app\/zh-tw\/bei-zhuan-ke-tang\/<\/loc>/);
  assert.equal(sugarCopy.en.spread, "Same cup, up to 1.8× the weight.");
});
