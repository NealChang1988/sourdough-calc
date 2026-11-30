import { toHalfWidth } from "./formula.mjs";
import { noteText, reasonText, sampleFor, scaleCopy, statusText } from "./scale-copy.mjs";
import { checkMultiplier, checkPan, checkServings, formatFactor, panFactor, scaleRecipe } from "./scale.mjs";

const lang =
  document.documentElement.lang === "zh-CN" ? "zh-cn" : document.documentElement.lang === "zh-TW" ? "zh-tw" : "en";
const copy = scaleCopy[lang];
const form = document.querySelector("#scale-calc");
const recipeForm = document.querySelector("#scale-recipe");
const recipe = recipeForm.querySelector("[name=recipe]");
const multiplier = form.querySelector("[name=multiplier]");
const original = form.querySelector("[name=original]");
const needed = form.querySelector("[name=needed]");
const error = document.querySelector("#form-error");
const copyButton = document.querySelector("#copy");
const copyLabel = copyButton.textContent;
const recipeBox = document.querySelector("#recipe-text");
let lastText = "";

function readNumber(raw) {
  const text = toHalfWidth(String(raw ?? ""))
    .trim()
    .replace(",", ".");
  if (!text) return Number.NaN;
  return Number(text);
}

function press(selector, value, attr) {
  for (const button of document.querySelectorAll(selector)) {
    button.setAttribute("aria-pressed", button.getAttribute(attr) === value ? "true" : "false");
  }
}

function showMode(mode) {
  form.dataset.mode = mode;
  press("[data-mode]", mode, "data-mode");
  for (const panel of form.querySelectorAll("[data-panel]")) {
    panel.hidden = panel.dataset.panel !== mode;
  }
}

function readPan(which) {
  const shape = form.querySelector(`[data-shape="${which}"][aria-pressed="true"]`).dataset.value;
  const unit = form.querySelector(`[data-unit="${which}"][aria-pressed="true"]`).dataset.value;
  return {
    shape,
    unit,
    a: readNumber(form.querySelector(`[name="${which}-a"]`).value),
    b: readNumber(form.querySelector(`[name="${which}-b"]`).value),
  };
}

function syncRect(which) {
  const shape = form.querySelector(`[data-shape="${which}"][aria-pressed="true"]`).dataset.value;
  const field = form.querySelector(`[data-rect="${which}"]`);
  if (field) field.hidden = shape !== "rect";
}

function currentFactor() {
  const mode = form.dataset.mode || "multiplier";
  if (mode === "servings") return checkServings(readNumber(original.value), readNumber(needed.value));
  if (mode === "pan") {
    const from = readPan("from");
    const to = readPan("to");
    if (!checkPan(from).ok || !checkPan(to).ok) return { ok: false, reason: "pan" };
    return { ok: true, factor: panFactor(from, to) };
  }
  return checkMultiplier(readNumber(multiplier.value));
}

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

function showError(message) {
  error.hidden = false;
  error.textContent = message;
  document.querySelector("#out-factor").textContent = "";
  document.querySelector("#out-lines").textContent = "";
  lastText = "";
}

function renderLines(lines) {
  return lines
    .filter((line) => line.reason !== "blank")
    .map((line) => {
      const extra = [reasonText(line.reason, lang), noteText(line, lang)].filter(Boolean).join(" · ");
      return `<li data-status="${line.status}"><span class="mark">${escapeHtml(statusText(line.status, lang))}</span> <span class="line">${displayText(line.text)}</span>${extra ? ` <span class="note">${escapeHtml(extra)}</span>` : ""}</li>`;
    })
    .join("");
}

function update() {
  const factor = currentFactor();
  if (!factor.ok) {
    showError(copy.errors[factor.reason] || copy.errors.multiplier);
    return;
  }
  const scaled = scaleRecipe(recipe.value, factor.factor);
  if (!scaled.ok) {
    showError(copy.errors.recipe);
    return;
  }
  error.hidden = true;
  error.textContent = "";
  const shown = formatFactor(factor.factor);
  document.querySelector("#out-factor").innerHTML = `<span class="nowrap">×${shown}</span>`;
  document.querySelector("#out-lines").innerHTML = renderLines(scaled.lines);
  lastText = [`×${shown}`, ...scaled.lines.filter((line) => line.text).map((line) => [line.text, noteText(line, lang)].filter(Boolean).join(" "))].join("\n");
  for (const button of form.querySelectorAll("[data-shortcut]")) {
    button.setAttribute("aria-pressed", form.dataset.mode === "multiplier" && multiplier.value.trim() === button.dataset.shortcut ? "true" : "false");
  }
}

for (const button of form.querySelectorAll("[data-mode]")) {
  button.addEventListener("click", () => {
    showMode(button.dataset.mode);
    update();
  });
}

for (const button of form.querySelectorAll("[data-shortcut]")) {
  button.addEventListener("click", () => {
    showMode("multiplier");
    multiplier.value = button.dataset.shortcut;
    update();
  });
}

for (const button of form.querySelectorAll("[data-shape], [data-unit]")) {
  button.addEventListener("click", () => {
    const group = button.dataset.shape ? "data-shape" : "data-unit";
    const which = button.dataset.shape || button.dataset.unit;
    for (const item of form.querySelectorAll(`[${group}="${which}"]`)) {
      item.setAttribute("aria-pressed", item === button ? "true" : "false");
    }
    if (button.dataset.shape) syncRect(which);
    showMode("pan");
    update();
  });
}

for (const input of form.querySelectorAll("input")) {
  input.addEventListener("input", () => {
    if (input.name === "multiplier") showMode("multiplier");
    else if (input.name === "original" || input.name === "needed") showMode("servings");
    else showMode("pan");
    update();
  });
}
recipe.addEventListener("input", () => update());
form.addEventListener("submit", (event) => {
  event.preventDefault();
  update();
});
recipeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  update();
});

document.querySelector("#reset").addEventListener("click", () => {
  multiplier.value = copy.openingMultiplier;
  original.value = copy.openingOriginal;
  needed.value = copy.openingNeeded;
  recipe.value = sampleFor(lang);
  form.querySelector("[name=from-a]").value = copy.openingFrom.a;
  form.querySelector("[name=from-b]").value = copy.openingFrom.b;
  form.querySelector("[name=to-a]").value = copy.openingTo.a;
  form.querySelector("[name=to-b]").value = copy.openingTo.b;
  for (const [which, pan] of [
    ["from", copy.openingFrom],
    ["to", copy.openingTo],
  ]) {
    for (const item of form.querySelectorAll(`[data-shape="${which}"]`)) {
      item.setAttribute("aria-pressed", item.dataset.value === pan.shape ? "true" : "false");
    }
    for (const item of form.querySelectorAll(`[data-unit="${which}"]`)) {
      item.setAttribute("aria-pressed", item.dataset.value === pan.unit ? "true" : "false");
    }
    syncRect(which);
  }
  showMode("multiplier");
  update();
});

copyButton.addEventListener("click", async () => {
  if (!lastText) update();
  if (!lastText) return;
  recipeBox.value = lastText;
  let copied = false;
  try {
    await navigator.clipboard.writeText(lastText);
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

syncRect("from");
syncRect("to");
update();
