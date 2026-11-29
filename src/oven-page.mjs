import { STEP_ICONS } from "./cups-page.mjs";
import { CHART, convertOven } from "./oven.mjs";
import {
  BBC,
  exampleRows,
  faqEntries,
  gapParagraphs,
  ovenCopy,
  presentOven,
  quickLines,
  sourceParagraphs,
} from "./oven-copy.mjs";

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

export function renderOvenInner(lang) {
  const copy = ovenCopy[lang];
  const opening = convertOven(copy.opening, { unit: "f", oven: "conventional" });
  const view = presentOven(opening, lang);
  const units = copy.units
    .map(
      ([id, label]) =>
        `<button type="button" class="secondary" data-unit="${id}" aria-pressed="${id === "f" ? "true" : "false"}">${escapeHtml(label)}</button>`,
    )
    .join("");
  const ovens = copy.ovens
    .map(
      ([id, label]) =>
        `<button type="button" class="secondary" data-oven="${id}" aria-pressed="${id === "conventional" ? "true" : "false"}">${escapeHtml(label)}</button>`,
    )
    .join("");
  const quick = quickLines(lang)
    .map((line, index) => `<p${index === 0 ? "" : ' class="quick-row"'}>${escapeHtml(line)}</p>`)
    .join("");
  const head = copy.chartHead.map((label) => `<th scope="col">${escapeHtml(label)}</th>`).join("");
  const rows = CHART.map((row) => {
    const fahrenheit = row.f == null ? copy.noChartF : String(row.f);
    return `<tr><th scope="row">${escapeHtml(row.gas)}</th><td>${row.c}</td><td>${row.fan}</td><td>${escapeHtml(fahrenheit)}</td></tr>`;
  }).join("");
  const steps = copy.steps
    .map((sentence, index) => `<li>${STEP_ICONS[index]}<span>${escapeHtml(sentence)}</span></li>`)
    .join("");
  const example = exampleRows(lang)
    .map((row) => `<tr><td>${escapeHtml(row[0])}</td><td>${escapeHtml(row[1])}</td></tr>`)
    .join("");
  const faq = faqEntries(lang)
    .map(([question, answer]) => `<h3>${escapeHtml(question)}</h3><p>${escapeHtml(answer)}</p>`)
    .join("");
  const sources = sourceParagraphs(lang)
    .map((paragraph) => linkText(paragraph, [[copy.bbc, BBC]]))
    .join("");
  const gaps = gapParagraphs(lang).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("");
  return `<div class="quick-answer">${quick}</div>
<form id="oven-calc" class="cups-tool oven-tool" autocomplete="off" data-unit="f" data-oven="conventional" onsubmit="return false">
<p class="privacy-line">${escapeHtml(copy.privacy)}</p>
<p class="limits">${escapeHtml(copy.limits)}</p>
<label class="field"><span class="label">${escapeHtml(copy.amount)}</span><input name="amount" inputmode="decimal" value="${escapeHtml(copy.opening)}"></label>
</form>
<section class="card result" aria-live="polite">
<h2>${escapeHtml(copy.result)}</h2>
<span id="form-error" class="error" role="alert" hidden></span>
<p class="hero" id="out-main"><span class="nowrap">${escapeHtml(view.hero)}</span></p>
<dl>
<div><dt>${escapeHtml(copy.otherLabel)}</dt><dd id="out-other">${escapeHtml(view.other)}</dd></div>
<div><dt>${escapeHtml(copy.gasLabel)}</dt><dd id="out-gas">${escapeHtml(view.gas)}</dd></div>
<div><dt>${escapeHtml(copy.fanLabel)}</dt><dd id="out-fan">${escapeHtml(view.fan)}</dd></div>
<div><dt>${escapeHtml(copy.dialLabel)}</dt><dd id="out-dial">${escapeHtml(view.dial)}</dd></div>
<div id="row-chart"${view.chart ? "" : " hidden"}><dt>${escapeHtml(copy.chartLabel)}</dt><dd id="out-chart">${escapeHtml(view.chart)}</dd></div>
</dl>
<div class="actions">
<button type="button" id="copy">${escapeHtml(copy.copy)}</button>
<button type="button" id="print" class="secondary">${escapeHtml(copy.print)}</button>
</div>
<textarea id="recipe-text" hidden readonly></textarea>
</section>
<div class="units" role="group">${units}</div>
<div class="units ovens" role="group">${ovens}</div>
<section>
<h2>${escapeHtml(copy.whyTitle)}</h2>
<p>${escapeHtml(copy.why)}</p>
<p>${escapeHtml(copy.tie)}</p>
</section>
<section class="chart-wrap">
<h2>${escapeHtml(copy.chartTitle)}</h2>
<div class="chart-scroll"><table class="chart"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>
<p>${escapeHtml(copy.chartNote)}</p>
</section>
<section class="howto"><h2>${escapeHtml(copy.howtoTitle)}</h2><ol>${steps}</ol></section>
<section class="example"><h2>${escapeHtml(copy.exampleTitle)}</h2><div class="chart-scroll"><table><thead><tr><th>${escapeHtml(copy.before)}</th><th>${escapeHtml(copy.after)}</th></tr></thead><tbody>${example}</tbody></table></div></section>
<section class="faq"><h2>${escapeHtml(copy.faqTitle)}</h2>${faq}</section>
<section class="sources-note"><h2>${escapeHtml(copy.sourcesTitle)}</h2>${sources}</section>
<section class="gap"><h2>${escapeHtml(copy.gapTitle)}</h2>${gaps}</section>
<script type="module" src="/assets/oven.js"></script>`;
}
