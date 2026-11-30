import { alignAmountToDirection } from "./cups.mjs";
import { cupsCopy, detectionNote, errorText } from "./cups-copy.mjs";
import { presentSugar, sugarCopy } from "./sugar-copy.mjs";
import { sugarCompute } from "./sugar.mjs";

const lang =
  document.documentElement.lang === "zh-CN" ? "zh-cn" : document.documentElement.lang === "zh-TW" ? "zh-tw" : "en";
const copy = sugarCopy[lang];
const cups = cupsCopy[lang];
const form = document.querySelector("#sugar-calc");
const options = document.querySelector("#sugar-options");
const amount = form.querySelector("[name=amount]");
const error = document.querySelector("#form-error");
const detected = document.querySelector("#detected");
const copyButton = document.querySelector("#copy");
const copyLabel = copyButton.textContent;
const recipeBox = document.querySelector("#recipe-text");
let lastView = null;

function selectedSugar() {
  return form.dataset.sugar || "sugar";
}

function direction() {
  return options.querySelector("input[name=direction]:checked").value;
}

function system() {
  return options.querySelector("input[name=system]:checked").value;
}

function showError(message) {
  error.hidden = false;
  error.textContent = message;
  detected.textContent = "";
  document.querySelector("#out-main").textContent = "";
  for (const id of ["out-cups", "out-tbsp", "out-tsp", "out-ml", "out-oz"]) {
    document.querySelector(`#${id}`).textContent = "";
  }
  document.querySelector("#compare tbody").textContent = "";
  lastView = null;
}

function show(view, note) {
  error.hidden = true;
  detected.textContent = note;
  document.querySelector("#out-main").textContent = view.hero;
  document.querySelector("#out-cups").textContent = view.cups;
  document.querySelector("#out-tbsp").textContent = view.tbsp;
  document.querySelector("#out-tsp").textContent = view.tsp;
  document.querySelector("#out-ml").textContent = view.ml;
  document.querySelector("#out-oz").textContent = view.oz;
  document.querySelector("#compare tbody").innerHTML = view.compared
    .map((row) => `<tr><th scope="row">${row.name}</th><td>${row.value}</td></tr>`)
    .join("");
  lastView = view;
}

function update() {
  const out = sugarCompute(amount.value, {
    ingredient: selectedSugar(),
    system: system(),
    direction: direction(),
  });
  if (!out.ok) {
    if (out.reason === "guess") showError(copy.guess.replace("{text}", out.text));
    else showError(out.reason === "stick" ? cups.stickError : errorText(out.reason, lang, out.limit || 100000, out.unit));
    return;
  }
  if (out.parsed.directionDetected) {
    options.querySelector(`input[name=direction][value="${out.parsed.direction}"]`).checked = true;
  }
  if (out.parsed.system) {
    options.querySelector(`input[name=system][value="${out.parsed.system}"]`).checked = true;
  }
  const note = detectionNote(out.parsed, lang, {
    mode: direction(),
    pageIngredient: selectedSugar(),
    skipDirection: true,
  });
  show(presentSugar(out.result, lang), note);
}

amount.addEventListener("input", () => update());
options.addEventListener("change", (event) => {
  if (event.target?.name === "direction") amount.value = alignAmountToDirection(amount.value, event.target.value);
  update();
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  update();
});
options.addEventListener("submit", (event) => event.preventDefault());

for (const button of form.querySelectorAll("[data-sugar]")) {
  button.addEventListener("click", () => {
    form.dataset.sugar = button.dataset.sugar;
    for (const item of form.querySelectorAll("[data-sugar]")) {
      item.setAttribute("aria-pressed", item === button ? "true" : "false");
    }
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
