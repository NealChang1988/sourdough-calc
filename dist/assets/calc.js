import { readBallQuery } from "./ball-weight.mjs";
import { effectiveHydration, fillAmounts, formatAmount, parseInputs, recipeFor } from "./formula.mjs";
import {
  appendPageUrl,
  convertWeightText,
  formatWeightFromGrams,
  formatWeightInputFromGrams,
  commitWeightText,
  shouldShowFieldError,
} from "./units.mjs";

const UNIT_KEY = "doughcalc.unit";
const form = document.querySelector("#calc");
const labels = JSON.parse(document.querySelector("#labels").textContent);
const preset = JSON.parse(document.querySelector("#preset").textContent);
const outs = {
  flour: document.querySelector("#out-flour"),
  water: document.querySelector("#out-water"),
  starter: document.querySelector("#out-starter"),
  salt: document.querySelector("#out-salt"),
  yeast: document.querySelector("#out-yeast"),
  total: document.querySelector("#out-total"),
  effective: document.querySelector("#out-effective"),
};
const error = document.querySelector("#form-error");
const defaultError = error.textContent;
const copyButton = document.querySelector("#copy");
const recipeBox = document.querySelector("#recipe-text");
const copyLabel = copyButton.textContent;
const pageUrl = `${location.origin}${location.pathname}`;
const exactGrams = { flour: null, per: null };

function forgetExactGrams() {
  exactGrams.flour = null;
  exactGrams.per = null;
}

function rememberExact(parsed) {
  if (!parsed?.ok) return;
  if (!Number.isFinite(exactGrams.flour)) exactGrams.flour = parsed.preset.flour;
  if (!Number.isFinite(exactGrams.per)) exactGrams.per = parsed.preset.gramsPerBall;
}

function seedPresetGrams() {
  const solved = recipeFor(preset);
  const flourGrams = preset.mode === "balls" ? solved.flour : preset.flour;
  const unit = currentUnit();
  const flourInput = form.querySelector("[name=flour]");
  const perInput = form.querySelector("[name=gramsPerBall]");
  if (flourInput.value === formatWeightInputFromGrams(flourGrams, unit)) exactGrams.flour = flourGrams;
  if (perInput.value === formatWeightInputFromGrams(preset.gramsPerBall, unit)) exactGrams.per = preset.gramsPerBall;
}

function writeExactWeights(unit) {
  if (Number.isFinite(exactGrams.flour)) {
    form.querySelector("[name=flour]").value = formatWeightInputFromGrams(exactGrams.flour, unit);
  }
  if (Number.isFinite(exactGrams.per)) {
    form.querySelector("[name=gramsPerBall]").value = formatWeightInputFromGrams(exactGrams.per, unit);
  }
}

function storageKey() {
  return `doughcalc.fields:${location.pathname}`;
}

function currentUnit() {
  return localStorage.getItem(UNIT_KEY) === "metric" ? "metric" : "us";
}

function setWeightLabels(unit) {
  const text = unit === "us" ? "oz" : "g";
  for (const el of document.querySelectorAll("[data-weight-label]")) el.textContent = text;
}

function setUnit(unit) {
  localStorage.setItem(UNIT_KEY, unit === "metric" ? "metric" : "us");
  document.documentElement.dataset.unit = unit === "metric" ? "metric" : "us";
  for (const button of document.querySelectorAll("[data-set-unit]")) {
    button.setAttribute("aria-pressed", button.dataset.setUnit === unit ? "true" : "false");
  }
  setWeightLabels(unit);
  document.dispatchEvent(new CustomEvent("doughcalc-unit", { detail: unit }));
}

function weightToGrams(name, unit, phase) {
  const input = form.querySelector(`[name="${name}"]`);
  const parsed = commitWeightText(input.value, unit, phase);
  if (parsed.committed) input.value = parsed.text;
  if (parsed.mismatch) return { mismatch: true, message: parsed.message };
  if (!parsed.ok) return { text: input.value };
  return { text: String(parsed.grams) };
}

function readForm(phase) {
  const data = new FormData(form);
  const unit = currentUnit();
  const mode = data.get("mode") === "balls" ? "balls" : "flour";
  const activeWeight = mode === "balls" ? "gramsPerBall" : "flour";
  const weight = weightToGrams(activeWeight, unit, phase);
  if (weight.mismatch) return { ok: false, field: activeWeight, message: weight.message };
  const flour = mode === "flour" ? weight.text : data.get("flour");
  const gramsPerBall = mode === "balls" ? weight.text : data.get("gramsPerBall");
  return parseInputs({
    mode,
    flour,
    balls: data.get("balls"),
    gramsPerBall,
    hydration: data.get("hydration"),
    starter: data.get("starter"),
    salt: data.get("salt"),
    yeast: data.get("yeast"),
  });
}

function showRecipe(recipe, inputPreset) {
  const unit = currentUnit();
  for (const key of ["flour", "water", "starter", "salt", "yeast", "total"]) {
    outs[key].textContent = formatWeightFromGrams(recipe[key], unit);
  }
  outs.effective.textContent = `${formatAmount(effectiveHydration(recipe))}%`;
  if (new FormData(form).get("mode") === "balls") {
    form.querySelector("[name=flour]").value = formatWeightInputFromGrams(recipe.flour, unit);
  }
  for (const el of document.querySelectorAll("[data-template]")) {
    const text = fillAmounts(el.dataset.template, recipe, inputPreset).trim();
    el.textContent = text;
    const item = el.closest("ol > li");
    if (item) item.hidden = text === "";
  }
}

function recipeText(recipe) {
  const unit = currentUnit();
  const sep = ": ";
  const lines = [labels.title];
  const rows = [
    ["flour", true],
    ["water", true],
    ["starter", recipe.starter !== 0],
    ["salt", true],
    ["yeast", recipe.yeast !== 0],
    ["total", true],
  ];
  for (const [key, show] of rows) {
    if (!show) continue;
    lines.push(`${labels[key]}${sep}${formatWeightFromGrams(recipe[key], unit)}`);
  }
  lines.push(`${labels.effective}${sep}${formatAmount(effectiveHydration(recipe))}%`);
  return appendPageUrl(lines.join("\n"), pageUrl);
}

function syncPanels() {
  const mode = new FormData(form).get("mode");
  form.querySelector("[data-panel=flour]").hidden = mode !== "flour";
  form.querySelector("[data-panel=balls]").hidden = mode !== "balls";
}

function clearRecipe() {
  for (const key of Object.keys(outs)) outs[key].textContent = "—";
}

function showError(field, message) {
  error.hidden = false;
  error.textContent = message || defaultError;
  const input = field ? form.querySelector(`[name="${field}"]`) : null;
  const panel = input?.closest("[data-panel]");
  if (input && !panel?.hidden) {
    input.insertAdjacentElement("afterend", error);
    return;
  }
  document.querySelector(".result h2").insertAdjacentElement("afterend", error);
}

function saveInputs() {
  const data = { unit: currentUnit(), mode: new FormData(form).get("mode") };
  for (const name of ["flour", "gramsPerBall", "hydration", "starter", "salt", "yeast", "balls"]) {
    data[name] = form.querySelector(`[name="${name}"]`).value;
  }
  localStorage.setItem(storageKey(), JSON.stringify(data));
}

function update(phase) {
  syncPanels();
  const parsed = readForm(phase);
  if (!parsed.ok) {
    clearRecipe();
    if (parsed.message) {
      showError(parsed.field, parsed.message);
      return parsed;
    }
    if (!shouldShowFieldError(form.querySelector(`[name="${parsed.field}"]`)?.value)) {
      error.hidden = true;
      return parsed;
    }
    showError(parsed.field);
    return parsed;
  }
  error.hidden = true;
  rememberExact(parsed);
  showRecipe(recipeFor(parsed.preset), parsed.preset);
  return parsed;
}

function applyShare(params) {
  const mode = params.get("mode") === "balls" ? "balls" : "flour";
  const radio = form.querySelector(`input[name="mode"][value="${mode}"]`);
  if (radio) radio.checked = true;
  const map = {
    flour: "flour",
    per: "gramsPerBall",
    hydration: "hydration",
    starter: "starter",
    salt: "salt",
    yeast: "yeast",
    balls: "balls",
  };
  for (const [key, name] of Object.entries(map)) {
    if (!params.has(key)) continue;
    const input = form.querySelector(`[name="${name}"]`);
    if (input) input.value = params.get(key);
  }
}

function applySaved(saved, unit) {
  const from = saved.unit === "metric" ? "metric" : "us";
  if (saved.mode) {
    const radio = form.querySelector(`input[name="mode"][value="${saved.mode}"]`);
    if (radio) radio.checked = true;
  }
  for (const name of ["hydration", "starter", "salt", "yeast", "balls"]) {
    if (saved[name] != null) form.querySelector(`[name="${name}"]`).value = saved[name];
  }
  const flour = saved.flour ?? "";
  const per = saved.gramsPerBall ?? "";
  form.querySelector("[name=flour]").value = from === unit ? flour : convertWeightText(flour, from, unit);
  form.querySelector("[name=gramsPerBall]").value = from === unit ? per : convertWeightText(per, from, unit);
}

function pageSearch() {
  return typeof window.__doughcalcSearch === "string" ? window.__doughcalcSearch : location.search;
}

function applyBallQuery() {
  const params = new URLSearchParams(pageSearch());
  if (params.has("unit")) return;
  const query = readBallQuery(pageSearch());
  if (!query) return;
  const ballsMode = form.querySelector('input[name="mode"][value="balls"]');
  if (!ballsMode) return;
  ballsMode.checked = true;
  form.querySelector("[name=balls]").value = query.ballsText;
  exactGrams.per = query.grams;
  form.querySelector("[name=gramsPerBall]").value = formatWeightInputFromGrams(query.grams, currentUnit());
}

function writePreset(unit) {
  const solved = recipeFor(preset);
  const flourGrams = preset.mode === "balls" ? solved.flour : preset.flour;
  const radio = form.querySelector(`input[name="mode"][value="${preset.mode}"]`);
  if (radio) radio.checked = true;
  form.querySelector("[name=flour]").value = formatWeightInputFromGrams(flourGrams, unit);
  form.querySelector("[name=gramsPerBall]").value = formatWeightInputFromGrams(preset.gramsPerBall, unit);
  for (const name of ["hydration", "starter", "salt", "yeast", "balls"]) {
    form.querySelector(`[name="${name}"]`).value = String(preset[name]);
  }
  forgetExactGrams();
  seedPresetGrams();
}

function boot() {
  const params = new URLSearchParams(pageSearch());
  const share = params.has("unit") && (params.has("flour") || params.has("per") || params.has("hydration"));
  if (share) {
    const unit = params.get("unit") === "metric" ? "metric" : "us";
    setUnit(unit);
    applyShare(params);
  } else {
    const unit = currentUnit();
    setUnit(unit);
    const raw = localStorage.getItem(storageKey());
    if (raw) {
      try {
        applySaved(JSON.parse(raw), unit);
      } catch {
        /* keep the server-rendered example */
      }
    } else if (unit === "metric") writePreset("metric");
    else setWeightLabels("us");
  }
}

form.addEventListener("input", (event) => {
  if (event.target?.name === "flour") exactGrams.flour = null;
  if (event.target?.name === "gramsPerBall") exactGrams.per = null;
  update(event.inputType === "insertFromPaste" ? "paste" : "input");
  saveInputs();
});
form.addEventListener("change", () => {
  update("change");
  saveInputs();
});
form.addEventListener("focusout", (event) => {
  if (event.target?.name !== "flour" && event.target?.name !== "gramsPerBall") return;
  update("blur");
  saveInputs();
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  update("submit");
  saveInputs();
});

for (const button of document.querySelectorAll("[data-set-unit]")) {
  button.addEventListener("click", () => {
    const next = button.dataset.setUnit === "metric" ? "metric" : "us";
    const prev = currentUnit();
    if (prev === next) return;
    const parsed = readForm();
    if (parsed.ok) rememberExact(parsed);
    setUnit(next);
    if (parsed.ok) writeExactWeights(next);
    update();
    saveInputs();
  });
}

document.querySelector("#clear-inputs")?.addEventListener("click", () => {
  forgetExactGrams();
  for (const name of ["flour", "gramsPerBall", "hydration", "starter", "salt", "yeast", "balls"]) {
    form.querySelector(`[name="${name}"]`).value = "";
  }
  update();
  saveInputs();
});

document.querySelector("#reset-defaults")?.addEventListener("click", () => {
  localStorage.removeItem(storageKey());
  setUnit("us");
  writePreset("us");
  update();
  saveInputs();
});

async function writeClipboard(text, button, restore) {
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
    recipeBox.hidden = true;
  } catch {
    recipeBox.hidden = false;
    recipeBox.value = text;
    recipeBox.focus();
    recipeBox.select();
    copied = document.execCommand("copy");
  }
  button.textContent = copied ? labels.copied : labels.copyFail;
  if (copied) setTimeout(() => { button.textContent = restore; }, 1600);
}

copyButton.addEventListener("click", async () => {
  const parsed = readForm();
  if (!parsed.ok) {
    clearRecipe();
    showError(parsed.field);
    return;
  }
  const text = recipeText(recipeFor(parsed.preset));
  recipeBox.value = text;
  await writeClipboard(text, copyButton, copyLabel);
});

document.querySelector("#copy-link")?.addEventListener("click", async () => {
  const button = document.querySelector("#copy-link");
  const restore = button.textContent;
  const url = new URL(location.pathname, location.origin);
  const unit = currentUnit();
  url.searchParams.set("unit", unit);
  url.searchParams.set("mode", new FormData(form).get("mode") || "flour");
  url.searchParams.set("flour", form.querySelector("[name=flour]").value);
  url.searchParams.set("per", form.querySelector("[name=gramsPerBall]").value);
  for (const name of ["hydration", "starter", "salt", "yeast", "balls"]) {
    url.searchParams.set(name, form.querySelector(`[name=${name}]`).value);
  }
  recipeBox.value = url.href;
  await writeClipboard(url.href, button, restore);
});

document.querySelector("#print")?.addEventListener("click", () => {
  window.print();
});

const pdfButton = document.querySelector("#download-pdf");
const pdfError = document.querySelector("#pdf-error");
if (pdfButton) {
  const pdfLabel = pdfButton.dataset.label;
  let pdfBusy = false;
  async function runPdf() {
    if (pdfBusy) return;
    const parsed = readForm();
    if (!parsed.ok) {
      clearRecipe();
      showError(parsed.field);
      pdfButton.disabled = false;
      pdfButton.textContent = pdfLabel;
      return;
    }
    error.hidden = true;
    const recipe = recipeFor(parsed.preset);
    showRecipe(recipe, parsed.preset);
    pdfBusy = true;
    pdfButton.disabled = true;
    pdfButton.textContent = pdfButton.dataset.busy;
    try {
      const meta = JSON.parse(document.querySelector("#pdf-meta").textContent);
      const pdf = await import("./pdf-doc.js");
      const bytes = await pdf.buildRecipePdf({
        title: meta.title,
        url: meta.url,
        lang: meta.lang,
        fontUrl: meta.fontUrl,
        labels: meta.labels,
        method: {
          heading: meta.method.heading,
          lead: meta.method.leadTemplate
            ? fillAmounts(meta.method.leadTemplate, recipe, parsed.preset)
            : meta.method.lead,
          steps: meta.method.steps.map((step) => ({
            title: step.title,
            body: step.bodyTemplate ? fillAmounts(step.bodyTemplate, recipe, parsed.preset).trim() : step.body,
          })),
        },
        inputs: parsed.preset,
        recipe,
      });
      pdf.downloadPdf(bytes, meta.filename);
      if (pdfError) pdfError.hidden = true;
    } catch (err) {
      console.error(err);
      if (pdfError) pdfError.hidden = false;
    } finally {
      pdfBusy = false;
      pdfButton.disabled = false;
      pdfButton.textContent = pdfLabel;
    }
  }
  window.__pdfReady = true;
  pdfButton.addEventListener("click", () => {
    runPdf();
  });
  if (window.__pdfPending) {
    window.__pdfPending = false;
    runPdf();
  }
}

boot();
seedPresetGrams();
applyBallQuery();
update();
