import { convert, formatGrams, formatWeight, interpret, roundTo } from "./cups.mjs";

export const FLOURS = ["ap", "bread", "whole"];
export const USDA_GRAMS = { ap: 125, bread: 137, whole: 120 };
export const FRACTIONS = [
  [1 / 4, "1/4"],
  [1 / 3, "1/3"],
  [1 / 2, "1/2"],
  [2 / 3, "2/3"],
  [3 / 4, "3/4"],
  [1, "1"],
];
export const GRAM_ROWS = [100, 200, 250, 500];

const NO_GUESS = [
  [/\bcake\b/i, "cake"],
  [/\bpastry\b/i, "pastry"],
  [/\brye\b/i, "rye"],
  [/低筋/, "低筋"],
  [/蛋糕粉/, "蛋糕粉"],
  [/黑麦|黑麥|裸麦|裸麥/, "rye"],
];

export function guessWord(raw) {
  const text = String(raw ?? "");
  for (const [pattern, word] of NO_GUESS) {
    if (pattern.test(text)) return word;
  }
  return "";
}

export function cupAnswer(result) {
  const cups = result.cupsExact;
  if (Math.abs(cups - Math.round(cups)) < 0.005) return String(Math.round(cups));
  const simple = { "1/4": 0.25, "1/3": 1 / 3, "1/2": 0.5, "2/3": 2 / 3, "3/4": 0.75 };
  const label = result.nearest?.label;
  if (cups < 1 && simple[label] != null && Math.abs(cups - simple[label]) < 0.005) {
    return `${label} (${result.cupsText})`;
  }
  return result.cupsText;
}

export function heroGrams(result) {
  if (Math.abs(result.cupsExact - Math.round(result.cupsExact)) < 1e-4 && result.cupsExact >= 1) {
    return formatWeight(result.gramsExact);
  }
  return result.gramsLabel;
}

export function tidyCount(text) {
  return String(text).endsWith(".00") ? String(Number(text)) : String(text);
}

export function flourCompute(raw, options = {}) {
  const guessed = guessWord(raw);
  if (guessed) return { ok: false, reason: "guess", text: guessed };
  const out = interpret(String(raw ?? ""), {
    ingredient: options.ingredient || "ap",
    system: options.system || "us",
    mode: options.direction || "cups",
    spoonStyle: "us",
  });
  if (!out.ok) {
    const fail = out.resolved || out.parsed;
    return { ok: false, reason: fail.reason, limit: fail.limit, unit: fail.unit, parsed: out.parsed };
  }
  return { ok: true, parsed: out.parsed, resolved: out.resolved, result: out.result };
}

export function compareFlours(result) {
  const volume = result.direction === "cups";
  return FLOURS.map((id) =>
    convert({
      ingredient: id,
      system: result.system,
      direction: volume ? "cups" : "grams",
      amount: volume ? result.cupsExact : result.gramsExact,
    }),
  );
}

export function fractionTable() {
  return FRACTIONS.map(([amount, label]) => ({
    label,
    cells: FLOURS.map((id) => formatGrams(convert({ ingredient: id, system: "us", direction: "cups", amount }).gramsExact)),
  }));
}

export function gramTable() {
  return GRAM_ROWS.map((grams) => ({
    grams,
    cells: FLOURS.map((id) => cupAnswer(convert({ ingredient: id, system: "us", direction: "grams", amount: grams }))),
    usda: roundTo(grams / USDA_GRAMS.ap, 2).toFixed(2),
  }));
}

export function usCupGrams(id) {
  return formatWeight(convert({ ingredient: id, system: "us", direction: "cups", amount: 1 }).gramsExact);
}

export function cupOunces(id = "ap") {
  return convert({ ingredient: id, system: "us", direction: "cups", amount: 1 }).ozText;
}
