import { normalizeNumberText } from "./cups.mjs";
import { toHalfWidth } from "./formula.mjs";

export const CHART = [
  { gas: "1/4", n: 0.25, c: 110, fan: 90, f: null },
  { gas: "1/2", n: 0.5, c: 120, fan: 100, f: 250 },
  { gas: "1", n: 1, c: 140, fan: 120, f: 275 },
  { gas: "2", n: 2, c: 150, fan: 130, f: 300 },
  { gas: "3", n: 3, c: 160, fan: 140, f: 325 },
  { gas: "4", n: 4, c: 180, fan: 160, f: 350 },
  { gas: "5", n: 5, c: 190, fan: 170, f: 375 },
  { gas: "6", n: 6, c: 200, fan: 180, f: 400 },
  { gas: "7", n: 7, c: 220, fan: 200, f: 425 },
  { gas: "8", n: 8, c: 230, fan: 210, f: 450 },
  { gas: "9", n: 9, c: 240, fan: 220, f: 475 },
];

export function round1(value) {
  return Math.round(value * 10 + Math.sign(value) * 1e-8) / 10;
}

export function format1(value) {
  const rounded = round1(value);
  if (Math.abs(rounded - Math.round(rounded)) < 1e-9) return String(Math.round(rounded));
  return rounded.toFixed(1);
}

export function roundTo5(value) {
  return Math.round(value / 5 + Math.sign(value) * 1e-8) * 5;
}

export function cToF(celsius) {
  return (celsius * 9) / 5 + 32;
}

export function fToC(fahrenheit) {
  return ((fahrenheit - 32) * 5) / 9;
}

function gasByNumber(n) {
  return CHART.find((row) => Math.abs(row.n - n) < 1e-6) || null;
}

export function nearestGas(celsius) {
  if (!(celsius >= 100 && celsius <= 250)) return null;
  let best = null;
  for (const row of CHART) {
    const dist = Math.abs(row.c - celsius);
    if (!best || dist < best.dist - 1e-9 || (Math.abs(dist - best.dist) <= 1e-9 && row.c > best.row.c)) {
      best = { dist, row };
    }
  }
  return best;
}

function readNumber(text) {
  const match = /^(\d+)\s*\/\s*(\d+)|(\d+(?:\.\d+)?)/.exec(text);
  if (!match) return null;
  if (match[1] != null) {
    const den = Number(match[2]);
    if (!den) return { error: true };
    return { value: Number(match[1]) / den, rest: text.slice(match[0].length) };
  }
  return { value: Number(match[3]), rest: text.slice(match[0].length) };
}

export function parseOven(raw, fallback = {}) {
  let text = normalizeNumberText(toHalfWidth(String(raw ?? "")))
    .replace(/[\uFF21-\uFF3A\uFF41-\uFF5A]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[℉℃]/g, (ch) => (ch === "℉" ? "°f" : "°c"))
    .trim();
  if (!text) return { ok: false, reason: "format" };
  text = text.replace(/\bdegrees?\b/gi, " ").replace(/\s+/g, " ").trim();
  let oven = "conventional";
  if (/^(?:fan|风扇|旋風|旋风)\b/i.test(text)) {
    oven = "fan";
    text = text.replace(/^(?:fan|风扇|旋風|旋风)\s*/i, "");
  }
  let unit = null;
  if (/^(?:gas\s*mark|gas|gm)(?=\s|\d|$)/i.test(text)) {
    unit = "gas";
    text = text.replace(/^(?:gas\s*mark|gas|gm)\s*/i, "");
  }
  const number = readNumber(text);
  if (!number || number.error || !Number.isFinite(number.value)) return { ok: false, reason: "format" };
  let rest = number.rest.replace(/\s+/g, "").toLowerCase();
  if (rest === "°f" || rest === "f") unit = unit || "f";
  else if (rest === "°c" || rest === "c" || rest === "度") unit = unit || "c";
  else if (rest) return { ok: false, reason: "format" };
  if (!unit) unit = oven === "fan" ? "c" : fallback.unit || "f";
  if (oven === "conventional" && fallback.oven === "fan" && unit !== "gas") oven = "fan";
  return { ok: true, value: number.value, unit, oven };
}

function fail(reason) {
  return { ok: false, reason };
}

export function convertOven(raw, fallback = {}) {
  const parsed = parseOven(raw, fallback);
  if (!parsed.ok) return parsed;
  const { value, unit, oven } = parsed;
  if (unit === "gas") {
    const row = gasByNumber(value);
    if (!row) return fail("gas");
    const exactC = row.c;
    const exactF = cToF(exactC);
    return finish({ parsed, exactC, exactF, chart: row, inputIsChart: true });
  }
  if (unit === "f" && (value < 100 || value > 600)) return fail("f");
  if (unit === "c" && (value < 40 || value > 320)) return fail("c");
  let exactC;
  let exactF;
  if (oven === "fan") {
    if (unit === "f") {
      exactF = value + 36;
      exactC = fToC(exactF);
    } else {
      exactC = value + 20;
      exactF = cToF(exactC);
    }
  } else if (unit === "f") {
    exactF = value;
    exactC = fToC(exactF);
  } else {
    exactC = value;
    exactF = cToF(exactC);
  }
  const chart =
    oven === "fan"
      ? CHART.find((row) => (unit === "c" ? row.fan === value : row.f != null && cToF(row.fan) === value)) || null
      : CHART.find((row) => (unit === "f" ? row.f === value : row.c === value)) || null;
  return finish({ parsed, exactC, exactF, chart, inputIsChart: Boolean(chart) });
}

function finiteCanonical(value) {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function cycleOvenUnit(state, targetUnit) {
  const unit = targetUnit === "c" ? "c" : "f";
  const text = String(state?.text ?? "");
  const stored = finiteCanonical(state?.canonicalF);
  if (!text.trim() && stored == null) {
    return { canonicalF: null, unit, text: "", blank: true, error: null, hero: "—" };
  }
  let canonical = stored;
  if (!Number.isFinite(canonical)) {
    const parsed = parseOven(text, { unit: state?.unit || "f", oven: state?.oven || "conventional" });
    if (!parsed.ok) {
      return { canonicalF: null, unit: state?.unit || "f", text, blank: false, error: parsed.reason || "format" };
    }
    if (parsed.unit === "gas") {
      return { canonicalF: null, unit: state?.unit || "f", text, blank: false, error: null, gas: true };
    }
    canonical = parsed.unit === "c" ? cToF(parsed.value) : parsed.value;
  }
  const display = unit === "c" ? fToC(canonical) : canonical;
  return { canonicalF: canonical, unit, text: format1(display), blank: false, error: null };
}

export function blankOvenState(unit = "f") {
  return { canonicalF: null, unit: unit === "c" ? "c" : "f", text: "", blank: true, error: null, hero: "—" };
}

function finish({ parsed, exactC, exactF, chart, inputIsChart }) {
  const gas = nearestGas(exactC);
  const fanC = exactC - 20;
  const fanF = exactF - 36;
  return {
    ok: true,
    parsed,
    exactC,
    exactF,
    fanC,
    fanF,
    dialC: roundTo5(exactC),
    dialF: roundTo5(exactF),
    gas: gas
      ? {
          label: gas.row.gas,
          chartC: gas.row.c,
          delta: round1(exactC - gas.row.c),
        }
      : null,
    chart: inputIsChart ? chart : null,
  };
}
