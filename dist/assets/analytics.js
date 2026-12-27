const MEASUREMENT_ID = "G-P5QNY1XHKT";
const CALC_DEBOUNCE_MS = 800;

window.dataLayer = window.dataLayer || [];

function gtag() {
  window.dataLayer.push(arguments);
}

window.gtag = gtag;

gtag("consent", "default", {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: "granted",
});

gtag("js", new Date());
gtag("config", MEASUREMENT_ID, {
  page_location: window.location.origin + window.location.pathname,
  send_page_view: true,
  allow_google_signals: false,
  allow_ad_personalization_signals: false,
});

function track(name, params) {
  gtag("event", name, params || {});
}

function bindClick(selector, name) {
  document.addEventListener("click", (event) => {
    const node = event.target;
    if (!(node instanceof Element)) return;
    const target = node.closest(selector);
    if (!target) return;
    track(name);
  });
}

bindClick("[data-set-unit]", "unit_switch");
bindClick("#copy, #copy-recipe", "copy_recipe");
bindClick("#copy-link", "copy_link");
bindClick("#print, #print-page", "print");
bindClick("#reset-defaults", "reset_defaults");
bindClick("#clear-inputs", "clear_inputs");

let calcTimer = 0;
let calcArmed = false;

function armCalculatorTracking() {
  calcArmed = true;
}

function scheduleCalculatorEvent() {
  if (!calcArmed) return;
  window.clearTimeout(calcTimer);
  calcTimer = window.setTimeout(() => {
    track("calculator_interaction");
  }, CALC_DEBOUNCE_MS);
}

document.addEventListener("pointerdown", armCalculatorTracking, { once: true, capture: true });
document.addEventListener("keydown", armCalculatorTracking, { once: true, capture: true });

document.addEventListener("input", (event) => {
  const field = event.target;
  if (!(field instanceof Element)) return;
  if (!field.closest("main")) return;
  if (field.id === "tool-search") return;
  if (field.matches("input, textarea, select")) scheduleCalculatorEvent();
});

document.addEventListener("change", (event) => {
  const field = event.target;
  if (!(field instanceof Element)) return;
  if (!field.closest("main")) return;
  if (field.matches("input, textarea, select")) scheduleCalculatorEvent();
});
