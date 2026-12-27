import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { writeSite } from "../build.mjs";
import { LANGS } from "./i18n.mjs";
import { footerRelated, pages, redirectRules, searchEntries, staticRedirects } from "./catalog.mjs";
import { renderLegal, renderPage, renderSitemap } from "./render.mjs";
import worker from "./worker.mjs";

test("published language is English only", () => {
  assert.deepEqual(LANGS, ["en"]);
});

test("Chinese urls redirect once to the English page", () => {
  const rules = redirectRules();
  const zh = rules.filter((rule) => rule.from.startsWith("/zh-cn/") || rule.from.startsWith("/zh-tw/"));
  assert.equal(zh.length, 384);
  for (const rule of zh) assert.ok(rule.to.startsWith("/en/"), rule.from);
  const live = new Set(pages.map((page) => (page.slug.en ? `/en/${page.slug.en}/` : "/en/")));
  for (const rule of zh) assert.equal(live.has(rule.to), true, rule.to);
  const staticRules = staticRedirects();
  assert.ok(staticRules.some((rule) => rule.from === "/zh-cn/nabulesi-pisa" && rule.to === "/en/neapolitan-pizza-dough/" && rule.status === 301));
  assert.ok(staticRules.some((rule) => rule.from === "/" && rule.to === "/en/" && rule.status === 302));
});

test("sitemap and legal pages are English", () => {
  const sitemap = renderSitemap();
  assert.equal(sitemap.split("<loc>").length - 1, pages.length + 2);
  assert.doesNotMatch(sitemap, /zh-cn|zh-tw|zh-CN|zh-TW/);
  assert.match(sitemap, /<loc>https:\/\/doughcalc\.app\/privacy\/<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/doughcalc\.app\/about\/<\/loc>/);
  const privacy = renderLegal("privacy");
  const about = renderLegal("about");
  assert.match(privacy, /localStorage/);
  assert.match(privacy, /Cloudflare/);
  assert.match(privacy, /Google Analytics 4/);
  assert.match(privacy, /_ga/);
  assert.match(privacy, /ad personalization disabled/);
  assert.match(privacy, /stay in the browser/);
  assert.match(privacy, /AdSense/);
  assert.match(privacy, /https:\/\/adssettings\.google\.com\//);
  assert.match(privacy, /mailto:alan\.chang198807@gmail\.com/);
  assert.match(about, /independent developer/);
  assert.match(about, /mailto:alan\.chang198807@gmail\.com/);
  assert.doesNotMatch(privacy.slice(0, privacy.indexOf("</head>")), /Cloudflare/);
});

test("every English page has the two share groups, search, and three to five related tools", () => {
  const index = searchEntries("en");
  assert.equal(index.length, pages.length + 2);
  for (const page of pages) {
    const html = renderPage(page, "en");
    const directory = page.id === "hub-bread";
    const unitless = directory || page.id === "feed" || page.id === "scale";
    if (directory) {
      assert.doesNotMatch(html, /<h2>Take this recipe<\/h2>/, page.id);
      assert.doesNotMatch(html, /Copy link with these numbers/, page.id);
      assert.doesNotMatch(html, /Settings are saved automatically on this device\./, page.id);
      assert.doesNotMatch(html, /Reset defaults/, page.id);
      assert.doesNotMatch(html, /id="clear-inputs"/, page.id);
      assert.match(html, /class="link-list"/, page.id);
    } else {
      assert.match(html, /<h2>Take this recipe<\/h2>/, page.id);
      assert.match(html, /Copy link with these numbers/, page.id);
      assert.match(html, /Settings are saved automatically on this device\./, page.id);
      assert.match(html, /Reset defaults/, page.id);
      assert.match(html, />Clear</, page.id);
    }
    assert.match(html, /<h2>Share this tool<\/h2>/, page.id);
    assert.match(html, /data-network="pinterest"/, page.id);
    assert.match(html, /data-network="facebook"/, page.id);
    assert.match(html, /data-network="reddit"/, page.id);
    assert.match(html, /id="native-share"/, page.id);
    if (unitless) {
      assert.doesNotMatch(html, /data-set-unit="us"/, page.id);
      assert.doesNotMatch(html, /data-set-unit="metric"/, page.id);
    } else {
      assert.match(html, /US \(oz, °F\)/, page.id);
      assert.match(html, /Metric \(g, °C\)/, page.id);
      assert.match(html, /data-set-unit="us" aria-pressed="true"/, page.id);
      assert.match(html, /data-set-unit="metric" aria-pressed="false"/, page.id);
    }
    assert.match(html, /Search tools/, page.id);
    assert.match(html, /☰ Menu/, page.id);
    assert.doesNotMatch(html, /class="langs"/, page.id);
    assert.match(html, /rel="manifest"/, page.id);
    assert.doesNotMatch(html, /beforeinstallprompt/, page.id);
    const related = footerRelated(page);
    assert.ok(related.length >= 3 && related.length <= 5, `${page.id} ${related.length}`);
    assert.match(html, /href="\/privacy\/"/, page.id);
    assert.match(html, /href="\/about\/"/, page.id);
  }
});

test("the built site drops Chinese folders and ships the manifest", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "dough-pack-"));
  await writeSite(dir);
  const names = await readdir(dir);
  assert.equal(names.includes("zh-cn"), false);
  assert.equal(names.includes("zh-tw"), false);
  const manifest = JSON.parse(await readFile(path.join(dir, "manifest.webmanifest"), "utf8"));
  assert.equal(manifest.name, "DoughCalc");
  assert.equal(manifest.short_name, "DoughCalc");
  assert.equal(manifest.start_url, "/en/");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.icons.length, 2);
  const home = await readFile(path.join(dir, "en", "index.html"), "utf8");
  assert.match(home, /apple-touch-icon/);
  assert.match(home, /theme-color/);
  assert.doesNotMatch(home, /serviceWorker|beforeinstallprompt/);
});

test("unknown Chinese paths redirect to the English home", async () => {
  const assets = {
    fetch() {
      return Promise.resolve(new Response("page", { status: 200 }));
    },
  };
  const response = await worker.fetch(new Request("https://doughcalc.app/zh-cn/missing-tool/"), { ASSETS: assets });
  assert.equal(response.status, 301);
  assert.equal(response.headers.get("location"), "https://doughcalc.app/en/");
});
