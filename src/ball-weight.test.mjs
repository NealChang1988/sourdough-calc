import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  ballQuery,
  ballStateFromQuery,
  ballSummary,
  compactApply,
  computePlan,
  convertLengthText,
  formatFactorMetric,
  parseCount,
  parseSize,
  parseTf,
  readBallQuery,
  resultInner,
  twelveInch,
} from "./ball-weight.mjs";
import { pages, toolCount } from "./catalog.mjs";
import { formatAmount, recipeFor } from "./formula.mjs";
import { renderPage, renderSitemap } from "./render.mjs";

function plan(partial) {
  return computePlan({
    lang: "en",
    style: "new-york",
    thickness: "standard",
    unit: "in",
    rows: [{ size: "12", count: "4" }],
    ...partial,
  });
}

function gramsOf(partial) {
  const result = plan(partial);
  assert.equal(result.ok, true, result.errorText || result.error);
  return result;
}

test("default New York 12 in ball is 289 g and hands off at 698.7 g flour", () => {
  const result = gramsOf({});
  assert.equal(result.rows[0].grams, 289);
  assert.equal(result.rows[0].ounces, 10.2);
  assert.equal(result.totalGrams, 1156);
  assert.equal(result.totalOz, 40.7);
  assert.deepEqual(result.previews, { thinner: 240, standard: 289, thicker: 337 });
  assert.equal(result.href, "/en/new-york-pizza-dough/?balls=4&g=289");
  assert.match(result.sentence, /middle of the usual range 0\.075–0\.105/);
  assert.match(result.copy, /New York/);
  assert.match(result.copy, /12 in/);
  assert.match(result.copy, /289 g/);
  assert.match(result.copy, /10\.2 oz/);
  assert.match(result.copy, /× 4/);
  assert.match(result.copy, /1,156 g/);
  assert.match(result.copy, /Total: 40\.7 oz/);
  const recipe = recipeFor({
    mode: "balls",
    flour: 500,
    hydration: 63,
    starter: 0,
    salt: 2.2,
    yeast: 0.25,
    balls: 4,
    gramsPerBall: 289,
  });
  assert.equal(formatAmount(recipe.flour), "698.7");
  assert.equal(formatAmount(recipe.water), "440.2");
  assert.equal(formatAmount(recipe.salt), "15.4");
  assert.equal(formatAmount(recipe.yeast), "1.7");
  assert.equal(formatAmount(recipe.total), "1156");
});

test("style examples B through G and the Sicilian ounce display", () => {
  const neo = gramsOf({ style: "neo-hot" });
  assert.equal(neo.rows[0].grams, 250);
  assert.equal(neo.rows[0].ounces, 8.8);
  assert.equal(neo.totalGrams, 1000);
  assert.equal(neo.totalOz, 35.3);
  assert.deepEqual(neo.previews, { thinner: 224, standard: 250, thicker: 257 });
  assert.equal(neo.href, "/en/neapolitan-pizza-dough/?balls=4&g=250");
  const neoRecipe = recipeFor({
    mode: "balls",
    flour: 500,
    hydration: 65,
    starter: 0,
    salt: 2.8,
    yeast: 0.2,
    balls: 4,
    gramsPerBall: 250,
  });
  assert.equal(formatAmount(neoRecipe.flour), "595.2");

  const cm = gramsOf({ style: "neo-hot", unit: "cm", rows: [{ size: "30", count: "4" }] });
  assert.equal(cm.rows[0].grams, 242);
  assert.equal(cm.rows[0].ounces, 8.5);
  assert.equal(cm.totalGrams, 968);
  assert.equal(cm.totalOz, 34.2);
  const nyCm = gramsOf({ rows: [{ size: "30cm", count: "1" }] });
  assert.equal(nyCm.rows[0].grams, 280);
  assert.equal(nyCm.rows[0].ounces, 9.9);

  const thin = gramsOf({ style: "thin", rows: [{ size: "16", count: "2" }] });
  assert.equal(thin.rows[0].grams, 371);
  assert.equal(thin.rows[0].ounces, 13.1);
  assert.equal(thin.totalGrams, 742);
  assert.equal(thin.totalOz, 26.1);
  assert.equal(thin.href, "/en/thin-crust-pizza-dough/?balls=2&g=371");
  const thinRecipe = recipeFor({
    mode: "balls",
    flour: 500,
    hydration: 55,
    starter: 0,
    salt: 2,
    yeast: 0.4,
    balls: 2,
    gramsPerBall: 371,
  });
  assert.equal(formatAmount(thinRecipe.flour), "471.4");
  assert.equal(formatAmount(thinRecipe.water), "259.3");
  assert.equal(formatAmount(thinRecipe.salt), "9.4");
  assert.equal(formatAmount(thinRecipe.yeast), "1.9");
  assert.equal(formatAmount(thinRecipe.total), "742");

  const thick = gramsOf({ style: "thick", rows: [{ size: "12", count: "3" }] });
  assert.equal(thick.rows[0].grams, 401);
  assert.equal(thick.rows[0].ounces, 14.1);
  assert.equal(thick.totalGrams, 1203);
  assert.equal(thick.totalOz, 42.4);
  assert.equal(thick.href, "/en/pizza-dough-bakers-percentage/?balls=3&g=401");
  const thickZh = computePlan({
    lang: "zh-tw",
    style: "thick",
    thickness: "standard",
    unit: "in",
    rows: [{ size: "12", count: "3" }],
  });
  assert.equal(thickZh.href, "/zh-tw/pisa-miantuan/?balls=3&g=401");
  const thickRecipe = recipeFor({
    mode: "balls",
    flour: 500,
    hydration: 65,
    starter: 0,
    salt: 2.5,
    yeast: 0.3,
    balls: 3,
    gramsPerBall: 401,
  });
  assert.equal(formatAmount(thickRecipe.flour), "716.9");
  assert.equal(formatAmount(thickRecipe.water), "466");
  assert.equal(formatAmount(thickRecipe.salt), "17.9");
  assert.equal(formatAmount(thickRecipe.yeast), "2.2");
  assert.equal(formatAmount(thickRecipe.total), "1203");

  const home = gramsOf({ style: "neo-home", rows: [{ size: "12", count: "1" }] });
  assert.equal(home.rows[0].grams, 329);
  assert.equal(home.rows[0].ounces, 11.6);
  assert.equal(home.href, "/en/neapolitan-pizza-dough/?balls=1&g=329");

  const sicilian = gramsOf({ style: "sicilian", rows: [{ size: "9x13", count: "2" }] });
  assert.equal(sicilian.rows[0].grams, 415);
  assert.equal(sicilian.rows[0].ounces, 14.6);
  assert.equal(sicilian.totalGrams, 830);
  assert.equal(sicilian.totalOz, 29.3);
  assert.deepEqual(sicilian.previews, { thinner: 398, standard: 415, thicker: 498 });
  assert.equal(sicilian.href, "/en/sicilian-pizza-dough/?balls=2&g=415");
  const sicilianRecipe = recipeFor({
    mode: "balls",
    flour: 500,
    hydration: 70,
    starter: 0,
    salt: 2.2,
    yeast: 0.5,
    balls: 2,
    gramsPerBall: 415,
  });
  assert.equal(formatAmount(sicilianRecipe.flour), "480.6");
  assert.equal(formatAmount(sicilianRecipe.water), "336.4");
  assert.equal(formatAmount(sicilianRecipe.salt), "10.6");
  assert.equal(formatAmount(sicilianRecipe.yeast), "2.4");
  assert.equal(formatAmount(sicilianRecipe.total), "830");
  const panCm = gramsOf({ style: "sicilian", rows: [{ size: "23x33cm", count: "1" }] });
  assert.equal(panCm.rows[0].grams, 417);
  assert.equal(panCm.rows[0].ounces, 14.7);

  const mixed = gramsOf({ rows: [{ size: "12", count: "4" }, { size: "16", count: "2" }] });
  assert.deepEqual(mixed.rows.map((row) => row.grams), [289, 513]);
  assert.deepEqual(mixed.rows.map((row) => row.subtotalGrams), [1156, 1026]);
  assert.equal(mixed.totalBalls, 6);
  assert.equal(mixed.totalGrams, 2182);
  assert.equal(mixed.totalOz, 76.9);
  assert.equal(mixed.queryG, "363.67");
  assert.equal(mixed.mixed, true);
  assert.match(resultInner(mixed), /When sizes are mixed, the recipe uses the average ball weight/);
  assert.match(resultText(mixed), /see the rows above/);
  assert.equal(mixed.href, "/en/new-york-pizza-dough/?balls=6&g=363.67");
  const mixedRecipe = recipeFor({
    mode: "balls",
    flour: 500,
    hydration: 63,
    starter: 0,
    salt: 2.2,
    yeast: 0.25,
    balls: 6,
    gramsPerBall: 363.67,
  });
  assert.equal(formatAmount(mixedRecipe.flour), "1318.8");
  assert.equal(formatAmount(mixedRecipe.water), "830.9");
  assert.equal(formatAmount(mixedRecipe.salt), "29");
  assert.equal(formatAmount(mixedRecipe.yeast), "3.3");
  assert.equal(formatAmount(mixedRecipe.total), "2182");

  const own = computePlan({
    lang: "en",
    style: "own",
    unit: "in",
    knownWeight: "10 oz",
    knownUnit: "g",
    referenceSize: "12",
    rows: [{ size: "16", count: "1" }],
  });
  assert.equal(own.tfText, "0.0884");
  assert.equal(own.rows[0].grams, 504);
  assert.equal(own.rows[0].ounces, 17.8);
  assert.equal(own.href, "/en/pizza-dough-bakers-percentage/?balls=1&g=504");
  const ownTen = computePlan({
    lang: "en",
    style: "own",
    unit: "in",
    knownWeight: "10 oz",
    referenceSize: "12",
    rows: [{ size: "10", count: "1" }],
  });
  assert.equal(ownTen.rows[0].grams, 197);
  assert.equal(ownTen.rows[0].ounces, 6.9);
  const ownGrams = computePlan({
    lang: "en",
    style: "own",
    unit: "in",
    knownWeight: "283 g",
    referenceSize: "12",
    rows: [{ size: "16", count: "1" }],
  });
  assert.equal(ownGrams.tfText, "0.0883");
  assert.equal(ownGrams.rows[0].grams, 503);
  assert.equal(ownGrams.rows[0].ounces, 17.7);
  const ownRecipe = recipeFor({
    mode: "balls",
    flour: 500,
    hydration: 65,
    starter: 0,
    salt: 2.5,
    yeast: 0.3,
    balls: 1,
    gramsPerBall: 504,
  });
  assert.equal(formatAmount(ownRecipe.flour), "300.4");
  assert.equal(formatAmount(ownRecipe.water), "195.2");
  assert.equal(formatAmount(ownRecipe.salt), "7.5");
  assert.equal(formatAmount(ownRecipe.yeast), "0.9");
  assert.equal(formatAmount(ownRecipe.total), "504");
  const emptyOwn = computePlan({
    lang: "en",
    style: "own",
    knownWeight: "",
    referenceSize: "12",
    rows: [{ size: "16", count: "1" }],
  });
  assert.equal(emptyOwn.ok, false);
  assert.equal(emptyOwn.error, "own-empty");
  assert.equal(emptyOwn.rows.length, 0);
});

function resultText(result) {
  return `${result.perBallText}\n${result.copy}\n${result.sentence}`;
}

test("size strings keep an explicit unit and rectangles ask for Sicilian on a round style", () => {
  const inches = ["12", '12"', "12 in", "12-inch", "12 inch", "12inches", "12吋", "12 英吋", "12英寸", "12寸"];
  for (const size of inches) {
    assert.equal(gramsOf({ rows: [{ size, count: "1" }] }).rows[0].grams, 289, size);
  }
  for (const size of inches.slice(1)) {
    assert.equal(gramsOf({ unit: "cm", rows: [{ size, count: "1" }] }).rows[0].grams, 289, size);
  }
  assert.notEqual(gramsOf({ unit: "cm", rows: [{ size: "12", count: "1" }] }).rows[0].grams, 289);
  for (const size of ["30cm", "30 cm", "30公分", "30厘米", "30 centimeters"]) {
    for (const unit of ["in", "cm"]) {
      assert.equal(gramsOf({ unit, rows: [{ size, count: "1" }] }).rows[0].grams, 280, `${size} ${unit}`);
    }
  }
  for (const size of ["9x13", "9 x 13", "9×13", "9*13", "9 by 13", '9"x13"', "9x13 in"]) {
    for (const unit of ["in", "cm"]) {
      assert.equal(
        gramsOf({ style: "sicilian", unit, rows: [{ size, count: "1" }] }).rows[0].grams,
        415,
        `${size} ${unit}`,
      );
    }
  }
  for (const count of ["4", "4 pizzas", "4張", "4张"]) {
    assert.equal(gramsOf({ rows: [{ size: "12", count }] }).totalBalls, 4, count);
  }
  const rectangular = plan({ rows: [{ size: "9x13", count: "1" }] });
  assert.equal(rectangular.ok, false);
  assert.equal(rectangular.error, "rect");
  assert.match(rectangular.errorText, /Sicilian pan/);
});

test("size, count, factor, and weight limits reject bad input without a fake zero", () => {
  assert.equal(gramsOf({ rows: [{ size: "4", count: "1" }] }).rows[0].grams, 32);
  assert.equal(gramsOf({ rows: [{ size: "4", count: "1" }] }).rows[0].ounces, 1.1);
  assert.equal(plan({ rows: [{ size: "3", count: "1" }] }).errorText, "Size must be 4–36 in (10–91 cm)");
  assert.equal(gramsOf({ rows: [{ size: "36", count: "1" }] }).rows[0].grams, 2597);
  assert.equal(gramsOf({ rows: [{ size: "36", count: "1" }] }).rows[0].ounces, 91.6);
  assert.equal(plan({ rows: [{ size: "37", count: "1" }] }).errorText, "Looks like cm? Add cm, for example 30cm");
  const cm37 = gramsOf({ rows: [{ size: "37cm", count: "1" }] });
  assert.equal(cm37.rows[0].grams, 425);
  assert.equal(cm37.rows[0].ounces, 15);
  for (const count of ["0", "-2", "2.5", "abc", ""]) {
    const result = plan({ rows: [{ size: "12", count }] });
    assert.equal(result.ok, false, count);
    assert.equal(result.errorText, "Enter a whole number of pizzas");
    assert.equal(JSON.stringify(result).includes("NaN"), false);
  }
  for (const size of ["0", "-12", "abc", ""]) {
    const result = plan({ rows: [{ size, count: "1" }] });
    assert.equal(result.ok, false, size);
    assert.equal(result.rows.length, 0);
    assert.equal(JSON.stringify(result).includes("NaN"), false);
    assert.equal(JSON.stringify(result).includes("Infinity"), false);
    assert.doesNotMatch(result.errorText, /0 g/);
  }
  for (const tf of ["0.5", "0.029", "0.31"]) {
    const result = plan({ customTf: tf });
    assert.equal(result.ok, false, tf);
    assert.match(result.errorText, /0\.03–0\.30/);
  }
  assert.equal(gramsOf({ customTf: "0.03" }).ok, true);
  assert.equal(gramsOf({ customTf: "0.30" }).ok, true);
  for (const weight of ["10 g", "6000 g", "0.35 oz", "211 oz"]) {
    const result = computePlan({
      style: "own",
      knownWeight: weight,
      referenceSize: "12",
      unit: "in",
      rows: [{ size: "12", count: "1" }],
    });
    assert.equal(result.ok, true, weight);
  }
  for (const weight of ["9 g", "6001 g", "0.34 oz", "212 oz"]) {
    const result = computePlan({
      style: "own",
      knownWeight: weight,
      referenceSize: "12",
      unit: "in",
      rows: [{ size: "12", count: "1" }],
    });
    assert.equal(result.ok, false, weight);
    assert.equal(result.error, "weight");
  }
  assert.equal(plan({ unit: "cm", rows: [{ size: "10", count: "1" }] }).error, "range");
  const barely = gramsOf({ unit: "cm", rows: [{ size: "10.2", count: "1" }] });
  assert.equal(barely.rows[0].grams, 32);
  assert.equal(barely.rows[0].ounces, 1.1);
  assert.equal(gramsOf({ rows: [{ size: "12", count: "500" }] }).totalBalls, 500);
  assert.equal(plan({ rows: [{ size: "12", count: "250" }, { size: "12", count: "251" }] }).error, "count-total");
  const pan = gramsOf({ style: "sicilian", thickness: "thicker", rows: [{ size: "36x36", count: "1" }] });
  assert.equal(pan.rows[0].grams, 5511);
  assert.equal(pan.rows[0].ounces, 194.4);
  const half = gramsOf({ rows: [{ size: "12.5", count: "1" }] });
  assert.equal(half.rows[0].grams, 313);
  assert.equal(half.rows[0].ounces, 11);
});

test("published chart and 12 inch triples come from the same factors", () => {
  const balls = twelveInch();
  assert.deepEqual([balls.neo.grams, balls.ny.grams, balls.thin.grams], [250, 289, 208]);
  assert.deepEqual([balls.neo.ounces, balls.ny.ounces, balls.thin.ounces], [8.8, 10.2, 7.4]);
  const triples = {
    "neo-hot": [224, 250, 257],
    "neo-home": [305, 329, 353],
    "new-york": [240, 289, 337],
    thin: [160, 208, 257],
    thick: [353, 401, 449],
  };
  for (const [style, expected] of Object.entries(triples)) {
    const result = gramsOf({ style, rows: [{ size: "12", count: "1" }] });
    assert.deepEqual([result.previews.thinner, result.previews.standard, result.previews.thicker], expected, style);
  }
  const sicilian = gramsOf({ style: "sicilian", rows: [{ size: "9x13", count: "1" }] });
  assert.deepEqual(
    [sicilian.previews.thinner, sicilian.previews.standard, sicilian.previews.thicker],
    [398, 415, 498],
  );
  const chart = [
    [8, 111, 3.9, 128, 4.5, 93, 3.3],
    [10, 174, 6.1, 200, 7.1, 145, 5.1],
    [12, 250, 8.8, 289, 10.2, 208, 7.4],
    [14, 340, 12, 393, 13.9, 284, 10],
    [16, 445, 15.7, 513, 18.1, 371, 13.1],
    [18, 563, 19.8, 649, 22.9, 469, 16.5],
  ];
  for (const [diameter, neoG, neoOz, nyG, nyOz, thinG, thinOz] of chart) {
    const neo = gramsOf({ style: "neo-hot", rows: [{ size: String(diameter), count: "1" }] }).rows[0];
    const ny = gramsOf({ rows: [{ size: String(diameter), count: "1" }] }).rows[0];
    const thin = gramsOf({ style: "thin", rows: [{ size: String(diameter), count: "1" }] }).rows[0];
    assert.deepEqual([neo.grams, neo.ounces, ny.grams, ny.ounces, thin.grams, thin.ounces], [neoG, neoOz, nyG, nyOz, thinG, thinOz], String(diameter));
  }
  const cm = [20, 25, 30, 35, 40];
  const neoCm = [108, 168, 242, 330, 431];
  const nyCm = [124, 194, 280, 380, 497];
  cm.forEach((size, index) => {
    assert.equal(gramsOf({ style: "neo-hot", unit: "cm", rows: [{ size: String(size), count: "1" }] }).rows[0].grams, neoCm[index], String(size));
    assert.equal(gramsOf({ unit: "cm", rows: [{ size: String(size), count: "1" }] }).rows[0].grams, nyCm[index], String(size));
  });
  const custom = gramsOf({ customTf: "0.0884" });
  assert.equal(custom.rows[0].grams, 283);
  assert.equal(custom.rows[0].ounces, 10);
  assert.equal(custom.tfKind, "custom");
  assert.equal(custom.metricText, "0.388");
  assert.equal(formatFactorMetric(0.09), "0.395");
  assert.match(custom.sentence, /Custom thickness factor/);
});

test("ball query is applied only inside the stated limits", () => {
  const accepted = ["?balls=4&g=289", "?balls=6&g=363.67", "?balls=4&g=250", "?balls=3&g=401", "?balls=1000&g=6000"];
  for (const search of accepted) assert.ok(readBallQuery(search), search);
  assert.equal(readBallQuery("?balls=6&g=363.67").gramsText, "363.67");
  const ignored = ["?balls=0&g=289", "?balls=4&g=abc", "?balls=4&g=9999", "?balls=1001&g=289", "?balls=-1&g=289", "?g=289", "?balls=4", "?balls=&g=289"];
  for (const search of ignored) assert.equal(readBallQuery(search), null, search);
  const source = readFile(new URL("./calc.js", import.meta.url), "utf8");
  return source.then((code) => {
    assert.match(code, /readBallQuery/);
    assert.match(code, /applyBallQuery\(\);\s*update\(\);/);
  });
});

test("compact widget keeps the page defaults until a size is entered", () => {
  const untouched = compactApply({ mode: "balls", balls: 4, gramsPerBall: 400, styleId: "new-york" }, "");
  assert.equal(untouched.wrote, false);
  assert.equal(untouched.gramsPerBall, 400);
  assert.equal(untouched.balls, 4);
  const ny = compactApply({ mode: "flour", balls: 4, gramsPerBall: 400, styleId: "new-york" }, "14");
  assert.equal(ny.mode, "balls");
  assert.equal(ny.balls, 4);
  assert.equal(ny.gramsPerBall, 393);
  assert.equal(compactApply({ mode: "balls", balls: 4, gramsPerBall: 200, styleId: "thin-crust" }, "12").gramsPerBall, 208);
  assert.equal(compactApply({ mode: "balls", balls: 4, gramsPerBall: 450, styleId: "sicilian" }, "9x13").gramsPerBall, 415);
  assert.equal(compactApply({ mode: "balls", balls: 4, gramsPerBall: 250, styleId: "neapolitan", oven: "hot" }, "12").gramsPerBall, 250);
  assert.equal(compactApply({ mode: "balls", balls: 4, gramsPerBall: 250, styleId: "neapolitan", oven: "home" }, "12").gramsPerBall, 329);
});

test("pizza hub title changes while the H1 and the static chart stay", () => {
  assert.equal(pages.length, 86);
  assert.equal(toolCount(), 72);
  assert.equal(renderSitemap().split("<loc>").length - 1, 88);
  const hub = pages.find((page) => page.id === "hub-pizza");
  assert.equal(hub.h1.en, "Pizza Dough Calculators");
  assert.equal(hub.h1["zh-cn"], "披萨面团计算器");
  assert.equal(hub.h1["zh-tw"], "披薩麵團計算");
  assert.equal(hub.title.en, "Pizza Dough Calculators — 12-Inch Weight in Grams and Ounces");
  assert.equal(hub.title["zh-cn"], "披萨面团计算 — 12 英寸重量（克与盎司）");
  assert.equal(hub.title["zh-tw"], "披薩麵團計算 — 12 吋重量（克與盎司）");
  assert.match(hub.description.en, /9–11 oz for thin, 12–16 oz for medium, and 16–20\+ oz for thick/);
  assert.match(hub.description.en, /Style recipe calculators follow the US or metric switch/);
  const html = renderPage(hub, "en");
  assert.match(html, /<title>Pizza Dough Calculators — 12-Inch Weight in Grams and Ounces<\/title>/);
  assert.match(html, /id="twelve-inch-ounces"/);
  assert.match(html, /9–11 oz/);
  assert.match(html, /12–16 oz/);
  assert.match(html, /16–20\+ oz/);
  assert.match(html, /≈ 255–310 g/);
  assert.match(html, /≈ 340–455 g/);
  assert.match(html, /≈ 455–570\+ g/);
  assert.match(html, /Does this calculator use ounces or grams\?/);
  assert.match(html, /8\.8 oz is about 250 g; 14\.1 oz is about 400 g/);
  assert.match(html, /<h1>Pizza Dough Calculators<\/h1>/);
  assert.match(html, /<h2>Dough ball weight by pizza size<\/h2>/);
  assert.match(html, /id="dough-ball-weight"/);
  assert.match(html, /A 12-inch pizza needs about 8\.8 oz \(250 g\) of dough for Neapolitan style, about 10\.2 oz \(289 g\) for New York style, and about 7\.4 oz \(208 g\) for a thin, crispy crust\. Thicker pan styles use more\./);
  assert.match(html, /3\.9 oz \/ 111 g/);
  assert.match(html, /10\.2 oz \/ 289 g/);
  assert.match(html, /22\.9 oz \/ 649 g/);
  assert.match(html, /Pizza diameter \(in\)/);
  assert.match(html, /id="bw-result-body"/);
  assert.match(html, /id="bw-handoff" class="go"/);
  assert.ok(html.indexOf('class="ball-lede"') < html.indexOf('id="ball-weight"'));
  assert.ok(html.indexOf('id="bw-result-body"') < html.indexOf('id="bw-handoff"'));
  assert.ok(html.indexOf('id="bw-result"') < html.indexOf('id="twelve-inch-ounces"'));
  assert.match(html, /Enter a pizza size to get the dough-ball weight in grams and ounces\./);
  assert.match(html, /This calculation uses one style at a time\./);
  assert.doesNotMatch(html, /id="ball-weight"[^>]*autocomplete/);
  assert.match(html, /href="\/en\/new-york-pizza-dough\/\?balls=4&amp;g=289"/);
  assert.match(html, /https:\/\/pizzatoday\.com\/news\/dough-ball-weights\/130504\//);
  assert.doesNotMatch(html, />Calculate</);
  assert.match(html, /hreflang="x-default"/);
  const zh = renderPage(hub, "zh-cn");
  const tw = renderPage(hub, "zh-tw");
  assert.match(zh, /<h2>按披萨尺寸算面团球重量<\/h2>/);
  assert.match(tw, /<h2>依披薩尺寸算麵團球重量<\/h2>/);
  assert.match(tw, /新增一列/);
  assert.match(tw, /討論串 39674/);
  assert.doesNotMatch(tw, /請選中文字再複製/);
  assert.match(zh, /带入纽约风配方/);
  assert.match(tw, /帶入紐約風配方/);
  assert.match(html, /Where the numbers come from/);
  assert.match(zh, /数字从哪来/);
  assert.match(tw, /數字從哪來/);
});

test("style pages get a collapsed widget or a guide link, and the generic page stays as it was", () => {
  const widgets = [
    ["pizza-neapolitan", "250", "Not sure about the ball weight? Set it from pizza size"],
    ["pizza-new-york", "400", "Not sure about the ball weight? Set it from pizza size"],
    ["pizza-thin-crust", "200", "Not sure about the ball weight? Set it from pizza size"],
    ["pizza-sicilian", "450", "Not sure about the ball weight? Set it from pizza size"],
  ];
  for (const [id, grams] of widgets) {
    for (const lang of ["en", "zh-cn", "zh-tw"]) {
      const html = renderPage(pages.find((page) => page.id === id), lang);
      const details = html.slice(html.indexOf("<details"), html.indexOf("</details>") + 10);
      assert.equal(/\sopen(?:=|\s|>)/.test(details), false, `${id} ${lang}`);
      const shown = lang === "en" ? { 250: "8.82", 400: "14.11", 200: "7.05", 450: "15.87" }[grams] : grams;
      assert.match(html, new RegExp(`name="gramsPerBall"[^>]*value="${shown}"`), `${id} ${lang}`);
      assert.match(html, /name="balls"[^>]*value="4"/, `${id} ${lang}`);
      assert.ok(html.indexOf('name="gramsPerBall"') < html.indexOf("data-ball-widget"), `${id} ${lang}`);
      assert.match(html, /#dough-ball-weight/, `${id} ${lang}`);
    }
  }
  const neo = renderPage(pages.find((page) => page.id === "pizza-neapolitan"), "en");
  assert.match(neo, /Ball weight/);
  assert.doesNotMatch(neo, /Grams per ball/);
  assert.doesNotMatch(neo, /Raise the grams/);
  assert.doesNotMatch(neo, /opens at 4 balls of 250 g/);
  assert.match(neo, /value="hot" checked/);
  assert.match(neo, /Neapolitan, home oven/);
  for (const id of ["pizza-roman-pan", "pizza-sourdough", "pizza-same-day", "pizza-cold-ferment"]) {
    const html = renderPage(pages.find((page) => page.id === id), "en");
    assert.match(html, /Not sure about the ball weight\?/);
    assert.match(html, /Dough ball weight by pizza size/);
    assert.match(html, /href="\/en\/pizza-dough\/#dough-ball-weight"/);
    assert.doesNotMatch(html, /data-ball-widget/);
  }
  const generic = pages.find((page) => page.id === "bread-pizza-dough");
  assert.equal(generic.category, "pizza");
  assert.equal(generic.slug.en, "pizza-dough-bakers-percentage");
  assert.equal(generic.slug["zh-cn"], "pisa-miantuan");
  assert.equal(generic.title.en, "Pizza Dough Baker's Percentage");
  assert.equal(generic.title["zh-cn"], "披萨面团烘焙百分比");
  assert.equal(generic.title["zh-tw"], "披薩麵團烘焙百分比");
  assert.equal(generic.preset.mode, "flour");
  assert.equal(generic.preset.flour, 500);
  assert.equal(generic.preset.hydration, 65);
  assert.equal(generic.preset.salt, 2.5);
  assert.equal(generic.preset.yeast, 0.3);
  assert.equal(generic.preset.balls, 4);
  assert.equal(generic.preset.gramsPerBall, 250);
  for (const lang of ["en", "zh-cn", "zh-tw"]) {
    const html = renderPage(generic, lang);
    assert.doesNotMatch(html, /data-ball-widget/);
    assert.match(html, new RegExp(`name="flour"[^>]*value="${lang === "en" ? "17.64" : "500"}"`));
    assert.match(html, /value="flour" checked/);
    assert.match(html, new RegExp(`name="gramsPerBall"[^>]*value="${lang === "en" ? "8.82" : "250"}"`));
  }
  const notes = [
    ["pizza-new-york", /14\.1 oz/, /14\.1 oz/, /12–16 oz/, "400"],
    ["pizza-neapolitan", /8\.8 oz/, /8\.8 oz/, /9–11 oz/, "250"],
    ["pizza-same-day", /8\.8 oz/, /8\.8 oz/, /9–11 oz/, "250"],
    ["pizza-sicilian", /15\.9 oz/, /15\.9 oz/, /rectangular pan/, "450"],
  ];
  for (const [id, grams, ounces, extra, preset] of notes) {
    const style = pages.find((item) => item.id === id);
    assert.equal(style.h1.en, style.title.en, id);
    assert.equal(String(style.preset.gramsPerBall), preset, id);
    const html = renderPage(style, "en");
    assert.match(html, grams, id);
    assert.match(html, ounces, id);
    assert.match(html, extra, id);
    assert.match(html, /href="\/en\/pizza-dough\/#twelve-inch-ounces"/, id);
    assert.doesNotMatch(html, /accept ounces|type ounces|enter ounces/i, id);
    assert.equal(style.title.en.includes("ounce"), false, id);
  }
  const sicilian = renderPage(pages.find((item) => item.id === "pizza-sicilian"), "en");
  assert.match(sicilian, /not a 12-inch round/);
});

test("clicking cm converts 12 inches and metric formatting leads with grams", () => {
  assert.equal(convertLengthText("12", "in", "cm"), "30.48");
  assert.equal(convertLengthText("30.48", "cm", "in"), "12");
  const inches = computePlan({
    lang: "en",
    style: "new-york",
    thickness: "standard",
    unit: "in",
    lead: "oz",
    rows: [{ size: "12", width: "", count: "1" }],
  });
  const centimetres = computePlan({
    lang: "en",
    style: "new-york",
    thickness: "standard",
    unit: "cm",
    lead: "g",
    rows: [{ size: convertLengthText("12", "in", "cm"), width: "", count: "1" }],
  });
  assert.equal(inches.perBallText, "10.2 oz (289 g)");
  assert.equal(centimetres.perBallText, "289 g (10.2 oz)");
  assert.equal(centimetres.rows[0].grams, inches.rows[0].grams);
  const script = readFileSync(new URL("./ball-weight.js", import.meta.url), "utf8");
  assert.match(script, /convertLengthText\(input\.value, lengthUnit, nextLen\)/);
  assert.match(script, /detail\?\.converted/);
  const prefs = readFileSync(new URL("./prefs.js", import.meta.url), "utf8");
  assert.match(prefs, /doughcalc-ball-render/);
});

test("result actions stay outside the replaced result body", () => {
  const script = readFileSync(new URL("./ball-weight.js", import.meta.url), "utf8");
  assert.match(script, /body\.innerHTML = hide \? "" : resultInner\(plan\)/);
  assert.doesNotMatch(script, /result\.innerHTML/);
  assert.match(script, /input\[type="radio"\]/);
});

test("full-width sizes, decimal commas, and the centimetre hint", () => {
  assert.equal(parseSize("１２").a, 12);
  assert.equal(parseSize("１２．５").a, 12.5);
  const wideRect = parseSize("９ｘ１３");
  assert.equal(wideRect.shape, "rect");
  assert.equal(wideRect.a, 9);
  assert.equal(wideRect.b, 13);
  assert.equal(parseSize("９x１３").b, 13);
  assert.equal(parseCount("１").count, 1);
  assert.equal(parseTf("０.１").value, 0.1);
  assert.equal(parseSize("12,5").error, "decimal");
  const thirty = gramsOf({ rows: [{ size: "30", count: "1" }] });
  assert.equal(thirty.hint.includes("Looks like cm"), true);
  assert.notEqual(thirty.rows[0].grams, 280);
  const twentyFive = gramsOf({ rows: [{ size: "25", count: "1" }] });
  assert.match(twentyFive.hint, /Looks like cm/);
  const metric = gramsOf({ rows: [{ size: "30cm", count: "1" }] });
  assert.equal(metric.rows[0].grams, 280);
  assert.equal(metric.hint, "");
  assert.equal(plan({ rows: [{ size: "37", count: "1" }] }).error, "looks-cm");
  const pan = plan({ style: "sicilian", rows: [{ size: "9x", count: "1" }] });
  assert.equal(pan.error, "need-rect");
  assert.match(pan.errorText, /9x13/);
  const hot = gramsOf({ style: "neo-hot" });
  assert.match(hot.sentence, /toward the high end of the usual range 0\.070–0\.080/);
  assert.doesNotMatch(hot.sentence, /middle/);
  const square = gramsOf({ style: "sicilian", rows: [{ size: "9x13", count: "1" }] });
  assert.match(square.sentence, /toward the low end of the usual range 0\.120–0\.150/);
  const wide = compactApply({ mode: "balls", balls: 4, gramsPerBall: 400, styleId: "new-york" }, "３０");
  assert.equal(wide.wrote, true);
  assert.match(wide.hint, /Looks like cm/);
  const card = resultInner(gramsOf({}));
  assert.match(card, /10\.2 oz \(289 g\)/);
  assert.doesNotMatch(card, /g（/);
  assert.doesNotMatch(card, /id="bw-handoff"/);
});

test("pizza copy text and share links keep every input and the result", () => {
  const input = {
    lang: "en",
    style: "new-york",
    thickness: "standard",
    unit: "in",
    customTf: "",
    knownWeight: "",
    knownUnit: "g",
    referenceSize: "",
    lead: "oz",
    rows: [
      { size: "12", width: "", count: "4" },
      { size: "14", width: "10", count: "2" },
    ],
  };
  const summary = ballSummary(input);
  assert.match(summary, /New York/);
  assert.match(summary, /Standard/);
  assert.match(summary, /12 in/);
  assert.match(summary, /14 × 10 in/);
  assert.match(summary, /Number of pizzas: 4/);
  assert.match(summary, /Number of pizzas: 2/);
  assert.match(summary, /289 g/);
  assert.match(summary, /Total dough/);
  const params = ballQuery(input, "us");
  assert.equal(params.get("bw"), "1");
  assert.equal(params.get("unit"), "us");
  assert.equal(params.get("len"), "in");
  assert.equal(params.get("style"), "new-york");
  assert.equal(params.get("thick"), "standard");
  assert.equal(params.get("s0"), "12");
  assert.equal(params.get("c0"), "4");
  assert.equal(params.get("s1"), "14");
  assert.equal(params.get("w1"), "10");
  assert.equal(params.get("c1"), "2");
  assert.equal(params.get("rows"), "2");
  const restored = ballStateFromQuery(`?${params.toString()}`);
  assert.equal(restored.style, "new-york");
  assert.equal(restored.len, "in");
  assert.equal(restored.rows[1].width, "10");
  assert.equal(computePlan({ ...input, unit: restored.len, rows: restored.rows }).totalGrams, computePlan(input).totalGrams);
  const own = {
    lang: "en",
    style: "own",
    thickness: "standard",
    unit: "in",
    knownWeight: "280",
    knownUnit: "g",
    referenceSize: "12",
    lead: "oz",
    rows: [{ size: "12", width: "", count: "1" }],
  };
  const ownText = ballSummary(own);
  assert.match(ownText, /Known ball weight: 280 g/);
  assert.match(ownText, /Size that weight was for: 12 in/);
  assert.match(ownText, /Dough ball weight/);
  const ownParams = ballQuery(own, "metric");
  assert.equal(ownParams.get("known"), "280");
  assert.equal(ownParams.get("wunit"), "g");
  assert.equal(ownParams.get("ref"), "12");
  assert.equal(ownParams.get("unit"), "metric");
  assert.equal(ownParams.get("style"), "own");
  const ownBack = ballStateFromQuery(ownParams.toString());
  assert.equal(ownBack.knownWeight, "280");
  assert.equal(ownBack.unit, "metric");
  assert.equal(ballStateFromQuery("?unit=metric"), null);
});
