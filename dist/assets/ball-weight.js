import {
  FACTORS,
  MAX_ROWS,
  TEXT,
  ballQuery,
  ballStateFromQuery,
  ballSummary,
  compactApply,
  computePlan,
  convertLengthText,
  fieldLabel,
  formatFactorMetric,
  formatGrams,
  ownFactor,
  parseTf,
  resultInner,
} from "./ball-weight.mjs";

function pageLang() {
  const lang = document.documentElement.lang.toLowerCase();
  if (lang.startsWith("zh-tw")) return "zh-tw";
  if (lang.startsWith("zh")) return "zh-cn";
  return "en";
}

function initWidget(widget) {
  const form = widget.closest("form");
  const size = widget.querySelector("[data-widget-size]");
  const error = widget.querySelector("[data-widget-error]");
  const hint = widget.querySelector("[data-widget-hint]");
  if (!form || !size) return;

  function apply() {
    const next = compactApply(
      {
        mode: form.querySelector('input[name="mode"]:checked')?.value,
        balls: form.querySelector("[name=balls]")?.value,
        gramsPerBall: form.querySelector("[name=gramsPerBall]")?.value,
        styleId: widget.dataset.style,
        oven: widget.querySelector('input[name="bw-oven"]:checked')?.value || "hot",
        lang: pageLang(),
      },
      size.value,
    );
    if (hint) {
      hint.hidden = !next.hint;
      hint.textContent = next.hint || "";
    }
    if (!next.wrote) {
      error.hidden = !next.errorText;
      error.textContent = next.errorText || "";
      return;
    }
    error.hidden = true;
    const ballsMode = form.querySelector('input[name="mode"][value="balls"]');
    if (ballsMode) ballsMode.checked = true;
    form.querySelector("[name=gramsPerBall]").value = String(next.gramsPerBall);
    form.dispatchEvent(new Event("input", { bubbles: true }));
  }

  widget.addEventListener("input", apply);
  widget.addEventListener("change", (event) => {
    if (event.target.matches('input[type="radio"]')) apply();
  });
}

function initTool(form) {
  const result = document.querySelector("#bw-result");
  const body = document.querySelector("#bw-result-body");
  const handoff = document.querySelector("#bw-handoff");
  const copyButton = document.querySelector("#bw-copy");
  const sicilianButton = document.querySelector("#bw-use-sicilian");
  let focused = null;
  let last = null;
  let lengthUnit = "in";
  const storeKey = `ball-weight:${form.dataset.lang || "en"}`;

  function read() {
    return {
      lang: form.dataset.lang || "en",
      style: form.querySelector('input[name="bw-style"]:checked')?.value || "new-york",
      thickness: form.querySelector('input[name="bw-thickness"]:checked')?.value || "standard",
      unit: form.querySelector('input[name="bw-unit"]:checked')?.value || "in",
      lead: document.documentElement.dataset.unit === "metric" ? "g" : "oz",
      customTf: form.querySelector("[data-custom-tf]")?.value ?? "",
      knownWeight: form.querySelector("[data-known]")?.value ?? "",
      knownUnit: form.querySelector('input[name="bw-weight-unit"]:checked')?.value || "g",
      referenceSize: form.querySelector("[data-reference]")?.value ?? "",
      rows: [...form.querySelectorAll("[data-row]")].map((row) => ({
        size: row.querySelector("[data-size]").value,
        width: row.querySelector("[data-width]").value,
        count: row.querySelector("[data-count]").value,
      })),
    };
  }

  function applyShared(state) {
    for (const [name, value] of [
      ["bw-unit", state.len],
      ["bw-style", state.style],
      ["bw-thickness", state.thickness],
      ["bw-weight-unit", state.knownUnit],
    ]) {
      const radio = form.querySelector(`input[name="${name}"][value="${value}"]`);
      if (radio) radio.checked = true;
    }
    const custom = form.querySelector("[data-custom-tf]");
    const known = form.querySelector("[data-known]");
    const reference = form.querySelector("[data-reference]");
    if (custom) custom.value = state.customTf || "";
    if (known) known.value = state.knownWeight || "";
    if (reference) reference.value = state.referenceSize || "";
    const host = form.querySelector("#bw-rows");
    const proto = host.querySelector("[data-row]");
    const clones = state.rows.map((row) => {
      const clone = proto.cloneNode(true);
      clone.querySelector("[data-size]").value = row.size || "";
      clone.querySelector("[data-width]").value = row.width || "";
      clone.querySelector("[data-count]").value = row.count || "";
      return clone;
    });
    host.replaceChildren(...clones);
    const unit = state.unit === "metric" ? "metric" : "us";
    try {
      localStorage.setItem("doughcalc.unit", unit);
    } catch {
      /* storage can be unavailable */
    }
    document.documentElement.dataset.unit = unit;
    if (document.body) document.body.dataset.unit = unit;
    form.dataset.share = "1";
  }

  function restore() {
    let data = null;
    try {
      data = JSON.parse(sessionStorage.getItem(storeKey) || "null");
    } catch {
      data = null;
    }
    if (!data || !Array.isArray(data.rows) || !data.rows.length) return;
    for (const [name, value] of [
      ["bw-style", data.style],
      ["bw-thickness", data.thickness],
      ["bw-unit", data.unit],
      ["bw-weight-unit", data.knownUnit],
    ]) {
      const radio = form.querySelector(`input[name="${name}"][value="${value}"]`);
      if (radio) radio.checked = true;
    }
    const custom = form.querySelector("[data-custom-tf]");
    const known = form.querySelector("[data-known]");
    const reference = form.querySelector("[data-reference]");
    if (custom) custom.value = data.customTf || "";
    if (known) known.value = data.knownWeight || "";
    if (reference) reference.value = data.referenceSize || "";
    const host = form.querySelector("#bw-rows");
    const proto = host.querySelector("[data-row]");
    host.replaceChildren();
    for (const row of data.rows) {
      const clone = proto.cloneNode(true);
      clone.querySelector("[data-size]").value = row.size || "";
      clone.querySelector("[data-width]").value = row.width || "";
      clone.querySelector("[data-count]").value = row.count || "";
      host.appendChild(clone);
    }
  }

  function sync(input, plan) {
    const copy = TEXT[input.lang];
    const sicilian = input.style === "sicilian";
    const own = input.style === "own";
    form.querySelector("#bw-thickness").hidden = own;
    form.querySelector("#bw-own").hidden = !own;
    form.querySelector('[data-quick-unit="in"]').hidden = input.unit !== "in";
    form.querySelector('[data-quick-unit="cm"]').hidden = input.unit !== "cm";
    for (const row of form.querySelectorAll("[data-row]")) {
      row.querySelector("[data-width-field]").hidden = !sicilian;
      row.querySelector("[data-size-label]").textContent = fieldLabel(input.lang, sicilian ? "length" : "diameter", input.unit);
      const widthLabel = row.querySelector("[data-width-label]");
      if (widthLabel) widthLabel.textContent = fieldLabel(input.lang, "width", input.unit);
    }
    const removes = [...form.querySelectorAll("[data-remove]")];
    for (const button of removes) button.disabled = removes.length <= 1;
    form.querySelector("#bw-add").disabled = removes.length >= MAX_ROWS;
    for (const key of ["thinner", "standard", "thicker"]) {
      const grams = plan.previews?.[key];
      form.querySelector(`[data-preview="${key}"]`).textContent = grams == null ? "—" : `${formatGrams(grams)} g`;
    }
    const custom = parseTf(input.customTf);
    let tf = null;
    if (!custom.empty && custom.ok) tf = custom.value;
    else if (!own && FACTORS[input.style]) tf = FACTORS[input.style][input.thickness];
    form.querySelector("[data-tf-metric]").textContent = tf == null ? "" : `≈ ${formatFactorMetric(tf)} g/cm²`;
    const ownLine = form.querySelector("[data-own-tf]");
    if (!own) {
      ownLine.textContent = "";
    } else {
      const factor = ownFactor(input.knownWeight, input.knownUnit, input.referenceSize, input.unit);
      ownLine.textContent = factor.ok ? `${copy.yourFactor}${copy.colon}${factor.tf.toFixed(4)} oz/in²` : "";
    }
    const hide = plan.error === "own-empty";
    result.hidden = hide;
    body.innerHTML = hide ? "" : resultInner(plan);
    const showUse = Boolean(plan.ok);
    handoff.hidden = !showUse;
    copyButton.hidden = !showUse;
    if (plan.ok) {
      handoff.href = plan.href;
      handoff.textContent = plan.button;
    }
    sicilianButton.hidden = plan.error !== "rect";
    const summary = document.querySelector("#bw-summary") || document.createElement("textarea");
    summary.id = "bw-summary";
    summary.hidden = true;
    summary.readOnly = true;
    if (!summary.parentElement) form.appendChild(summary);
    summary.value = ballSummary(input);
    const globalUnit = document.documentElement.dataset.unit === "metric" ? "metric" : "us";
    form.dataset.shareQuery = ballQuery(input, globalUnit).toString();
  }

  function render() {
    const input = read();
    last = computePlan(input);
    sync(input, last);
    try {
      sessionStorage.setItem(storeKey, JSON.stringify(input));
    } catch {
      /* storage can be unavailable */
    }
  }

  form.addEventListener("focusin", (event) => {
    if (event.target.matches("[data-size], [data-width], [data-reference]")) focused = event.target;
  });
  form.addEventListener("input", render);
  form.addEventListener("change", (event) => {
    if (event.target.name === "bw-unit") {
      const nextLen = event.target.value === "cm" ? "cm" : "in";
      if (!event.detail?.converted && nextLen !== lengthUnit) {
        for (const input of form.querySelectorAll("[data-size], [data-width], [data-reference]")) {
          input.value = convertLengthText(input.value, lengthUnit, nextLen);
        }
      }
      lengthUnit = nextLen;
      const next = nextLen === "cm" ? "metric" : "us";
      if ((localStorage.getItem("doughcalc.unit") || "us") !== next) {
        localStorage.setItem("doughcalc.unit", next);
        document.documentElement.dataset.unit = next;
        if (document.body) document.body.dataset.unit = next;
        for (const button of document.querySelectorAll("[data-set-unit]")) {
          button.setAttribute("aria-pressed", button.dataset.setUnit === next ? "true" : "false");
        }
        document.dispatchEvent(new CustomEvent("doughcalc-unit", { detail: next }));
      }
    }
    if (event.target.matches('input[type="radio"]')) render();
  });
  form.addEventListener("doughcalc-ball-render", () => {
    lengthUnit = form.querySelector('input[name="bw-unit"]:checked')?.value === "cm" ? "cm" : "in";
    render();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    render();
  });
  form.addEventListener("click", (event) => {
    const quick = event.target.closest("[data-quick]");
    if (quick) {
      const target = focused && form.contains(focused) ? focused : form.querySelector("[data-size]");
      if (!target) return;
      target.value = quick.dataset.quick;
      target.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    if (event.target.closest("#bw-add")) {
      const host = form.querySelector("#bw-rows");
      const rows = host.querySelectorAll("[data-row]");
      if (rows.length >= MAX_ROWS) return;
      const clone = rows[0].cloneNode(true);
      clone.querySelector("[data-size]").value = "";
      clone.querySelector("[data-width]").value = "";
      clone.querySelector("[data-count]").value = "";
      host.appendChild(clone);
      render();
      return;
    }
    const remove = event.target.closest("[data-remove]");
    if (!remove || remove.disabled) return;
    if (form.querySelectorAll("[data-row]").length <= 1) return;
    remove.closest("[data-row]").remove();
    render();
  });
  result.addEventListener("click", async (event) => {
    if (event.target.id === "bw-use-sicilian") {
      const radio = form.querySelector('input[name="bw-style"][value="sicilian"]');
      if (radio) radio.checked = true;
      render();
      return;
    }
    if (event.target.id !== "bw-copy" || !last?.ok) return;
    const button = event.target;
    const copy = TEXT[form.dataset.lang || "en"];
    const box = result.querySelector("#bw-copy-text");
    if (box) box.value = last.copy;
    let copied = false;
    try {
      await navigator.clipboard.writeText(last.copy);
      copied = true;
    } catch {
      if (box) {
        box.hidden = false;
        box.focus();
        box.select();
      }
      try {
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      }
    }
    button.textContent = copied ? copy.copied : copy.copyFail;
    if (copied) {
      setTimeout(() => {
        button.textContent = copy.copy;
      }, 1600);
    }
  });
  const shared = ballStateFromQuery(
    typeof window.__doughcalcSearch === "string" ? window.__doughcalcSearch : location.search,
  );
  if (shared) applyShared(shared);
  else restore();
  lengthUnit = form.querySelector('input[name="bw-unit"]:checked')?.value === "cm" ? "cm" : "in";
  render();
}

const tool = document.querySelector("#ball-weight");
if (tool) initTool(tool);
const widget = document.querySelector("[data-ball-widget]");
if (widget) initWidget(widget);
