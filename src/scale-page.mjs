import { STEP_ICONS } from "./cups-page.mjs";
import {
  ATK_URL,
  KING_ARTHUR_URL,
  exampleRows,
  faqEntries,
  gapParagraphs,
  noteText,
  panTable,
  quickLines,
  reasonText,
  sampleFor,
  scaleCopy,
  sourceParagraphs,
  statusText,
  vanillaRows,
} from "./scale-copy.mjs";
import { formatFactor, round9to13, scaleRecipe } from "./scale.mjs";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function displayText(value) {
  return escapeHtml(value).replace(/(\d) (\d+\/\d+)/g, "$1&nbsp;$2");
}

function linkText(paragraph, pairs) {
  let html = escapeHtml(paragraph);
  for (const [label, href] of pairs) {
    const target = escapeHtml(label);
    if (label && html.includes(target)) html = html.replace(target, `<a href="${escapeHtml(href)}">${target}</a>`);
  }
  return `<p>${html}</p>`;
}

function lineHtml(line, lang) {
  const reason = reasonText(line.reason, lang);
  const note = noteText(line, lang);
  const extra = [reason, note].filter(Boolean).join(" · ");
  return `<li data-status="${line.status}"><span class="mark">${escapeHtml(statusText(line.status, lang))}</span> <span class="line">${displayText(line.text)}</span>${extra ? ` <span class="note">${escapeHtml(extra)}</span>` : ""}</li>`;
}

export function renderScaleInner(lang) {
  const copy = scaleCopy[lang];
  const factor = formatFactor(1.5);
  const sample = sampleFor(lang);
  const opening = scaleRecipe(sample, 1.5);
  const modes = ["multiplier", "servings", "pan"]
    .map((id, index) => {
      const label = copy[id === "multiplier" ? "multiplier" : id === "servings" ? "servings" : "pan"];
      const or = index === 0 ? "" : `<span class="or">${escapeHtml(copy.or)}</span>`;
      return `${or}<button type="button" class="secondary" data-mode="${id}" aria-pressed="${id === "multiplier" ? "true" : "false"}">${escapeHtml(label)}</button>`;
    })
    .join("");
  const shortcuts = copy.shortcuts
    .map((value) => `<button type="button" class="secondary" data-shortcut="${value}">×${value}</button>`)
    .join("");
  const shapes = (name, selected) =>
    copy.shapes
      .map(
        ([id, label]) =>
          `<button type="button" class="secondary" data-shape="${name}" data-value="${id}" aria-pressed="${id === selected ? "true" : "false"}">${escapeHtml(label)}</button>`,
      )
      .join("");
  const units = (name, selected) =>
    copy.units
      .map(
        ([id, label]) =>
          `<button type="button" class="secondary" data-unit="${name}" data-value="${id}" aria-pressed="${id === selected ? "true" : "false"}">${escapeHtml(label)}</button>`,
      )
      .join("");
  const quick = quickLines(lang)
    .map((line, index) => `<p${index === 0 ? "" : ' class="quick-row"'}>${escapeHtml(line)}</p>`)
    .join("");
  const lines = opening.lines.map((line) => lineHtml(line, lang)).join("");
  const head = copy.chartHead.map((label) => `<th scope="col">${escapeHtml(label)}</th>`).join("");
  const rows = panTable(lang)
    .map((row) => `<tr><th scope="row">${escapeHtml(row.label)}</th><td>${escapeHtml(row.factor)}</td><td>${escapeHtml(row.atk)}</td></tr>`)
    .join("");
  const vanilla = vanillaRows(lang)
    .map((line) => `<li>${displayText(line.text)}${line.note ? ` <span class="note">${escapeHtml(noteText(line, lang))}</span>` : ""}</li>`)
    .join("");
  const steps = copy.steps
    .map((sentence, index) => `<li>${STEP_ICONS[index]}<span>${escapeHtml(sentence)}</span></li>`)
    .join("");
  const example = exampleRows(lang)
    .map((row) => `<tr><td>${escapeHtml(row[0])}</td><td>${displayText(row[1])}</td></tr>`)
    .join("");
  const faq = faqEntries(lang)
    .map(([question, answer]) => `<h3>${escapeHtml(question)}</h3><p>${escapeHtml(answer)}</p>`)
    .join("");
  const sources = sourceParagraphs(lang)
    .map((paragraph) => linkText(paragraph, [[copy.atk, ATK_URL], [copy.ka, KING_ARTHUR_URL]]))
    .join("");
  const gaps = gapParagraphs(lang).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("");
  const from = copy.openingFrom;
  const to = copy.openingTo;
  return `<div class="quick-answer">${quick}</div>
<form id="scale-calc" class="cups-tool scale-tool" autocomplete="off" data-mode="multiplier" onsubmit="return false">
<p class="privacy-line">${escapeHtml(copy.privacy)}</p>
<p class="limits">${escapeHtml(copy.limits)}</p>
<div class="modes" role="group">${modes}</div>
<div class="mode-panel" data-panel="multiplier">
<label class="field"><span class="label">${escapeHtml(copy.multiplier)}</span><input name="multiplier" inputmode="decimal" value="${escapeHtml(copy.openingMultiplier)}"></label>
<div class="units shortcuts">${shortcuts}</div>
</div>
<div class="mode-panel" data-panel="servings" hidden>
<label class="field"><span class="label">${escapeHtml(copy.originalServings)}</span><input name="original" inputmode="decimal" value="${escapeHtml(copy.openingOriginal)}"></label>
<label class="field"><span class="label">${escapeHtml(copy.neededServings)}</span><input name="needed" inputmode="decimal" value="${escapeHtml(copy.openingNeeded)}"></label>
</div>
<div class="mode-panel" data-panel="pan" hidden>
<p class="label">${escapeHtml(copy.originalPan)}</p>
<div class="units">${shapes("from", from.shape)}</div>
<div class="units">${units("from", from.unit)}</div>
<label class="field"><span class="label">${escapeHtml(copy.originalPan)}</span><input name="from-a" inputmode="decimal" value="${escapeHtml(from.a)}"></label>
<label class="field rect-only" data-rect="from" hidden><span class="label">×</span><input name="from-b" inputmode="decimal" value="${escapeHtml(from.b)}"></label>
<p class="label">${escapeHtml(copy.newPan)}</p>
<div class="units">${shapes("to", to.shape)}</div>
<div class="units">${units("to", to.unit)}</div>
<label class="field"><span class="label">${escapeHtml(copy.newPan)}</span><input name="to-a" inputmode="decimal" value="${escapeHtml(to.a)}"></label>
<label class="field" data-rect="to"><span class="label">×</span><input name="to-b" inputmode="decimal" value="${escapeHtml(to.b)}"></label>
</div>
<input type="hidden" name="fromShape" value="${escapeHtml(from.shape)}">
<input type="hidden" name="fromUnit" value="${escapeHtml(from.unit)}">
<input type="hidden" name="toShape" value="${escapeHtml(to.shape)}">
<input type="hidden" name="toUnit" value="${escapeHtml(to.unit)}">
<input type="hidden" name="scaleMode" value="multiplier">
</form>
<section class="card result" aria-live="polite">
<h2>${escapeHtml(copy.result)}</h2>
<span id="form-error" class="error" role="alert" hidden></span>
<p class="hero" id="out-factor"><span class="nowrap">×${escapeHtml(factor)}</span></p>
<ul class="scaled" id="out-lines">${lines}</ul>
<div class="actions">
<button type="button" id="copy">${escapeHtml(copy.copy)}</button>
<button type="button" id="reset" class="secondary">${escapeHtml(copy.reset)}</button>
<button type="button" id="print" class="secondary">${escapeHtml(copy.print)}</button>
</div>
<textarea id="recipe-text" hidden readonly></textarea>
</section>
<form id="scale-recipe" autocomplete="off" onsubmit="return false">
<label class="field"><span class="label">${escapeHtml(copy.recipe)}</span><textarea name="recipe" rows="4">${escapeHtml(sample)}</textarea></label>
<p class="limits">${escapeHtml(copy.depth)}</p>
<p class="limits">${escapeHtml(copy.bake)}</p>
<p class="limits">${escapeHtml(copy.yeast)}</p>
</form>
<section class="chart-wrap">
<h2>${escapeHtml(copy.chartTitle)}</h2>
<div class="chart-scroll"><table class="chart"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>
<p>${escapeHtml(copy.chartNote)}</p>
</section>
<section>
<h2>${escapeHtml(copy.vanillaTitle)}</h2>
<p>×${escapeHtml(formatFactor(round9to13()))}</p>
<ul class="scaled">${vanilla}</ul>
</section>
<section class="howto"><h2>${escapeHtml(copy.howtoTitle)}</h2><ol>${steps}</ol></section>
<section class="example"><h2>${escapeHtml(copy.exampleTitle)}</h2><div class="chart-scroll"><table><thead><tr><th>${escapeHtml(copy.before)}</th><th>${escapeHtml(copy.after)}</th></tr></thead><tbody>${example}</tbody></table></div></section>
<section class="faq"><h2>${escapeHtml(copy.faqTitle)}</h2>${faq}</section>
<section class="sources-note"><h2>${escapeHtml(copy.sourcesTitle)}</h2>${sources}</section>
<section class="gap"><h2>${escapeHtml(copy.gapTitle)}</h2>${gaps}</section>
<script type="module" src="/assets/scale.js"></script>`;
}
