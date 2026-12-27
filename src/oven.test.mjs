import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pages } from "./catalog.mjs";
import { ovenCopy, presentOven, quickLines } from "./oven-copy.mjs";
import { CHART, blankOvenState, convertOven, cycleOvenUnit, fToC, format1 } from "./oven.mjs";
import { renderPage, renderSitemap } from "./render.mjs";

const page = pages.find((item) => item.id === "oven");

function show(raw, options) {
  const out = convertOven(raw, options);
  assert.equal(out.ok, true, `${raw} ${out.reason || ""}`);
  return { out, view: presentOven(out, "en") };
}

test("oven chart and fan offset stay on the BBC rows", () => {
  assert.equal(CHART.length, 11);
  assert.equal(CHART.find((row) => row.gas === "3").c, 160);
  assert.equal(CHART.find((row) => row.gas === "1/4").f, null);
  assert.equal(format1(convertOven("180C").fanC), "160");
  assert.equal(format1(convertOven("180C").fanF), "320");
  assert.notEqual(format1(convertOven("180C").fanF), "335");
});

test("expected oven conversions match the page display", () => {
  const rows = [
    ["350F", "176.7°C", "350°F", "4", "-3.3", "156.7°C / 314°F", "175°C", "180"],
    ["375F", "190.6°C", "375°F", "5", "0.6", "170.6°C / 339°F", "190°C", "190"],
    ["400F", "204.4°C", "400°F", "6", "4.4", "184.4°C / 364°F", "205°C", "200"],
    ["425F", "218.3°C", "425°F", "7", "-1.7", "198.3°C / 389°F", "220°C", "220"],
    ["450F", "232.2°C", "450°F", "8", "2.2", "212.2°C / 414°F", "230°C", "230"],
    ["475F", "246.1°C", "475°F", "9", "6.1", "226.1°C / 439°F", "245°C", "240"],
    ["325F", "162.8°C", "325°F", "3", "2.8", "142.8°C / 289°F", "165°C", "160"],
    ["180C", "356°F", "180°C", "4", "0", "160°C / 320°F", "180°C", "180"],
    ["200C", "392°F", "200°C", "6", "0", "180°C / 356°F", "200°C", "200"],
    ["220C", "428°F", "220°C", "7", "0", "200°C / 392°F", "220°C", "220"],
    ["160C", "320°F", "160°C", "3", "0", "140°C / 284°F", "160°C", "160"],
    ["175C", "347°F", "175°C", "4", "-5", "155°C / 311°F", "175°C", null],
    ["230C", "446°F", "230°C", "8", "0", "210°C / 410°F", "230°C", "230"],
  ];
  for (const [raw, hero, other, gas, delta, fan, dial, chartC] of rows) {
    const { out, view } = show(raw);
    assert.equal(view.hero, hero, raw);
    assert.equal(view.other, other, raw);
    assert.equal(out.gas.label, gas, raw);
    assert.equal(String(out.gas.delta), delta, raw);
    assert.equal(view.fan, fan, raw);
    assert.equal(view.dial, dial, raw);
    if (raw === "350F") assert.equal(view.gas, "Gas mark 4 (chart 180°C, you entered 176.7°C: −3.3°C)");
    assert.equal(out.chart ? String(out.chart.c) : null, chartC, raw);
  }
  const hot = show("500F");
  assert.equal(hot.view.hero, "260°C");
  assert.equal(hot.out.gas, null);
  assert.equal(hot.view.gas, "No gas mark in this range");
  assert.equal(hot.view.fan, "240°C / 464°F");
  const cool = show("90C");
  assert.equal(cool.view.hero, "194°F");
  assert.equal(cool.out.gas, null);
  const gas4 = show("gas mark 4");
  assert.equal(gas4.view.hero, "180°C");
  assert.equal(gas4.view.other, "356°F");
  assert.equal(gas4.out.chart.f, 350);
  assert.equal(gas4.view.fan, "160°C / 320°F");
  const half = show("gas mark 1/2");
  assert.equal(half.view.hero, "120°C");
  assert.equal(half.out.chart.f, 250);
  assert.equal(format1(half.out.exactF), "248");
  const quarter = show("gas mark 1/4");
  assert.equal(quarter.view.hero, "110°C");
  assert.equal(quarter.out.chart.f, null);
  assert.equal(format1(quarter.out.exactF), "230");
  const gm = show("GM4");
  assert.equal(gm.view.hero, "180°C");
  assert.equal(gm.out.chart.gas, "4");
  const fan = show("fan 160");
  assert.equal(fan.view.hero, "180°C");
  assert.equal(fan.view.other, "356°F");
  assert.equal(fan.out.parsed.oven, "fan");
  assert.equal(fan.out.gas.label, "4");
});

test("oven US to metric and back stays on the same temperature", () => {
  let state = { canonicalF: null, unit: "f", text: "350" };
  const seen = [];
  const heroes = [];
  for (const unit of ["c", "f", "c", "f"]) {
    state = cycleOvenUnit(state, unit);
    assert.equal(state.error, null);
    assert.equal(state.blank, false);
    assert.equal(state.canonicalF, 350);
    seen.push(state.text);
    const exact = state.unit === "c" ? fToC(state.canonicalF) : state.canonicalF;
    heroes.push(presentOven(convertOven(String(exact), { unit: state.unit }), "en").hero);
  }
  assert.deepEqual(seen, ["176.7", "350", "176.7", "350"]);
  assert.deepEqual(heroes, ["350°F", "176.7°C", "350°F", "176.7°C"]);
  let typed = cycleOvenUnit({ canonicalF: null, unit: "f", text: "375" }, "c");
  const canonical = typed.canonicalF;
  typed = cycleOvenUnit(typed, "f");
  typed = cycleOvenUnit(typed, "c");
  typed = cycleOvenUnit(typed, "f");
  assert.equal(typed.canonicalF, canonical);
  assert.equal(typed.text, "375");
});

test("clearing the oven leaves a blank result and no validation error", () => {
  const cleared = blankOvenState();
  assert.equal(cleared.blank, true);
  assert.equal(cleared.text, "");
  assert.equal(cleared.error, null);
  assert.equal(cleared.hero, "—");
  assert.equal(cleared.canonicalF, null);
  const toggled = cycleOvenUnit(cleared, "c");
  assert.equal(toggled.blank, true);
  assert.equal(toggled.text, "");
  assert.equal(toggled.error, null);
  assert.equal(toggled.hero, "—");
});

test("oven input limits and unreadable text produce no temperature", () => {
  for (const raw of ["", "abc", "99F", "601F", "39C", "321C", "gas 10"]) {
    const out = convertOven(raw);
    assert.equal(out.ok, false, raw);
    assert.equal(out.exactC, undefined);
  }
  assert.equal(convertOven("100F").ok, true);
  assert.equal(convertOven("600F").ok, true);
  assert.equal(convertOven("40C").ok, true);
  assert.equal(convertOven("320C").ok, true);
  assert.equal(show("350 °F").view.hero, "176.7°C");
  assert.equal(show("１８０°Ｃ").view.hero, "356°F");
});

test("a tie between gas marks uses the higher mark", () => {
  const mid = show("155C");
  assert.equal(mid.out.gas.label, "3");
  assert.equal(String(mid.out.gas.delta), "-5");
});

test("oven pages use the approved titles and keep the first answer in the html", () => {
  const html = Object.fromEntries(["en", "zh-cn", "zh-tw"].map((lang) => [lang, renderPage(page, lang)]));
  assert.match(html.en, /<h1>Oven Temperature Converter<\/h1>/);
  assert.match(html.en, /<title>Oven Temperature Converter: °F, °C, Gas Mark and Fan Oven<\/title>/);
  assert.match(html.en, /Convert oven temperatures between °F, °C, gas mark and fan oven, with a full chart\./);
  assert.match(html["zh-cn"], /<h1>烤箱温度换算器<\/h1>/);
  assert.match(html["zh-cn"], /<title>烤箱温度换算：华氏、摄氏、Gas Mark 与风扇烤箱<\/title>/);
  assert.match(html["zh-tw"], /<h1>烤箱溫度換算器<\/h1>/);
  assert.match(html["zh-tw"], /<title>烤箱溫度換算：華氏、攝氏、Gas Mark 與旋風烤箱<\/title>/);
  assert.match(html.en, /<html lang="en"/);
  assert.match(html["zh-cn"], /<html lang="zh-CN"/);
  assert.match(html["zh-tw"], /<html lang="zh-TW"/);
  assert.match(html.en, /rel="canonical" href="https:\/\/doughcalc\.app\/en\/oven-temperature-converter\/"/);
  assert.match(html.en, /hreflang="x-default" href="https:\/\/doughcalc\.app\/en\/oven-temperature-converter\/"/);
  assert.match(html.en, /176\.7°C/);
  assert.match(html["zh-tw"], /176\.7°C/);
  assert.doesNotMatch(html.en, /onsubmit=/);
  assert.match(html.en, /src="\/assets\/oven\.js"/);
  const ovenJs = readFileSync(new URL("./oven.js", import.meta.url), "utf8");
  assert.match(ovenJs, /form\.addEventListener\("submit"/);
  assert.match(ovenJs, /event\.preventDefault\(\)/);
  assert.match(html.en, /What you type stays in this browser and is never sent\./);
  assert.match(html.en, /Fahrenheit 100 to 600\. Celsius 40 to 320\. Gas mark 1\/4 to 9\./);
  assert.match(html.en, /Why 350°F is not 180°C/);
  assert.match(html.en, /Where the numbers come from/);
  assert.match(html.en, /What this does not cover/);
  assert.match(html.en, /chart conversion, not a calibration/);
  assert.match(html.en, /href="\/en\/pizza-dough\/"/);
  assert.match(html.en, /href="\/en\/bread-dough\/"/);
  assert.match(html.en, /href="\/en\/recipe-scaler\/"/);
  assert.match(html.en, /Gas mark 1\/4 has no chart °F\. The exact conversion of 110°C is 230°F\./);
  assert.equal((html.en.match(/<tr><th scope="row">/g) || []).length, 11);
  assert.equal(quickLines("en")[0], "350°F is 176.7°C on this page (the chart writes 180°C, gas mark 4).");
  assert.equal(quickLines("zh-cn")[0], "本页 350°F 是 176.7°C（对照表写 180°C，Gas Mark 4）。");
  assert.equal(quickLines("zh-tw")[0], "本頁 350°F 是 176.7°C（對照表寫 180°C，Gas Mark 4）。");
  for (const sentence of ovenCopy.en.steps) assert.equal(html.en.includes(sentence), true, sentence);
  for (const sentence of ovenCopy["zh-cn"].steps) assert.equal(html["zh-cn"].includes(sentence), true, sentence);
  for (const sentence of ovenCopy["zh-tw"].steps) assert.equal(html["zh-tw"].includes(sentence), true, sentence);
  assert.match(html["zh-cn"], /这个范围没有 Gas Mark/);
  assert.match(html["zh-tw"], /這個範圍沒有 Gas Mark/);
  const home = pages.find((item) => item.id === "home");
  assert.match(renderPage(home, "en"), /href="\/en\/oven-temperature-converter\/"/);
  const flour = renderPage(pages.find((item) => item.id === "flour"), "en");
  assert.doesNotMatch(flour.slice(flour.indexOf("<main"), flour.indexOf("</main>")), /oven-temperature-converter/);
  const sitemap = renderSitemap();
  assert.equal(sitemap.split("<loc>").length - 1, 88);
  assert.match(sitemap, /oven-temperature-converter\/<\/loc>/);
  assert.doesNotMatch(sitemap, /kaoxiang-wendu-huansuan/);
});

test("zh-cn 180C shows 356F", () => {
  assert.equal(presentOven(convertOven("180C"), "zh-cn").hero, "356°F");
  assert.equal(presentOven(convertOven("350", { unit: "f" }), "zh-tw").hero, "176.7°C");
});
