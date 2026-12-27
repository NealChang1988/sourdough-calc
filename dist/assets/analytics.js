const MEASUREMENT_ID = "G-P5QNY1XHKT";
const CALC_DEBOUNCE_MS = 800;
const originalHref = location.href;

window.__doughcalcSearch = location.search;
window.__doughcalcHash = location.hash;

window.dataLayer = window.dataLayer || [];

function gtag() {
  window.dataLayer.push(arguments);
}

window.gtag = gtag;

function cleanLocation() {
  return location.origin + location.pathname;
}

function cleanReferrer() {
  if (!document.referrer) return "";
  const url = new URL(document.referrer, location.origin);
  return url.origin + url.pathname;
}

function pageFields() {
  return {
    page_location: cleanLocation(),
    page_referrer: cleanReferrer(),
  };
}

function stripUrlForAnalytics() {
  if (!location.search && !location.hash) return;
  history.replaceState(history.state, "", cleanLocation());
}

function restoreUrl() {
  if (location.href !== originalHref) {
    history.replaceState(history.state, "", originalHref);
  }
}

function isAnalyticsCollect(url) {
  const value = String(url || "");
  return value.includes("google-analytics.com") || value.includes("/g/collect") || value.includes("googletagmanager.com/g/collect");
}

function watchAnalyticsCollect() {
  const rawBeacon = navigator.sendBeacon?.bind(navigator);
  if (rawBeacon) {
    navigator.sendBeacon = (url, data) => {
      const result = rawBeacon(url, data);
      if (isAnalyticsCollect(url)) restoreUrl();
      return result;
    };
  }
  const rawFetch = window.fetch?.bind(window);
  if (rawFetch) {
    window.fetch = (input, init) => {
      const url = typeof input === "string" ? input : input?.url;
      const pending = rawFetch(input, init);
      if (isAnalyticsCollect(url)) restoreUrl();
      return pending;
    };
  }
}

stripUrlForAnalytics();
watchAnalyticsCollect();

gtag("consent", "default", {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: "granted",
});

gtag("set", "allow_google_signals", false);
gtag("set", "allow_ad_personalization_signals", false);
gtag("set", "send_page_view", false);
gtag("set", "page_location", cleanLocation());
gtag("set", "page_referrer", cleanReferrer());
gtag("js", new Date());
gtag("config", MEASUREMENT_ID, {
  send_page_view: false,
  anonymize_ip: true,
  allow_google_signals: false,
  allow_ad_personalization_signals: false,
  page_location: cleanLocation(),
  page_referrer: cleanReferrer(),
});

let pageViewSent = false;

function sendPageView() {
  if (pageViewSent) return;
  pageViewSent = true;
  gtag("event", "page_view", pageFields());
}

sendPageView();

const gtagScript = document.createElement("script");
gtagScript.async = true;
gtagScript.src = "https://www.googletagmanager.com/gtag/js?id=" + MEASUREMENT_ID;
gtagScript.addEventListener("load", () => {
  window.setTimeout(restoreUrl, 1500);
});
document.head.appendChild(gtagScript);
window.setTimeout(restoreUrl, 4000);

function track(name, params) {
  gtag("event", name, { ...pageFields(), ...(params || {}) });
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
