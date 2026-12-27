import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readdir, readFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { writeSite } from "../build.mjs";
import { SITE_URL } from "../site.config.mjs";
import { nearestHydration, pages, redirectRules, toolCount } from "./catalog.mjs";
import { doughGuides } from "./data/dough-guides.mjs";
import { fillAmounts, formatAmount, recipeFor } from "./formula.mjs";
import { formatWeightFromGrams } from "./units.mjs";
import { ui } from "./i18n.mjs";
import { assertNoRawTemplates, pdfPayload, renderPage } from "./render.mjs";

test("long-tail calculators are the kept hydration, pizza, and bread pages", () => {
  assert.equal(toolCount(), 72);
  assert.equal(pages.length, 86);
  assert.deepEqual(
    pages.filter((page) => page.category === "hydration" && page.kind === "tool").map((page) => page.preset.hydration),
    [65, 70, 75, 80],
  );
  assert.equal(pages.filter((page) => page.category === "pizza" && page.kind === "tool").length, 9);
  assert.equal(pages.some((page) => page.kind === "tool" && (page.category === "salt" || page.category === "starter")), false);
});

test("home page shows the 500 g reference recipe", () => {
  const home = pages.find((page) => page.id === "home");
  const html = renderPage(home, "en");
  const homeRecipe = recipeFor(home.preset);
  assert.ok(html.includes(`id="out-water">${formatWeightFromGrams(homeRecipe.water, "us")}`));
  assert.ok(html.includes(`id="out-starter">${formatWeightFromGrams(homeRecipe.starter, "us")}`));
  assert.ok(html.includes(`id="out-salt">${formatWeightFromGrams(homeRecipe.salt, "us")}`));
  assert.ok(html.includes(`id="out-total">${formatWeightFromGrams(homeRecipe.total, "us")}`));
  assert.match(html, /id="out-effective">77\.3%/);
  assert.match(html, new RegExp(`rel="canonical" href="${SITE_URL}/en/"`));
  assert.doesNotMatch(html, /hreflang="zh-CN"/);
  assert.doesNotMatch(html, /hreflang="zh-TW"/);
  assert.match(html, /hreflang="x-default" href="[^"]+\/en\/"/);
});

test("sample long-tail pages keep their titles and language tags", () => {
  const hydration = pages.find((page) => page.id === "hydration-70");
  const pizza = pages.find((page) => page.id === "pizza-neapolitan");
  const focaccia = pages.find((page) => page.id === "bread-focaccia");
  assert.equal(hydration.title.en, "70% Hydration Sourdough Calculator");
  assert.equal(pizza.title.en, "Neapolitan Pizza Dough");
  assert.equal(focaccia.title.en, "Focaccia Baker's Percentage");
  const pizzaHtml = renderPage(pizza, "en");
  assert.match(pizzaHtml, /name="balls"/);
  assert.doesNotMatch(pizzaHtml, /name="balls"[^>]*disabled/);
  assert.match(pizzaHtml, /name="hydration"/);
  assert.doesNotMatch(pizzaHtml, /name="hydration"[^>]*readonly/);
  assert.doesNotMatch(pizzaHtml, /hreflang="zh-CN"/);
  assert.doesNotMatch(pizzaHtml, /-\d+-balls/);
  const tw = renderPage(hydration, "zh-tw");
  assert.match(tw, /<html lang="zh-TW">/);
  assert.match(tw, /<h1>70% 水合酸種計算<\/h1>/);
  assert.match(tw, /hreflang="en"/);
  const focacciaTw = renderPage(focaccia, "zh-tw");
  assert.match(focacciaTw, /佛卡夏烘焙百分比/);
});

test("every calculator page prints water from baker's percentage", () => {
  for (const page of pages) {
    if (!page.preset) continue;
    const html = renderPage(page, "en");
    const preset = page.preset;
    const flour =
      preset.mode === "balls"
        ? (preset.balls * preset.gramsPerBall) /
          (1 + (preset.hydration + preset.starter + preset.salt + preset.yeast) / 100)
        : preset.flour;
    const water = (flour * preset.hydration) / 100;
    assert.ok(html.includes(`id="out-water">${formatWeightFromGrams(water, "us")}`), page.id);
  }
});

test("pages do not mention nutrition, brands, or trackers", () => {
  const banned = [
    /king arthur/i,
    /calorie/i,
    /nutrition/i,
    /affiliate/i,
    /weight loss/i,
    /卡路里/,
    /热量/,
    /熱量/,
    /营养/,
    /營養/,
    /减肥/,
    /減肥/,
    /健康/,
    /google-analytics/i,
    /gtag\(/,
  ];
  const blob = JSON.stringify(pages);
  for (const pattern of banned) {
    assert.equal(pattern.test(blob), false, pattern.source);
  }
});

test("kept pages describe different doughs and category pages calculate", () => {
  for (const lang of ["en", "zh-cn", "zh-tw"]) {
    const hydration = [65, 70, 75, 80].map((n) => pages.find((page) => page.id === `hydration-${n}`).description[lang]);
    assert.equal(new Set(hydration).size, 4);
    const pizza = pages.filter((page) => page.category === "pizza" && page.kind === "tool").map((page) => page.description[lang]);
    assert.equal(new Set(pizza).size, 9);
  }
  const salt = renderPage(pages.find((page) => page.id === "hub-salt"), "en");
  const starter = renderPage(pages.find((page) => page.id === "hub-starter"), "zh-cn");
  assert.match(salt, /id="calc"/);
  assert.match(salt, /name="salt"[^>]*value="2"/);
  assert.match(starter, /id="calc"/);
  assert.match(starter, /name="starter"[^>]*value="20"/);
  assert.match(salt, /href="mailto:alan.chang198807@gmail.com"/);
  assert.match(salt, /Feedback/);
  assert.match(salt, /Ratios for home baking\./);
  assert.match(starter, /意见反馈/);
  assert.match(starter, /家庭烘焙用的比例。/);
  const tw = renderPage(pages.find((page) => page.id === "home"), "zh-tw");
  assert.match(tw, /意見回饋/);
  assert.match(tw, /請只填數字，例如 3000，不要加單位/);
  assert.match(renderPage(pages.find((page) => page.id === "home"), "en"), /Enter a number only, for example 3000, without units/);
});

function visibleIntro(page, lang) {
  return page.intro[lang]
    .map((paragraph) => (page.preset ? fillAmounts(paragraph, recipeFor(page.preset), page.preset) : paragraph))
    .join("\n");
}

test("visible long-tail paragraphs differ within each language", () => {
  const payload = {};
  for (const category of ["bread", "hydration", "pizza"]) {
    const group = pages.filter((page) => page.category === category && page.kind === "tool");
    payload[category] = {};
    for (const lang of ["en", "zh-cn", "zh-tw"]) {
      payload[category][lang] = group.map((page) => visibleIntro(page, lang));
    }
  }
  const script = `
import json, difflib, sys
data = json.load(sys.stdin)
for category, langs in data.items():
    for lang, texts in langs.items():
        best = 0.0
        for i, a in enumerate(texts):
            for b in texts[i+1:]:
                ratio = difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()
                if ratio > best:
                    best = ratio
        print(f"{category} {lang} {best:.4f}")
        if best >= 0.60:
            sys.exit(1)
`;
  const result = spawnSync("python3", ["-c", script], { input: JSON.stringify(payload), encoding: "utf8" });
  if (result.stdout) console.log(result.stdout.trim());
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});

test("removed urls redirect to the nearest kept page", () => {
  assert.equal(nearestHydration(60), 65);
  assert.equal(nearestHydration(67), 65);
  assert.equal(nearestHydration(68), 70);
  assert.equal(nearestHydration(72), 70);
  assert.equal(nearestHydration(73), 75);
  assert.equal(nearestHydration(77), 75);
  assert.equal(nearestHydration(78), 80);
  assert.equal(nearestHydration(90), 80);
  const rules = redirectRules();
  assert.equal(rules.length, 490);
  const byFrom = new Map(rules.map((rule) => [rule.from, rule.to]));
  assert.equal(byFrom.get("/en/64-hydration-sourdough-calculator/"), "/en/65-hydration-sourdough-calculator/");
  assert.equal(byFrom.get("/en/67-hydration-sourdough-calculator/"), "/en/65-hydration-sourdough-calculator/");
  assert.equal(byFrom.get("/zh-cn/86-shuihe-suanzhong-jisuanqi/"), "/en/80-hydration-sourdough-calculator/");
  assert.equal(byFrom.get("/en/neapolitan-pizza-dough-1-ball/"), "/en/neapolitan-pizza-dough/");
  assert.equal(byFrom.get("/en/neapolitan-pizza-dough-12-balls/"), "/en/neapolitan-pizza-dough/");
  assert.equal(byFrom.get("/zh-tw/baopi-pisa-6-qiu/"), "/en/thin-crust-pizza-dough/");
  assert.equal(byFrom.get("/en/20-percent-sourdough-starter/"), "/en/starter-percentage/");
  assert.equal(byFrom.get("/zh-cn/2-5-yan-baifenbi/"), "/en/salt-percentage/");
  assert.equal(byFrom.get("/zh-tw/1-5-yan-baifenbi/"), "/en/salt-percentage/");
  assert.equal(byFrom.get("/en/sandwich-sourdough-bakers-percentage/"), "/en/sourdough-sandwich-loaf-bakers-percentage/");
  assert.equal(byFrom.get("/zh-cn/suanzhong-tusi/"), "/en/sourdough-sandwich-loaf-bakers-percentage/");
  assert.equal(byFrom.get("/zh-tw/suanzhong-tusi/"), "/en/sourdough-sandwich-loaf-bakers-percentage/");
  assert.equal(byFrom.get("/en/73-hydration-sourdough-calculator/"), "/en/75-hydration-sourdough-calculator/");
  assert.equal(byFrom.get("/zh-cn/73-shuihe-suanzhong-jisuanqi/"), "/en/75-hydration-sourdough-calculator/");
  assert.equal(byFrom.get("/zh-tw/73-shuihe-suan-zhong-jisuan/"), "/en/75-hydration-sourdough-calculator/");
  assert.equal(byFrom.get("/en/66-hydration-sourdough-calculator/"), "/en/65-hydration-sourdough-calculator/");
  assert.equal(byFrom.get("/en/72-hydration-sourdough-calculator/"), "/en/70-hydration-sourdough-calculator/");
  assert.equal(byFrom.get("/en/74-hydration-sourdough-calculator/"), "/en/75-hydration-sourdough-calculator/");
  assert.equal(byFrom.get("/en/boule-bakers-percentage/"), "/en/country-sourdough-bakers-percentage/");
  assert.equal(byFrom.get("/zh-cn/yuanxing-suanzhong/"), "/en/country-sourdough-bakers-percentage/");
  assert.equal(byFrom.get("/zh-tw/yuanxing-suanzhong/"), "/en/country-sourdough-bakers-percentage/");
});

test("the 75% page tells you how to mix the same dough at 73%", () => {
  const page = pages.find((item) => item.id === "hydration-75");
  assert.equal(page.preset.hydration, 75);
  assert.equal(page.title.en, "75% Sourdough Hydration Calculator — Editable Ratio, Online");
  assert.equal(page.h1.en, "75% Sourdough Hydration Calculator");
  const headings = {
    en: "How to adjust to 73%",
    "zh-cn": "怎么调成 73%",
    "zh-tw": "怎麼調成 73%",
  };
  for (const lang of ["en", "zh-cn", "zh-tw"]) {
    const html = renderPage(page, lang);
    assert.match(html, new RegExp(`<h2>${headings[lang]}</h2>`));
    assert.match(html, /365/);
    assert.match(html, /975/);
    assert.match(html, /75\.5%/);
    assert.match(html, /352/);
    assert.match(html, /70\.4/);
    assert.match(html, /962/);
    assert.match(html, /73\.1%/);
    const country = pages.find((item) => item.id === "bread-country-sourdough");
    assert.match(html, new RegExp(`href="/${lang}/${country.slug[lang]}/"`));
    if (lang === "en") {
      assert.match(html, /id="out-water">13\.23 oz/);
      assert.match(html, /id="out-starter">3\.53 oz/);
      assert.match(html, /id="out-salt">0\.35 oz/);
    } else {
      assert.match(html, /id="out-water">375 /);
      assert.match(html, /id="out-starter">100 /);
      assert.match(html, /id="out-salt">10 /);
    }
    assert.match(html, new RegExp(`rel="canonical" href="${SITE_URL}/${lang}/${page.slug[lang]}/"`));
  }
  assert.equal(renderPage(pages.find((item) => item.id === "hydration-70"), "en").includes("How to adjust to 73%"), false);
  const seventyFive = renderPage(page, "en");
  assert.match(seventyFive, /<h1>75% Sourdough Hydration Calculator<\/h1>/);
  assert.match(seventyFive, /hydration field is not locked/);
  assert.match(seventyFive, /What is a hydration ratio\?/);
  assert.match(seventyFive, /href="\/en\/70-hydration-sourdough-calculator\/"/);
  assert.match(seventyFive, /name="hydration"[^>]*value="75"/);
});

test("hydration hub embeds the 70% calculator and the 70% page explains 72.7%", () => {
  const hub = pages.find((item) => item.id === "hub-hydration");
  assert.equal(hub.title.en, "Sourdough Hydration Ratio Calculator (Online)");
  assert.equal(hub.h1.en, "Sourdough Hydration Calculator");
  assert.equal(hub.title["zh-cn"], "酸种水合比例计算器（在线）");
  assert.equal(hub.h1["zh-cn"], "酸种水合计算器");
  assert.equal(hub.title["zh-tw"], "酸種水合比例計算機（線上）");
  assert.equal(hub.h1["zh-tw"], "酸種水合計算機");
  assert.equal(pages.length, 86);
  assert.equal(toolCount(), 72);
  for (const lang of ["en", "zh-cn", "zh-tw"]) {
    const html = renderPage(hub, lang);
    assert.match(html, /72\.7%/);
    assert.match(html, /65–72%/);
    assert.match(html, /75–85%/);
    assert.match(html, /<form id="calc"/);
    assert.match(html, new RegExp(`name="flour"[^>]*value="${lang === "en" ? "17.64" : "500"}"`));
    assert.match(html, /name="hydration"[^>]*value="70"/);
    assert.match(html, /name="starter"[^>]*value="20"/);
    assert.match(html, /name="salt"[^>]*value="2"/);
    assert.match(html, /name="yeast"[^>]*value="0"/);
    assert.match(html, /value="flour" checked/);
    assert.match(html, /id="out-effective">72\.7%/);
    assert.match(html, /src="\/assets\/calc\.js"/);
    assert.match(html, /65-hydration|65-shuihe|65-shuihe/);
    assert.ok(html.indexOf('id="calc"') < html.indexOf("link-list"), lang);
  }
  const en = renderPage(hub, "en");
  assert.match(en, /<title>Sourdough Hydration Ratio Calculator \(Online\)<\/title>/);
  assert.match(en, /<h1>Sourdough Hydration Calculator<\/h1>/);
  assert.match(en, /What is sourdough hydration\?/);
  assert.match(en, /Does this include the water and flour in the starter\?/);
  assert.match(en, /What hydration should I start with\?/);
  assert.match(en, /href="\/en\/65-hydration-sourdough-calculator\/"/);
  assert.match(en, /href="\/en\/70-hydration-sourdough-calculator\/"/);
  assert.match(en, /href="\/en\/75-hydration-sourdough-calculator\/"/);
  assert.match(en, /href="\/en\/80-hydration-sourdough-calculator\/"/);
  const seventy = pages.find((item) => item.id === "hydration-70");
  assert.equal(seventy.title.en, "70% Hydration Sourdough Calculator");
  assert.equal(seventy.h1.en, "70% Hydration Sourdough Calculator");
  const seventyHtml = renderPage(seventy, "en");
  assert.match(seventyHtml, /500 g flour, 350 g water, and 100 g of 100% starter/);
  assert.match(seventyHtml, /72\.7%/);
  assert.match(seventyHtml, /href="\/en\/sourdough-hydration\/"/);
  const eighty = renderPage(pages.find((item) => item.id === "hydration-80"), "en");
  assert.match(eighty, /<title>80% Hydration Sourdough Calculator<\/title>/);
  assert.match(eighty, /<h1>80% Hydration Sourdough Calculator<\/h1>/);
  assert.doesNotMatch(eighty, /Sourdough Hydration Ratio Calculator/);
});

test("merged bread pages keep their own title, description, and calculator", () => {
  assert.equal(pages.some((page) => page.id === "bread-boule" || page.id === "bread-sandwich-sourdough"), false);
  const country = pages.find((page) => page.id === "bread-country-sourdough");
  const loaf = pages.find((page) => page.id === "bread-sourdough-sandwich");
  assert.equal(country.title.en, "Country Sourdough Baker's Percentage");
  assert.equal(country.title["zh-cn"], "乡村酸种面包烘焙百分比");
  assert.equal(country.title["zh-tw"], "鄉村酸種麵包烘焙百分比");
  assert.equal(
    country.description.en,
    "An everyday round or oval with a crackling crust and an irregular, open crumb. Sticky enough to want folds, then a taut skin when you shape it.",
  );
  assert.equal(country.slug.en, "country-sourdough-bakers-percentage");
  assert.equal(country.slug["zh-cn"], "xiangcun-suanzhong");
  assert.equal(country.slug["zh-tw"], "xiangcun-suanzhong");
  assert.equal(country.preset.flour, 500);
  assert.equal(country.preset.hydration, 75);
  assert.equal(country.preset.starter, 20);
  assert.equal(country.preset.salt, 2);
  assert.equal(loaf.title.en, "Sourdough Sandwich Loaf Baker's Percentage");
  assert.equal(loaf.title["zh-cn"], "酸种三明治吐司烘焙百分比");
  assert.equal(loaf.title["zh-tw"], "酸種三明治吐司烘焙百分比");
  assert.equal(
    loaf.description.en,
    "Keep a lid on the tin for the first part of the bake if you want a thinner, paler roof. Slice it once the loaf has cooled.",
  );
  assert.equal(loaf.slug.en, "sourdough-sandwich-loaf-bakers-percentage");
  assert.equal(loaf.slug["zh-cn"], "suanzhong-sanmingzhi");
  assert.equal(loaf.slug["zh-tw"], "suanzhong-sanmingzhi");
  assert.equal(loaf.preset.flour, 500);
  assert.equal(loaf.preset.hydration, 68);
  assert.equal(loaf.preset.starter, 18);
  assert.equal(loaf.preset.salt, 2);
  const countryHtml = renderPage(country, "en");
  assert.match(countryHtml, /rel="canonical" href="[^"]+\/en\/country-sourdough-bakers-percentage\/"/);
  assert.doesNotMatch(countryHtml, /boule-bakers-percentage/);
  const loafHtml = renderPage(loaf, "zh-cn");
  assert.match(loafHtml, /rel="canonical" href="[^"]+\/zh-cn\/suanzhong-sanmingzhi\/"/);
  assert.doesNotMatch(loafHtml, /hreflang="zh-TW"/);
  assert.doesNotMatch(loafHtml, /suanzhong-tusi/);
});

test("writeSite emits sitemap, robots, and a sample page", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "dough-"));
  await writeSite(dir);
  const robots = await readFile(path.join(dir, "robots.txt"), "utf8");
  assert.match(robots, new RegExp(`Sitemap: ${SITE_URL}/sitemap.xml`));
  const sample = await readFile(
    path.join(dir, "en", "70-hydration-sourdough-calculator", "index.html"),
    "utf8",
  );
  assert.match(sample, /<title>70% Hydration Sourdough Calculator<\/title>/);
  const focaccia = await readFile(
    path.join(dir, "en", "focaccia-bakers-percentage", "index.html"),
    "utf8",
  );
  assert.match(focaccia, /Focaccia Baker's Percentage/);
  const builtNames = await readdir(dir);
  assert.equal(builtNames.includes("zh-cn"), false);
  assert.equal(builtNames.includes("zh-tw"), false);
  const root = await readFile(path.join(dir, "index.html"), "utf8");
  assert.match(root, /url=\/en\//);
});

async function htmlFiles(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await htmlFiles(full)));
    else if (entry.name.endsWith(".html")) found.push(full);
  }
  return found;
}

test("built site drops removed urls and keeps a footer mailto on every page", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "dough-"));
  await writeSite(dir);
  const rules = redirectRules();
  const redirects = await readFile(path.join(dir, "_redirects"), "utf8");
  const sitemap = await readFile(path.join(dir, "sitemap.xml"), "utf8");
  assert.match(redirects, /^\/ \/en\/ 302$/m);
  assert.equal(sitemap.split("<loc>").length - 1, pages.length + 2);
  for (const rule of rules) {
    assert.ok(redirects.includes(`${rule.from} ${rule.to} 301`), rule.from);
    assert.equal(sitemap.includes(rule.from), false, rule.from);
  }
  const removed = new Set(rules.map((rule) => rule.from));
  const og = await readFile(path.join(dir, "og.png"));
  assert.equal(og.readUInt32BE(16), 1200);
  assert.equal(og.readUInt32BE(20), 630);
  for (const file of await htmlFiles(dir)) {
    const rel = path.relative(dir, file);
    const html = await readFile(file, "utf8");
    for (const from of removed) {
      assert.equal(html.includes(`href="${from}"`), false, `${rel} -> ${from}`);
    }
    if (rel === "index.html" || rel === "404.html") {
      assert.match(html, /property="og:image" content="https:\/\/doughcalc\.app\/og\.png"/, rel);
      assert.match(html, /name="twitter:card" content="summary_large_image"/, rel);
    }
    if (!/^(en|privacy|about)\//.test(rel)) continue;
    assert.match(html, /href="mailto:alan.chang198807@gmail.com"/, rel);
    assert.match(html, /rel="canonical" href="[^"]+"/, rel);
    assert.match(html, /property="og:image" content="https:\/\/doughcalc\.app\/og\.png"/, rel);
    assert.match(html, /property="og:image:width" content="1200"/, rel);
    assert.match(html, /property="og:image:height" content="630"/, rel);
    assert.match(html, /name="twitter:card" content="summary_large_image"/, rel);
    assert.match(html, /hreflang="en"/, rel);
    assert.doesNotMatch(html, /hreflang="zh-CN"/, rel);
    assert.doesNotMatch(html, /hreflang="zh-TW"/, rel);
    const canonical = html.match(/rel="canonical" href="([^"]+)"/)[1];
    assert.equal(removed.has(new URL(canonical).pathname), false, rel);
    assert.doesNotMatch(html, /class="langs"/, rel);
    assert.match(html, /☰ Menu/, rel);
    if (rel.startsWith("en/") && rel !== "en/index.html") assert.match(html, /class="crumb"/, rel);
  }
});

test("country sourdough page adds a method and photo without touching other pages", async () => {
  const country = pages.find((page) => page.id === "bread-country-sourdough");
  const plain = pages.find((page) => page.id === "bread-pizza-dough");
  const expected = {
    en: "Detailed method",
    "zh-cn": "详细做法",
    "zh-tw": "詳細做法",
  };
  for (const lang of ["en", "zh-cn", "zh-tw"]) {
    const html = renderPage(country, lang);
    assert.ok(html.indexOf('id="calc"') < html.indexOf('class="method"'), lang);
    assert.ok(html.indexOf('class="method"') < html.indexOf('class="related"'), lang);
    assert.match(html, new RegExp(`<h2>${expected[lang]}</h2>`));
    assert.match(html, /src="\/assets\/country-sourdough\.webp"/);
    assert.match(html, /width="1200"/);
    assert.match(html, /height="1601"/);
    assert.match(html, /loading="lazy"/);
    assert.match(html, /alt="[^"]+"/);
    assert.match(html, /Chance Agrella/);
    assert.match(html, /href="https:\/\/www\.pexels\.com\/photo\/artisan-sourdough-bread-freshly-baked-33735154\/"/);
    assert.match(html, /375/);
    assert.match(html, /100 g|100 克/);
    assert.match(html, /id="download-pdf"/);
    assert.match(html, /id="pdf-error"/);
    assert.doesNotMatch(html, /src="[^"]*pdf-lib/);
    assert.doesNotMatch(html, /src="[^"]*noto-sans/);
    assert.equal(renderPage(plain, lang).includes("country-sourdough.webp"), false, lang);
    assert.equal(renderPage(plain, lang).includes("download-pdf"), false, lang);
    assert.equal(renderPage(plain, lang).includes(expected[lang]), false, lang);
  }
  assert.match(renderPage(country, "en"), /Download PDF/);
  assert.match(renderPage(country, "en"), /data-busy="Preparing PDF…"/);
  assert.match(renderPage(country, "en"), /data-loading="Loading…"/);
  assert.match(renderPage(country, "zh-cn"), /data-loading="正在加载…"/);
  assert.match(renderPage(country, "zh-tw"), /data-loading="正在載入…"/);
  const earlyClick = renderPage(country, "en");
  const buttonAt = earlyClick.indexOf('id="download-pdf"');
  const pendingAt = earlyClick.indexOf('src="/assets/pdf-boot.js"');
  const moduleAt = earlyClick.indexOf('type="module" src="/assets/calc.js"');
  assert.ok(buttonAt > 0 && pendingAt > buttonAt && moduleAt > pendingAt);
  const pdfBoot = await readFile(new URL("./pdf-boot.js", import.meta.url), "utf8");
  assert.match(pdfBoot, /window\.__pdfReady \|\| window\.__pdfPending/);
  assert.match(pdfBoot, /window\.__pdfPending/);
  assert.equal(renderPage(plain, "en").includes("pdf-boot.js"), false);
  const calcJs = await readFile(new URL("./calc.js", import.meta.url), "utf8");
  assert.match(calcJs, /if \(pdfBusy\) return/);
  assert.match(calcJs, /window\.__pdfPending/);
  assert.match(calcJs, /window\.__pdfReady = true/);
  assert.match(renderPage(country, "en"), /doughcalc-country-sourdough-en-recipe\.pdf/);
  assert.match(renderPage(country, "en"), /75% hydration/);
  assert.doesNotMatch(renderPage(country, "en"), /75% water/);
  assert.match(renderPage(country, "en"), /PDF could not be created\. Please try again\./);
  assert.match(renderPage(country, "zh-cn"), /下载 PDF/);
  assert.match(renderPage(country, "zh-cn"), /data-busy="正在生成 PDF…"/);
  assert.match(renderPage(country, "zh-cn"), /doughcalc-xiangcun-suanzhong-zh-cn-recipe\.pdf/);
  assert.match(renderPage(country, "zh-cn"), /noto-sans-sc-subset\.ttf/);
  assert.match(renderPage(country, "zh-cn"), /PDF 生成失败，请再按一次。/);
  assert.match(renderPage(country, "zh-tw"), /下載 PDF/);
  assert.match(renderPage(country, "zh-tw"), /data-busy="正在產生 PDF…"/);
  assert.match(renderPage(country, "zh-tw"), /doughcalc-xiangcun-suanzhong-zh-tw-recipe\.pdf/);
  assert.match(renderPage(country, "zh-tw"), /noto-sans-tc-subset\.ttf/);
  assert.match(renderPage(country, "zh-tw"), /薄薄撒了粉/);
  assert.match(renderPage(country, "zh-tw"), /撒了粉的發酵籃/);
  assert.doesNotMatch(renderPage(country, "zh-tw"), /灑/);
  assert.match(renderPage(country, "zh-tw"), /PDF 產生失敗，請再按一次。/);
  for (const id of Object.keys(doughGuides)) {
    const page = pages.find((item) => item.id === id);
    const tw = renderPage(page, "zh-tw");
    const method = tw.slice(tw.indexOf('<section class="method">'), tw.indexOf('<section class="related">'));
    const visible = method.replace(/<[^>]+>/g, "").replace(/[A-Za-z]\./g, "").replace(/[A-Za-z]+/g, "").replace(/\d\.\d/g, "0");
    assert.equal(/[,.:;!?()]/.test(visible), false, `${id} ${visible}`);
    assert.match(tw, /id="download-pdf"/);
    assert.match(tw, /class="method"/);
  }
  const dir = await mkdtemp(path.join(tmpdir(), "dough-"));
  await writeSite(dir);
  const photo = await stat(path.join(dir, "assets", "country-sourdough.webp"));
  assert.ok(photo.size > 0 && photo.size < 150 * 1024, photo.size);
  const built = await readFile(path.join(dir, "en", "country-sourdough-bakers-percentage", "index.html"), "utf8");
  assert.match(built, /Detailed method/);
  assert.match(built, /country-sourdough\.webp/);
});

test("batch 7 guides keep the method, photo, and ball defaults together", () => {
  const cases = [
    ["pizza-sicilian", "/assets/sicilian-pizza.webp", "Rino Porrovecchio", "CC BY-SA 2.0", 4, 450, "450"],
    ["bread-bialy", "/assets/bialy.webp", "Chefallen", "CC BY-SA 3.0", 10, 79.3, "79.3"],
    ["bread-hoagie-rolls", "/assets/hoagie-rolls.webp", "jeffreyw", "CC BY 2.0", 8, 103, "103"],
    ["bread-pane-toscano", "/assets/pane-toscano.webp", "Anna Massini", "CC BY 4.0", 1, 960, "960"],
    ["bread-spelt-sourdough", "/assets/spelt-sourdough.webp", "Katrin Gilger", "CC BY-SA 2.0", 1, 980, "980"],
  ];
  for (const [id, photo, photographer, license, balls, grams, shown] of cases) {
    const page = pages.find((item) => item.id === id);
    assert.equal(page.preset.balls, balls, id);
    assert.equal(page.preset.gramsPerBall, grams, id);
    for (const lang of ["en", "zh-cn", "zh-tw"]) {
      const html = renderPage(page, lang);
      assert.match(html, new RegExp(`src="${photo}"`), `${id} ${lang}`);
      assert.match(html, new RegExp(photographer), `${id} ${lang}`);
      assert.match(html, new RegExp(license.replaceAll(".", "\\.")), `${id} ${lang}`);
      assert.match(html, /id="download-pdf"/, `${id} ${lang}`);
      assert.match(html, /class="method"/, `${id} ${lang}`);
      assert.match(html, new RegExp(shown), `${id} ${lang}`);
      assert.equal(html.includes("心裡"), false, `${id} ${lang}`);
      assert.equal(html.includes("示意圖"), false, `${id} ${lang}`);
      assert.equal(html.includes("示意图"), false, `${id} ${lang}`);
    }
    const tw = renderPage(page, "zh-tw");
    assert.match(tw, /速發酵母/, id);
    assert.equal(tw.includes("即發酵母"), false, id);
  }
});

test("batch 8 guides keep the method, photo, and ball defaults together", () => {
  const cases = [
    ["bread-sandwich-loaf", "/assets/sandwich-loaf.webp", "Christina", "Pexels", 1, 840, "840", "23 cm long, 13 cm wide, and 7 cm high"],
    ["bread-hot-dog-buns", "/assets/hot-dog-buns.webp", "Joy", "CC BY 2.0", 10, 82.55, "82.55", "40 cm long and 30 cm wide"],
    ["bread-pullman-loaf", "/assets/pullman-loaf.webp", "loppear", "CC BY 2.0", 1, 845, "845", "holds about 900 g"],
    ["bread-sourdough-focaccia", "/assets/sourdough-focaccia.webp", "Nunun Dy", "Pexels", 1, 1012.5, "1012.5", "30 cm long and 20 cm wide"],
    ["bread-whole-wheat-sourdough", "/assets/whole-wheat-sourdough.webp", "Hatice Uyar", "Pexels", 1, 1046, "1046", "23 by 13 by 8 cm"],
  ];
  for (const [id, photo, photographer, license, balls, grams, shown, pan] of cases) {
    const page = pages.find((item) => item.id === id);
    assert.equal(page.preset.balls, balls, id);
    assert.equal(page.preset.gramsPerBall, grams, id);
    for (const lang of ["en", "zh-cn", "zh-tw"]) {
      const html = renderPage(page, lang);
      assert.match(html, new RegExp(`src="${photo}"`), `${id} ${lang}`);
      assert.match(html, new RegExp(photographer), `${id} ${lang}`);
      assert.match(html, new RegExp(license.replaceAll(".", "\\.")), `${id} ${lang}`);
      assert.match(html, /data-template="/, `${id} ${lang}`);
      assert.match(html, /id="download-pdf"/, `${id} ${lang}`);
      assert.match(html, /class="method"/, `${id} ${lang}`);
      assert.match(html, new RegExp(shown), `${id} ${lang}`);
      assert.equal(html.includes("心裡"), false, `${id} ${lang}`);
      const method = html.slice(html.indexOf('class="method"'), html.indexOf('class="related"'));
      assert.equal(method.replace(/<[^>]+>/g, "").includes("{{"), false, `${id} ${lang}`);
      const payload = pdfPayload(page, lang);
      const pdfText = [payload.method.lead, payload.method.leadTemplate || "", ...payload.method.steps.flatMap((step) => [step.body, step.bodyTemplate || ""])].join("\n");
      assert.equal(/(^|\n|。|\. )(The photo|In the photo|照片)/.test(pdfText), false, `${id} ${lang} pdf photo`);
      assert.equal(/in the photo|照片/.test(pdfText), false, `${id} ${lang} pdf photo`);
      if (lang === "en") {
        assert.match(html, /For illustration only\./, id);
        assert.match(method, new RegExp(pan), id);
        assert.match(method, /Currently /, id);
        assert.equal(html.includes("示意圖"), false, id);
        assert.equal(html.includes("示意图"), false, id);
        assert.equal(method.includes("The calculator opens at"), false, id);
      }
      if (lang === "zh-cn") {
        assert.match(html, /示意图/, id);
        assert.match(html, /目前是/, id);
        assert.equal(html.includes("示意圖"), false, id);
        assert.equal(html.includes("默认是"), false, id);
        assert.equal(html.includes("打开时"), false, id);
      }
      if (lang === "zh-tw") {
        assert.match(html, /示意圖/, id);
        assert.match(html, /目前是/, id);
        assert.equal(html.includes("示意图"), false, id);
        assert.equal(method.includes("預設是"), false, id);
        assert.equal(html.includes("打開時"), false, id);
      }
    }
    const tw = renderPage(page, "zh-tw");
    assert.match(tw, /速發酵母/, id);
    assert.equal(tw.includes("即發酵母"), false, id);
  }
  const sandwich = renderPage(pages.find((item) => item.id === "bread-sandwich-loaf"), "en");
  assert.match(sandwich, /cut face of the front slice/);
  assert.equal(sandwich.includes("gently rounded top\"") || sandwich.includes("top slightly domed"), false);
  const buns = renderPage(pages.find((item) => item.id === "bread-hot-dog-buns"), "en");
  assert.match(buns, /Slash each log once along the top/);
  assert.match(buns, /The photo shows them in a row/);
  const steps = buns.slice(buns.indexOf("<ol>"), buns.indexOf("</ol>"));
  assert.equal(steps.includes("The photo shows"), false);
  const pullman = renderPage(pages.find((item) => item.id === "bread-pullman-loaf"), "en");
  assert.match(pullman, /domed top/);
  assert.equal(pullman.includes("square"), false);
  const focaccia = renderPage(pages.find((item) => item.id === "bread-sourdough-focaccia"), "en");
  assert.match(focaccia, /81\.8%/);
  const wheat = renderPage(pages.find((item) => item.id === "bread-whole-wheat-sourdough"), "en");
  assert.match(wheat, /84%/);
  assert.match(wheat, /The photo shows oats on top/);
  assert.match(wheat, /crust in the photo/);
});

test("bread page intros stay under 50% similar", () => {
  const group = pages.filter((page) => page.category === "bread" && page.kind === "tool");
  const payload = {};
  for (const lang of ["en", "zh-cn", "zh-tw"]) {
    payload[lang] = group.map((page) => visibleIntro(page, lang));
  }
  const script = `
import json, difflib, sys
data = json.load(sys.stdin)
for lang, texts in data.items():
    best = 0.0
    for i, a in enumerate(texts):
        for b in texts[i+1:]:
            ratio = difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()
            if ratio > best:
                best = ratio
    print(f"bread {lang} {best:.4f}")
    if best >= 0.50:
        sys.exit(1)
`;
  const result = spawnSync("python3", ["-c", script], { input: JSON.stringify(payload), encoding: "utf8" });
  if (result.stdout) console.log(result.stdout.trim());
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});

test("batch 9 guides keep the method, photo, and ball defaults together", () => {
  const cases = [
    ["bread-overnight-white", "/assets/overnight-white.webp", "Mateusz Feliksik", "Pexels", 1, 871.3, "871.3"],
    ["bread-soft-rolls", "/assets/soft-rolls.webp", "Güneş", "Pexels", 12, 70, "70"],
    ["bread-sourdough-sandwich", "/assets/sourdough-sandwich.webp", "Polina Tankilevitch", "Pexels", 1, 940, "940"],
    ["bread-sourdough-baguette", "/assets/sourdough-baguette.webp", "jules / stonesoup", "CC BY 2.0", 4, 237.5, "237.5"],
    ["bread-seeded-sourdough", "/assets/seeded-sourdough.webp", "Jana Ohajdova", "Pexels", 1, 1021, "1021"],
  ];
  for (const [id, photo, photographer, license, balls, grams, shown] of cases) {
    const page = pages.find((item) => item.id === id);
    assert.equal(page.preset.balls, balls, id);
    assert.equal(page.preset.gramsPerBall, grams, id);
    for (const lang of ["en", "zh-cn", "zh-tw"]) {
      const html = renderPage(page, lang);
      assert.match(html, new RegExp(`src="${photo}"`), `${id} ${lang}`);
      assert.match(html, new RegExp(photographer), `${id} ${lang}`);
      assert.match(html, new RegExp(license.replaceAll(".", "\\.")), `${id} ${lang}`);
      assert.match(html, /data-template="/, `${id} ${lang}`);
      assert.match(html, /id="download-pdf"/, `${id} ${lang}`);
      assert.match(html, /class="method"/, `${id} ${lang}`);
      assert.match(html, new RegExp(shown), `${id} ${lang}`);
      const method = html.slice(html.indexOf('class="method"'), html.indexOf('class="related"'));
      assert.equal(method.replace(/<[^>]+>/g, "").includes("{{"), false, `${id} ${lang}`);
      assert.equal(html.includes("心裡"), false, `${id} ${lang}`);
      const payload = pdfPayload(page, lang);
      const pdfText = [payload.method.lead, payload.method.leadTemplate || "", ...payload.method.steps.flatMap((step) => [step.body, step.bodyTemplate || ""])].join("\n");
      assert.equal(/The photo|In the photo|in the photo|照片/.test(pdfText), false, `${id} ${lang} pdf photo`);
      if (lang === "en") {
        assert.match(html, /For illustration only\./, id);
        assert.match(html, /Currently /, id);
      }
      if (lang === "zh-cn") assert.match(html, /示意图。/, id);
      if (lang === "zh-tw") assert.match(html, /示意圖。/, id);
    }
    const tw = renderPage(page, "zh-tw");
    assert.match(tw, /速發酵母/, id);
    assert.equal(tw.includes("即發酵母"), false, id);
  }
});

test("flour at 1000 keeps pan defaults and follows yeast, seeds, and rounding", () => {
  const focaccia = pages.find((page) => page.id === "bread-sourdough-focaccia");
  const wheat = pages.find((page) => page.id === "bread-whole-wheat-sourdough");
  const pullman = pages.find((page) => page.id === "bread-pullman-loaf");
  const seeded = pages.find((page) => page.id === "bread-seeded-sourdough");
  const overnight = pages.find((page) => page.id === "bread-overnight-white");
  const buns = pages.find((page) => page.id === "bread-hot-dog-buns");
  const doubled = (page) => ({ ...page.preset, flour: 1000 });
  const panOf = (page, title) => doughGuides[page.id].en.steps.find((step) => step.title === title).body;
  const focacciaPan = fillAmounts(panOf(focaccia, "Pan"), recipeFor(doubled(focaccia)), doubled(focaccia));
  assert.match(focacciaPan, /default 1012\.5 g uses a rimmed tray about 30 cm long and 20 cm wide/);
  assert.equal(/tray about 30 cm long and 20 cm wide suits this 2025/.test(focacciaPan), false);
  const wheatPan = fillAmounts(panOf(wheat, "Shape"), recipeFor(doubled(wheat)), doubled(wheat));
  assert.match(wheatPan, /default 1046 g uses a 23 by 13 by 8 cm loaf pan/);
  assert.equal(/suits this 2092/.test(wheatPan), false);
  const pullmanPan = fillAmounts(panOf(pullman, "Pan"), recipeFor(doubled(pullman)), doubled(pullman));
  assert.match(pullmanPan, /default 845 g/);
  assert.match(pullmanPan, /holds about 900 g/);
  assert.match(pullmanPan, /1690 g/);
  const seeds = fillAmounts(doughGuides[seeded.id].en.steps[0].body, recipeFor(doubled(seeded)), doubled(seeded));
  assert.match(seeds, /160 g of seeds/);
  assert.match(seeds, /in 160 g/);
  const withYeast = { ...focaccia.preset, flour: 1000, yeast: 1 };
  const yeastRecipe = recipeFor(withYeast);
  const lead = fillAmounts(doughGuides[focaccia.id].en.lead, yeastRecipe, withYeast);
  const mix = fillAmounts(doughGuides[focaccia.id].en.steps.find((step) => step.title === "Mix").body, yeastRecipe, withYeast);
  assert.equal(lead.includes("no yeast"), false);
  assert.match(lead, new RegExp(`${formatAmount(yeastRecipe.yeast)} g yeast`));
  assert.match(mix, new RegExp(`${formatAmount(yeastRecipe.yeast)} g instant yeast`));
  const withStarter = { ...buns.preset, flour: 1000, starter: 20 };
  const starterRecipe = recipeFor(withStarter);
  const bunLead = fillAmounts(doughGuides[buns.id].en.lead, starterRecipe, withStarter);
  const bunMix = fillAmounts(doughGuides[buns.id].en.steps[0].body, starterRecipe, withStarter);
  assert.match(bunLead, new RegExp(`${formatAmount(starterRecipe.starter)} g starter`));
  assert.match(bunMix, new RegExp(`${formatAmount(starterRecipe.starter)} g starter`));
  const flourMode = recipeFor({ ...overnight.preset, mode: "flour" });
  const ballMode = recipeFor({ ...overnight.preset, mode: "balls" });
  assert.equal(formatAmount(flourMode.total), formatAmount(ballMode.total));
  assert.equal(formatAmount(flourMode.total), "871.3");
  const piece = fillAmounts("{{piece}}", recipeFor(buns.preset), buns.preset);
  assert.equal(piece, "82.6");
  const baguette = doughGuides["bread-sourdough-baguette"].en;
  assert.match(baguette.caption, /three/i);
  assert.equal(baguette.caption.includes("{{"), false);
  assert.equal(baguette.steps.some((step) => /photo shows \{\{/.test(step.body)), false);
});

test("batch 10 guides keep the method, photo, and ball defaults together", () => {
  const cases = [
    ["bread-high-hydration-sourdough", "/assets/high-hydration-sourdough.webp", "Virtual-Pano", "CC BY-SA 4.0", 1, 1035, "86.4", "default 1035 g uses a round lidded pot about 24 cm across and 11 cm high"],
    ["bread-olive-sourdough", "/assets/olive-sourdough.webp", "Neil Conway", "CC BY 2.0", 1, 970, "74.5", "970 g of dough plus 100 g of olives"],
    ["bread-miche", "/assets/miche.webp", "Chris R. Sims", "CC BY-SA 4.0", 1, 1950, "79.5", "default 1950 g uses a round lidded pot about 28 cm across and 12 cm high"],
    ["bread-sourdough-ciabatta", "/assets/sourdough-ciabatta.webp", "Key West Wedding Photography", "CC BY 2.0", 4, 255.3, "83.6", "default 1021 g uses a rimmed tray about 40 cm long, 30 cm wide, and 2 cm high"],
    ["bread-poolish-baguette", "/assets/poolish-baguette.webp", "Ivan J. Long", "Pexels", 4, 254, "72.5", "default 1016 g uses a rimmed tray about 40 cm long, 30 cm wide, and 2 cm high"],
  ];
  for (const [id, photo, photographer, license, balls, grams, effective, pan] of cases) {
    const page = pages.find((item) => item.id === id);
    assert.equal(page.preset.balls, balls, id);
    assert.equal(page.preset.gramsPerBall, grams, id);
    for (const lang of ["en", "zh-cn", "zh-tw"]) {
      const html = renderPage(page, lang);
      assert.match(html, new RegExp(`src="${photo}"`), `${id} ${lang}`);
      assert.match(html, new RegExp(photographer), `${id} ${lang}`);
      assert.match(html, new RegExp(license.replaceAll(".", "\\.")), `${id} ${lang}`);
      assert.match(html, /data-template="/, `${id} ${lang}`);
      assert.match(html, /id="download-pdf"/, `${id} ${lang}`);
      assert.match(html, /class="method"/, `${id} ${lang}`);
      assert.match(html, new RegExp(effective), `${id} ${lang}`);
      assert.equal(html.includes("心裡"), false, `${id} ${lang}`);
      const method = html.slice(html.indexOf('class="method"'), html.indexOf('class="related"'));
      assert.equal(method.replace(/<[^>]+>/g, "").includes("{{"), false, `${id} ${lang}`);
      const payload = pdfPayload(page, lang);
      const pdfText = [payload.method.lead, payload.method.leadTemplate || "", ...payload.method.steps.flatMap((step) => [step.body, step.bodyTemplate || ""])].join("\n");
      assert.equal(/The photo|In the photo|in the photo|照片/.test(pdfText), false, `${id} ${lang} pdf photo`);
      if (lang === "en") {
        assert.match(html, /For illustration only\./, id);
        assert.match(method, new RegExp(pan.replaceAll(".", "\\.")), id);
        assert.match(html, /Currently /, id);
        assert.equal(method.includes("The calculator opens at"), false, id);
        assert.match(method, /g starter|g poolish/, id);
        if (page.preset.yeast > 0) assert.match(method, /g yeast/, id);
        else assert.equal(/\b0 g yeast\b/.test(method), false, id);
      }
      if (lang === "zh-cn") {
        assert.match(html, /示意图。/, id);
        assert.match(html, /目前是/, id);
        assert.equal(html.includes("示意圖"), false, id);
        assert.equal(html.includes("默认是"), false, id);
        assert.equal(html.includes("打开时"), false, id);
      }
      if (lang === "zh-tw") {
        assert.match(html, /示意圖。/, id);
        assert.match(html, /目前是/, id);
        assert.equal(html.includes("示意图"), false, id);
        assert.equal(method.includes("預設是"), false, id);
        assert.equal(html.includes("打開時"), false, id);
      }
    }
    const tw = renderPage(page, "zh-tw");
    assert.match(tw, /速發酵母/, id);
    assert.equal(tw.includes("即發酵母"), false, id);
  }
  const ciabatta = doughGuides["bread-sourdough-ciabatta"].en;
  assert.match(ciabatta.caption, /four/);
  assert.equal(ciabatta.caption.includes("{{"), false);
  const baguette = doughGuides["bread-poolish-baguette"].en;
  assert.match(baguette.caption, /three/);
  assert.match(baguette.caption, /This batch makes four\./);
  assert.equal(baguette.caption.includes("{{"), false);
  assert.match(doughGuides["bread-poolish-baguette"]["zh-cn"].caption, /这一炉做四根。/);
  assert.match(doughGuides["bread-poolish-baguette"]["zh-tw"].caption, /這一爐做四根。/);
  assert.match(renderPage(pages.find((item) => item.id === "bread-poolish-baguette"), "en"), /Resized and converted to WebP/);
  assert.match(renderPage(pages.find((item) => item.id === "bread-poolish-baguette"), "zh-cn"), /已缩小并转为 WebP/);
  assert.match(renderPage(pages.find((item) => item.id === "bread-poolish-baguette"), "zh-tw"), /已縮小並轉為 WebP/);
  assert.match(renderPage(pages.find((item) => item.id === "bread-poolish-baguette"), "en"), /class="tall"/);
});

test("batch 10 at flour 1000 keeps pan defaults and scales olives, starter, and yeast", () => {
  const doubled = (page, flour = 1000) => ({ ...page.preset, flour });
  const body = (id, title) => doughGuides[id].en.steps.find((step) => step.title === title).body;
  const filled = (id, title, flour) => {
    const page = pages.find((item) => item.id === id);
    const preset = doubled(page, flour);
    return fillAmounts(body(id, title), recipeFor(preset), preset);
  };
  const high = filled("bread-high-hydration-sourdough", "Shape", 1000);
  assert.match(high, /default 1035 g uses a round lidded pot about 24 cm across and 11 cm high/);
  assert.equal(/24 cm across and 11 cm high suits this 2070/.test(high), false);
  const olives = filled("bread-olive-sourdough", "Olives", 1000);
  assert.match(olives, /200 g of pitted/);
  const oliveShape = filled("bread-olive-sourdough", "Shape", 1000);
  assert.match(oliveShape, /970 g of dough plus 100 g of olives/);
  assert.match(oliveShape, /1940 g of dough plus 200 g of olives/);
  const miche = filled("bread-miche", "Shape", 2000);
  assert.match(miche, /default 1950 g uses a round lidded pot about 28 cm across and 12 cm high/);
  assert.equal(/28 cm across and 12 cm high suits this 3900/.test(miche), false);
  const ciabatta = filled("bread-sourdough-ciabatta", "Cut", 1000);
  assert.match(ciabatta, /default 1021 g uses a rimmed tray about 40 cm long, 30 cm wide, and 2 cm high/);
  assert.match(ciabatta, /510\.5 g/);
  const poolishPage = pages.find((item) => item.id === "bread-poolish-baguette");
  const poolishPreset = doubled(poolishPage);
  const poolishRecipe = recipeFor(poolishPreset);
  const poolishLead = fillAmounts(doughGuides[poolishPage.id].en.lead, poolishRecipe, poolishPreset);
  const poolishMix = fillAmounts(body(poolishPage.id, "Mix"), poolishRecipe, poolishPreset);
  assert.match(poolishLead, /330 g poolish/);
  assert.match(poolishLead, /2 g yeast/);
  assert.match(poolishMix, /330 g poolish/);
  assert.match(poolishMix, /2 g instant yeast/);
  const tray = filled("bread-poolish-baguette", "Shape", 1000);
  assert.match(tray, /default 1016 g uses a rimmed tray about 40 cm long, 30 cm wide, and 2 cm high/);
  const withYeast = { ...pages.find((item) => item.id === "bread-high-hydration-sourdough").preset, flour: 1000, yeast: 0.5 };
  const yeastRecipe = recipeFor(withYeast);
  const yeastLead = fillAmounts(doughGuides["bread-high-hydration-sourdough"].en.lead, yeastRecipe, withYeast);
  const yeastMix = fillAmounts(body("bread-high-hydration-sourdough", "Mix"), yeastRecipe, withYeast);
  assert.match(yeastLead, new RegExp(`${formatAmount(yeastRecipe.yeast)} g yeast`));
  assert.match(yeastMix, new RegExp(`${formatAmount(yeastRecipe.yeast)} g instant yeast`));
  const ciabattaPage = pages.find((item) => item.id === "bread-sourdough-ciabatta");
  assert.equal(formatAmount(recipeFor({ ...ciabattaPage.preset, mode: "flour" }).total), "1021");
  assert.equal(ciabattaPage.preset.gramsPerBall, 255.3);
  const overnightPage = pages.find((item) => item.id === "bread-overnight-white");
  assert.equal(formatAmount(recipeFor({ ...overnightPage.preset, mode: "flour" }).total), "871.3");
  assert.equal(overnightPage.preset.gramsPerBall, 871.3);
});

test("batch 11 guides keep the method, photo, and ball defaults together", () => {
  const cases = [
    ["bread-low-hydration-sourdough", "/assets/low-hydration-sourdough.webp", "cogdogblog", "Public domain", 1, 920, "65.5", "default 920 g uses a round lidded pot about 24 cm across and 11 cm high"],
    ["bread-pain-de-campagne", "/assets/pain-de-campagne.webp", "Zantastik", "CC BY-SA 3.0", 1, 995, "75.1", "default 995 g uses a round lidded pot about 24 cm across and 11 cm high"],
    ["bread-sourdough-rolls", "/assets/sourdough-rolls.webp", "3268zauber", "CC BY-SA 3.0", 8, 117.5, "69.1", "default 940 g uses a rimmed tray about 40 cm long, 30 cm wide, and 2 cm high"],
    ["bread-sourdough-pizza", "/assets/sourdough-pizza.webp", "jeffreyw", "CC BY 2.0", 5, 192.5, "72.7", "default 962.5 g uses a baking stone or tray about 40 cm across"],
    ["bread-hard-rolls", "/assets/hard-rolls.webp", "Daniel Sone", "Public domain", 8, 100.5, "58%", "default 804 g uses a rimmed tray about 40 cm long, 30 cm wide, and 2 cm high"],
  ];
  for (const [id, photo, photographer, license, balls, grams, shown, pan] of cases) {
    const page = pages.find((item) => item.id === id);
    assert.equal(page.preset.balls, balls, id);
    assert.equal(page.preset.gramsPerBall, grams, id);
    for (const lang of ["en", "zh-cn", "zh-tw"]) {
      const html = renderPage(page, lang);
      assert.match(html, new RegExp(`src="${photo}"`), `${id} ${lang}`);
      assert.match(html, new RegExp(photographer.replaceAll(".", "\\.")), `${id} ${lang}`);
      if (license === "Public domain") {
        if (lang === "en") assert.match(html, /Public domain/, id);
        if (lang === "zh-cn") assert.match(html, /公有领域/, id);
        if (lang === "zh-tw") assert.match(html, /公有領域/, id);
      } else {
        assert.match(html, new RegExp(license.replaceAll(".", "\\.")), `${id} ${lang}`);
      }
      assert.match(html, /data-template="/, `${id} ${lang}`);
      assert.match(html, new RegExp(shown.replaceAll(".", "\\.")), `${id} ${lang}`);
      const method = html.slice(html.indexOf('class="method"'), html.indexOf('class="related"'));
      assert.equal(method.replace(/<[^>]+>/g, "").includes("{{"), false, `${id} ${lang}`);
      if (lang === "en") assert.match(method, new RegExp(pan.replaceAll(".", "\\.")), `${id} pan`);
      const payload = pdfPayload(page, lang);
      const pdfText = [payload.method.lead, payload.method.leadTemplate || "", ...payload.method.steps.flatMap((step) => [step.body, step.bodyTemplate || ""])].join("\n");
      assert.equal(/The photo|In the photo|照片/.test(pdfText), false, `${id} ${lang} pdf photo`);
      if (lang === "en") {
        assert.match(html, /For illustration only\./, id);
        assert.match(html, /Currently /, id);
        assert.equal(/\b0 g yeast\b/.test(method), false, id);
        assert.equal(/\b0 g starter\b/.test(method), false, id);
      }
      if (lang === "zh-cn") {
        assert.match(html, /示意图。/, id);
        assert.match(html, /目前是/, id);
        assert.equal(html.includes("默认是"), false, id);
      }
      if (lang === "zh-tw") {
        assert.match(html, /示意圖。/, id);
        assert.match(html, /目前是/, id);
        assert.equal(method.includes("預設是"), false, id);
      }
    }
  }
  const low = pages.find((item) => item.id === "bread-low-hydration-sourdough");
  const one = fillAmounts(doughGuides[low.id].en.lead, recipeFor(low.preset), low.preset);
  const manyPreset = { ...low.preset, balls: 2 };
  const many = fillAmounts(doughGuides[low.id].en.lead, recipeFor(manyPreset), manyPreset);
  assert.match(one, /One firm sourdough loaf/);
  assert.match(many, /Firm sourdough loaves/);
  assert.equal(one.includes("Firm sourdough loaves"), false);
  const rolls = doughGuides["bread-sourdough-rolls"].en;
  assert.match(rolls.caption, /eight/);
  assert.equal(rolls.caption.includes("{{"), false);
  const pizza = doughGuides["bread-sourdough-pizza"].en;
  assert.match(pizza.caption, /one pizza/i);
  assert.match(pizza.caption, /five/);
  assert.match(renderPage(pages.find((item) => item.id === "bread-hard-rolls"), "zh-tw"), /速發酵母/);
  const rollsPage = pages.find((item) => item.id === "bread-sourdough-rolls");
  const rollsLead = fillAmounts(doughGuides[rollsPage.id].en.lead, recipeFor(rollsPage.preset), rollsPage.preset);
  assert.match(rollsLead, /and 10 g salt, 940 g of dough/);
  const noStarter = { ...rollsPage.preset, starter: 0 };
  const noStarterLead = fillAmounts(doughGuides[rollsPage.id].en.lead, recipeFor(noStarter), noStarter);
  const noStarterStep = fillAmounts(doughGuides[rollsPage.id].en.steps[0].body, recipeFor(noStarter), noStarter);
  assert.equal(/\b0 g starter\b/.test(noStarterLead), false);
  assert.equal(noStarterStep.trim(), "");
  const hard = pages.find((item) => item.id === "bread-hard-rolls");
  const hardMix = fillAmounts(doughGuides[hard.id]["zh-tw"].steps[0].body, recipeFor(hard.preset), hard.preset);
  assert.match(hardMix, /10 克鹽和 4 克速發酵母/);
  const overnight = pages.find((item) => item.id === "bread-overnight-white");
  const noYeast = { ...overnight.preset, yeast: 0 };
  const overnightMix = fillAmounts(doughGuides[overnight.id]["zh-cn"].steps[0].body, recipeFor(noYeast), noYeast);
  assert.equal(overnightMix.includes("0 克即发酵母"), false);
  const poolish = pages.find((item) => item.id === "bread-poolish-baguette");
  const noPoolish = { ...poolish.preset, starter: 0 };
  const poolishStep = fillAmounts(doughGuides[poolish.id].en.steps[0].body, recipeFor(noPoolish), noPoolish);
  assert.equal(poolishStep.trim(), "");
  assert.equal(doughGuides["bread-sourdough-ciabatta"].en.steps.find((step) => step.title === "Cut").body.includes("larger tray"), false);
  const pizzaDivide = fillAmounts(doughGuides["bread-sourdough-pizza"].en.steps.find((step) => step.title === "Divide").body, recipeFor(pages.find((item) => item.id === "bread-sourdough-pizza").preset), pages.find((item) => item.id === "bread-sourdough-pizza").preset);
  assert.match(pizzaDivide, /refrigerate the covered balls/);
  assert.match(pizzaDivide, /until they stretch without springing back, usually 1\.5 to 3 hours/);
  assert.match(pizzaDivide, /Then stretch each ball/);
});

test("built pages do not leave raw templates in the head or visible text", () => {
  for (const page of pages) {
    for (const lang of ["en", "zh-cn", "zh-tw"]) {
      const html = renderPage(page, lang);
      assertNoRawTemplates(html, `${page.id} ${lang}`);
    }
  }
  const expect = [
    ["bread-sandwich-loaf", "en", "full 840 g"],
    ["bread-sandwich-loaf", "zh-tw", "整團 840 克"],
    ["bread-pullman-loaf", "en", "845 g of dough"],
    ["bread-pullman-loaf", "zh-cn", "放入 845 克"],
    ["bread-soft-rolls", "en", "12 rounds of 70 g"],
    ["bread-soft-rolls", "zh-tw", "這一爐是 12 個軟餐包，每個 70 克"],
    ["bread-sourdough-focaccia", "en", "Spread all 1012.5 g"],
    ["bread-sourdough-focaccia", "zh-cn", "1012.5 克全部铺进"],
  ];
  for (const [id, lang, snippet] of expect) {
    const html = renderPage(pages.find((item) => item.id === id), lang);
    const head = html.slice(0, html.indexOf("</head>"));
    assert.ok(head.includes(snippet), `${id} ${lang} ${snippet}`);
  }
});

test("zero main leavening does not promise the dough will grow", () => {
  const growth =
    /\b(?:grow(?:n|s|ing)?|doubl(?:e|ed|es|ing)|puff(?:y|ier|s|ed|ing)?|balloon(?:s|ed|ing)?|ris(?:e|es|en|ing)|proof(?:s|ed|ing)?)\b|胀起|脹起|发到|發到|发起来|發起來|两倍|兩倍|蓬松|蓬鬆|鼓出|略微鼓|胀得|脹得/;
  const badPct =
    /酵母只有\s*0%|酵母有\s*0%|酸种有\s*0%|酸種有\s*0%|酸种又只有\s*0%|酸種又只有\s*0%|With (?:only )?0%\s*(?:yeast|starter)|only 0%\s*yeast|The 0%\s*yeast/i;
  const reminderRe =
    /Without (?:yeast|starter) the dough will not rise\.|没有酵母，面团不会发起。|沒有酵母，麵團不會發起。|没有酸种，面团不会发起。|沒有酸種，麵團不會發起。/g;
  const targets = pages.filter((page) => page.preset && page.kind === "tool" && (page.category === "bread" || page.category === "pizza"));
  assert.ok(targets.length >= 40);
  for (const page of targets) {
    const mainStarter = (page.preset.starter ?? 0) > 0 && (page.preset.yeast ?? 0) === 0;
    const preset = { ...page.preset, ...(mainStarter ? { starter: 0 } : { yeast: 0 }) };
    const recipe = recipeFor(preset);
    const zeroPage = { ...page, preset };
    for (const lang of ["en", "zh-cn", "zh-tw"]) {
      const parts = [...page.intro[lang]];
      if (!page.intro[lang].includes(page.description[lang])) parts.push(page.description[lang]);
      const guide = doughGuides[page.id];
      if (guide) parts.push(guide[lang].lead, ...guide[lang].steps.map((step) => step.body));
      const filled = parts.map((text) => fillAmounts(text, recipe, preset)).join("\n");
      const scrubbed = filled.replace(reminderRe, "");
      assert.equal(growth.test(scrubbed), false, `${page.id} ${lang} ${scrubbed.match(growth)?.[0]}`);
      assert.equal(badPct.test(scrubbed), false, `${page.id} ${lang} percent`);
      const html = renderPage(zeroPage, lang);
      const methodAt = html.indexOf('class="method"');
      if (methodAt >= 0) {
        const method = html.slice(methodAt, html.indexOf('class="related"')).replace(/<figure[\s\S]*?<\/figure>/, "");
        const visible = method.replace(/<[^>]+>/g, " ");
        assert.equal((visible.match(reminderRe) || []).length, 1, `${page.id} ${lang} web reminders`);
        const methodScrub = visible.replace(reminderRe, "");
        assert.equal(growth.test(methodScrub), false, `${page.id} ${lang} html ${methodScrub.match(growth)?.[0]}`);
        assert.equal(badPct.test(methodScrub), false, `${page.id} ${lang} html percent`);
      }
      const payload = pdfPayload(zeroPage, lang);
      if (payload?.method) {
        const pdfText = [payload.method.lead, ...payload.method.steps.map((step) => step.body)].join("\n");
        assert.equal((pdfText.match(reminderRe) || []).length, 1, `${page.id} ${lang} pdf reminders`);
        const pdfScrub = pdfText.replace(reminderRe, "");
        assert.equal(growth.test(pdfScrub), false, `${page.id} ${lang} pdf ${pdfScrub.match(growth)?.[0]}`);
        assert.equal(badPct.test(pdfScrub), false, `${page.id} ${lang} pdf percent`);
      }
    }
  }
});

test("batch 12 guides keep the method, photo, and ball defaults together", () => {
  const cases = [
    ["pizza-thin-crust", "/assets/thin-crust-pizza.webp", "jeffreyw", "CC BY 2.0", 4, 200, "508.3", "default 800 g uses a baking stone or tray about 40 cm across"],
    ["pizza-same-day", "/assets/same-day-pizza.webp", "jeffreyw", "CC BY 2.0", 4, 250, "605", "default 1000 g uses a baking stone or tray about 40 cm across"],
    ["pizza-cold-ferment", "/assets/cold-ferment-pizza.webp", "Jon Sullivan", "Public domain", 4, 250, "591.9", "default 1000 g uses a baking stone or tray about 40 cm across"],
    ["bread-sourdough-pita", "/assets/sourdough-pita.webp", "Calvin Neonardi", "CC BY-SA 3.0", 8, 93.4, "68.2", "default 747.2 g uses a baking stone or tray about 40 cm across"],
    ["bread-batard", "/assets/batard.webp", "Do An Ngon Qua", "CC BY-SA 4.0", 1, 980, "76.4", "default 980 g uses an oval lidded pot about 30 cm long"],
  ];
  for (const [id, photo, photographer, license, balls, grams, shown, pan] of cases) {
    const page = pages.find((item) => item.id === id);
    assert.equal(page.preset.balls, balls, id);
    assert.equal(page.preset.gramsPerBall, grams, id);
    for (const lang of ["en", "zh-cn", "zh-tw"]) {
      const html = renderPage(page, lang);
      assert.match(html, new RegExp(`src="${photo}"`), `${id} ${lang}`);
      assert.match(html, new RegExp(photographer.replaceAll(".", "\\.")), `${id} ${lang}`);
      if (license === "Public domain") {
        if (lang === "en") assert.match(html, /Public domain/, id);
        if (lang === "zh-cn") assert.match(html, /公有领域/, id);
        if (lang === "zh-tw") assert.match(html, /公有領域/, id);
      } else {
        assert.match(html, new RegExp(license.replaceAll(".", "\\.")), `${id} ${lang}`);
      }
      assert.match(html, /data-template="/, `${id} ${lang}`);
      assert.match(html, new RegExp(shown.replaceAll(".", "\\.")), `${id} ${lang}`);
      const method = html.slice(html.indexOf('class="method"'), html.indexOf('class="related"'));
      assert.equal(method.replace(/<[^>]+>/g, "").includes("{{"), false, `${id} ${lang}`);
      if (lang === "en") assert.match(method, new RegExp(pan.replaceAll(".", "\\.")), `${id} pan`);
      const payload = pdfPayload(page, lang);
      const pdfText = [payload.method.lead, payload.method.leadTemplate || "", ...payload.method.steps.flatMap((step) => [step.body, step.bodyTemplate || ""])].join("\n");
      assert.equal(/The photo|In the photo|照片/.test(pdfText), false, `${id} ${lang} pdf photo`);
      if (lang === "en") {
        assert.match(html, /For illustration only\./, id);
        assert.match(html, /Currently /, id);
        assert.equal(/\b0 g yeast\b/.test(method), false, id);
        assert.equal(/\b0 g starter\b/.test(method), false, id);
      }
      if (lang === "zh-cn") {
        assert.match(html, /示意图。/, id);
        assert.match(html, /目前是/, id);
        assert.equal(html.includes("默认是"), false, id);
      }
      if (lang === "zh-tw") {
        assert.match(html, /示意圖。/, id);
        assert.match(html, /目前是/, id);
        assert.equal(method.includes("預設是"), false, id);
      }
    }
  }
  const thin = pages.find((item) => item.id === "pizza-thin-crust");
  const thinLead = fillAmounts(doughGuides[thin.id].en.lead, recipeFor(thin.preset), thin.preset);
  assert.match(thinLead, /and 2 g yeast/);
  assert.equal(/\b0 g starter\b/.test(thinLead), false);
  const batard = pages.find((item) => item.id === "bread-batard");
  const one = fillAmounts(doughGuides[batard.id].en.lead, recipeFor(batard.preset), batard.preset);
  assert.match(one, /One oval sourdough loaf/);
  const many = fillAmounts(doughGuides[batard.id].en.lead, recipeFor({ ...batard.preset, balls: 2 }), { ...batard.preset, balls: 2 });
  assert.match(many, /Oval sourdough loaves/);
  assert.match(doughGuides["bread-batard"].en.steps.find((step) => step.title === "Bake").body, /paper and all/);
  assert.match(doughGuides["bread-sourdough-pita"].en.caption, /eight/);
  assert.match(doughGuides["pizza-cold-ferment"].en.caption, /one dough ball/);
  assert.match(doughGuides["pizza-cold-ferment"].en.caption, /four/);
});

test("batch 13 guides keep the method, photo, and ball defaults together", () => {
  const cases = [
    ["bread-ficelle", "/assets/ficelle.webp", "Nono64", "CC BY-SA 3.0", 4, 172.8, "691.2", "default 691.2 g uses a baking stone or tray about 40 cm long"],
    ["bread-schiacciata", "/assets/schiacciata.webp", "PilotChicago", "CC BY-SA 4.0", 1, 863, "863", "default 863 g uses a rimmed tray about 40 cm long and 30 cm wide"],
    ["bread-pane-pugliese", "/assets/pane-pugliese.webp", "Alice Wiegand", "CC BY-SA 4.0", 1, 990, "78.2", "default 990 g uses a round lidded pot about 24 cm across"],
    ["bread-filone", "/assets/filone.webp", "Karen and Brad Emerson", "CC BY 2.0", 1, 853.5, "853.5", "default 853.5 g uses a baking stone or tray about 40 cm long"],
    ["bread-spelt-loaf", "/assets/spelt-loaf.webp", "adactio", "CC BY 2.0", 1, 864, "864", "default 864 g uses a loaf pan about 23 cm long, 13 cm wide, and 7 cm high"],
    ["pizza-sourdough", "/assets/sourdough-pizza-dough.webp", "Veganbaking.net from USA", "CC BY-SA 2.0", 4, 270, "72.7", "default 1080 g uses a baking stone or tray about 40 cm across"],
  ];
  for (const [id, photo, photographer, license, balls, grams, shown, pan] of cases) {
    const page = pages.find((item) => item.id === id);
    assert.equal(page.preset.balls, balls, id);
    assert.equal(page.preset.gramsPerBall, grams, id);
    for (const lang of ["en", "zh-cn", "zh-tw"]) {
      const html = renderPage(page, lang);
      assert.match(html, new RegExp(`src="${photo}"`), `${id} ${lang}`);
      assert.match(html, new RegExp(photographer.replaceAll(".", "\\.")), `${id} ${lang}`);
      assert.match(html, new RegExp(license.replaceAll(".", "\\.")), `${id} ${lang}`);
      assert.match(html, /data-template="/, `${id} ${lang}`);
      assert.match(html, new RegExp(shown.replaceAll(".", "\\.")), `${id} ${lang}`);
      const method = html.slice(html.indexOf('class="method"'), html.indexOf('class="related"'));
      assert.equal(method.replace(/<[^>]+>/g, "").includes("{{"), false, `${id} ${lang}`);
      if (lang === "en") assert.match(method, new RegExp(pan.replaceAll(".", "\\.")), `${id} pan`);
      const payload = pdfPayload(page, lang);
      const pdfText = [payload.method.lead, payload.method.leadTemplate || "", ...payload.method.steps.flatMap((step) => [step.body, step.bodyTemplate || ""])].join("\n");
      assert.equal(/The photo|In the photo|照片/.test(pdfText), false, `${id} ${lang} pdf photo`);
      if (lang === "en") {
        assert.match(html, /For illustration only\./, id);
        assert.match(html, /Currently /, id);
        assert.equal(/\b0 g yeast\b/.test(method), false, id);
        assert.equal(/\b0 g starter\b/.test(method), false, id);
      }
      if (lang === "zh-cn") {
        assert.match(html, /示意图。/, id);
        assert.match(html, /目前是/, id);
        assert.equal(html.includes("默认是"), false, id);
      }
      if (lang === "zh-tw") {
        assert.match(html, /示意圖。/, id);
        assert.match(html, /目前是/, id);
        assert.equal(method.includes("預設是"), false, id);
      }
    }
  }
  const ficelle = pages.find((item) => item.id === "bread-ficelle");
  const one = fillAmounts(doughGuides[ficelle.id].en.lead, recipeFor({ ...ficelle.preset, balls: 1 }), { ...ficelle.preset, balls: 1 });
  const many = fillAmounts(doughGuides[ficelle.id].en.lead, recipeFor(ficelle.preset), ficelle.preset);
  assert.match(one, /One thin ficelle/);
  assert.match(many, /Thin ficelles/);
  assert.match(many, /and 3\.2 g yeast/);
  assert.equal(/\b0 g starter\b/.test(many), false);
  const pugliese = pages.find((item) => item.id === "bread-pane-pugliese");
  const puglieseLead = fillAmounts(doughGuides[pugliese.id].en.lead, recipeFor(pugliese.preset), pugliese.preset);
  assert.match(puglieseLead, /and 10 g salt/);
  assert.equal(/\b0 g yeast\b/.test(puglieseLead), false);
  assert.match(doughGuides["bread-pane-pugliese"].en.steps.find((step) => step.title === "Bake").body, /paper and all/);
  const pizza = pages.find((item) => item.id === "pizza-sourdough");
  const pizzaMany = fillAmounts(doughGuides[pizza.id]["zh-cn"].steps[0].body, recipeFor(pizza.preset), pizza.preset);
  assert.match(pizzaMany, /112\.2 克/);
  const schiacciata = pages.find((item) => item.id === "bread-schiacciata");
  const panTitle = { en: "Pan", "zh-cn": "入盘", "zh-tw": "入盤" };
  const sheetCases = [
    [{ flour: 1000, balls: 1 }, "2", "863", true],
    [{ flour: 1000, balls: 3 }, "3", "575.3", false],
  ];
  for (const [overrides, count, grams, split] of sheetCases) {
    const preset = { ...schiacciata.preset, ...overrides };
    const recipe = recipeFor(preset);
    assert.equal(formatAmount(recipe.total), "1726", `${count} total`);
    const page = { ...schiacciata, preset };
    for (const lang of ["en", "zh-cn", "zh-tw"]) {
      const guide = doughGuides[schiacciata.id][lang];
      const lead = fillAmounts(guide.lead, recipe, preset);
      const panSource = guide.steps.find((step) => step.title === panTitle[lang]).body;
      const pan = fillAmounts(panSource, recipe, preset);
      assert.match(lead, new RegExp(`${count}`), `${lang} ${count} lead count`);
      assert.match(lead, new RegExp(grams.replace(".", "\\.")), `${lang} ${count} lead grams`);
      assert.match(pan, new RegExp(`${count}`), `${lang} ${count} pan count`);
      assert.match(pan, new RegExp(grams.replace(".", "\\.")), `${lang} ${count} pan grams`);
      assert.equal(/950/.test(pan), split, `${lang} ${count} split note`);
      assert.equal(/all 1726|1726 克全部/.test(pan), false, `${lang} ${count} all`);
      const payload = pdfPayload(page, lang);
      assert.equal(payload.method.lead, lead, `${lang} ${count} pdf lead`);
      const pdfPan = payload.method.steps.find((step) => step.title === panTitle[lang]);
      assert.equal(pdfPan.body, pan, `${lang} ${count} pdf pan`);
      assert.match(pdfPan.bodyTemplate, /\{\{sheets\}\}/, `${lang} live`);
    }
  }
  const two = { ...schiacciata.preset, flour: 1000, balls: 1 };
  const twoRecipe = recipeFor(two);
  const enLead = fillAmounts(doughGuides[schiacciata.id].en.lead, twoRecipe, two);
  const enPan = fillAmounts(doughGuides[schiacciata.id].en.steps.find((step) => step.title === "Pan").body, twoRecipe, two);
  assert.match(enLead, /Currently 2 sheets of 863 g each/);
  assert.match(enPan, /Divide the 1726 g into 2 parts of about 863 g each/);
  assert.match(enPan, /One 40x30 cm tray holds about 950 g, so this is split into 2 trays/);
  const three = { ...schiacciata.preset, flour: 1000, balls: 3 };
  const threeRecipe = recipeFor(three);
  const enLead3 = fillAmounts(doughGuides[schiacciata.id].en.lead, threeRecipe, three);
  const enPan3 = fillAmounts(doughGuides[schiacciata.id].en.steps.find((step) => step.title === "Pan").body, threeRecipe, three);
  assert.match(enLead3, /Currently 3 sheets of 575\.3 g each/);
  assert.match(enPan3, /Divide the 1726 g into 3 parts of about 575\.3 g each/);
  assert.equal(/950/.test(enPan3), false);
  const cnPan = fillAmounts(doughGuides[schiacciata.id]["zh-cn"].steps.find((step) => step.title === "入盘").body, twoRecipe, two);
  assert.match(cnPan, /抹 2 个大约 40 厘米长、30 厘米宽的烤盘/);
  assert.match(cnPan, /就要分成 2 盘/);
  assert.equal(cnPan.includes("只"), false);
  const twPan = fillAmounts(doughGuides[schiacciata.id]["zh-tw"].steps.find((step) => step.title === "入盤").body, twoRecipe, two);
  assert.match(twPan, /抹 2 個大約 40 公分長、30 公分寬的烤盤/);
  assert.match(twPan, /就要分成 2 盤/);
  assert.equal(twPan.includes("隻"), false);
  const cnLead3 = fillAmounts(doughGuides[schiacciata.id]["zh-cn"].lead, threeRecipe, three);
  const cnPan3 = fillAmounts(doughGuides[schiacciata.id]["zh-cn"].steps.find((step) => step.title === "入盘").body, threeRecipe, three);
  assert.match(cnLead3, /目前是 3 张、每张 575\.3 克/);
  assert.match(cnPan3, /分成 3 份，每份大约 575\.3 克/);
  const twLead3 = fillAmounts(doughGuides[schiacciata.id]["zh-tw"].lead, threeRecipe, three);
  const twPan3 = fillAmounts(doughGuides[schiacciata.id]["zh-tw"].steps.find((step) => step.title === "入盤").body, threeRecipe, three);
  assert.match(twLead3, /目前是 3 張、每張 575\.3 克/);
  assert.match(twPan3, /分成 3 份，每份大約 575\.3 克/);
});

test("every page discloses anonymous analytics and none claim there is none", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "dough-"));
  await writeSite(dir);
  const denied = [
    /no analytics/i,
    /without analytics/i,
    /does not use analytics/i,
    /doesn't use analytics/i,
    /do not use analytics/i,
    /不使用分析/,
    /没有分析/,
    /沒有分析/,
    /无分析/,
    /無分析/,
    /不追踪/,
    /不追蹤/,
    /不跟踪/,
  ];
  const robots = await readFile(path.join(dir, "robots.txt"), "utf8");
  const sitemap = await readFile(path.join(dir, "sitemap.xml"), "utf8");
  const redirects = await readFile(path.join(dir, "_redirects"), "utf8");
  for (const text of [robots, sitemap, redirects]) {
    assert.equal(text.includes("Cloudflare"), false);
    assert.equal(text.includes(ui.en.privacy), false);
  }
  const files = await htmlFiles(dir);
  assert.ok(files.some((file) => file.endsWith(`${path.sep}404.html`)));
  for (const file of files) {
    const rel = path.relative(dir, file);
    const html = await readFile(file, "utf8");
    for (const pattern of denied) {
      assert.equal(pattern.test(html), false, `${rel} ${pattern}`);
    }
    const head = html.slice(0, html.indexOf("</head>"));
    assert.equal(head.includes("Cloudflare"), false, rel);
    assert.equal(head.includes(ui.en.privacy), false, rel);
    if (rel === "404.html" || rel === "index.html") {
      assert.ok(html.includes(`<p class="privacy">${ui.en.privacy}</p>`), rel);
      assert.equal(html.includes("zh-CN"), false, rel);
      continue;
    }
    if (rel.startsWith("privacy/") || rel.startsWith("about/")) {
      assert.ok(html.includes(`<p class="privacy">${ui.en.privacy}</p>`), rel);
      continue;
    }
    const lang = rel.split(path.sep)[0];
    assert.ok(ui[lang], rel);
    assert.ok(html.includes(`<p class="privacy">${ui[lang].privacy}</p>`), rel);
  }
});
