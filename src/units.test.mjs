import assert from "node:assert/strict";
import test from "node:test";
import {
  CM_PER_INCH,
  GRAMS_PER_OUNCE,
  GRAMS_PER_POUND,
  appendPageUrl,
  celsiusToFahrenheit,
  cmToInches,
  convertWeightText,
  fahrenheitToCelsius,
  formatMetric,
  formatTemp,
  formatUs,
  formatWeightFromGrams,
  formatWeightInputFromGrams,
  gramsToOunces,
  inchesToCm,
  ouncesToGrams,
  commitWeightText,
  parseLocalizedNumber,
  parseWeightInput,
  poundsToGrams,
  shareStandardAction,
  shouldShowFieldError,
} from "./units.mjs";

test("grams and ounces use the avoirdupois ounce", () => {
  assert.equal(GRAMS_PER_OUNCE, 28.349523125);
  assert.equal(ouncesToGrams(1), GRAMS_PER_OUNCE);
  assert.equal(gramsToOunces(GRAMS_PER_OUNCE), 1);
  assert.equal(GRAMS_PER_POUND, 453.59237);
  assert.equal(formatWeightInputFromGrams(500, "us"), "17.64");
  assert.equal(formatWeightFromGrams(375, "us"), "13.23 oz");
  assert.equal(formatWeightFromGrams(100, "us"), "3.53 oz");
  assert.equal(formatWeightFromGrams(10, "us"), "0.35 oz");
  assert.equal(formatWeightFromGrams(985, "us"), "34.74 oz (2.17 lb)");
  assert.equal(formatWeightFromGrams(500, "metric"), "500 g");
  assert.equal(convertWeightText("17.64", "us", "metric"), "500.1");
  assert.equal(parseLocalizedNumber("1,234.50", "us"), 1234.5);
  assert.equal(parseLocalizedNumber("1.234,5", "metric"), 1234.5);
  assert.equal(formatUs(1234.5, 1), "1,234.5");
  assert.equal(formatMetric(1234.5, 1), "1 234,5");
  assert.equal(formatMetric(1000, 0), "1 000");
  assert.equal(formatWeightFromGrams(1000, "metric"), "1 000 g");
  assert.equal(parseLocalizedNumber(formatWeightFromGrams(1000, "metric"), "metric"), 1000);
  assert.equal(parseLocalizedNumber(formatWeightFromGrams(1234.5, "metric"), "metric"), 1234.5);
  assert.equal(parseLocalizedNumber("1.000 g", "metric"), 1000);
  assert.equal(parseLocalizedNumber("1,250", "metric"), 1250);
  assert.equal(parseLocalizedNumber("12,500", "metric"), 12500);
  assert.equal(parseLocalizedNumber("1,25", "metric"), 1.25);
  const celsius = fahrenheitToCelsius(350);
  assert.equal(formatTemp(celsius), "176.7");
  assert.equal(formatTemp(celsiusToFahrenheit(celsius)), "350");
  assert.equal(shouldShowFieldError(""), false);
  assert.equal(shouldShowFieldError("   "), false);
  assert.equal(shouldShowFieldError("12"), true);
});

test("temperature and length conversions", () => {
  assert.equal(celsiusToFahrenheit(0), 32);
  assert.equal(celsiusToFahrenheit(100), 212);
  assert.equal(Math.round(fahrenheitToCelsius(350) * 10) / 10, 176.7);
  assert.equal(CM_PER_INCH, 2.54);
  assert.equal(inchesToCm(12), 30.48);
  assert.equal(cmToInches(2.54), 1);
});

test("weight fields normalize fullwidth digits and refuse a mismatched unit", () => {
  const wide = parseWeightInput("５００", "us");
  assert.equal(wide.ok, true);
  assert.equal(wide.grams, ouncesToGrams(500));
  assert.equal(wide.display, "500");
  const metricWide = parseWeightInput("１，５００", "metric");
  assert.equal(metricWide.ok, true);
  assert.equal(metricWide.grams, 1500);
  const pounds = parseWeightInput("2 lb", "us");
  assert.equal(pounds.ok, true);
  assert.equal(pounds.display, "32");
  assert.equal(pounds.grams, poundsToGrams(2));
  assert.equal(pounds.grams, ouncesToGrams(32));
  assert.equal(parseWeightInput("2 lbs", "us").display, "32");
  assert.equal(parseWeightInput("2 pounds", "us").display, "32");
  assert.equal(parseWeightInput("２ lb", "us").display, "32");
  const gramsInUs = parseWeightInput("500 g", "us");
  assert.equal(gramsInUs.mismatch, true);
  assert.equal(gramsInUs.grams, undefined);
  assert.match(gramsInUs.message, /metric/i);
  const kilosInUs = parseWeightInput("1 kg", "us");
  assert.equal(kilosInUs.mismatch, true);
  const ouncesInMetric = parseWeightInput("10 oz", "metric");
  assert.equal(ouncesInMetric.mismatch, true);
  assert.match(ouncesInMetric.message, /grams/i);
  const poundsInMetric = parseWeightInput("2 lb", "metric");
  assert.equal(poundsInMetric.mismatch, true);
  const kilos = parseWeightInput("1 kg", "metric");
  assert.equal(kilos.ok, true);
  assert.equal(kilos.grams, 1000);
  assert.equal(kilos.display, "1000");
  assert.equal(parseWeightInput("17.64 oz", "us").grams, ouncesToGrams(17.64));
  assert.equal(parseLocalizedNumber("５００", "us"), 500);
});

test("typing pounds does not rewrite the field until the entry is finished", () => {
  function type(text) {
    let raw = "";
    for (const ch of text) {
      raw += ch;
      const step = commitWeightText(raw, "us", "input");
      assert.equal(step.text, raw, raw);
      assert.notEqual(step.mismatch, true, raw);
      assert.equal(step.ok, true, raw);
    }
    return commitWeightText(text, "us", "blur");
  }
  const pounds = type("2 lbs");
  assert.equal(pounds.text, "32");
  assert.equal(pounds.grams, poundsToGrams(2));
  assert.equal(commitWeightText("2 lb", "us", "input").text, "2 lb");
  assert.equal(commitWeightText("2 lbs", "us", "input").grams, commitWeightText("2 lb", "us", "input").grams);
  const words = type("2 pounds");
  assert.equal(words.text, "32");
  assert.equal(words.grams, ouncesToGrams(32));
  const half = type("1.5 lbs");
  assert.equal(half.text, "24");
  assert.equal(half.grams, poundsToGrams(1.5));
  assert.equal(commitWeightText("2 lbs", "us", "paste").text, "32");
});

test("a shared UK cup standard is not replaced by the global unit", () => {
  const uk = new URLSearchParams("unit=us&system=uk&amount=1");
  assert.equal(shareStandardAction(uk), "keep");
  const spoon = new URLSearchParams("unit=metric&spoon=us");
  assert.equal(shareStandardAction(spoon), "us");
  const metric = new URLSearchParams("unit=us&system=metric");
  assert.equal(shareStandardAction(metric), "metric");
  const unitOnly = new URLSearchParams("unit=metric&amount=250");
  assert.equal(shareStandardAction(unitOnly), "metric");
});

test("recipe text keeps a single page url", () => {
  const page = "https://doughcalc.app/en/";
  assert.equal(appendPageUrl("Flour: 17.64 oz", page), `Flour: 17.64 oz\n${page}`);
  assert.equal(appendPageUrl(`${page}?unit=us&flour=17.64`, page), `${page}?unit=us&flour=17.64`);
});
