import {
  FACTORS,
  MAX_ROWS,
  TEXT,
  compactApply,
  computePlan,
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
  widget.addEventListener("change", apply);
}

function initTool(form) {
  const result = document.querySelector("#bw-result");
  let focused = null;
  let last = null;

  function read() {
    return {
      lang: form.dataset.lang || "en",
      style: form.querySelector('input[name="bw-style"]:checked')?.value || "new-york",
      thickness: form.querySelector('input[name="bw-thickness"]:checked')?.value || "standard",
      unit: form.querySelector('input[name="bw-unit"]:checked')?.value || "in",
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
      row.querySelector("[data-size-label]").textContent = sicilian ? copy.length : copy.diameter;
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
      return;
    }
    const factor = ownFactor(input.knownWeight, input.knownUnit, input.referenceSize, input.unit);
    ownLine.textContent = factor.ok ? `${copy.yourFactor}: ${factor.tf.toFixed(4)} oz/in²` : "";
  }

  function render() {
    const input = read();
    last = computePlan(input);
    sync(input, last);
    const hide = last.error === "own-empty";
    result.hidden = hide;
    result.innerHTML = hide ? "" : resultInner(last);
  }

  form.addEventListener("focusin", (event) => {
    if (event.target.matches("[data-size], [data-width], [data-reference]")) focused = event.target;
  });
  form.addEventListener("input", render);
  form.addEventListener("change", render);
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
  render();
}

const tool = document.querySelector("#ball-weight");
if (tool) initTool(tool);
const widget = document.querySelector("[data-ball-widget]");
if (widget) initWidget(widget);
