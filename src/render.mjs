import { SITE_URL } from "../site.config.mjs";
import { pages, hubGroups } from "./catalog.mjs";
import { GA_MEASUREMENT_ID } from "./headers.mjs";
import { liftShare, relatedItems, renderHeader, renderHomeDirectory, renderHomeFeatured, renderSearchIndex, renderToolCorner, shareToolSection } from "./chrome.mjs";
import { formatWeightFromGrams, formatWeightInputFromGrams } from "./units.mjs";
import { renderButterInner } from "./butter-page.mjs";
import { renderSpoonsInner } from "./spoons-page.mjs";
import { renderFeedInner } from "./feed-page.mjs";
import { renderSugarInner } from "./sugar-page.mjs";
import { renderFlourInner } from "./flour-page.mjs";
import { renderOvenInner } from "./oven-page.mjs";
import { renderScaleInner } from "./scale-page.mjs";
import { renderCupsInner } from "./cups-page.mjs";
import { doughGuides } from "./data/dough-guides.mjs";
import { effectiveHydration, fillAmounts, formatAmount, recipeFor } from "./formula.mjs";
import { HTML_LANG, HREFLANG, LANGS, OG_LOCALE, ui } from "./i18n.mjs";
import { LINK_STYLES, WIDGET_STYLES } from "./ball-weight.mjs";
import { renderBallGuide, renderBallWeight, renderBallWidget } from "./ball-weight-page.mjs";

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function pagePath(lang, slug) {
  if (!slug) return `/${lang}/`;
  return `/${lang}/${slug}/`;
}

export function absoluteUrl(pathname) {
  return `${SITE_URL}${pathname}`;
}

function alternates(page) {
  const links = LANGS.map((lang) => ({
    hreflang: HREFLANG[lang],
    href: absoluteUrl(pagePath(lang, page.slug[lang])),
  }));
  links.push({
    hreflang: "x-default",
    href: absoluteUrl(pagePath("en", page.slug.en)),
  });
  return links;
}

function shareMeta() {
  const image = absoluteUrl("/og.png");
  return `<meta property="og:image" content="${escapeHtml(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${escapeHtml(image)}">`;
}

function analyticsTags() {
  return `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"></script>
<script src="/assets/analytics.js"></script>`;
}

function jsonLdScript(data) {
  return `<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>`;
}

function faqAnswerText(answer, lang) {
  const seventy = pages.find((item) => item.id === "hydration-70");
  const hub = pages.find((item) => item.id === "hub-hydration");
  return String(answer)
    .replaceAll("{seventy}", seventy.h1[lang])
    .replaceAll("{hub}", hub.h1[lang]);
}

function pageJsonLd({ lang, title, description, canonical, page }) {
  const graph = [
    {
      "@type": "WebApplication",
      name: title,
      url: canonical,
      description,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
  ];
  if (page && page.kind !== "home") {
    const crumbs = [
      { "@type": "ListItem", position: 1, name: ui[lang].siteName, item: absoluteUrl(pagePath(lang, "")) },
    ];
    if (page.kind !== "hub" && page.kind !== "convert" && page.kind !== "butter" && page.kind !== "spoons" && page.kind !== "feed" && page.kind !== "sugar" && page.kind !== "flour" && page.kind !== "oven" && page.kind !== "scale") {
      const hub = pages.find((item) => item.id === `hub-${page.category}`);
      crumbs.push({
        "@type": "ListItem",
        position: 2,
        name: ui[lang].categories[page.category],
        item: absoluteUrl(pagePath(lang, hub.slug[lang])),
      });
      crumbs.push({
        "@type": "ListItem",
        position: 3,
        name: page.h1[lang],
        item: canonical,
      });
    } else {
      crumbs.push({
        "@type": "ListItem",
        position: 2,
        name: page.h1[lang],
        item: canonical,
      });
    }
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: crumbs,
    });
  }
  const faq = page?.faq?.[lang];
  if (faq?.length) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: faq.map((entry) => ({
        "@type": "Question",
        name: entry.q,
        acceptedAnswer: { "@type": "Answer", text: faqAnswerText(entry.a, lang) },
      })),
    });
  }
  return jsonLdScript({ "@context": "https://schema.org", "@graph": graph });
}

function legalJsonLd(page) {
  return jsonLdScript({
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: page.title,
    url: absoluteUrl(page.path),
    description: page.description,
  });
}

function head({ lang, title, description, canonical, alts, robots, jsonLd }) {
  const altTags = alts
    .map(
      (alt) =>
        `<link rel="alternate" hreflang="${escapeHtml(alt.hreflang)}" href="${escapeHtml(alt.href)}">`,
    )
    .join("");
  const ogAlts = LANGS.filter((item) => item !== lang)
    .map(
      (item) =>
        `<meta property="og:locale:alternate" content="${OG_LOCALE[item]}">`,
    )
    .join("");
  const robotsTag = robots ? `<meta name="robots" content="${robots}">` : "";
  return `<!DOCTYPE html>
<html lang="${HTML_LANG[lang]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${escapeHtml(canonical)}">
${altTags}
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${escapeHtml(canonical)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${OG_LOCALE[lang]}">
${ogAlts}
<meta name="twitter:title" content="${escapeHtml(title)}">
<meta name="twitter:description" content="${escapeHtml(description)}">
${shareMeta()}
${robotsTag}
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#8d3b1d">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css">
${analyticsTags()}
${jsonLd || ""}
</head>`;
}

function header(lang, currentPath) {
  return `<a class="skip" href="#main">${escapeHtml(ui[lang].skip)}</a>
${renderHeader(lang, currentPath)}`;
}

function footer(lang) {
  const homeHref = pagePath(lang, "");
  const cups = pages.find((page) => page.id === "cups");
  const anchors = [
    `<a href="${homeHref}">${lang === "en" ? "DoughCalc" : escapeHtml(ui[lang].siteName)}</a>`,
    ...["hydration", "pizza", "bread", "starter", "salt"].map((category) => {
      const hub = pages.find((page) => page.id === `hub-${category}`);
      return `<a href="${pagePath(lang, hub.slug[lang])}">${escapeHtml(ui[lang].categories[category])}</a>`;
    }),
    `<a href="${pagePath(lang, cups.slug[lang])}">${escapeHtml(ui[lang].cupsNav)}</a>`,
    `<a href="/privacy/">Privacy</a>`,
    `<a href="/about/">About</a>`,
    `<a href="mailto:alan.chang198807@gmail.com">${escapeHtml(ui[lang].feedback)}</a>`,
  ];
  return `<footer>
<nav aria-label="${escapeHtml(ui[lang].footerNav)}">${anchors.join("")}</nav>
<p>${escapeHtml(ui[lang].footer)}</p>
<p class="privacy">${escapeHtml(ui[lang].privacy)}</p>
</footer>`;
}

function crumb(page, lang) {
  if (page.kind === "home") return "";
  const home = `<a href="${pagePath(lang, "")}">${escapeHtml(ui[lang].siteName)}</a>`;
  if (page.kind === "hub" || page.kind === "convert" || page.kind === "butter" || page.kind === "spoons" || page.kind === "feed" || page.kind === "sugar" || page.kind === "flour" || page.kind === "oven" || page.kind === "scale") {
    return `<nav class="crumb" aria-label="${escapeHtml(ui[lang].crumbLabel)}">${home}</nav>`;
  }
  const hub = pages.find((item) => item.id === `hub-${page.category}`);
  const middle = `<a href="${pagePath(lang, hub.slug[lang])}">${escapeHtml(ui[lang].categories[page.category])}</a>`;
  return `<nav class="crumb" aria-label="${escapeHtml(ui[lang].crumbLabel)}">${home} / ${middle}</nav>`;
}

function linkList(items, lang) {
  return `<ul class="link-list">${items
    .map(
      (item) =>
        `<li><a href="${pagePath(lang, item.slug[lang])}">${escapeHtml(item.title[lang])}</a></li>`,
    )
    .join("")}</ul>`;
}

function field(name, label, unit, value, hint, weight = false) {
  const hintHtml = hint ? `<span class="hint">${escapeHtml(hint)}</span>` : "";
  const unitHtml = unit ? ` <span class="unit"${weight ? " data-weight-label" : ""}>${escapeHtml(unit)}</span>` : "";
  return `<label class="field"><span class="label">${escapeHtml(label)}${unitHtml}</span><input name="${name}" inputmode="decimal" min="0" step="any" value="${escapeHtml(value)}">${hintHtml}</label>`;
}

function weightText(grams, lang) {
  if (lang === "en") return formatWeightFromGrams(grams, "us");
  return `${formatAmount(grams)} ${ui[lang].grams}`;
}

function weightInput(grams, lang, plain) {
  if (lang === "en") return formatWeightInputFromGrams(grams, "us");
  return plain;
}

function calculator(page, lang) {
  const copy = ui[lang];
  const preset = page.preset;
  const recipe = recipeFor(preset);
  const flourGrams = preset.mode === "balls" ? recipe.flour : preset.flour;
  const flourShown = weightInput(flourGrams, lang, preset.mode === "balls" ? formatAmount(recipe.flour) : String(preset.flour));
  const perShown = weightInput(preset.gramsPerBall, lang, String(preset.gramsPerBall));
  const weightUnit = lang === "en" ? "oz" : copy.grams;
  const rows = ["flour", "water", "starter", "salt", "yeast", "total"]
    .map((key) => {
      return `<div><dt>${escapeHtml(copy[key])}</dt><dd id="out-${key}">${escapeHtml(weightText(recipe[key], lang))}</dd></div>`;
    })
    .join("");
  const labels = {
    title: page.h1[lang],
    flour: copy.flour,
    water: copy.water,
    starter: copy.starter,
    salt: copy.salt,
    yeast: copy.yeast,
    total: copy.total,
    grams: copy.grams,
    effective: copy.effective,
    copied: copy.copied,
    copyFail: copy.copyFail,
  };
  const json = JSON.stringify(labels).replaceAll("<", "\\u003c");
  const widget = WIDGET_STYLES.has(page.styleId) ? renderBallWidget(lang, page.styleId, ballHubHref(lang)) : "";
  const widgetScript = widget ? `\n<script type="module" src="/assets/ball-weight.js"></script>` : "";
  const presetJson = JSON.stringify(preset).replaceAll("<", "\\u003c");
  return `<form id="calc" data-page="${escapeHtml(page.id)}" autocomplete="off">
<fieldset class="modes">
<legend>${escapeHtml(copy.modeLabel)}</legend>
<label><input type="radio" name="mode" value="flour"${preset.mode === "flour" ? " checked" : ""}> ${escapeHtml(copy.modeFlour)}</label>
<label><input type="radio" name="mode" value="balls"${preset.mode === "balls" ? " checked" : ""}> ${escapeHtml(copy.modeBalls)}</label>
</fieldset>
<div class="fields" data-panel="flour"${preset.mode === "flour" ? "" : " hidden"}>
${field("flour", copy.flour, weightUnit, flourShown, "", true)}
</div>
<div class="fields grid-2" data-panel="balls"${preset.mode === "balls" ? "" : " hidden"}>
${field("balls", copy.balls, "", String(preset.balls))}
${field("gramsPerBall", copy.perBall, weightUnit, perShown, "", true)}
</div>${widget ? `\n${widget}` : ""}
<div class="fields grid-2">
${field("hydration", copy.hydration, "%", String(preset.hydration))}
${field("starter", copy.starter, "%", String(preset.starter))}
${field("salt", copy.salt, "%", String(preset.salt))}
${field("yeast", copy.yeast, "%", String(preset.yeast), copy.yeastHint)}
</div>
</form>
<section class="card result" aria-live="polite">
<h2>${escapeHtml(copy.result)}</h2>
<span id="form-error" class="error" role="alert" hidden>${escapeHtml(copy.error)}</span>
<dl>${rows}</dl>
<p class="effective">${escapeHtml(copy.effective)} <strong id="out-effective">${formatAmount(effectiveHydration(recipe))}%</strong></p>
<p class="convention">${escapeHtml(copy.convention)}</p>
<div class="actions">
<button type="button" id="copy">${escapeHtml(copy.copy)}</button>
<button type="button" id="print" class="secondary">${escapeHtml(copy.print)}</button>${pdfButton(page, lang)}
</div>${pdfFail(page, lang)}
<textarea id="recipe-text" hidden readonly></textarea>
</section>
<script type="application/json" id="labels">${json}</script>
<script type="application/json" id="preset">${presetJson}</script>${pdfMeta(page, lang)}
<script type="module" src="/assets/calc.js"></script>${widgetScript}`;
}

function ballHubHref(lang) {
  const hub = pages.find((item) => item.id === "hub-pizza");
  return `${pagePath(lang, hub.slug[lang])}#dough-ball-weight`;
}

const PDF_FONT = {
  en: "/assets/fonts/noto-sans-sc-subset.ttf",
  "zh-cn": "/assets/fonts/noto-sans-sc-subset.ttf",
  "zh-tw": "/assets/fonts/noto-sans-tc-subset.ttf",
};

const PDF_BUTTON = {
  en: {
    label: "Download PDF",
    loading: "Loading…",
    busy: "Preparing PDF…",
    fail: "PDF could not be created. Please try again.",
  },
  "zh-cn": { label: "下载 PDF", loading: "正在加载…", busy: "正在生成 PDF…", fail: "PDF 生成失败，请再按一次。" },
  "zh-tw": { label: "下載 PDF", loading: "正在載入…", busy: "正在產生 PDF…", fail: "PDF 產生失敗，請再按一次。" },
};

const COUNTRY_PDF_FILENAME = {
  en: "doughcalc-country-sourdough-en-recipe.pdf",
  "zh-cn": "doughcalc-xiangcun-suanzhong-zh-cn-recipe.pdf",
  "zh-tw": "doughcalc-xiangcun-suanzhong-zh-tw-recipe.pdf",
};

function methodPayload(page, method) {
  const recipe = recipeFor(page.preset);
  const stepPayload = (step) => {
    const source = step.pdfBody ?? step.body;
    const body = fillAmounts(source, recipe, page.preset);
    return source.includes("{{") ? { title: step.title, body, bodyTemplate: source } : { title: step.title, body };
  };
  const leadSource = method.pdfLead ?? method.lead;
  const lead = fillAmounts(leadSource, recipe, page.preset);
  return {
    heading: method.heading,
    lead,
    ...(leadSource.includes("{{") ? { leadTemplate: leadSource } : {}),
    steps: method.steps.map(stepPayload),
  };
}

export function pdfFilename(page, lang) {
  if (page.id === "bread-country-sourdough") return COUNTRY_PDF_FILENAME[lang];
  return `doughcalc-${page.slug[lang]}-${lang}-recipe.pdf`;
}

export function pdfPayload(page, lang) {
  const guide = doughGuides[page.id];
  if (!guide) return null;
  const copy = ui[lang];
  const method = guide[lang];
  return {
    title: page.h1[lang],
    url: absoluteUrl(pagePath(lang, page.slug[lang])),
    filename: pdfFilename(page, lang),
    lang: HTML_LANG[lang],
    fontUrl: PDF_FONT[lang],
    labels: {
      result: copy.result,
      flour: copy.flour,
      water: copy.water,
      starter: copy.starter,
      salt: copy.salt,
      yeast: copy.yeast,
      total: copy.total,
      grams: copy.grams,
      effective: copy.effective,
      hydration: copy.hydration,
      modeFlour: copy.modeFlour,
      modeBalls: copy.modeBalls,
      balls: copy.balls,
      perBall: copy.perBall,
    },
    method: methodPayload(page, method),
    messages: {
      label: PDF_BUTTON[lang].label,
      busy: PDF_BUTTON[lang].busy,
      fail: PDF_BUTTON[lang].fail,
    },
  };
}

function pdfButton(page, lang) {
  if (!doughGuides[page.id]) return "";
  const copy = PDF_BUTTON[lang];
  return `\n<button type="button" id="download-pdf" data-label="${escapeHtml(copy.label)}" data-loading="${escapeHtml(copy.loading)}" data-busy="${escapeHtml(copy.busy)}">${escapeHtml(copy.label)}</button>
<script src="/assets/pdf-boot.js"></script>`;
}

function pdfFail(page, lang) {
  if (!doughGuides[page.id]) return "";
  return `\n<p id="pdf-error" class="error" role="alert" hidden>${escapeHtml(PDF_BUTTON[lang].fail)}</p>`;
}

function pdfMeta(page, lang) {
  const payload = pdfPayload(page, lang);
  if (!payload) return "";
  const json = JSON.stringify(payload).replaceAll("<", "\\u003c");
  return `\n<script type="application/json" id="pdf-meta">${json}</script>`;
}

const WEIGH_RE = {
  en: /\b(measuring cups|measuring cup|kitchen scales|kitchen scale|weigh out|weighing|weighed|weighs|weigh)\b/i,
  "zh-cn": /量杯|称重|称出|称准|电子秤|厨房秤/,
  "zh-tw": /量杯|秤重|秤出|秤準|電子秤|廚房秤/,
};

function linkWeigh(escaped, lang, weigh) {
  if (!weigh || weigh.done) return escaped;
  let hit = false;
  const next = escaped.replace(WEIGH_RE[lang], (word) => {
    hit = true;
    return `<a href="${weigh.href}">${word}</a>`;
  });
  if (hit) weigh.done = true;
  return next;
}

function adjustSection(page, lang, weigh) {
  const block = page.adjust;
  if (!block) return "";
  const country = pages.find((item) => item.id === "bread-country-sourdough");
  const link = `<a href="${escapeHtml(pagePath(lang, country.slug[lang]))}">${escapeHtml(block.countryLink[lang])}</a>`;
  const paragraphs = block.paragraphs[lang]
    .map((paragraph) => `<p>${linkWeigh(escapeHtml(paragraph).replaceAll("{country}", link), lang, weigh)}</p>`)
    .join("");
  return `\n<section class="adjust"><h2>${escapeHtml(block.heading[lang])}</h2>${paragraphs}</section>`;
}

const FIGURE_LABEL = {
  en: "For illustration only",
  "zh-cn": "示意图",
  "zh-tw": "示意圖",
};

function methodText(template, recipe, preset, lang, weigh) {
  const filled = linkWeigh(escapeHtml(fillAmounts(template, recipe, preset).trim()), lang, weigh);
  if (!String(template).includes("{{")) return filled;
  return `<span data-template="${escapeHtml(template)}">${filled}</span>`;
}

function figureLabel(photo, lang) {
  if (!photo.illustration) return "";
  return lang === "en" ? `${escapeHtml(FIGURE_LABEL.en)}. ` : `${escapeHtml(FIGURE_LABEL[lang])}。`;
}

function methodSection(page, lang, weigh) {
  const guide = doughGuides[page.id];
  if (!guide) return "";
  const copy = guide[lang];
  const recipe = recipeFor(page.preset);
  const steps = copy.steps
    .filter((step) => fillAmounts(step.body, recipe, page.preset).trim())
    .map(
      (step) =>
        `<li><strong>${escapeHtml(step.title)}</strong> ${methodText(step.body, recipe, page.preset, lang, weigh)}</li>`,
    )
    .join("");
  const photo = guide.photo;
  const license = photo.licenseUrl
    ? `${escapeHtml(copy.licenseBefore || "")}<a href="${photo.licenseUrl}">${escapeHtml(copy.licenseLabel || "")}</a>${escapeHtml(copy.licenseAfter || "")}`
    : escapeHtml(copy.licenseAfter || "");
  const caption = copy.caption ? `${methodText(copy.caption, recipe, page.preset, lang, weigh)} ` : "";
  return `<section class="method">
<h2>${escapeHtml(copy.heading)}</h2>
<p>${methodText(copy.lead, recipe, page.preset, lang, weigh)}</p>
<ol>${steps}</ol>
<figure>
<img src="${photo.src}" width="${photo.width}" height="${photo.height}" alt="${escapeHtml(copy.alt)}"${photo.tall ? ' class="tall"' : ""} loading="lazy">
<figcaption>${figureLabel(photo, lang)}${caption}${escapeHtml(copy.creditBefore)}<a href="${photo.pageUrl}">${escapeHtml(copy.creditLink)}</a>${license}</figcaption>
</figure>
</section>`;
}

function convertLinks() {
  return ["home", "hub-hydration", "hub-bread", "hub-pizza"].map((id) => pages.find((page) => page.id === id));
}

function homeToolLinks(lang) {
  return ["cups", "butter", "spoons", "feed", "sugar", "flour", "oven", "scale"]
    .map((id) => pages.find((page) => page.id === id))
    .map((page) => `<p><a href="${pagePath(lang, page.slug[lang])}">${escapeHtml(page.h1[lang])}</a></p>`)
    .join("");
}

function toolLink(page, lang, label) {
  return `<p><a href="${pagePath(lang, page.slug[lang])}">${escapeHtml(label)}</a></p>`;
}

function butterRelated(lang) {
  const cups = pages.find((page) => page.id === "cups");
  const spoons = pages.find((page) => page.id === "spoons");
  const home = pages.find((page) => page.id === "home");
  const sugar = pages.find((page) => page.id === "sugar");
  const items = [
    [cups, cups.h1[lang]],
    [spoons, spoons.h1[lang]],
    [sugar, sugar.h1[lang]],
    [home, home.title[lang]],
  ];
  return `<ul class="link-list">${items
    .map(([page, label]) => `<li><a href="${pagePath(lang, page.slug[lang])}">${escapeHtml(label)}</a></li>`)
    .join("")}</ul>`;
}

function spoonsRelated(lang) {
  const butter = pages.find((page) => page.id === "butter");
  const cups = pages.find((page) => page.id === "cups");
  const home = pages.find((page) => page.id === "home");
  const sugar = pages.find((page) => page.id === "sugar");
  const flour = pages.find((page) => page.id === "flour");
  const items = [
    [butter, butter.h1[lang]],
    [cups, cups.h1[lang]],
    [sugar, sugar.h1[lang]],
    [flour, flour.h1[lang]],
    [home, home.title[lang]],
  ];
  return `<ul class="link-list">${items
    .map(([page, label]) => `<li><a href="${pagePath(lang, page.slug[lang])}">${escapeHtml(label)}</a></li>`)
    .join("")}</ul>`;
}

function feedRelated(lang) {
  const starter = pages.find((page) => page.id === "hub-starter");
  const hydration = pages.find((page) => page.id === "hub-hydration");
  const home = pages.find((page) => page.id === "home");
  const scale = pages.find((page) => page.id === "scale");
  const items = [
    [starter, starter.h1[lang]],
    [hydration, hydration.h1[lang]],
    [scale, scale.h1[lang]],
    [home, home.title[lang]],
  ];
  return `<ul class="link-list">${items
    .map(([item, label]) => `<li><a href="${pagePath(lang, item.slug[lang])}">${escapeHtml(label)}</a></li>`)
    .join("")}</ul>`;
}

function relatedBlock(page, lang) {
  const items = relatedItems(page);
  if (!items.length) return "";
  return `<section class="related"><h2>${escapeHtml(ui[lang].related)}</h2>${linkList(items, lang)}</section>`;
}

function described(page, lang) {
  const text = page.description[lang];
  if (!page.preset || !text.includes("{{")) return text;
  return fillAmounts(text, recipeFor(page.preset), page.preset);
}

function ounceTableAnchor(lang) {
  const hub = pages.find((item) => item.id === "hub-pizza");
  const href = `${pagePath(lang, hub.slug[lang])}#twelve-inch-ounces`;
  const label = lang === "zh-cn" ? "12 英寸盎司对照表" : lang === "zh-tw" ? "12 吋盎司對照表" : "12-inch ounce table";
  return `<a href="${href}">${escapeHtml(label)}</a>`;
}

function linkedIntro(page, lang, weigh) {
  const recipe = page.preset ? recipeFor(page.preset) : null;
  const table = ounceTableAnchor(lang);
  return page.intro[lang].map((paragraph) => {
    const live = recipe && paragraph.includes("{{");
    const text = live ? fillAmounts(paragraph, recipe, page.preset) : paragraph;
    const inner = linkWeigh(escapeHtml(text), lang, weigh).replaceAll("{ounceTable}", table);
    const body = live ? `<span data-template="${escapeHtml(paragraph)}">${inner}</span>` : inner;
    return `<p>${body}</p>`;
  }).join("");
}

const FAQ_HEADING = { en: "Questions", "zh-cn": "常见问题", "zh-tw": "常見問題" };

function faqSection(page, lang) {
  const entries = page.faq?.[lang];
  if (!entries?.length) return "";
  const seventy = pages.find((item) => item.id === "hydration-70");
  const hub = pages.find((item) => item.id === "hub-hydration");
  const seventyLink = `<a href="${pagePath(lang, seventy.slug[lang])}">${escapeHtml(seventy.h1[lang])}</a>`;
  const hubLink = `<a href="${pagePath(lang, hub.slug[lang])}">${escapeHtml(hub.h1[lang])}</a>`;
  const body = entries
    .map(({ q, a }) => {
      const answer = escapeHtml(a).replaceAll("{seventy}", seventyLink).replaceAll("{hub}", hubLink);
      return `<h3>${escapeHtml(q)}</h3><p>${answer}</p>`;
    })
    .join("");
  return `\n<section class="faq"><h2>${escapeHtml(FAQ_HEADING[lang])}</h2>${body}</section>`;
}

function article(page, lang, inner, introHtml) {
  const mainClass =
    page.kind === "scale"
      ? ' class="convert butter scale"'
      : page.kind === "oven"
      ? ' class="convert butter sugar oven"'
      : page.kind === "flour"
      ? ' class="convert butter sugar flour"'
      : page.kind === "sugar"
      ? ' class="convert butter sugar"'
      : page.kind === "feed"
      ? ' class="convert butter feed"'
      : page.kind === "spoons"
      ? ' class="convert butter spoons"'
      : page.kind === "butter"
        ? ' class="convert butter"'
        : page.kind === "convert"
          ? ' class="convert"'
          : "";
  const path = pagePath(lang, page.slug[lang]);
  const fold = page.id === "home" || page.id === "hub-hydration";
  const unitless = page.id === "feed" || page.id === "scale";
  let featured = page.kind === "home" && lang === "en" ? renderHomeFeatured(lang) : "";
  let intro = introHtml;
  let body = inner;
  if (fold) {
    const marker = "<!--fold-->";
    const at = body.indexOf(marker);
    if (at >= 0) {
      body = `${body.slice(0, at)}${featured}${intro}${body.slice(at + marker.length)}`;
      featured = "";
      intro = "";
    }
  }
  const foldedClass = fold ? (mainClass ? mainClass.replace('class="', 'class="fold-calc ') : ' class="fold-calc"') : mainClass;
  const corner = lang === "en" && page.id !== "hub-bread" ? renderToolCorner({ units: !unitless }) : "";
  return `${header(lang, path)}
<main id="main"${foldedClass}>
${crumb(page, lang)}
<h1>${escapeHtml(page.h1[lang])}</h1>
${intro}
${featured}
${corner}
${body}
${relatedBlock(page, lang)}
</main>
${footer(lang)}
${renderSearchIndex(lang)}`;
}

export function renderPage(page, lang) {
  const canonical = absoluteUrl(pagePath(lang, page.slug[lang]));
  const alts = alternates(page);
  const cups = pages.find((item) => item.id === "cups");
  const weigh = { done: page.kind === "convert" || page.kind === "butter" || page.kind === "spoons" || page.kind === "feed" || page.kind === "sugar" || page.kind === "flour" || page.kind === "oven" || page.kind === "scale", href: pagePath(lang, cups.slug[lang]) };
  const guide = LINK_STYLES.has(page.styleId) ? renderBallGuide(lang, ballHubHref(lang)) : "";
  const pizzaHub = page.id === "hub-pizza";
  const introHtml = pizzaHub ? "" : `${linkedIntro(page, lang, weigh)}${guide}`;
  let inner = "";
  if (page.kind === "convert") {
    inner = renderCupsInner(lang);
  } else if (page.kind === "butter") {
    inner = renderButterInner(lang);
  } else if (page.kind === "spoons") {
    inner = renderSpoonsInner(lang);
  } else if (page.kind === "feed") {
    inner = renderFeedInner(lang);
  } else if (page.kind === "sugar") {
    inner = renderSugarInner(lang);
  } else if (page.kind === "flour") {
    inner = renderFlourInner(lang);
  } else if (page.kind === "oven") {
    inner = renderOvenInner(lang);
  } else if (page.kind === "scale") {
    inner = renderScaleInner(lang);
  } else if (page.kind === "hub") {
    const groups = hubGroups(page, lang)
      .filter((group) => group.pages.length > 0)
      .map((group) => {
        const heading = group.title ? `<h2>${escapeHtml(group.title)}</h2>` : "";
        return `<section class="hub-group">${heading}${linkList(group.pages, lang)}</section>`;
      })
      .join("");
    const ball = pizzaHub
      ? renderBallWeight(lang).replace("<!--hub-intro-->", linkedIntro(page, lang, weigh))
      : "";
    inner = `${ball}${page.preset ? calculator(page, lang) : ""}${groups}${faqSection(page, lang)}`;
  } else {
    const directory = page.kind === "home" ? renderHomeDirectory(lang) : "";
    inner = `${calculator(page, lang)}${directory}${adjustSection(page, lang, weigh)}${methodSection(page, lang, weigh)}${faqSection(page, lang)}`;
  }
  if (page.id === "home" || page.id === "hub-hydration") {
    inner = inner.replace(
      '<script type="module" src="/assets/calc.js"></script>',
      '<script type="module" src="/assets/calc.js"></script><!--fold-->',
    );
  }
  if (lang === "en") inner = page.id === "hub-bread" ? `${inner}${shareToolSection()}` : liftShare(inner);
  const html = `${head({
    lang,
    title: page.title[lang],
    description: described(page, lang),
    canonical,
    alts,
    jsonLd: pageJsonLd({
      lang,
      title: page.title[lang],
      description: described(page, lang),
      canonical,
      page,
    }),
  })}
<body${lang === "en" ? ' data-unit="us"' : ""}>
${article(page, lang, inner, introHtml)}
</body>
</html>
`;
  assertNoRawTemplates(html, `${page.id} ${lang}`);
  return html;
}

export function assertNoRawTemplates(html, label) {
  const headEnd = html.indexOf("</head>");
  const headHtml = headEnd >= 0 ? html.slice(0, headEnd) : html;
  if (headHtml.includes("{{")) throw new Error(`raw template in head ${label}`);
  const body = html.slice(html.indexOf("<body"));
  const visible = body
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, "");
  if (visible.includes("{{")) throw new Error(`raw template in text ${label}`);
}

const LEGAL = {
  privacy: {
    path: "/privacy/",
    title: "Privacy",
    description: "How DoughCalc handles recipes, saved settings, and anonymous page-view counts.",
    body: `<h1>Privacy</h1>
<p>DoughCalc runs every calculation in your browser. Recipes and the numbers you type are not collected and are not uploaded. All recipe numbers typed into the calculators stay in the browser.</p>
<p>The unit you pick and the last inputs on each tool are stored only in localStorage on this device.</p>
<p>This site uses Google Analytics 4 for anonymous usage statistics. GA4 stores a first-party <code>_ga</code> cookie with ad personalization disabled. Those statistics are not tied to your name or to what you type into a tool. Page addresses sent to Google Analytics omit query strings and hashes.</p>
<p>This site also uses Cloudflare's anonymous analytics to count page views. That count is not tied to your name or to what you type into a tool.</p>
<p>If Google AdSense advertising is added later, those ads may use cookies and other third-party ad technology. You can review the choices in <a href="https://adssettings.google.com/">Google ad settings</a>.</p>
<p>Questions: <a href="mailto:alan.chang198807@gmail.com">alan.chang198807@gmail.com</a></p>`,
  },
  about: {
    path: "/about/",
    title: "About",
    description: "DoughCalc is an independent baker's percentage calculator for home baking.",
    body: `<h1>About</h1>
<p>DoughCalc is a baker's percentage calculator for home baking. It turns flour, hydration, starter, salt, and yeast into weights for sourdough, pizza dough, bread, rolls, and flatbreads.</p>
<p>The same site includes converters for grams and cups, butter, tablespoons, sourdough starter feeding, sugar, flour, oven temperature, and a recipe scaler.</p>
<p>DoughCalc is made by an independent developer.</p>
<p>Contact: <a href="mailto:alan.chang198807@gmail.com">alan.chang198807@gmail.com</a></p>`,
  },
};

export function renderLegal(kind) {
  const page = LEGAL[kind];
  const canonical = absoluteUrl(page.path);
  const alts = [
    { hreflang: "en", href: canonical },
    { hreflang: "x-default", href: canonical },
  ];
  return `${head({ lang: "en", title: page.title, description: page.description, canonical, alts, jsonLd: legalJsonLd(page) })}
<body data-unit="us">
${header("en", page.path)}
<main id="main">
${page.body}
</main>
${footer("en")}
${renderSearchIndex("en")}
</body>
</html>
`;
}

export function renderRoot() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(ui.en.siteName)}</title>
<link rel="canonical" href="${absoluteUrl("/en/")}">
<meta http-equiv="refresh" content="0; url=/en/">
<meta name="robots" content="noindex">
${shareMeta()}
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#8d3b1d">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css">
${analyticsTags()}
</head>
<body>
<main id="main">
<p><a href="/en/">English dough calculator</a></p>
</main>
${sharedPrivacyFooter()}
</body>
</html>
`;
}

function sharedPrivacyFooter() {
  const notes = LANGS.map((lang) => {
    const langAttr = lang === "en" ? "" : ` lang="${HTML_LANG[lang]}"`;
    return `<p class="privacy"${langAttr}>${escapeHtml(ui[lang].privacy)}</p>`;
  }).join("\n");
  return `<footer>
${notes}
<p><a href="/privacy/">Privacy</a> <a href="/about/">About</a></p>
</footer>`;
}

export function renderNotFound() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(ui.en.notFoundTitle)}</title>
<meta name="robots" content="noindex">
${shareMeta()}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css">
${analyticsTags()}
</head>
<body>
<main id="main">
<h1>${escapeHtml(ui.en.notFoundTitle)}</h1>
<p>${escapeHtml(ui.en.notFoundBody)}</p>
<p><a href="/en/">English dough calculator</a></p>
</main>
${sharedPrivacyFooter()}
</body>
</html>
`;
}

export function renderSitemap() {
  const urls = [];
  for (const page of pages) {
    for (const lang of LANGS) {
      const loc = absoluteUrl(pagePath(lang, page.slug[lang]));
      const links = alternates(page)
        .map(
          (alt) =>
            `    <xhtml:link rel="alternate" hreflang="${escapeHtml(alt.hreflang)}" href="${escapeHtml(alt.href)}"/>`,
        )
        .join("\n");
      urls.push(`  <url>\n    <loc>${escapeHtml(loc)}</loc>\n${links}\n  </url>`);
    }
  }
  for (const path of ["/privacy/", "/about/"]) {
    const loc = absoluteUrl(path);
    const links = [
      `    <xhtml:link rel="alternate" hreflang="en" href="${escapeHtml(loc)}"/>`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeHtml(loc)}"/>`,
    ].join("\n");
    urls.push(`  <url>\n    <loc>${escapeHtml(loc)}</loc>\n${links}\n  </url>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`;
}

export function renderRobots() {
  return `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;
}
