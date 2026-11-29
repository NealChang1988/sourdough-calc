import { STEP_ICONS } from "./cups-page.mjs";
import { feedTarget } from "./feed.mjs";
import {
  FEED_LINKS,
  exampleRows,
  faqEntries,
  feedCopy,
  gapParagraphs,
  presentFeed,
  quickLines,
  sourceParagraphs,
  workedRows,
} from "./feed-copy.mjs";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function linkText(paragraph, pairs) {
  let html = escapeHtml(paragraph);
  for (const [label, href] of pairs) {
    const target = escapeHtml(label);
    if (label && html.includes(target)) html = html.replace(target, `<a href="${escapeHtml(href)}">${target}</a>`);
  }
  return `<p>${html}</p>`;
}

export function renderFeedInner(lang) {
  const copy = feedCopy[lang];
  const view = presentFeed(feedTarget(copy.openingTarget, 1), lang);
  const modes = copy.modes
    .map(
      ([id, label]) =>
        `<button type="button" class="secondary" data-mode="${id}" aria-pressed="${id === "target" ? "true" : "false"}">${escapeHtml(label)}</button>`,
    )
    .join("");
  const presets = copy.presets
    .map(
      (label) =>
        `<button type="button" class="secondary" data-ratio="${label}" aria-pressed="${label === "1:1:1" ? "true" : "false"}">${escapeHtml(label)}</button>`,
    )
    .join("");
  const quick = quickLines(lang)
    .map((line, index) => `<p${index === 0 ? "" : ' class="quick-row"'}>${escapeHtml(line)}</p>`)
    .join("");
  const tableHead = copy.tableHead.map((label) => `<th scope="col">${escapeHtml(label)}</th>`).join("");
  const unit = lang === "en" ? "g" : "克";
  const tableRows = workedRows()
    .map((row) => {
      const note = row.diff === 0 ? "" : row.diff < 0 ? ` (−${Math.abs(row.diff)} ${unit})` : ` (+${row.diff} ${unit})`;
      return `<tr><th scope="row">${row.target} ${unit} ${row.ratio}</th><td>${row.starter}</td><td>${row.flour}</td><td>${row.water}</td><td>${row.actual}${note}</td></tr>`;
    })
    .join("");
  const steps = copy.steps
    .map((sentence, index) => `<li>${STEP_ICONS[index]}<span>${escapeHtml(sentence)}</span></li>`)
    .join("");
  const example = exampleRows(lang)
    .map((row) => `<tr><td>${escapeHtml(row[0])}</td><td>${escapeHtml(row[1])}</td></tr>`)
    .join("");
  const faq = faqEntries(lang)
    .map(([question, answer]) => `<h3>${escapeHtml(question)}</h3><p>${escapeHtml(answer)}</p>`)
    .join("");
  const linkPairs =
    lang === "en"
      ? [
          ["13 March 2025 feeding-ratio article", FEED_LINKS.ratios],
          ["feeding-and-maintaining recipe", FEED_LINKS.recipe],
          ["27 August 2025 schedule article", FEED_LINKS.schedule],
          ["20 May 2026 schedule article", FEED_LINKS.later],
        ]
      : [
          ["2025-03-13", FEED_LINKS.ratios],
          [lang === "zh-cn" ? "喂养与维持食谱" : "餵養與維持食譜", FEED_LINKS.recipe],
          ["2025-08-27", FEED_LINKS.schedule],
          ["2026-05-20", FEED_LINKS.later],
        ];
  const sources = sourceParagraphs(lang).map((paragraph) => linkText(paragraph, linkPairs)).join("");
  const gaps = gapParagraphs(lang).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("");
  return `<div class="quick-answer">${quick}</div>
<form id="feed-calc" class="cups-tool feed-tool" autocomplete="off" data-mode="target" data-n="1" onsubmit="return false">
<p class="privacy-line">${escapeHtml(copy.privacy)}</p>
<p class="limits">${escapeHtml(copy.limits)}</p>
<div class="units modes" role="group">${modes}</div>
<div data-panel="target">
<label class="field"><span class="label">${escapeHtml(copy.target)}</span><input name="target" inputmode="decimal" value="${escapeHtml(copy.openingTarget)}"></label>
</div>
<div data-panel="hand" hidden>
<label class="field"><span class="label">${escapeHtml(copy.starter)}</span><input name="starter" inputmode="decimal" value="${escapeHtml(copy.openingHand)}"></label>
</div>
<div data-panel="recipe" hidden>
<label class="field"><span class="label">${escapeHtml(copy.recipe)}</span><input name="recipe" inputmode="decimal" value="${escapeHtml(copy.openingRecipe)}"></label>
<label class="field"><span class="label">${escapeHtml(copy.keep)}</span><input name="keep" inputmode="decimal" value="${escapeHtml(copy.openingKeep)}"></label>
<label class="field"><span class="label">${escapeHtml(copy.extra)}</span><input name="extra" inputmode="decimal" value="${escapeHtml(copy.openingExtra)}"></label>
</div>
<div class="ratio-box" data-panel="ratio">
<p class="label">${escapeHtml(copy.ratio)}</p>
<div class="chips">${presets}<button type="button" class="secondary" data-ratio="custom" aria-pressed="false">${escapeHtml(copy.custom)}</button></div>
<label class="field" id="custom-n" hidden><span class="label">n</span><input name="n" inputmode="numeric" value=""></label>
</div>
</form>
<section class="card result" aria-live="polite">
<h2>${escapeHtml(copy.result)}</h2>
<p class="assume">${escapeHtml(copy.assume)}</p>
<span id="form-error" class="error" role="alert" hidden></span>
<p class="hero" id="out-main"><span class="nowrap">${escapeHtml(view.starter)}</span> + <span class="nowrap">${escapeHtml(view.flour)}</span> + <span class="nowrap">${escapeHtml(view.water)}</span></p>
<p class="roles">${escapeHtml(copy.starter)} · ${escapeHtml(lang === "en" ? "Flour" : copy.flourName)} · ${escapeHtml(lang === "en" ? "Water" : copy.waterName)}</p>
<p id="out-total">${escapeHtml(copy.totalLabel)} ${escapeHtml(view.total)}</p>
<p id="out-diff"${view.diff ? "" : " hidden"}>${escapeHtml(view.diff)}</p>
<p id="out-ratio">${escapeHtml(copy.ratioLabel)} ${escapeHtml(view.ratio)}</p>
<label class="field"><span class="label">${escapeHtml(copy.fedAt)}</span><input name="fed" inputmode="numeric" placeholder="08:00" autocomplete="off"></label>
<p id="out-time"></p>
<p id="out-experiment"></p>
<p id="out-time-note" class="hint" hidden></p>
<div class="actions">
<button type="button" id="copy">${escapeHtml(copy.copy)}</button>
<button type="button" id="print" class="secondary">${escapeHtml(copy.print)}</button>
</div>
<textarea id="recipe-text" hidden readonly></textarea>
</section>
<section>
<h2>${escapeHtml(copy.explainTitle)}</h2>
<p>${escapeHtml(copy.explain)}</p>
</section>
<section>
<h2>${escapeHtml(copy.volumeTitle)}</h2>
<p>${escapeHtml(copy.volume)} <a href="${FEED_LINKS.recipe}">${escapeHtml(copy.volumeLink)}</a></p>
</section>
<section>
<h2>${escapeHtml(copy.rhythmTitle)}</h2>
<p>${escapeHtml(copy.rhythm)}</p>
</section>
<section class="chart-wrap">
<h2>${escapeHtml(copy.tableTitle)}</h2>
<div class="chart-scroll"><table class="chart"><thead><tr>${tableHead}</tr></thead><tbody>${tableRows}</tbody></table></div>
</section>
<section class="howto"><h2>${escapeHtml(copy.howtoTitle)}</h2><ol>${steps}</ol></section>
<section class="example"><h2>${escapeHtml(copy.exampleTitle)}</h2><table><thead><tr><th>${escapeHtml(copy.before)}</th><th>${escapeHtml(copy.after)}</th></tr></thead><tbody>${example}</tbody></table></section>
<section class="faq"><h2>${escapeHtml(copy.faqTitle)}</h2>${faq}</section>
<section class="sources-note"><h2>${escapeHtml(copy.sourcesTitle)}</h2>${sources}</section>
<section class="gap"><h2>${escapeHtml(copy.gapTitle)}</h2>${gaps}</section>
<script type="module" src="/assets/feed.js"></script>`;
}
