import assert from "node:assert/strict";
import test from "node:test";
import { pages } from "./catalog.mjs";
import { renderPage } from "./render.mjs";
import { panTable, quickLines } from "./scale-copy.mjs";
import { scaleLine, vanillaFor } from "./scale.mjs";

function kept(raw, reason) {
  const out = scaleLine(raw, 2);
  assert.equal(out.text, raw, raw);
  assert.equal(out.status, "unchanged", raw);
  assert.equal(out.reason, reason, raw);
}

test("degree marks and Chinese temperature words are not scaled", () => {
  for (const raw of ["180度烤 20 分鐘", "180 度烤 20 分鐘", "200℃烤15分鐘", "200 度 烤 15 分钟", "180°C", "350°F", "烤箱預熱 180 度", "烤箱预热 180 度", "Preheat 180°C"]) {
    kept(raw, "temperature");
  }
  kept("烤 20 分鐘", "time");
});

test("又 mixed numbers are one amount", () => {
  assert.equal(scaleLine("牛奶 1又1/2 杯", 2).text, "牛奶 3 杯");
  assert.equal(scaleLine("牛奶 1 又 1/2 杯", 2).text, "牛奶 3 杯");
  assert.equal(scaleLine("奶油 2又1/4 大匙", 2).text, "奶油 4 1/2 大匙");
  assert.equal(scaleLine("1又1/2 杯 牛奶", 2).text, "3 杯 牛奶");
  for (const raw of ["牛奶 1又1/2 杯", "奶油 2又1/4 大匙"]) {
    assert.equal(scaleLine(raw, 2).status, "scaled");
    assert.equal(scaleLine(raw, 2).text.includes("又"), false);
  }
});

test("parenthetical amounts scale when they start with 約 or about", () => {
  assert.equal(scaleLine("麵粉 300 克（約 2 1/2 杯）", 2).text, "麵粉 600 克（約 5 杯）");
  assert.equal(scaleLine("蛋 1 個（約 50 克）", 2).text, "蛋 2 個（約 100 克）");
  assert.equal(scaleLine("（7g）", 2).text, "（14g）");
  assert.equal(scaleLine("(7g)", 2).text, "(14g)");
  assert.equal(scaleLine("flour 7 g (about 1 1/2 tsp)", 2).text, "flour 14 g (about 3 tsp)");
});

test("zh-cn scaler says 英寸 and zh-tw keeps 吋", () => {
  const cn = renderPage(pages.find((item) => item.id === "scale"), "zh-cn");
  const tw = renderPage(pages.find((item) => item.id === "scale"), "zh-tw");
  assert.equal(cn.includes("吋"), false);
  assert.match(cn, /6 英寸圆模 → 8 英寸圆模/);
  assert.match(cn, /9 英寸圆模 → 13×9 英寸长方模/);
  assert.match(cn, /9 英寸圆模缩放到 13×9 烤模，本页系数是 1.839。/);
  assert.match(cn, /1 英寸 = 2.54 厘米/);
  assert.match(cn, /2 到 40 英寸/);
  assert.match(cn, />英寸</);
  assert.match(tw, /9 吋圓模 → 13×9 吋長方模/);
  assert.equal(panTable("zh-cn")[6].factor, "1.839");
  assert.equal(panTable("zh-cn")[3].factor, "4.138");
  assert.equal(quickLines("zh-tw")[0].includes("吋"), true);
  assert.equal(vanillaFor("zh-cn").includes("英寸"), true);
  assert.equal(vanillaFor("zh-cn").includes("吋"), false);
});

test("半 before a unit is one half", () => {
  assert.equal(scaleLine("牛奶 半杯", 2).text, "牛奶 1 杯");
  assert.equal(scaleLine("雞蛋 半個", 2).text, "雞蛋 1 個");
  assert.equal(scaleLine("鸡蛋 半个", 2).text, "鸡蛋 1 个");
  assert.equal(scaleLine("牛奶 半杯", 1.5).text, "牛奶 3/4 杯");
  assert.equal(scaleLine("半天休息", 2).reason, "quantity");
  assert.equal(scaleLine("高筋麵粉 300公克", 1.5).text, "高筋麵粉 450公克");
});
