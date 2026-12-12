export const GRAMS_PER_OUNCE = 28.349523125;
export const GRAMS_PER_POUND = 453.59237;
export const CM_PER_INCH = 2.54;

export function roundTo(n, digits) {
  const factor = 10 ** digits;
  return Math.round(n * factor) / factor;
}

export function gramsToOunces(grams) {
  return grams / GRAMS_PER_OUNCE;
}

export function ouncesToGrams(ounces) {
  return ounces * GRAMS_PER_OUNCE;
}

export function gramsToPounds(grams) {
  return grams / GRAMS_PER_POUND;
}

export function poundsToGrams(pounds) {
  return pounds * GRAMS_PER_POUND;
}

export function celsiusToFahrenheit(celsius) {
  return (celsius * 9) / 5 + 32;
}

export function fahrenheitToCelsius(fahrenheit) {
  return ((fahrenheit - 32) * 5) / 9;
}

export function inchesToCm(inches) {
  return inches * CM_PER_INCH;
}

export function cmToInches(cm) {
  return cm / CM_PER_INCH;
}

function groupInteger(whole, separator) {
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

export function formatUs(n, digits) {
  const sign = n < 0 ? "-" : "";
  const [whole, frac = ""] = Math.abs(roundTo(n, digits)).toFixed(digits).split(".");
  const grouped = groupInteger(whole, ",");
  return digits > 0 ? `${sign}${grouped}.${frac}` : `${sign}${grouped}`;
}

export function formatMetric(n, digits) {
  const sign = n < 0 ? "-" : "";
  const [whole, frac = ""] = Math.abs(roundTo(n, digits)).toFixed(digits).split(".");
  const grouped = groupInteger(whole, " ");
  return digits > 0 ? `${sign}${grouped},${frac}` : `${sign}${grouped}`;
}

export function formatWeightInputFromGrams(grams, unit) {
  if (unit === "us") return formatUs(gramsToOunces(grams), 2);
  const rounded = roundTo(grams, 1);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function formatWeightFromGrams(grams, unit) {
  if (unit === "metric") {
    const rounded = roundTo(grams, 1);
    const num = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
    if (Math.abs(rounded) >= 1000) return `${formatMetric(rounded, Number.isInteger(rounded) ? 0 : 1)} g`;
    return `${num} g`;
  }
  const ounces = gramsToOunces(grams);
  const text = `${formatUs(ounces, 2)} oz`;
  if (Math.abs(ounces) >= 16) return `${text} (${formatUs(gramsToPounds(grams), 2)} lb)`;
  return text;
}

export function formatTemp(n) {
  const nearest = Math.round(n);
  if (Math.abs(n - nearest) < 0.05) return String(nearest);
  return roundTo(n, 1).toFixed(1);
}

export function formatLength(n) {
  const rounded = roundTo(n, 2);
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

export function shareStandardAction(params) {
  const named = params.get("system") || params.get("spoon") || "";
  if (named === "us" || named === "metric") return named;
  if (named) return "keep";
  return params.get("unit") === "metric" ? "metric" : "us";
}

export function normalizeWidth(value) {
  return String(value ?? "").replaceAll("\u3000", " ").replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
}

function trimWeightNumber(n) {
  const rounded = Math.round((n + Number.EPSILON) * 1000) / 1000;
  if (Object.is(rounded, -0)) return "0";
  if (Number.isInteger(rounded)) return String(rounded);
  return String(rounded);
}

export function parseLocalizedNumber(value, unit) {
  if (typeof value === "number") return Number.isFinite(value) ? value : Number.NaN;
  let text = normalizeWidth(value)
    .trim()
    .replace(/\s*(?:oz|lb|g|°f|°c|℉|℃|in|cm)\s*$/iu, "")
    .trim();
  if (!text) return Number.NaN;
  text = text.replace(/[\s\u00a0\u202f]/g, "");
  if (unit === "metric") {
    if (/^-?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(text)) text = text.replaceAll(",", "");
    else if (/^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(text)) text = text.replaceAll(".", "").replace(",", ".");
    else if (text.includes(",") && !text.includes(".")) text = text.replace(",", ".");
    else text = text.replaceAll(",", "");
  } else {
    text = text.replaceAll(",", "");
  }
  if (!/^-?\d+(?:\.\d+)?$/.test(text)) return Number.NaN;
  return Number(text);
}

const METRIC_WEIGHT = new Set(["g", "gram", "grams", "kg", "kilogram", "kilograms", "克", "千克", "公斤"]);
const US_WEIGHT = new Set(["oz", "ounce", "ounces", "lb", "lbs", "pound", "pounds", "盎司", "磅"]);
const WEIGHT_WORDS = [...METRIC_WEIGHT, ...US_WEIGHT];

function incompleteWeightUnit(token) {
  if (!token || METRIC_WEIGHT.has(token) || US_WEIGHT.has(token)) return false;
  return WEIGHT_WORDS.some((word) => word.startsWith(token));
}

export function parseWeightInput(raw, unit) {
  const system = unit === "metric" ? "metric" : "us";
  const original = String(raw ?? "");
  const text = normalizeWidth(original).trim().replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ");
  if (!text) return { ok: false, empty: true };
  const match = text.match(/^(-?\d[\d.,]*)(?:\s*([^\d\s]+))?$/);
  if (!match) return { ok: false };
  const token = (match[2] || "").replace(/\.+$/, "").toLowerCase();
  const numberText = match[1].endsWith(".") ? match[1].slice(0, -1) : match[1];
  const n = parseLocalizedNumber(numberText, system);
  if (!Number.isFinite(n)) return { ok: false };
  const metric = METRIC_WEIGHT.has(token);
  const us = US_WEIGHT.has(token);
  if (incompleteWeightUnit(token)) {
    return { ok: true, grams: system === "us" ? ouncesToGrams(n) : n, pending: true };
  }
  if (token && !metric && !us) {
    return {
      ok: false,
      mismatch: true,
      message: `"${token}" does not match ${system === "us" ? "ounces" : "grams"}. Enter ${system === "us" ? "oz or lb" : "g or kg"}, or switch the unit.`,
    };
  }
  if (system === "us" && metric) {
    return {
      ok: false,
      mismatch: true,
      message: `${token} is metric. This field is in ounces — switch to Metric (g, °C), or enter oz or lb (2 lb = 32 oz).`,
    };
  }
  if (system === "metric" && us) {
    return {
      ok: false,
      mismatch: true,
      message: `${token} is a US unit. This field is in grams — switch to US (oz, °F), or enter g or kg.`,
    };
  }
  let grams = system === "us" ? ouncesToGrams(n) : n;
  let display = "";
  if (token === "lb" || token === "lbs" || token === "pound" || token === "pounds" || token === "磅") {
    grams = poundsToGrams(n);
    display = trimWeightNumber(n * 16);
  } else if (token === "kg" || token === "kilogram" || token === "kilograms" || token === "千克" || token === "公斤") {
    grams = n * 1000;
    display = trimWeightNumber(grams);
  } else if (!token && normalizeWidth(original).trim() !== original.trim()) {
    display = trimWeightNumber(n);
  }
  return display ? { ok: true, grams, display } : { ok: true, grams };
}

export function commitWeightText(raw, unit, phase) {
  const parsed = parseWeightInput(raw, unit);
  const commit = phase === "blur" || phase === "change" || phase === "paste" || phase === "submit";
  if (commit && parsed.ok && parsed.display && parsed.display !== String(raw ?? "")) {
    return { ...parsed, text: parsed.display, committed: true };
  }
  return { ...parsed, text: String(raw ?? ""), committed: false };
}

export function convertWeightText(text, fromUnit, toUnit) {
  const n = parseLocalizedNumber(text, fromUnit);
  if (!Number.isFinite(n)) return text;
  const grams = fromUnit === "us" ? ouncesToGrams(n) : n;
  return formatWeightInputFromGrams(grams, toUnit);
}

export function shouldShowFieldError(raw) {
  return String(raw ?? "").trim() !== "";
}

export function appendPageUrl(text, pageUrl) {
  const raw = String(text);
  if (raw === pageUrl || raw.startsWith(`${pageUrl}?`) || raw.includes(pageUrl)) return raw;
  return `${raw}\n${pageUrl}`;
}
