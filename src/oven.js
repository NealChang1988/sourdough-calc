import { ovenCopy, presentOven } from "./oven-copy.mjs";
import { convertOven } from "./oven.mjs";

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

function update() {
  const source = form.dataset.exactTemp || amount.value;
  const out = convertOven(source, fallback());
  if (!out.ok) {
    showError(copy.errors[out.reason] || copy.errors.format);
    return;
  }
  form.dataset.unit = out.parsed.unit;
  form.dataset.oven = out.parsed.oven;
  press("[data-unit]", out.parsed.unit, "data-unit");
  press("[data-oven]", out.parsed.oven, "data-oven");
  show(presentOven(out, lang));
}

amount.addEventListener("input", () => {
  delete form.dataset.exactTemp;
  update();
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  update();
});

for (const button of document.querySelectorAll("[data-unit]")) {
  button.addEventListener("click", () => {
    if (form.dataset.keepExact) delete form.dataset.keepExact;
    else delete form.dataset.exactTemp;
    form.dataset.unit = button.dataset.unit;
    press("[data-unit]", button.dataset.unit, "data-unit");
    update();
  });
}

for (const button of document.querySelectorAll("[data-oven]")) {
  button.addEventListener("click", () => {
    form.dataset.oven = button.dataset.oven;
    press("[data-oven]", button.dataset.oven, "data-oven");
    update();
  });
}

copyButton.addEventListener("click", async () => {
  if (!lastView) update();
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

update();
