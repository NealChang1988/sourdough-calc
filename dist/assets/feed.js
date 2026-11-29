import { feed } from "./feed.mjs";
import { feedCopy, presentFeed } from "./feed-copy.mjs";

const lang =
  document.documentElement.lang === "zh-CN" ? "zh-cn" : document.documentElement.lang === "zh-TW" ? "zh-tw" : "en";
const copy = feedCopy[lang];
const form = document.querySelector("#feed-calc");
const fed = document.querySelector("[name=fed]");
const error = document.querySelector("#form-error");
const copyButton = document.querySelector("#copy");
const copyLabel = copyButton.textContent;
const recipeBox = document.querySelector("#recipe-text");
let lastView = null;

function pad(value) {
  return String(value).padStart(2, "0");
}

function mode() {
  return form.dataset.mode || "target";
}

function ratioValue() {
  return form.dataset.custom === "1" ? form.querySelector("[name=n]").value : form.dataset.n || "1";
}

function state() {
  return {
    mode: mode(),
    n: ratioValue(),
    total: form.querySelector("[name=target]").value,
    starter: form.querySelector("[name=starter]").value,
    recipe: form.querySelector("[name=recipe]").value,
    keep: form.querySelector("[name=keep]").value,
    extra: form.querySelector("[name=extra]").value,
    fedAt: fed.value,
  };
}

function showError(message) {
  error.hidden = false;
  error.textContent = message;
  document.querySelector("#out-main").textContent = "";
  document.querySelector("#out-total").textContent = "";
  document.querySelector("#out-diff").hidden = true;
  document.querySelector("#out-ratio").textContent = "";
  document.querySelector("#out-time").textContent = "";
  document.querySelector("#out-experiment").textContent = "";
  lastView = null;
}

function show(view) {
  error.hidden = true;
  document.querySelector("#out-main").textContent = `${view.starter} + ${view.flour} + ${view.water}`;
  document.querySelector("#out-total").textContent = `${copy.totalLabel} ${view.total}`;
  const diff = document.querySelector("#out-diff");
  diff.hidden = !view.diff;
  diff.textContent = view.diff;
  document.querySelector("#out-ratio").textContent = `${copy.ratioLabel} ${view.ratio}`;
  document.querySelector("#out-time").textContent = view.time;
  document.querySelector("#out-experiment").textContent = view.experiment;
  const note = document.querySelector("#out-time-note");
  note.hidden = !view.timeNote;
  note.textContent = view.timeNote;
  lastView = view;
}

function update() {
  const result = feed(state());
  const view = presentFeed(result, lang);
  if (!view.ok) showError(view.message);
  else show(view);
}

function setMode(next) {
  form.dataset.mode = next;
  for (const button of form.querySelectorAll("[data-mode]")) {
    button.setAttribute("aria-pressed", button.dataset.mode === next ? "true" : "false");
  }
  for (const panel of form.querySelectorAll("[data-panel]")) {
    const id = panel.dataset.panel;
    panel.hidden = id === "ratio" ? next === "recipe" : id !== next;
  }
  update();
}

if (!fed.value) {
  const now = new Date();
  fed.value = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

form.addEventListener("input", () => update());
fed.addEventListener("input", () => update());
form.addEventListener("submit", (event) => {
  event.preventDefault();
  update();
});

for (const button of form.querySelectorAll("[data-mode]")) {
  button.addEventListener("click", () => setMode(button.dataset.mode));
}

for (const button of form.querySelectorAll("[data-ratio]")) {
  button.addEventListener("click", () => {
    const custom = button.dataset.ratio === "custom";
    form.dataset.custom = custom ? "1" : "0";
    if (!custom) form.dataset.n = button.dataset.ratio.split(":")[1];
    for (const item of form.querySelectorAll("[data-ratio]")) {
      item.setAttribute("aria-pressed", item === button ? "true" : "false");
    }
    document.querySelector("#custom-n").hidden = !custom;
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
