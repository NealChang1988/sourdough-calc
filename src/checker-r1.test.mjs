import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { alignAmountToDirection, readPlainAmount } from "./cups.mjs";
import { presentFeed } from "./feed-copy.mjs";
import { feedRecipe, feedTarget } from "./feed.mjs";
import { flourCompute } from "./flour.mjs";
import { presentFlour } from "./flour-copy.mjs";
import { convertOven } from "./oven.mjs";
import { presentOven, sourceParagraphs } from "./oven-copy.mjs";
import { renderPage } from "./render.mjs";
import { pages } from "./catalog.mjs";
import { noteText, sampleFor, vanillaRows } from "./scale-copy.mjs";
import { scaleLine, scaleRecipe, vanillaFor } from "./scale.mjs";
import { sugarCompute } from "./sugar.mjs";
import { gapParagraphs, presentSugar } from "./sugar-copy.mjs";
import { interpret } from "./cups.mjs";

test("clicked grams direction treats a bare number as grams", () => {
  assert.equal(alignAmountToDirection("1 cup", "grams"), "1");
  assert.equal(alignAmountToDirection("1 杯", "grams"), "1");
  const flour = flourCompute("300", { ingredient: "ap", system: "us", direction: "grams" });
  assert.equal(presentFlour(flour.result, "en").hero, "2.50 cups");
  assert.notEqual(presentFlour(flour.result, "en").hero, "36000 g");
  const sugar = sugarCompute("100", { ingredient: "sugar", system: "us", direction: "grams" });
  assert.equal(presentSugar(sugar.result, "en").hero, "1/2 (0.50) cup");
  assert.equal(flourCompute("1 cup", { ingredient: "ap", direction: "cups" }).result.gramsExact, 120);
  assert.equal(sugarCompute("1 cup", { ingredient: "sugar", direction: "cups" }).result.gramsExact, 200);
});

test("the scaler accepts ingredient-first lines and Chinese egg counts", () => {
  const rows = [
    ["高筋麵粉 300 克", 1.5, "高筋麵粉 450 克"],
    ["水 200g", 1.5, "水 300g"],
    ["鹽 1 小匙", 1.5, "鹽 1 1/2 小匙"],
    ["雞蛋 2 顆", 1.5, "雞蛋 3 顆"],
    ["高筋麵粉300g", 1.5, "高筋麵粉450g"],
    ["300 克 高筋麵粉", 1.5, "450 克 高筋麵粉"],
    ["高筋面粉 300 克", 1.5, "高筋面粉 450 克"],
    ["盐 1 小匙", 1.5, "盐 1 1/2 小匙"],
    ["鸡蛋 2 颗", 1.5, "鸡蛋 3 颗"],
    ["all-purpose flour 300 g", 1.5, "all-purpose flour 450 g"],
  ];
  for (const [raw, factor, text] of rows) {
    const line = scaleLine(raw, factor);
    assert.equal(line.status, "scaled", raw);
    assert.equal(line.text, text, raw);
    assert.notEqual(line.reason, "quantity");
  }
  const tw = scaleLine("雞蛋 2 顆", 0.75);
  const cn = scaleLine("鸡蛋 2 颗", 0.75);
  assert.equal(tw.text, "雞蛋 1.5 顆");
  assert.equal(cn.text, "鸡蛋 1.5 颗");
  assert.match(noteText(tw, "zh-tw"), /75/);
  assert.match(noteText(cn, "zh-cn"), /75/);
  assert.equal(scaleLine("肉豆蔻少許", 1.5).reason, "pinch");
  assert.equal(scaleLine("Pinch of nutmeg", 2).reason, "pinch");
  assert.equal(scaleLine("350°F oven", 2).reason, "temperature");
});

test("feeding ready time follows the ratio and Chinese amounts parse", () => {
  assert.equal(presentFeed(feedTarget(180, 1, "08:00"), "en").time, "About 6–8 hours after feeding: 14:00–16:00.");
  assert.equal(presentFeed(feedTarget(180, 1, "08:00"), "en").experiment, "");
  assert.equal(presentFeed(feedTarget(180, 2, "08:00"), "en").time, "About 8 hours after feeding (16:00).");
  assert.equal(presentFeed(feedTarget(180, 4, "08:00"), "en").time, "About 12 hours after feeding (20:00).");
  assert.match(presentFeed(feedTarget(180, 3), "en").time, /no hour figure/);
  assert.match(presentFeed(feedRecipe(227, 50, 23), "en").time, /no hour figure/);
  assert.match(presentFeed(feedTarget(180, 5), "en").time, /no hour figure/);
  assert.equal(presentFeed(feedTarget(180, 1), "en").time, "About 6–8 hours after feeding.");
  assert.equal(presentFeed(feedTarget(180, 2), "en").time, "About 8 hours after feeding.");
  assert.equal(readPlainAmount("３００"), 300);
  assert.equal(readPlainAmount("300 克"), 300);
  assert.equal(readPlainAmount("300g"), 300);
  assert.equal(readPlainAmount("100,5"), 100.5);
  assert.equal(readPlainAmount("1,000"), 1000);
  assert.equal(feedTarget("３００", 1).starter, 100);
  const zh = renderPage(pages.find((item) => item.id === "feed"), "zh-tw");
  assert.equal(zh.includes("酵種"), false);
  assert.match(zh, /酸種/);
  assert.doesNotMatch(zh, /1:1:1 ≈ 4 小時,/);
  assert.match(zh, /1:2:2 大約 8 小時，1:4:4 大約 12 小時/);
});

test("oven buttons sit under the amount and 180 度 is Celsius", () => {
  const html = renderPage(pages.find((item) => item.id === "oven"), "en");
  const amount = html.indexOf('name="amount"');
  const units = html.indexOf(">°F<");
  const fan = html.indexOf(">Conventional oven<");
  const result = html.indexOf('id="out-main"');
  assert.ok(amount < units && units < fan && fan < result);
  const view = presentOven(convertOven("180 度"), "en");
  assert.equal(view.hero, "356°F");
  assert.equal(view.other, "180°C");
  assert.match(view.gas, /Gas mark 4/);
  assert.equal(view.fan, "160°C / 320°F");
  assert.equal(view.dial, "180°C");
  assert.equal(presentOven(convertOven("180度"), "zh-tw").hero, "356°F");
  const comma = convertOven("176,7", { unit: "c" });
  const dot = convertOven("176.7", { unit: "c" });
  assert.equal(comma.exactC, 176.7);
  assert.equal(presentOven(comma, "en").other, presentOven(dot, "en").other);
  assert.equal(presentOven(convertOven("350F"), "en").hero, "176.7°C");
  for (const lang of ["en", "zh-cn", "zh-tw"]) {
    const text = sourceParagraphs(lang).join(" ");
    assert.equal(text.includes("search excerpts"), false);
    assert.equal(text.includes("检索摘要"), false);
    assert.equal(text.includes("檢索摘要"), false);
    assert.match(text, /230°F/);
  }
});

test("Chinese scaler pages use Chinese samples and the factor stays 1.839", () => {
  const tw = scaleRecipe(sampleFor("zh-tw"), 1.5).lines;
  assert.deepEqual(tw.map((line) => line.text), [
    "中筋麵粉 3 3/8 杯（405 克）",
    "軟化奶油 3/4 杯（170 克）",
    "雞蛋 3 顆",
    "烤箱 350°F",
  ]);
  const cn = scaleRecipe(sampleFor("zh-cn"), 1.5).lines;
  assert.deepEqual(cn.map((line) => line.text), [
    "中筋面粉 3 3/8 杯（405 克）",
    "软化黄油 3/4 杯（170 克）",
    "鸡蛋 3 颗",
    "烤箱 350°F",
  ]);
  const cake = vanillaRows("zh-tw");
  assert.equal(cake.filter((line) => line.status === "scaled").length, 8);
  assert.equal(cake.filter((line) => line.status === "unchanged").length, 3);
  assert.equal(cake[0].text, "中筋麵粉 4 1/8 杯（497 克）");
  assert.equal(cake[7].text, "香草精 1 3/4 湯匙");
  const cakeCn = scaleRecipe(vanillaFor("zh-cn"), 1.8391237868396795).lines;
  assert.equal(cakeCn[1].text, "细砂糖 2 3/4 杯（552 克）");
  const page = pages.find((item) => item.id === "scale");
  const html = renderPage(page, "zh-tw");
  assert.match(html, /中筋麵粉 3(?:&nbsp;| )3\/8 杯/);
  assert.equal(html.includes("all-purpose flour"), false);
  assert.equal(html.includes("3 large eggs"), false);
  assert.equal(html.includes("350°F oven"), false);
  assert.match(html, /×1\.500/);
  assert.match(renderPage(page, "en"), /3(?:&nbsp;| )3\/8 cups/);
});

test("pressed buttons fill, butter has a pound chip, and sugar gaps drop 糖霜", () => {
  const css = readFileSync(new URL("./site.css", import.meta.url), "utf8");
  assert.match(css, /button\.secondary\[aria-pressed="true"\]/);
  const butter = renderPage(pages.find((item) => item.id === "butter"), "en");
  assert.match(butter, /data-amount="1 lb"/);
  assert.match(renderPage(pages.find((item) => item.id === "butter"), "zh-tw"), /1 磅/);
  const pound = interpret("1 lb", { ingredient: "butter", spoonStyle: "us", hero: "grams" });
  assert.equal(Math.round(pound.result.gramsExact), 454);
  assert.equal(gapParagraphs("zh-tw")[0].includes("糖霜"), false);
  assert.match(gapParagraphs("zh-tw")[0], /冰糖、黑糖塊/);
  assert.equal(gapParagraphs("zh-cn")[0].includes("糖霜"), false);
  assert.match(gapParagraphs("zh-cn")[0], /冰糖、黑糖块/);
  assert.equal(renderPage(pages.find((item) => item.id === "sugar"), "zh-tw").includes("糖霜"), false);
});
