import {
  appendPageUrl,
  cmToInches,
  formatLength,
  formatWeightInputFromGrams,
  inchesToCm,
  ouncesToGrams,
  parseLocalizedNumber,
  shareStandardAction,
} from "./units.mjs";

const UNIT_KEY = "doughcalc.unit";
const pageUrl = `${location.origin}${location.pathname}`;

function currentUnit() {
  return localStorage.getItem(UNIT_KEY) === "metric" ? "metric" : "us";
}

function storageKey() {
  return `doughcalc.fields:${location.pathname}`;
}

function markUnit(unit) {
  document.documentElement.dataset.unit = unit;
  if (document.body) document.body.dataset.unit = unit;
  for (const button of document.querySelectorAll("[data-set-unit]")) {
    button.setAttribute("aria-pressed", button.dataset.setUnit === unit ? "true" : "false");
  }
}

function syncOven(unit) {
  const form = document.querySelector("#oven-calc");
  if (!form) return;
  document.dispatchEvent(new CustomEvent("doughcalc-oven-sync", { detail: unit }));
}

function syncBall(unit) {
  const form = document.querySelector("#ball-weight");
  if (!form) return;
  if (form.dataset.share === "1") {
    delete form.dataset.share;
    form.dispatchEvent(new CustomEvent("doughcalc-ball-render"));
    return;
  }
  const wantLen = unit === "us" ? "in" : "cm";
  const wantWeight = unit === "us" ? "oz" : "g";
  const length = form.querySelector('input[name="bw-unit"]:checked');
  if (length && length.value !== wantLen) {
    const convert = wantLen === "cm" ? inchesToCm : cmToInches;
    for (const input of form.querySelectorAll("[data-size], [data-width], [data-reference]")) {
      if (!input.value.trim()) continue;
      const n = parseLocalizedNumber(input.value, "us");
      if (Number.isFinite(n)) input.value = formatLength(convert(n));
    }
    const radio = form.querySelector(`input[name="bw-unit"][value="${wantLen}"]`);
    if (radio) {
      radio.checked = true;
      radio.dispatchEvent(new CustomEvent("change", { bubbles: true, detail: { converted: true } }));
    }
  } else {
    form.dispatchEvent(new CustomEvent("doughcalc-ball-render"));
  }
  const weight = form.querySelector('input[name="bw-weight-unit"]:checked');
  if (weight && weight.value !== wantWeight) {
    const known = form.querySelector("[data-known]");
    if (known && known.value.trim()) {
      const n = parseLocalizedNumber(known.value, "us");
      if (Number.isFinite(n)) {
        known.value = wantWeight === "oz"
          ? formatWeightInputFromGrams(n, "us")
          : formatWeightInputFromGrams(ouncesToGrams(n), "metric");
      }
    }
    const radio = form.querySelector(`input[name="bw-weight-unit"][value="${wantWeight}"]`);
    if (radio) {
      radio.checked = true;
      radio.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function bindSearch() {
  const input = document.querySelector("#tool-search");
  const list = document.querySelector("#tool-search-results");
  const data = document.querySelector("#search-index");
  if (!input || !list || !data) return;
  const index = JSON.parse(data.textContent);
  const form = input.closest("form");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const first = list.querySelector("a");
    if (first) location.assign(first.href);
  });
  input.addEventListener("input", () => {
    const query = input.value.trim().toLowerCase();
    if (!query) {
      list.hidden = true;
      list.innerHTML = "";
      return;
    }
    const hits = index.filter((item) => item.label.toLowerCase().includes(query)).slice(0, 8);
    list.innerHTML = hits
      .map((item) => `<li><a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a></li>`)
      .join("");
    list.hidden = hits.length === 0;
  });
}

function closeNavGroups(except) {
  for (const group of document.querySelectorAll(".nav-group[open]")) {
    if (group !== except) group.removeAttribute("open");
  }
}

function bindMenu() {
  const toggle = document.querySelector(".menu-toggle");
  const drawer = document.querySelector("#site-drawer");
  toggle?.addEventListener("click", () => {
    const open = drawer.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.addEventListener("click", (event) => {
    const summary = event.target.closest("summary.nav-label");
    if (summary) {
      closeNavGroups(summary.parentElement);
      return;
    }
    if (!event.target.closest(".nav-group")) closeNavGroups();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeNavGroups();
  });
}

function bindShare() {
  const meta = {
    url: document.querySelector('link[rel="canonical"]')?.href || pageUrl,
    title: document.querySelector('meta[property="og:title"]')?.content || document.title,
    description: document.querySelector('meta[name="description"]')?.content || "",
  };
  const networks = {
    pinterest: (url, title) => `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(url)}&description=${encodeURIComponent(title)}`,
    facebook: (url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    reddit: (url, title) => `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`,
  };
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-network]");
    if (!button || !networks[button.dataset.network]) return;
    const href = networks[button.dataset.network](meta.url, meta.title, meta.description);
    window.open(href, "_blank", "noopener,noreferrer");
  });
  const native = document.querySelector("#native-share");
  if (native && navigator.share) {
    native.hidden = false;
    native.addEventListener("click", async () => {
      try {
        await navigator.share({ title: meta.title, text: meta.description, url: meta.url });
      } catch {
        /* dismissed */
      }
    });
  }
  document.querySelector("#print-page")?.addEventListener("click", () => window.print());
  document.querySelector("#copy-recipe")?.addEventListener("click", async () => {
    const summary = document.querySelector("#bw-summary")?.value?.trim() || "";
    const hero = document.querySelector("#out-main")?.textContent?.trim() || "";
    const title = document.querySelector("h1")?.textContent?.trim() || document.title;
    const text = appendPageUrl([title, summary || hero].filter(Boolean).join("\n"), pageUrl);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* clipboard can be unavailable */
    }
  });
}

function collectFields() {
  const data = { unit: currentUnit() };
  for (const el of document.querySelectorAll("main input[name], main textarea[name], main select[name]")) {
    if (el.closest("#calc") && document.querySelector("#preset")) continue;
    if (el.type === "radio") {
      if (el.checked) data[el.name] = el.value;
    } else if (el.type === "checkbox") data[el.name] = el.checked ? "1" : "0";
    else data[el.name] = el.value;
  }
  const oven = document.querySelector("#oven-calc");
  if (oven?.dataset.canonicalF) data.canonicalF = oven.dataset.canonicalF;
  if (oven?.dataset.blank === "1") data.ovenBlank = "1";
  return data;
}

function applyFields(data, options = {}) {
  const oven = document.querySelector("#oven-calc");
  for (const [name, value] of Object.entries(data)) {
    if (name === "unit" || name === "canonicalF" || name === "ovenBlank") continue;
    const radios = document.querySelectorAll(`main input[type="radio"][name="${CSS.escape(name)}"]`);
    if (radios.length) {
      let chosen = null;
      for (const radio of radios) {
        const was = radio.checked;
        radio.checked = radio.value === String(value);
        if (radio.checked && !was) chosen = radio;
      }
      if (chosen) chosen.dispatchEvent(new Event("change", { bubbles: true }));
      continue;
    }
    const el = document.querySelector(`main [name="${CSS.escape(name)}"]`);
    if (!el || (el.closest("#calc") && document.querySelector("#preset"))) continue;
    if (el.closest("#oven-calc") && el.name === "amount" && !options.trustOvenAmount) continue;
    if (el.type === "checkbox") el.checked = value === "1";
    else el.value = value;
    if (el.closest("#oven-calc") && el.name === "amount") continue;
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
  if (!oven) return;
  if (data.ovenBlank === "1" && !data.canonicalF) {
    oven.dataset.blank = "1";
    delete oven.dataset.canonicalF;
    const amount = oven.querySelector("[name=amount]");
    if (amount) amount.value = "";
    try {
      localStorage.removeItem("doughcalc.ovenF");
    } catch {
      /* storage can be unavailable */
    }
  } else if (data.canonicalF && Number.isFinite(Number(data.canonicalF)) && Number(data.canonicalF) >= 100 && Number(data.canonicalF) <= 608) {
    delete oven.dataset.blank;
    oven.dataset.canonicalF = String(data.canonicalF);
    try {
      localStorage.setItem("doughcalc.ovenF", String(data.canonicalF));
    } catch {
      /* storage can be unavailable */
    }
  } else if (!options.trustOvenAmount && data.ovenBlank !== "1" && String(data.amount ?? "").trim()) {
    const unit = data.unit === "metric" ? "c" : "f";
    const n = Number(String(data.amount).trim());
    const inRange = unit === "c" ? n >= 40 && n <= 320 : n >= 100 && n <= 600;
    if (inRange) {
      delete oven.dataset.blank;
      delete oven.dataset.canonicalF;
      oven.dataset.unit = unit;
      const amount = oven.querySelector("[name=amount]");
      if (amount) amount.value = String(data.amount);
    }
  } else if (options.trustOvenAmount && data.amount != null) {
    delete oven.dataset.blank;
    delete oven.dataset.canonicalF;
    oven.dataset.unit = data.unit === "metric" ? "c" : "f";
    const amount = oven.querySelector("[name=amount]");
    if (amount) amount.value = data.amount;
  }
  document.dispatchEvent(new CustomEvent("doughcalc-oven-sync", { detail: data.unit === "metric" ? "metric" : currentUnit() }));
}

function checkedStandard() {
  const radio = document.querySelector('main input[name="system"]:checked, main input[name="spoon"]:checked');
  if (!radio) return "";
  if (radio.value === "us" || radio.value === "metric") return radio.value;
  return "other";
}

function setStandard(unit) {
  const value = unit === "metric" ? "metric" : "us";
  const radio = document.querySelector(`main input[name="system"][value="${value}"], main input[name="spoon"][value="${value}"]`);
  if (!radio || radio.checked) return;
  radio.checked = true;
  radio.dispatchEvent(new Event("change", { bubbles: true }));
}

function alignStandardButtons() {
  const standard = checkedStandard();
  if (!standard) return;
  if (standard === "other") {
    for (const button of document.querySelectorAll("[data-set-unit]")) button.setAttribute("aria-pressed", "false");
    return;
  }
  localStorage.setItem(UNIT_KEY, standard);
  markUnit(standard);
}

function bindPlainTools() {
  const share = new URLSearchParams(
    typeof window.__doughcalcSearch === "string" ? window.__doughcalcSearch : location.search,
  );
  if (share.has("unit")) {
    const unit = share.get("unit") === "metric" ? "metric" : "us";
    const action = shareStandardAction(share);
    localStorage.setItem(UNIT_KEY, unit);
    applyFields(Object.fromEntries(share.entries()), { trustOvenAmount: true });
    if (action === "keep") {
      for (const button of document.querySelectorAll("[data-set-unit]")) button.setAttribute("aria-pressed", "false");
    } else {
      setStandard(action);
      markUnit(action);
    }
  } else {
    const raw = localStorage.getItem(storageKey());
    if (raw) {
      try {
        applyFields(JSON.parse(raw));
      } catch {
        /* ignore broken storage */
      }
      const standard = checkedStandard();
      if (standard === "us" || standard === "metric") markUnit(standard);
      else if (standard === "other") {
        for (const button of document.querySelectorAll("[data-set-unit]")) button.setAttribute("aria-pressed", "false");
      } else setStandard(currentUnit());
    } else setStandard(currentUnit());
  }
  const save = () => localStorage.setItem(storageKey(), JSON.stringify(collectFields()));
  document.querySelector("main")?.addEventListener("input", save);
  document.querySelector("main")?.addEventListener("change", save);
  for (const button of document.querySelectorAll("[data-set-unit]")) {
    button.addEventListener("click", (event) => {
      const next = event.currentTarget.getAttribute("data-set-unit") === "metric" ? "metric" : "us";
      const prev = currentUnit();
      if (prev !== next) {
        localStorage.setItem(UNIT_KEY, next);
        markUnit(next);
        document.dispatchEvent(new CustomEvent("doughcalc-unit", { detail: next }));
      }
      setStandard(next);
      save();
    });
  }
  document.querySelector("main")?.addEventListener("change", (event) => {
    if (event.target?.name === "system" || event.target?.name === "spoon") alignStandardButtons();
  });
  document.querySelector("#clear-inputs")?.addEventListener("click", () => {
    for (const el of document.querySelectorAll("main input[type='text'], main input[type='search'], main input:not([type]), main textarea")) {
      if (el.id === "tool-search") continue;
      el.value = "";
    }
    for (const form of document.querySelectorAll("main form")) {
      delete form.dataset.exactTemp;
      delete form.dataset.canonicalF;
      delete form.dataset.keepExact;
    }
    const oven = document.querySelector("#oven-calc");
    if (oven) oven.dataset.blank = "1";
    try {
      localStorage.removeItem("doughcalc.ovenF");
    } catch {
      /* storage can be unavailable */
    }
    const error = document.querySelector("#form-error");
    if (error) {
      error.hidden = true;
      error.textContent = "";
    }
    for (const out of document.querySelectorAll("[id^='out-']")) out.textContent = "—";
    document.dispatchEvent(new Event("doughcalc-clear"));
    save();
  });
  document.querySelector("#reset-defaults")?.addEventListener("click", () => {
    localStorage.setItem(UNIT_KEY, "us");
    localStorage.removeItem(storageKey());
    location.assign(location.pathname);
  });
  document.querySelector("#copy-link")?.addEventListener("click", async () => {
    const url = new URL(location.pathname, location.origin);
    const ballQueryText = document.querySelector("#ball-weight")?.dataset.shareQuery;
    if (ballQueryText) {
      const params = new URLSearchParams(ballQueryText);
      for (const [key, value] of params) url.searchParams.set(key, value);
    } else {
      const fields = collectFields();
      for (const [key, value] of Object.entries(fields)) url.searchParams.set(key, value);
    }
    try {
      await navigator.clipboard.writeText(url.href);
    } catch {
      /* clipboard can be unavailable */
    }
  });
}

function installClipboardPageUrl() {
  const clipboard = navigator.clipboard;
  if (!clipboard || typeof clipboard.writeText !== "function" || clipboard.writeText.__doughcalc) return;
  const original = clipboard.writeText.bind(clipboard);
  const wrapped = (text) => original(appendPageUrl(text, pageUrl));
  wrapped.__doughcalc = true;
  clipboard.writeText = wrapped;
}

installClipboardPageUrl();
bindMenu();
bindSearch();
bindShare();
markUnit(currentUnit());
syncOven(currentUnit());
syncBall(currentUnit());
document.addEventListener("doughcalc-unit", (event) => {
  markUnit(event.detail);
  syncOven(event.detail);
  syncBall(event.detail);
});
if (!document.querySelector("#preset")) bindPlainTools();
