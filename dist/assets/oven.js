import { ovenCopy, presentOven } from "./oven-copy.mjs";
import { blankOvenState, convertOven, cycleOvenUnit, fToC } from "./oven.mjs";

const CANON_KEY = "doughcalc.ovenF";
const lang =
  document.documentElement.lang === "zh-CN" ? "zh-cn" : document.documentElement.lang === "zh-TW" ? "zh-tw" : "en";
const copy = ovenCopy[lang];
const form = document.querySelector("#oven-calc");
const amount = form.querySelector("[name=amount]");
const error = document.querySelector("#form-error");
const copyButton = document.querySelector("#copy");
const copyLabel = copyButton.textContent;
const recipeBox = document.querySelector("#recipe-text");
let lastView = null;

function fallback() {
  return { unit: form.dataset.unit || "f", oven: form.dataset.oven || "conventional" };
}

function press(selector, value, attr) {
  for (const button of document.querySelectorAll(selector)) {
    button.setAttribute("aria-pressed", button.getAttribute(attr) === value ? "true" : "false");
  }
}

function persistCanonical(value) {
  if (Number.isFinite(value)) {
    form.dataset.canonicalF = String(value);
    try {
      localStorage.setItem(CANON_KEY, String(value));
    } catch {
      /* storage can be unavailable */
    }
    return;
  }
  delete form.dataset.canonicalF;
  try {
    localStorage.removeItem(CANON_KEY);
  } catch {
    /* storage can be unavailable */
  }
}

function quietEmpty() {
  error.hidden = true;
  error.textContent = "";
  for (const id of ["out-main", "out-other", "out-gas", "out-fan", "out-dial", "out-chart"]) {
    const node = document.querySelector(`#${id}`);
    if (node) node.textContent = "—";
  }
  const chart = document.querySelector("#row-chart");
  if (chart) chart.hidden = true;
  lastView = null;
}

function showError(message) {
  error.hidden = false;
  error.textContent = message;
  document.querySelector("#out-main").textContent = "";
  for (const id of ["out-other", "out-gas", "out-fan", "out-dial", "out-chart"]) {
    document.querySelector(`#${id}`).textContent = "";
  }
  document.querySelector("#row-chart").hidden = true;
  lastView = null;
}

function show(view) {
  error.hidden = true;
  error.textContent = "";
  document.querySelector("#out-main").textContent = view.hero;
  document.querySelector("#out-other").textContent = view.other;
  document.querySelector("#out-gas").textContent = view.gas;
  document.querySelector("#out-fan").textContent = view.fan;
  document.querySelector("#out-dial").textContent = view.dial;
  document.querySelector("#out-chart").textContent = view.chart;
  document.querySelector("#row-chart").hidden = !view.chart;
  lastView = view;
}

function stateNow() {
  const canonical = Number(form.dataset.canonicalF);
  const unit = form.dataset.unit === "c" || form.dataset.unit === "gas" ? form.dataset.unit : "f";
  return {
    canonicalF: Number.isFinite(canonical) ? canonical : null,
    unit,
    text: amount.value,
    oven: form.dataset.oven || "conventional",
  };
}

function renderConverted(out) {
  if (!out.ok) {
    showError(copy.errors[out.reason] || copy.errors.format);
    return;
  }
  form.dataset.unit = out.parsed.unit === "c" ? "c" : out.parsed.unit === "gas" ? "gas" : "f";
  form.dataset.oven = out.parsed.oven;
  press("button[data-unit]", out.parsed.unit, "data-unit");
  press("[data-oven]", out.parsed.oven, "data-oven");
  show(presentOven(out, lang));
}

function renderState(state) {
  if (state.blank || !String(state.text ?? "").trim()) {
    form.dataset.blank = "1";
    amount.value = "";
    persistCanonical(null);
    quietEmpty();
    return;
  }
  delete form.dataset.blank;
  form.dataset.unit = state.unit;
  persistCanonical(state.canonicalF);
  amount.value = state.text;
  const exact = state.unit === "c" ? fToC(state.canonicalF) : state.canonicalF;
  renderConverted(convertOven(String(exact), { unit: state.unit, oven: form.dataset.oven || "conventional" }));
}

function renderTyped() {
  delete form.dataset.blank;
  if (!amount.value.trim()) {
    persistCanonical(null);
    form.dataset.blank = "1";
    quietEmpty();
    return;
  }
  if (form.dataset.unit === "gas") {
    persistCanonical(null);
    renderConverted(convertOven(amount.value, fallback()));
    return;
  }
  const unit = form.dataset.unit === "c" ? "c" : "f";
  const next = cycleOvenUnit(
    { canonicalF: null, unit, text: amount.value, oven: form.dataset.oven || "conventional" },
    unit,
  );
  if (next.gas || next.error || next.blank) {
    persistCanonical(null);
    renderConverted(convertOven(amount.value, fallback()));
    return;
  }
  persistCanonical(next.canonicalF);
  const exact = unit === "c" ? fToC(next.canonicalF) : next.canonicalF;
  renderConverted(convertOven(String(exact), { unit, oven: form.dataset.oven || "conventional" }));
}

function showUnit(targetUnit) {
  const want = targetUnit === "c" ? "c" : "f";
  if (form.dataset.blank === "1" && !amount.value.trim()) {
    form.dataset.unit = want;
    press("button[data-unit]", want, "data-unit");
    quietEmpty();
    return;
  }
  if (form.dataset.unit === "gas") {
    form.dataset.unit = want;
    persistCanonical(null);
    const next = cycleOvenUnit({ canonicalF: null, unit: want, text: amount.value }, want);
    if (!next.error && !next.blank && !next.gas) renderState(next);
    else renderConverted(convertOven(amount.value, { unit: want, oven: form.dataset.oven || "conventional" }));
    return;
  }
  const next = cycleOvenUnit(stateNow(), want);
  if (next.gas) return;
  if (next.error) {
    renderConverted(convertOven(amount.value, { ...fallback(), unit: targetUnit }));
    return;
  }
  renderState(next);
}

function syncGlobalUnit(unit) {
  const global = unit === "c" ? "metric" : "us";
  if ((localStorage.getItem("doughcalc.unit") || "us") === global) return;
  localStorage.setItem("doughcalc.unit", global);
  document.documentElement.dataset.unit = global;
  if (document.body) document.body.dataset.unit = global;
  for (const button of document.querySelectorAll("[data-set-unit]")) {
    button.setAttribute("aria-pressed", button.dataset.setUnit === global ? "true" : "false");
  }
  document.dispatchEvent(new CustomEvent("doughcalc-unit", { detail: global }));
}

amount.addEventListener("input", () => {
  renderTyped();
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!amount.value.trim()) {
    form.dataset.blank = "1";
    persistCanonical(null);
    quietEmpty();
    return;
  }
  renderTyped();
});

for (const button of document.querySelectorAll("button[data-unit]")) {
  button.addEventListener("click", () => {
    if (button.dataset.unit === "gas") {
      delete form.dataset.blank;
      persistCanonical(null);
      form.dataset.unit = "gas";
      press("button[data-unit]", "gas", "data-unit");
      if (!amount.value.trim()) {
        form.dataset.blank = "1";
        quietEmpty();
        return;
      }
      renderConverted(convertOven(amount.value, fallback()));
      return;
    }
    showUnit(button.dataset.unit);
    syncGlobalUnit(button.dataset.unit);
  });
}

for (const button of document.querySelectorAll("button[data-oven]")) {
  button.addEventListener("click", () => {
    form.dataset.oven = button.dataset.oven;
    press("[data-oven]", button.dataset.oven, "data-oven");
    if (form.dataset.blank === "1" || !amount.value.trim()) {
      quietEmpty();
      return;
    }
    if (Number.isFinite(Number(form.dataset.canonicalF)) && form.dataset.unit !== "gas") {
      renderState(stateNow());
      return;
    }
    renderConverted(convertOven(amount.value, fallback()));
  });
}

document.addEventListener("doughcalc-oven-sync", (event) => {
  if (form.dataset.unit === "gas") return;
  showUnit(event.detail === "metric" ? "c" : "f");
});

document.addEventListener("doughcalc-clear", () => {
  const cleared = blankOvenState(form.dataset.unit);
  form.dataset.blank = "1";
  form.dataset.unit = cleared.unit;
  amount.value = "";
  persistCanonical(null);
  quietEmpty();
});

copyButton.addEventListener("click", async () => {
  if (!lastView) return;
  recipeBox.value = lastView.copyText;
  let copied = false;
  try {
    await navigator.clipboard.writeText(lastView.copyText);
    copied = true;
    recipeBox.hidden = true;
  } catch {
    recipeBox.hidden = false;
    recipeBox.focus();
    recipeBox.select();
    copied = document.execCommand("copy");
  }
  copyButton.textContent = copied ? copy.copied : copy.copyFail;
  if (copied) {
    const previous = copyLabel;
    setTimeout(() => {
      copyButton.textContent = previous;
    }, 1600);
  }
});

document.querySelector("#print").addEventListener("click", () => {
  window.print();
});

function usableCanonical(value) {
  if (value == null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 100 || n > 608) return null;
  return n;
}

function boot() {
  let canonical = usableCanonical(form.dataset.canonicalF);
  let blank = false;
  try {
    const saved = localStorage.getItem(CANON_KEY);
    const savedF = usableCanonical(saved);
    if (savedF != null) canonical = savedF;
    const fields = JSON.parse(localStorage.getItem(`doughcalc.fields:${location.pathname}`) || "null");
    if (fields?.ovenBlank === "1") blank = true;
    const storedF = usableCanonical(fields?.canonicalF);
    if (storedF != null) canonical = storedF;
  } catch {
    /* ignore broken storage */
  }
  if (blank) {
    form.dataset.blank = "1";
    amount.value = "";
    persistCanonical(null);
    quietEmpty();
    return;
  }
  if (Number.isFinite(canonical)) form.dataset.canonicalF = String(canonical);
  const state = cycleOvenUnit(
    {
      canonicalF: Number.isFinite(canonical) ? canonical : null,
      unit: form.dataset.unit || "f",
      text: amount.value,
      oven: form.dataset.oven || "conventional",
    },
    form.dataset.unit === "c" ? "c" : "f",
  );
  if (!state.error && !state.gas) renderState(state);
  else renderConverted(convertOven(amount.value, fallback()));
}

boot();
