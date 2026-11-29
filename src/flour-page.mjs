import { STEP_ICONS } from "./cups-page.mjs";
import { KING_ARTHUR_URL } from "./cups-copy.mjs";
import {
  exampleRows,
  faqEntries,
  flourCopy,
  gapParagraphs,
  presentFlour,
  quickLines,
  sourceParagraphs,
} from "./flour-copy.mjs";
import { flourCompute, fractionTable, gramTable } from "./flour.mjs";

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

export function renderFlourInner(lang) {
  const copy = flourCopy[lang];
  const opening = flourCompute(copy.opening, { ingredient: "ap", system: "us", direction: "cups" });
  const view = presentFlour(opening.result, lang);
  const types = copy.types
    .map(
      ([id, label]) =>
        `<button type="button" class="secondary" data-flour="${id}" aria-pressed="${id === "ap" ? "true" : "false"}">${escapeHtml(label)}</button>`,
    )
    .join("");
  const directions = copy.directions
    .map(
      ([id, label]) =>
        `<label><input type="radio" name="direction" value="${id}"${id === "cups" ? " checked" : ""}> ${escapeHtml(label)}</label>`,
    )
    .join("");
  const systems = copy.systems
    .map(
      ([id, label]) =>
        `<label><input type="radio" name="system" value="${id}"${id === "us" ? " checked" : ""}> ${escapeHtml(label)}</label>`,
    )
    .join("");
  const quick = quickLines(lang)
    .map((line, index) => `<p${index === 0 ? "" : ' class="quick-row"'}>${escapeHtml(line)}</p>`)
    .join("");
  const compare = view.compared
    .map((row) => `<tr><th scope="row">${escapeHtml(row.name)}</th><td>${escapeHtml(row.value)}</td></tr>`)
    .join("");
  const head = (labels) => labels.map((label) => `<th scope="col">${escapeHtml(label)}</th>`).join("");
  const fractions = fractionTable()
    .map((row) => `<tr><th scope="row">${escapeHtml(row.label)}</th>${row.cells.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
    .join("");
  const grams = gramTable()
    .map(
      (row) =>
        `<tr><th scope="row">${row.grams}</th>${row.cells.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}<td>${row.usda}</td></tr>`,
    )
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
  const sources = sourceParagraphs(lang)
    .map((paragraph) => linkText(paragraph, [[copy.chartLink, KING_ARTHUR_URL], ["USDA FoodData Central", "https://fdc.nal.usda.gov/"]]))
    .join("");
  const gaps = gapParagraphs(lang).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("");
  return `<div class="quick-answer">${quick}</div>
<form id="flour-calc" class="cups-tool flour-tool" autocomplete="off" data-flour="ap" onsubmit="return false">
<p class="privacy-line">${escapeHtml(copy.privacy)}</p>
<p class="limits">${escapeHtml(copy.limits)}</p>
<div class="units flours" role="group">${types}</div>
<label class="field"><span class="label">${escapeHtml(copy.amount)}</span><input name="amount" inputmode="decimal" value="${escapeHtml(copy.opening)}"></label>
</form>
<section class="card result" aria-live="polite">
<h2>${escapeHtml(copy.result)}</h2>
<span id="form-error" class="error" role="alert" hidden></span>
<p id="detected" class="detected"></p>
<p class="hero" id="out-main"><span class="nowrap">${escapeHtml(view.hero)}</span></p>
<p id="out-scoop">${view.scoop ? `${escapeHtml(copy.rows.scoop)} ${escapeHtml(view.scoop)}` : ""}</p>
<dl id="out-rows">
<div><dt>${escapeHtml(copy.rows.cups)}</dt><dd id="out-cups">${escapeHtml(view.cups)}</dd></div>
<div><dt>${escapeHtml(copy.rows.tbsp)}</dt><dd id="out-tbsp">${escapeHtml(view.tbsp)}</dd></div>
<div><dt>${escapeHtml(copy.rows.tsp)}</dt><dd id="out-tsp">${escapeHtml(view.tsp)}</dd></div>
<div><dt>${escapeHtml(copy.rows.ml)}</dt><dd id="out-ml">${escapeHtml(view.ml)}</dd></div>
<div><dt>${escapeHtml(copy.rows.oz)}</dt><dd id="out-oz">${escapeHtml(view.oz)}</dd></div>
</dl>
<div class="actions">
<button type="button" id="copy">${escapeHtml(copy.copy)}</button>
<button type="button" id="print" class="secondary">${escapeHtml(copy.print)}</button>
</div>
<textarea id="recipe-text" hidden readonly></textarea>
</section>
<form id="flour-options" class="cups-tool" autocomplete="off" onsubmit="return false">
<fieldset class="modes"><legend>${escapeHtml(copy.directions[0][1])}</legend>${directions}</fieldset>
<fieldset class="standards"><legend>${escapeHtml(copy.systems[0][1])}</legend>${systems}</fieldset>
</form>
<section class="chart-wrap">
<h2>${escapeHtml(copy.compareTitle)}</h2>
<div class="chart-scroll"><table class="chart" id="compare"><tbody>${compare}</tbody></table></div>
</section>
<section>
<h2>${escapeHtml(copy.differTitle)}</h2>
${linkText(copy.differ, [[copy.chartLink, KING_ARTHUR_URL]])}
<p>${escapeHtml(copy.twoCups)}</p>
</section>
<section>
<h2>${escapeHtml(copy.levelTitle)}</h2>
<p>${escapeHtml(copy.level)} <a href="${KING_ARTHUR_URL}">${escapeHtml(copy.chartLink)}</a></p>
</section>
<section class="chart-wrap">
<h2>${escapeHtml(copy.fractionTitle)}</h2>
<div class="chart-scroll"><table class="chart"><thead><tr>${head(copy.fractionHead)}</tr></thead><tbody>${fractions}</tbody></table></div>
</section>
<section class="chart-wrap">
<h2>${escapeHtml(copy.gramTitle)}</h2>
<div class="chart-scroll"><table class="chart"><thead><tr>${head(copy.gramHead)}</tr></thead><tbody>${grams}</tbody></table></div>
</section>
<section class="howto"><h2>${escapeHtml(copy.howtoTitle)}</h2><ol>${steps}</ol></section>
<section class="example"><h2>${escapeHtml(copy.exampleTitle)}</h2><table><thead><tr><th>${escapeHtml(copy.before)}</th><th>${escapeHtml(copy.after)}</th></tr></thead><tbody>${example}</tbody></table></section>
<section class="faq"><h2>${escapeHtml(copy.faqTitle)}</h2>${faq}</section>
<section class="sources-note"><h2>${escapeHtml(copy.sourcesTitle)}</h2>${sources}</section>
<section class="gap"><h2>${escapeHtml(copy.gapTitle)}</h2>${gaps}</section>
<script type="module" src="/assets/flour.js"></script>`;
}
