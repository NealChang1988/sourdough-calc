import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pages } from "./catalog.mjs";
import { feedOnHand, feedRecipe, feedTarget } from "./feed.mjs";
import { feedCopy, formatWindow, presentFeed, quickLines } from "./feed-copy.mjs";
import { renderPage, renderSitemap } from "./render.mjs";

const page = pages.find((item) => item.id === "feed");

function grams(result) {
  assert.equal(result.ok, true, result.reason);
  return [result.starter, result.flour, result.water, result.actual, result.ratio];
}

test("mode A, B, and C match the expected whole-gram feeds", () => {
  assert.deepEqual(grams(feedTarget(180, 1)), [60, 60, 60, 180, "1:1:1"]);
  assert.deepEqual(grams(feedTarget(180, 2)), [36, 72, 72, 180, "1:2:2"]);
  assert.deepEqual(grams(feedTarget(180, 4)), [20, 80, 80, 180, "1:4:4"]);
  assert.deepEqual(grams(feedTarget(300, 5)), [27, 136, 136, 299, "1:5:5"]);
  assert.equal(feedTarget(300, 5).diff, -1);
  assert.deepEqual(grams(feedTarget(180, 5)), [16, 82, 82, 180, "1:5:5"]);
  assert.deepEqual(grams(feedTarget(180, 10)), [9, 86, 86, 181, "1:10:10"]);
  assert.equal(feedTarget(180, 10).diff, 1);
  assert.deepEqual(grams(feedTarget(500, 3)), [71, 214, 214, 499, "1:3:3"]);
  assert.deepEqual(grams(feedTarget(277, 1)), [92, 92, 92, 276, "1:1:1"]);
  assert.deepEqual(grams(feedTarget(10, 1)), [3, 3, 3, 9, "1:1:1"]);
  assert.deepEqual(grams(feedTarget(5000, 1)), [1667, 1667, 1667, 5001, "1:1:1"]);
  assert.deepEqual(grams(feedTarget(180, 20)), [4, 88, 88, 180, "1:20:20"]);
  assert.deepEqual(grams(feedOnHand(20, 5)), [20, 100, 100, 220, "1:5:5"]);
  assert.deepEqual(grams(feedOnHand(50, 1)), [50, 50, 50, 150, "1:1:1"]);
  assert.deepEqual(grams(feedOnHand(100, 2)), [100, 200, 200, 500, "1:2:2"]);
  assert.deepEqual(grams(feedOnHand(100, 1)), [100, 100, 100, 300, "1:1:1"]);
  assert.deepEqual(grams(feedRecipe(227, 50, 23)), [50, 125, 125, 300, "1:2.5:2.5"]);
  assert.deepEqual(grams(feedRecipe(200, 100, 0)), [100, 100, 100, 300, "1:1:1"]);
  assert.deepEqual(grams(feedRecipe(100, 50, 1)), [50, 51, 51, 152, "1:1.01:1.01"]);
  assert.equal(presentFeed(feedTarget(300, 5), "en").diff, "Rounded total 299 g (1 g under the 300 g target).");
  assert.equal(presentFeed(feedTarget(180, 10), "en").diff, "Rounded total 181 g (1 g over the 180 g target).");
  assert.equal(presentFeed(feedRecipe(227, 50, 23), "zh-cn").figures, "50 克 + 125 克 + 125 克");
  assert.equal(presentFeed(feedTarget(180, 1), "zh-tw").figures, "60 克 + 60 克 + 60 克");
});

test("ripe windows follow King Arthur hours and stop at 1:5:5", () => {
  const window = (clock, n) => formatWindow(feedTarget(180, n, clock).window, "en");
  const experiment = (clock, n) => {
    const row = feedTarget(180, n, clock);
    if (!row.experiment) return null;
    const prefix = row.experiment.dayOffset > 0 ? "next day " : "";
    return `${row.experiment.hours} ${prefix}${row.experiment.clock}`;
  };
  assert.equal(window("08:00", 1), "14:00–16:00");
  assert.equal(experiment("08:00", 1), null);
  assert.equal(presentFeed(feedTarget(180, 1, "08:00"), "en").time, "About 6–8 hours after feeding: 14:00–16:00.");
  assert.equal(presentFeed(feedTarget(180, 1, "08:00"), "en").experiment, "");
  assert.equal(presentFeed(feedTarget(180, 2, "08:00"), "en").time, "About 8 hours after feeding (16:00).");
  assert.equal(presentFeed(feedTarget(180, 4, "08:00"), "en").time, "About 12 hours after feeding (20:00).");
  assert.equal(feedTarget(180, 3, "08:00").window, null);
  assert.match(presentFeed(feedTarget(180, 3, "08:00"), "en").time, /no hour figure/);
  assert.match(presentFeed(feedRecipe(227, 50, 23, "08:00"), "en").time, /no hour figure/);
  for (const n of [5, 10, 20]) {
    const row = feedTarget(180, n, "08:00");
    assert.equal(row.window, null, n);
    assert.equal(row.experiment, null, n);
    const text = `${presentFeed(row, "en").time} ${presentFeed(row, "en").experiment}`;
    assert.doesNotMatch(text, /\b(4|6|8|12)\b/);
    assert.match(text, /no hour figure/);
  }
});

test("bad feeding input names the next step and shows no grams", () => {
  const reasons = [
    [feedTarget(9, 1), "total"],
    [feedTarget(5001, 1), "total"],
    [feedTarget(0, 1), "format"],
    [feedTarget(-1, 1), "format"],
    [feedTarget("abc", 1), "format"],
    [feedTarget("", 1), "format"],
    [feedTarget(180, 0), "ratio"],
    [feedTarget(180, 21), "ratio"],
    [feedTarget(180, 2.5), "ratio"],
    [feedOnHand(0, 1), "starter"],
    [feedTarget(10, 20), "starter"],
    [feedOnHand(200, 20), "tooBig"],
    [feedRecipe(100, 50, -1), "format"],
    [{ ok: false, reason: "less" }, "less"],
  ];
  for (const [result, reason] of reasons) {
    assert.equal(result.reason, reason);
    const view = presentFeed(result, "en");
    assert.equal(view.ok, false);
    assert.match(view.message, /Enter|Starter|That feed/);
    assert.equal(view.starter, undefined);
  }
  assert.equal(feedCopy.en.errors.total, "Enter a total from 10 to 5,000 g, for example 180.");
  assert.equal(feedCopy.en.errors.starter, "Enter at least 1 g of starter, or a larger total or a lower ratio.");
  assert.equal(feedCopy.en.errors.less, "Starter must be less than the target total.");
  assert.equal(feedCopy.en.errors.tooBig, "That feed would be over 5,000 g. Use less starter or a lower ratio.");
  assert.equal(feedCopy.en.errors.ratio, "Enter a whole number from 1 to 20 for the ratio.");
  assert.equal(feedCopy.en.errors.format, "Enter a number greater than 0, for example 180.");
  assert.match(feedCopy["zh-cn"].errors.total, /10 到 5,000 克/);
  assert.match(feedCopy["zh-tw"].errors.tooBig, /5,000 克/);
});

test("the feeding page is published in three languages without health claims", () => {
  assert.equal(page.h1.en, "Sourdough Starter Feeding Calculator");
  assert.equal(page.title.en, "Sourdough Starter Feeding Calculator and Schedule (1:1:1, 1:5:5)");
  assert.equal(
    page.description.en,
    "How much flour and water to feed your sourdough starter at 1:1:1, 1:2:2 or 1:5:5, or to build an exact amount, with a ripe-time window.",
  );
  assert.equal(page.h1["zh-cn"], "酸种喂养计算器");
  assert.equal(page.title["zh-cn"], "酸种喂养计算器：比例 1:1:1、1:5:5 与时间");
  assert.equal(page.description["zh-cn"], "酸种按 1:1:1、1:2:2、1:5:5 喂养要加多少面粉和水，或喂到刚好需要的量，并给出成熟时间范围。");
  assert.equal(page.h1["zh-tw"], "酸種餵養計算器");
  assert.equal(page.title["zh-tw"], "酸種餵養計算器：比例 1:1:1、1:5:5 與時間");
  assert.equal(page.description["zh-tw"], "酸種按 1:1:1、1:2:2、1:5:5 餵養要加多少麵粉和水，或餵到剛好需要的量，並給出成熟時間範圍。");
  const html = {
    en: renderPage(page, "en"),
    "zh-cn": renderPage(page, "zh-cn"),
    "zh-tw": renderPage(page, "zh-tw"),
  };
  assert.match(html.en, /<html lang="en">/);
  assert.match(html["zh-cn"], /<html lang="zh-CN">/);
  assert.match(html["zh-tw"], /<html lang="zh-TW">/);
  assert.match(html.en, /rel="canonical" href="https:\/\/doughcalc\.app\/en\/sourdough-starter-feeding-calculator\/"/);
  assert.doesNotMatch(html.en, /hreflang="zh-CN"/);
  assert.doesNotMatch(html.en, /hreflang="zh-TW"/);
  assert.match(html.en, /hreflang="x-default" href="https:\/\/doughcalc\.app\/en\/sourdough-starter-feeding-calculator\/"/);
  assert.match(html.en, /og:title/);
  assert.match(html.en, /og:image/);
  assert.match(html.en, /favicon/);
  assert.doesNotMatch(html.en, /onsubmit=/);
  assert.match(html.en, /src="\/assets\/feed\.js"/);
  const feedJs = readFileSync(new URL("./feed.js", import.meta.url), "utf8");
  assert.match(feedJs, /form\.addEventListener\("submit"/);
  assert.match(feedJs, /event\.preventDefault\(\)/);
  assert.match(html.en, /This assumes a 100% hydration starter \(equal flour and water by weight\)/);
  assert.match(html.en, /60 g \+ 60 g \+ 60 g/);
  assert.match(html.en, /1:5:5 = 1 part starter, 5 parts flour, 5 parts water by weight/);
  assert.match(html.en, /120 g/);
  assert.match(html.en, /226 g/);
  assert.match(html.en, /kingarthurbaking\.com\/blog\/2025\/03\/13\/sourdough-feeding-ratios/);
  assert.match(html.en, /kingarthurbaking\.com\/recipes\/feeding-and-maintaining-your-sourdough-starter-recipe/);
  assert.match(html.en, /kingarthurbaking\.com\/blog\/2025\/08\/27\/sourdough-starter-feeding-schedule/);
  assert.match(html.en, /kingarthurbaking\.com\/blog\/2026\/05\/20\/sourdough-starter-feeding-schedule/);
  assert.match(html.en, /a few hours/);
  assert.match(html.en, /What this does not cover/);
  assert.match(html.en, /What you type stays in this browser and is never sent\./);
  assert.equal(quickLines("en")[1], "180 g at 1:1:1: 60 g starter + 60 g flour + 60 g water");
  assert.equal(quickLines("en")[2], "180 g at 1:2:2: 36 + 72 + 72");
  assert.equal(quickLines("en")[3], "180 g at 1:4:4: 20 + 80 + 80");
  assert.match(quickLines("zh-cn")[0], /100% 水合/);
  assert.match(quickLines("zh-tw")[1], /180 克、1:1:1：酸種 60 克/);
  const banned = [
    /healthy/i,
    /alive/i,
    /live starter/i,
    /gone bad/i,
    /spoiled/i,
    /safe to eat/i,
    /official/i,
    /guaranteed/i,
    /certified/i,
    /健康/,
    /活的/,
    /壞了/,
    /坏了/,
    /可以吃/,
  ];
  for (const lang of ["en", "zh-cn", "zh-tw"]) {
    const body = html[lang].slice(html[lang].indexOf("<body"));
    for (const pattern of banned) assert.equal(pattern.test(body), false, `${lang} ${pattern}`);
    assert.equal(/\bexact\b/i.test(body), false, lang);
  }
  const steps = html.en.slice(html.en.indexOf('class="howto"'), html.en.indexOf('class="example"'));
  for (const label of ["Target total", "Starter on hand", "Recipe + keep", "180 g", "1:1:1", "Ratio", "1:2:2", "1:4:4", "1:5:5", "Custom", "Recipe needs", "Keep", "Extra loss", "Result", "Fed at", "Copy result", "Print"]) {
    assert.ok(steps.includes(label), label);
    assert.ok(html.en.includes(label), label);
  }
  assert.match(html["zh-cn"], /先选目标总量、现有酸种或食谱加留种，再输入克数。本页一开始是 180 克、1:1:1。/);
  assert.match(html["zh-tw"], /先選目標總量、現有酸種或食譜加留種，再輸入克數。本頁一開始是 180 克、1:1:1。/);
  const footer = html.en.slice(html.en.indexOf("<footer"), html.en.indexOf("</footer>") + 9);
  assert.doesNotMatch(footer, /sourdough-starter-feeding-calculator/);
  assert.match(footer, /mailto:alan\.chang198807@gmail\.com/);
  assert.match(html.en, /href="\/en\/starter-percentage\/"/);
  assert.match(html.en, /href="\/en\/sourdough-hydration\/"/);
  assert.match(html.en, /href="\/en\/recipe-scaler\/"/);
  const home = renderPage(pages.find((item) => item.id === "home"), "en");
  assert.match(home, /href="\/en\/sourdough-starter-feeding-calculator\/"/);
  assert.match(home, />Sourdough Starter Feeding Calculator</);
  const starter = renderPage(pages.find((item) => item.id === "hub-starter"), "en");
  const hydration = renderPage(pages.find((item) => item.id === "hub-hydration"), "en");
  assert.match(starter, /href="\/en\/sourdough-starter-feeding-calculator\/"/);
  assert.match(hydration, /href="\/en\/sourdough-starter-feeding-calculator\/"/);
  assert.match(renderPage(pages.find((item) => item.id === "hub-starter"), "zh-cn"), /href="\/zh-cn\/suanzhong-weiyang-jisuanqi\/"/);
  assert.match(renderPage(pages.find((item) => item.id === "hub-hydration"), "zh-tw"), /href="\/zh-tw\/suan-zhong-weiyang-jisuan\/"/);
  const sitemap = renderSitemap();
  assert.equal(sitemap.split("<loc>").length - 1, 88);
  assert.match(sitemap, /<loc>https:\/\/doughcalc\.app\/en\/sourdough-starter-feeding-calculator\/<\/loc>/);
  assert.doesNotMatch(sitemap, /<loc>https:\/\/doughcalc\.app\/zh-cn\/suanzhong-weiyang-jisuanqi\/<\/loc>/);
  assert.doesNotMatch(sitemap, /<loc>https:\/\/doughcalc\.app\/zh-tw\/suan-zhong-weiyang-jisuan\/<\/loc>/);
  assert.match(sitemap, /hreflang="x-default" href="https:\/\/doughcalc\.app\/en\/sourdough-starter-feeding-calculator\/"/);
});
