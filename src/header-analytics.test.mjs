import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { writeSite } from "../build.mjs";
import { pages } from "./catalog.mjs";
import {
  CONTENT_SECURITY_POLICY,
  GA_MEASUREMENT_ID,
  REFERRER_POLICY,
  renderHeadersFile,
} from "./headers.mjs";
import { renderLegal, renderPage } from "./render.mjs";
import worker from "./worker.mjs";

const css = await readFile(new URL("./site.css", import.meta.url), "utf8");
const analytics = await readFile(new URL("./analytics.js", import.meta.url), "utf8");
const headersFile = await readFile(new URL("../_headers", import.meta.url), "utf8");

function desktopBlock(source) {
  const start = source.indexOf("@media (min-width: 68.75rem)");
  assert.ok(start >= 0, "desktop header media query");
  return source.slice(start);
}

function executableInlineScripts(html) {
  const found = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = re.exec(html))) {
    const attrs = match[1];
    if (/\bsrc\s*=/.test(attrs)) continue;
    const type = attrs.match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1] ?? "";
    if (type === "application/json" || type === "application/ld+json") continue;
    found.push(match[0]);
  }
  return found;
}

function jsonLdBlocks(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) =>
    JSON.parse(match[1]),
  );
}

async function htmlFiles(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await htmlFiles(full)));
    else if (entry.name.endsWith(".html")) found.push(full);
  }
  return found;
}

test("header summary and direct links share vertical centering rules", () => {
  assert.match(css, /summary\.nav-label\s*\{[^}]*display:\s*flex/);
  assert.match(css, /summary\.nav-label\s*\{[^}]*align-items:\s*center/);
  assert.match(css, /summary\.nav-label\s*\{[^}]*list-style:\s*none/);
  assert.match(css, /summary\.nav-label::-webkit-details-marker\s*\{\s*display:\s*none/);
  assert.match(css, /\.nav-panel a, \.nav-direct\s*\{[^}]*display:\s*flex/);
  assert.match(css, /\.nav-panel a, \.nav-direct\s*\{[^}]*align-items:\s*center/);
  const desktop = desktopBlock(css);
  assert.match(desktop, /\.site-header summary\.nav-label,\s*\.site-header \.nav-direct\s*\{[^}]*display:\s*flex/);
  assert.match(desktop, /\.site-header summary\.nav-label,\s*\.site-header \.nav-direct\s*\{[^}]*align-items:\s*center/);
});

test("desktop header search input is wide enough for the Search tools placeholder", () => {
  const desktop = desktopBlock(css);
  const width = desktop.match(/\.tool-search input\s*\{[^}]*width:\s*([0-9.]+)rem/);
  assert.ok(width, "desktop search width");
  assert.ok(Number(width[1]) >= 10, `search width ${width[1]}rem`);
  assert.doesNotMatch(desktop, /\.tool-search input\s*\{\s*width:\s*7rem/);
  assert.match(desktop, /\.tool-search label\s*\{[^}]*clip:\s*rect\(0,\s*0,\s*0,\s*0\)/);
  const html = renderPage(pages.find((page) => page.id === "home"), "en");
  assert.match(html, /placeholder="Search tools…"/);
  assert.match(html, /<summary class="nav-label">Sourdough hydration<\/summary>/);
  assert.match(html, /class="nav-direct"/);
});

test("analytics bootstrap is an external file with consent defaults and a stripped page location", () => {
  assert.match(analytics, /gtag\("consent", "default"/);
  assert.match(analytics, /ad_storage:\s*"denied"/);
  assert.match(analytics, /ad_user_data:\s*"denied"/);
  assert.match(analytics, /ad_personalization:\s*"denied"/);
  assert.match(analytics, /analytics_storage:\s*"granted"/);
  assert.match(analytics, /location\.origin \+ location\.pathname/);
  assert.match(analytics, /page_referrer/);
  assert.match(analytics, /send_page_view:\s*false/);
  assert.match(analytics, /gtag\("set", "send_page_view", false\)/);
  assert.match(analytics, /anonymize_ip:\s*true/);
  assert.equal((analytics.match(/gtag\("event", "page_view"/g) || []).length, 1);
  assert.match(analytics, /gtag\("set", "page_location"/);
  assert.match(analytics, /gtag\("set", "page_referrer"/);
  assert.match(analytics, /gtag\("set", "allow_google_signals", false\)/);
  assert.match(analytics, /gtag\("set", "allow_ad_personalization_signals", false\)/);
  assert.match(analytics, /calculator_interaction/);
  assert.match(analytics, /unit_switch/);
  assert.match(analytics, /document\.createElement\("script"\)/);
  assert.match(analytics, /history\.replaceState/);
  assert.match(analytics, /__doughcalcSearch/);
  assert.doesNotMatch(analytics, /innerHTML|document\.write/);
  const consentAt = analytics.indexOf('gtag("consent", "default"');
  const sendPageViewSetAt = analytics.indexOf('gtag("set", "send_page_view", false)');
  const jsAt = analytics.indexOf('gtag("js", new Date())');
  const configAt = analytics.indexOf(`gtag("config", MEASUREMENT_ID`);
  const pageViewAt = analytics.indexOf('gtag("event", "page_view"');
  const loadAt = analytics.indexOf("googletagmanager.com/gtag/js");
  assert.ok(consentAt >= 0 && sendPageViewSetAt > consentAt && jsAt > sendPageViewSetAt && configAt > jsAt && pageViewAt > configAt && loadAt > pageViewAt);
  assert.match(analytics, new RegExp(GA_MEASUREMENT_ID));
});

test("CSP stays strict and allows GA4 hosts", () => {
  assert.equal(REFERRER_POLICY, "strict-origin");
  assert.doesNotMatch(CONTENT_SECURITY_POLICY, /unsafe-inline/);
  assert.match(CONTENT_SECURITY_POLICY, /script-src 'self' https:\/\/www\.googletagmanager\.com/);
  assert.match(CONTENT_SECURITY_POLICY, /connect-src[^;]*https:\/\/www\.google-analytics\.com/);
  assert.match(CONTENT_SECURITY_POLICY, /connect-src[^;]*https:\/\/\*\.google-analytics\.com/);
  assert.match(CONTENT_SECURITY_POLICY, /connect-src[^;]*https:\/\/www\.googletagmanager\.com/);
  assert.match(CONTENT_SECURITY_POLICY, /img-src[^;]*https:\/\/www\.google-analytics\.com/);
  assert.match(CONTENT_SECURITY_POLICY, /img-src[^;]*https:\/\/\*\.google-analytics\.com/);
  assert.match(CONTENT_SECURITY_POLICY, /img-src[^;]*https:\/\/www\.googletagmanager\.com/);
  assert.match(CONTENT_SECURITY_POLICY, /connect-src[^;]*https:\/\/www\.google\.com/);
  assert.match(CONTENT_SECURITY_POLICY, /connect-src[^;]*https:\/\/\*\.analytics\.google\.com/);
  assert.match(CONTENT_SECURITY_POLICY, /img-src[^;]*https:\/\/www\.google\.com/);
  assert.match(CONTENT_SECURITY_POLICY, /img-src[^;]*https:\/\/\*\.analytics\.google\.com/);
  assert.equal(headersFile, renderHeadersFile());
});

test("built pages load GA4 externally, keep JSON-LD valid, and publish matching headers", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "dough-ga-"));
  await writeSite(dir);
  const builtHeaders = await readFile(path.join(dir, "_headers"), "utf8");
  assert.equal(builtHeaders, renderHeadersFile());
  assert.match(builtHeaders, /Referrer-Policy: strict-origin/);
  assert.doesNotMatch(builtHeaders, /unsafe-inline/);
  const analyticsAsset = await readFile(path.join(dir, "assets", "analytics.js"), "utf8");
  assert.equal(analyticsAsset, analytics);
  const privacy = await readFile(path.join(dir, "privacy", "index.html"), "utf8");
  assert.match(privacy, /Google Analytics 4/);
  assert.match(privacy, /_ga/);
  assert.match(privacy, /ad personalization disabled/);
  assert.match(privacy, /stay in the browser/);

  const files = await htmlFiles(dir);
  assert.ok(files.length >= 88);
  for (const file of files) {
    const rel = path.relative(dir, file);
    const html = await readFile(file, "utf8");
    assert.deepEqual(executableInlineScripts(html), [], rel);
    assert.doesNotMatch(html, /googletagmanager\.com\/gtag\/js/, rel);
    assert.doesNotMatch(html, /\son[a-z]+=/i, rel);
    assert.match(html, /<script src="\/assets\/analytics\.js"><\/script>/, rel);
    assert.equal((html.match(/\/assets\/analytics\.js/g) || []).length, 1, rel);
    if (rel === "index.html" || rel === "404.html") continue;
    const blocks = jsonLdBlocks(html);
    assert.equal(blocks.length, 1, rel);
    const data = blocks[0];
    assert.equal(data["@context"], "https://schema.org", rel);
    const types = data["@graph"]
      ? data["@graph"].map((item) => item["@type"])
      : [data["@type"]];
    if (rel.startsWith("privacy/") || rel.startsWith("about/")) {
      assert.ok(types.includes("WebPage"), rel);
    } else {
      assert.ok(types.includes("WebApplication"), rel);
      if (rel !== `en${path.sep}index.html`) assert.ok(types.includes("BreadcrumbList"), rel);
    }
  }

  const hydration = renderPage(pages.find((page) => page.id === "hydration-70"), "en");
  const hydrationLd = jsonLdBlocks(hydration)[0];
  assert.ok(hydrationLd["@graph"].some((item) => item["@type"] === "FAQPage"));
  const legal = renderLegal("privacy");
  assert.equal(jsonLdBlocks(legal).length, 1);
});

test("worker responses carry strict CSP and referrer policy without changing preview noindex", async () => {
  const assets = {
    fetch() {
      return Promise.resolve(new Response("<p>page</p>", { status: 200, headers: { "content-type": "text/html" } }));
    },
  };
  const production = await worker.fetch(new Request("https://doughcalc.app/en/"), {
    ENFORCE_CANONICAL_HOST: "1",
    ASSETS: assets,
  });
  assert.equal(production.headers.get("referrer-policy"), REFERRER_POLICY);
  assert.equal(production.headers.get("content-security-policy"), CONTENT_SECURITY_POLICY);
  assert.equal(production.headers.get("x-robots-tag"), null);
  assert.doesNotMatch(production.headers.get("content-security-policy"), /unsafe-inline/);

  const preview = await worker.fetch(new Request("https://sourdough-calc-preview.nealchang1988.workers.dev/en/"), {
    NOINDEX: "1",
    ASSETS: assets,
  });
  assert.equal(preview.headers.get("x-robots-tag"), "noindex");
  assert.equal(preview.headers.get("referrer-policy"), REFERRER_POLICY);
  assert.equal(preview.headers.get("content-security-policy"), CONTENT_SECURITY_POLICY);
});
