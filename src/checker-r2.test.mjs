import assert from "node:assert/strict";
import test from "node:test";
import { pages } from "./catalog.mjs";
import { presentFlour } from "./flour-copy.mjs";
import { flourCompute } from "./flour.mjs";
import { renderPage } from "./render.mjs";
import { noteText, panTable } from "./scale-copy.mjs";
import { scaleLine } from "./scale.mjs";
import { presentSugar } from "./sugar-copy.mjs";
import { sugarCompute } from "./sugar.mjs";

function line(raw, factor = 1.5) {
  return scaleLine(raw, factor);
}

test("trailing Chinese units scale through the shared table", () => {
  const scaled = [
    ["高筋麵粉 300公克", "高筋麵粉 450公克"],
    ["牛奶 1 公斤", "牛奶 1.5 公斤"],
    ["細砂糖 2 大匙", "細砂糖 3 大匙"],
    ["雞蛋 1 個", "雞蛋 1.5 個"],
    ["蛋黃 1 個", "蛋黃 1.5 個"],
    ["鸡蛋 2 个", "鸡蛋 3 个"],
    ["盐 1 小勺", "盐 1 1/2 小勺"],
    ["糖 2 大勺", "糖 3 大勺"],
    ["4 个 鸡蛋", "6 个 鸡蛋"],
    ["2 小勺 盐", "3 小勺 盐"],
    ["300 克 高筋麵粉", "450 克 高筋麵粉"],
    ["薑 2 片", "薑 3 片"],
    ["蔥 2 根", "蔥 3 根"],
    ["蒜 2 瓣", "蒜 3 瓣"],
    ["鹽 2 匙", "鹽 3 匙"],
    ["酵母 2 包", "酵母 3 包"],
    ["高筋麵粉300g", "高筋麵粉450g"],
    ["水 200g", "水 300g"],
    ["鹽 1 小匙", "鹽 1 1/2 小匙"],
    ["雞蛋 2 顆", "雞蛋 3 顆"],
  ];
  for (const [raw, text] of scaled) {
    const out = line(raw);
    assert.equal(out.text, text, raw);
    assert.notEqual(out.reason, "quantity", raw);
    assert.equal(out.status, "scaled", raw);
  }
  const pack = line("酵母 1 小包");
  assert.equal(pack.text, "酵母 1.5 小包");
  assert.notEqual(pack.reason, "quantity");
  assert.equal(pack.status, "check");
  const egg = line("雞蛋 1 個");
  assert.equal(noteText(egg, "zh-tw"), "約 75 克打散的雞蛋（1 個大雞蛋約 50 克，King Arthur）");
  assert.equal(noteText(egg, "zh-cn"), "约 75 克打散的鸡蛋（1 个大鸡蛋约 50 克，King Arthur）");
  const yolk = line("蛋黃 1 個");
  assert.equal(noteText(yolk, "zh-tw"), "約 21 克蛋黃（1 個大蛋黃約 14 克，King Arthur）");
  const half = line("雞蛋 2 顆", 0.75);
  assert.equal(half.text, "雞蛋 1.5 顆");
  assert.equal(half.status, "scaled");
  assert.match(noteText(half, "zh-tw"), /75/);
});

test("Chinese pan tables keep the factors and drop English labels", () => {
  const tw = panTable("zh-tw");
  const cn = panTable("zh-cn");
  const en = panTable("en");
  assert.deepEqual(tw.map((row) => [row.label, row.factor, row.atk]), [
    ["6 吋圓模 → 8 吋圓模", "1.778", "1.7"],
    ["6 吋圓模 → 9 吋圓模", "2.250", "2.2"],
    ["6 吋圓模 → 8 吋方模", "2.264", "2.2"],
    ["6 吋圓模 → 13×9 吋長方模", "4.138", "4.0"],
    ["8 吋圓模 → 9 吋圓模", "1.266", "1.3"],
    ["9 吋圓模 → 8 吋方模", "1.006", "1.0"],
    ["9 吋圓模 → 13×9 吋長方模", "1.839", "1.8"],
  ]);
  assert.deepEqual(cn.map((row) => row.label), [
    "6 英寸圆模 → 8 英寸圆模",
    "6 英寸圆模 → 9 英寸圆模",
    "6 英寸圆模 → 8 英寸方模",
    "6 英寸圆模 → 13×9 英寸长方模",
    "8 英寸圆模 → 9 英寸圆模",
    "9 英寸圆模 → 8 英寸方模",
    "9 英寸圆模 → 13×9 英寸长方模",
  ]);
  assert.equal(en[0].label, '6" round → 8" round');
  assert.equal(en[6].factor, "1.839");
  const page = pages.find((item) => item.id === "scale");
  const zh = renderPage(page, "zh-tw");
  assert.match(zh, /6 吋圓模 → 13×9 吋長方模/);
  assert.equal(zh.includes('6" round'), false);
  assert.match(renderPage(page, "en"), /6&quot; round → 8&quot; round/);
});

test("English sugar and flour cup counts pluralize above 1", () => {
  const sugar = (raw, direction) => presentSugar(sugarCompute(raw, { ingredient: "sugar", system: "us", direction }).result, "en");
  assert.equal(sugar("2", "cups").cups, "2 cups");
  assert.equal(sugar("2", "cups").hero, "400 g");
  assert.equal(sugar("1", "cups").cups, "1 cup");
  assert.equal(sugar("1", "cups").hero, "200 g");
  assert.equal(sugar("0.5", "cups").cups, "1/2 (0.50) cup");
  assert.equal(sugar("3", "cups").cups, "3 cups");
  assert.equal(sugar("400", "grams").hero, "2 cups");
  assert.equal(sugar("400", "grams").cups, "2 cups");
  const flour = presentFlour(flourCompute("2", { ingredient: "ap", system: "us", direction: "cups" }).result, "en");
  assert.equal(flour.hero, "240 g");
  assert.equal(flour.cups, "2 cups");
  assert.equal(flour.cups.includes("2 cup "), false);
  const zh = presentSugar(sugarCompute("2", { ingredient: "sugar", direction: "cups" }).result, "zh-tw");
  assert.equal(zh.cups, "2 杯");
  assert.equal(zh.hero, "400 克");
});
