import { roundTo } from "./cups.mjs";

export const MIN_TOTAL = 10;
export const MAX_TOTAL = 5000;
export const MIN_N = 1;
export const MAX_N = 20;
export const WINDOW_HOURS = [6, 8];
export const KA_HOURS = { 1: 4, 2: 8, 4: 12 };
export const KA_TEMP_F = 78;
export const KA_TEMP_C = 25.6;

export function wholeGram(value) {
  return roundTo(value, 0);
}

export function ratioPart(value) {
  const rounded = roundTo(value, 2);
  if (Math.abs(rounded - Math.round(rounded)) < 1e-9) return String(Math.round(rounded));
  return rounded.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

export function ratioLabel(part) {
  const text = ratioPart(part);
  return `1:${text}:${text}`;
}

function readAmount(raw, { allowZero = false } = {}) {
  if (raw == null || String(raw).trim() === "") return { ok: false, reason: "format" };
  const text = String(raw).trim().replace(/,/g, "");
  if (/^-/.test(text)) return { ok: false, reason: "format" };
  if (!/^\d+(\.\d+)?$/.test(text)) return { ok: false, reason: "format" };
  const value = Number(text);
  if (!Number.isFinite(value)) return { ok: false, reason: "format" };
  if (value === 0 && !allowZero) return { ok: false, reason: "format" };
  if (value < 0) return { ok: false, reason: "format" };
  return { ok: true, value };
}

export function readRatio(raw) {
  const text = String(raw ?? "").trim();
  if (!/^\d+$/.test(text)) return { ok: false, reason: "ratio" };
  const n = Number(text);
  if (n < MIN_N || n > MAX_N) return { ok: false, reason: "ratio" };
  return { ok: true, value: n };
}

export function parseClock(raw) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(raw ?? "").trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return hour * 60 + minute;
}

export function clockParts(totalMinutes) {
  const dayOffset = Math.floor(totalMinutes / 1440);
  const mod = ((totalMinutes % 1440) + 1440) % 1440;
  const hour = Math.floor(mod / 60);
  const minute = mod % 60;
  return {
    dayOffset,
    clock: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
  };
}

function timeBlock(n, fedAt) {
  const start = parseClock(fedAt);
  if (start == null) {
    return {
      timeOk: fedAt == null || String(fedAt).trim() === "",
      start: null,
      higher: false,
      window: null,
      experiment: null,
    };
  }
  if (!(n < 5)) return { timeOk: true, start, higher: true, window: null, experiment: null };
  const window = {
    start: clockParts(start + WINDOW_HOURS[0] * 60),
    end: clockParts(start + WINDOW_HOURS[1] * 60),
  };
  const hours = KA_HOURS[n];
  const experiment = hours ? { hours, ...clockParts(start + hours * 60) } : null;
  return { timeOk: true, start, higher: false, window, experiment };
}

function pack(parts, target, n, fedAt) {
  const starter = wholeGram(parts.starter);
  const flour = wholeGram(parts.flour);
  const water = wholeGram(parts.water);
  const actual = starter + flour + water;
  return {
    ok: true,
    starter,
    flour,
    water,
    actual,
    target,
    diff: actual - target,
    ratio: ratioLabel(n),
    n,
    ...timeBlock(n, fedAt),
  };
}

function fail(reason) {
  return { ok: false, reason };
}

export function feedTarget(totalRaw, nRaw, fedAt) {
  const total = readAmount(totalRaw);
  if (!total.ok) return fail(total.value === 0 ? "format" : total.reason);
  const ratio = readRatio(nRaw);
  if (!ratio.ok) return fail(ratio.reason);
  if (total.value < MIN_TOTAL || total.value > MAX_TOTAL) return fail("total");
  const n = ratio.value;
  const starter = total.value / (1 + 2 * n);
  if (starter < 1) return fail("starter");
  return pack({ starter, flour: n * starter, water: n * starter }, total.value, n, fedAt);
}

export function feedOnHand(starterRaw, nRaw, fedAt) {
  const starter = readAmount(starterRaw, { allowZero: true });
  if (!starter.ok) return fail(starter.reason);
  if (starter.value < 1) return fail("starter");
  const ratio = readRatio(nRaw);
  if (!ratio.ok) return fail(ratio.reason);
  const n = ratio.value;
  const total = starter.value * (1 + 2 * n);
  if (total > MAX_TOTAL) return fail("tooBig");
  return pack({ starter: starter.value, flour: n * starter.value, water: n * starter.value }, total, n, fedAt);
}

export function feedRecipe(recipeRaw, keepRaw, extraRaw, fedAt) {
  const recipe = readAmount(recipeRaw);
  if (!recipe.ok) return fail(recipe.reason);
  const keep = readAmount(keepRaw, { allowZero: true });
  if (!keep.ok) return fail(keep.reason);
  const extra = readAmount(extraRaw, { allowZero: true });
  if (!extra.ok) return fail(extra.reason);
  if (keep.value < 1) return fail("starter");
  const target = recipe.value + keep.value + extra.value;
  if (keep.value >= target) return fail("less");
  if (target < MIN_TOTAL || target > MAX_TOTAL) return fail("total");
  const flour = (target - keep.value) / 2;
  const part = flour / keep.value;
  const result = pack({ starter: keep.value, flour, water: flour }, target, part, fedAt);
  result.n = part;
  result.ratio = ratioLabel(part);
  if (!(part < 5)) {
    result.higher = true;
    result.window = null;
    result.experiment = null;
  } else if (result.start != null) {
    result.higher = false;
    result.window = {
      start: clockParts(result.start + WINDOW_HOURS[0] * 60),
      end: clockParts(result.start + WINDOW_HOURS[1] * 60),
    };
    const hours = KA_HOURS[part];
    result.experiment = hours ? { hours, ...clockParts(result.start + hours * 60) } : null;
  }
  return result;
}

export function feed(state) {
  const fedAt = state.fedAt;
  if (state.mode === "hand") return feedOnHand(state.starter, state.n, fedAt);
  if (state.mode === "recipe") return feedRecipe(state.recipe, state.keep, state.extra, fedAt);
  return feedTarget(state.total, state.n, fedAt);
}
