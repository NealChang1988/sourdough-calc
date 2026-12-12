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

export function parseLocalizedNumber(value, unit) {
  if (typeof value === "number") return Number.isFinite(value) ? value : Number.NaN;
  let text = String(value ?? "")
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
