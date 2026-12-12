const UNICODE = {
  "½": [1, 2],
  "⅓": [1, 3],
  "⅔": [2, 3],
  "¼": [1, 4],
  "¾": [3, 4],
  "⅕": [1, 5],
  "⅖": [2, 5],
  "⅗": [3, 5],
  "⅘": [4, 5],
  "⅙": [1, 6],
  "⅚": [5, 6],
  "⅛": [1, 8],
  "⅜": [3, 8],
  "⅝": [5, 8],
  "⅞": [7, 8],
};

const UNICODE_CLASS = Object.keys(UNICODE).join("");

const CUP_STEPS = [0, 1 / 8, 1 / 4, 1 / 3, 3 / 8, 1 / 2, 5 / 8, 2 / 3, 3 / 4, 7 / 8, 1];
const QUARTER_STEPS = [0, 1 / 4, 1 / 2, 3 / 4, 1];
const EIGHTH_STEPS = [0, 1 / 8, 1 / 4, 3 / 8, 1 / 2, 5 / 8, 3 / 4, 7 / 8, 1];

const UNIT_EN =
  /^(kilograms?|kg|grams?|g|millilit(?:re|er)s?|ml|lit(?:re|er)s?|l|pounds?|lbs?|ounces?|oz|tablespoons?|tbsp|teaspoons?|tsp|cups?|sticks?)\b/i;
const ZH_UNITS = [
  "公克",
  "公斤",
  "千克",
  "毫升",
  "小包",
  "大匙",
  "小匙",
  "大勺",
  "小勺",
  "茶匙",
  "湯匙",
  "汤匙",
  "顆",
  "颗",
  "個",
  "个",
  "片",
  "根",
  "瓣",
  "條",
  "条",
  "匙",
  "包",
  "杯",
  "克",
  "升",
];
const UNIT_ZH = new RegExp(`^(${ZH_UNITS.join("|")})`);

export const SAMPLE = `2 1/4 cups (270 g) all-purpose flour
1/2 cup (113 g) butter, softened
2 large eggs
350°F oven`;

export const SAMPLE_ZH_TW = `中筋麵粉 2 1/4 杯（270 克）
軟化奶油 1/2 杯（113 克）
雞蛋 2 顆
烤箱 350°F`;

export const SAMPLE_ZH_CN = `中筋面粉 2 1/4 杯（270 克）
软化黄油 1/2 杯（113 克）
鸡蛋 2 颗
烤箱 350°F`;

export const VANILLA_ZH_TW = `中筋麵粉 2 1/4 杯（270 克）
細砂糖 1 1/2 杯（300 克）
軟化奶油 1/2 杯（113 克）
雞蛋 2 顆
泡打粉 1 茶匙
鹽 1/4 茶匙
牛奶 1 杯（227 克）
香草精 1 湯匙
肉豆蔻少許
烤箱 350°F
1. 用 9 吋圓模烤 30 分鐘。`;

export const VANILLA_ZH_CN = `中筋面粉 2 1/4 杯（270 克）
细砂糖 1 1/2 杯（300 克）
软化黄油 1/2 杯（113 克）
鸡蛋 2 颗
泡打粉 1 茶匙
盐 1/4 茶匙
牛奶 1 杯（227 克）
香草精 1 汤匙
肉豆蔻少许
烤箱 350°F
1. 用 9 英寸圆模烤 30 分钟。`;

export function sampleFor(lang) {
  if (lang === "zh-tw") return SAMPLE_ZH_TW;
  if (lang === "zh-cn") return SAMPLE_ZH_CN;
  return SAMPLE;
}

export function vanillaFor(lang) {
  if (lang === "zh-tw") return VANILLA_ZH_TW;
  if (lang === "zh-cn") return VANILLA_ZH_CN;
  return VANILLA;
}

export const VANILLA = `2 cups (240 g) all-purpose flour
1 1/2 cups (300 g) sugar
1/2 cup (113 g) unsalted butter, softened
2 large eggs
1 cup (240 ml) milk
2 teaspoons baking powder
1 teaspoon vanilla extract
1/2 teaspoon salt
350°F
30 minutes
9-inch round pan`;

export function formatFactor(value) {
  const rounded = Math.round(value * 1000 + Math.sign(value) * 1e-8) / 1000;
  return rounded.toFixed(3);
}

export function panArea(pan) {
  const inch = (value, unit) => (unit === "cm" ? value / 2.54 : value);
  if (pan.shape === "round") {
    const radius = inch(pan.a, pan.unit) / 2;
    return Math.PI * radius * radius;
  }
  if (pan.shape === "square") {
    const side = inch(pan.a, pan.unit);
    return side * side;
  }
  return inch(pan.a, pan.unit) * inch(pan.b, pan.unit);
}

export function panFactor(from, to) {
  return panArea(to) / panArea(from);
}

export const PAN_ROWS = [
  { from: { shape: "round", a: 6, unit: "in" }, to: { shape: "round", a: 8, unit: "in" }, atk: "1.7", label: '6" round → 8" round', "zh-tw": "6 吋圓模 → 8 吋圓模", "zh-cn": "6 英寸圆模 → 8 英寸圆模" },
  { from: { shape: "round", a: 6, unit: "in" }, to: { shape: "round", a: 9, unit: "in" }, atk: "2.2", label: '6" round → 9" round', "zh-tw": "6 吋圓模 → 9 吋圓模", "zh-cn": "6 英寸圆模 → 9 英寸圆模" },
  { from: { shape: "round", a: 6, unit: "in" }, to: { shape: "square", a: 8, unit: "in" }, atk: "2.2", label: '6" round → 8" square', "zh-tw": "6 吋圓模 → 8 吋方模", "zh-cn": "6 英寸圆模 → 8 英寸方模" },
  { from: { shape: "round", a: 6, unit: "in" }, to: { shape: "rect", a: 13, b: 9, unit: "in" }, atk: "4.0", label: '6" round → 13×9', "zh-tw": "6 吋圓模 → 13×9 吋長方模", "zh-cn": "6 英寸圆模 → 13×9 英寸长方模" },
  { from: { shape: "round", a: 8, unit: "in" }, to: { shape: "round", a: 9, unit: "in" }, atk: "1.3", label: '8" round → 9" round', "zh-tw": "8 吋圓模 → 9 吋圓模", "zh-cn": "8 英寸圆模 → 9 英寸圆模" },
  { from: { shape: "round", a: 9, unit: "in" }, to: { shape: "square", a: 8, unit: "in" }, atk: "1.0", label: '9" round → 8" square', "zh-tw": "9 吋圓模 → 8 吋方模", "zh-cn": "9 英寸圆模 → 8 英寸方模" },
  { from: { shape: "round", a: 9, unit: "in" }, to: { shape: "rect", a: 13, b: 9, unit: "in" }, atk: "1.8", label: '9" round → 13×9', "zh-tw": "9 吋圓模 → 13×9 吋長方模", "zh-cn": "9 英寸圆模 → 13×9 英寸长方模" },
];

export function round9to13() {
  return panFactor(PAN_ROWS[6].from, PAN_ROWS[6].to);
}

export function round6to13() {
  return panFactor(PAN_ROWS[3].from, PAN_ROWS[3].to);
}

function normalize(text) {
  return String(text ?? "")
    .replaceAll("\u3000", " ")
    .replace(/[\uFF10-\uFF19]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replaceAll("\uFF0E", ".")
    .replaceAll("\uFF0F", "/")
    .replaceAll("\uFF05", "%")
    .replace(/[\uFF21-\uFF3A\uFF41-\uFF5A]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
}

function readAmount(text) {
  let match = new RegExp(`^(\\d+)\\s+([${UNICODE_CLASS}])`).exec(text);
  if (match) {
    const [n, d] = UNICODE[match[2]];
    return { value: Number(match[1]) + n / d, length: match[0].length };
  }
  match = new RegExp(`^(\\d+)?([${UNICODE_CLASS}])`).exec(text);
  if (match && match[2]) {
    const [n, d] = UNICODE[match[2]];
    return { value: (match[1] ? Number(match[1]) : 0) + n / d, length: match[0].length };
  }
  match = /^(\d+)\s+(\d+)\s*\/\s*(\d+)/.exec(text);
  if (match && Number(match[3])) {
    return { value: Number(match[1]) + Number(match[2]) / Number(match[3]), length: match[0].length };
  }
  match = /^(\d+)\s*\/\s*(\d+)/.exec(text);
  if (match && Number(match[2])) {
    return { value: Number(match[1]) / Number(match[2]), length: match[0].length };
  }
  match = /^(\d+)\s*又\s*(\d+)\s*\/\s*(\d+)/.exec(text);
  if (match && Number(match[3])) {
    return { value: Number(match[1]) + Number(match[2]) / Number(match[3]), length: match[0].length };
  }
  match = /^(\d{1,3}(?:,\d{3})+|\d+(?:[.,]\d+)?)/.exec(text);
  if (!match) return null;
  const raw = match[1];
  const value = /^\d{1,3}(?:,\d{3})+$/.test(raw) ? Number(raw.replaceAll(",", "")) : Number(raw.replace(",", "."));
  if (!Number.isFinite(value)) return null;
  return { value, length: match[0].length };
}

function readUnit(text) {
  const match = UNIT_EN.exec(text) || UNIT_ZH.exec(text);
  if (!match) return null;
  return { token: match[0], length: match[0].length };
}

function nearestStep(fraction, steps) {
  let best = steps[0];
  let bestDist = Math.abs(fraction - best);
  for (const step of steps) {
    const dist = Math.abs(fraction - step);
    if (dist < bestDist - 1e-9 || (Math.abs(dist - bestDist) <= 1e-9 && step < best)) {
      best = step;
      bestDist = dist;
    }
  }
  return best;
}

function formatSteps(value, steps) {
  const sign = value < 0 ? "-" : "";
  let whole = Math.floor(Math.abs(value) + 1e-9);
  let fraction = Math.abs(value) - whole;
  if (fraction > 1 - 1e-9) {
    whole += 1;
    fraction = 0;
  }
  let picked = nearestStep(fraction, steps);
  if (picked >= 1 - 1e-12) {
    whole += 1;
    picked = 0;
  }
  const numeric = whole + picked;
  const text = fractionText(whole, picked);
  return { text: sign + text, numeric };
}

function fractionText(whole, picked) {
  if (picked <= 1e-12) return String(whole);
  const label = stepLabel(picked);
  if (whole === 0) return label;
  return `${whole} ${label}`;
}

function stepLabel(value) {
  const known = [
    [1 / 8, "1/8"],
    [1 / 6, "1/6"],
    [1 / 5, "1/5"],
    [1 / 4, "1/4"],
    [1 / 3, "1/3"],
    [3 / 8, "3/8"],
    [2 / 5, "2/5"],
    [1 / 2, "1/2"],
    [3 / 5, "3/5"],
    [5 / 8, "5/8"],
    [2 / 3, "2/3"],
    [3 / 4, "3/4"],
    [4 / 5, "4/5"],
    [5 / 6, "5/6"],
    [7 / 8, "7/8"],
  ];
  for (const [step, label] of known) {
    if (Math.abs(value - step) < 1e-9) return label;
  }
  return value.toFixed(3);
}

function unitKind(token) {
  const word = token.toLowerCase();
  if (word === "cup" || word === "cups" || word === "杯") return "cup";
  if (word === "tablespoon" || word === "tablespoons" || word === "tbsp" || word === "湯匙" || word === "汤匙" || word === "大匙" || word === "大勺") return "tbsp";
  if (word === "teaspoon" || word === "teaspoons" || word === "tsp" || word === "茶匙" || word === "小匙" || word === "小勺") return "tsp";
  if (word === "stick" || word === "sticks") return "stick";
  if (word === "g" || word === "gram" || word === "grams" || word === "克" || word === "公克" || word === "ml" || word === "毫升") return "mass";
  if (word === "公斤" || word === "千克") return "decimal";
  if ("個个顆颗包小包片根瓣匙條条".includes(word)) return "count";
  return "decimal";
}

export function formatMass(value) {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 10) return sign + String(Math.round(abs));
  const tenths = Math.round(abs * 10) / 10;
  if (Math.abs(tenths - Math.round(tenths)) < 1e-9) return sign + String(Math.round(tenths));
  return sign + tenths.toFixed(1);
}

function formatDecimal(value) {
  const rounded = Math.round(value * 100 + Math.sign(value) * 1e-8) / 100;
  if (Math.abs(rounded - Math.round(rounded)) < 1e-9) return { text: String(Math.round(rounded)), numeric: Math.round(rounded) };
  return { text: String(rounded), numeric: rounded };
}

export function formatMeasure(value, token) {
  const kind = unitKind(token);
  if (kind === "cup") return formatSteps(value, CUP_STEPS);
  if (kind === "tbsp" || kind === "stick") return formatSteps(value, QUARTER_STEPS);
  if (kind === "tsp") return formatSteps(value, EIGHTH_STEPS);
  if (kind === "mass") {
    const text = formatMass(value);
    return { text, numeric: Number(text) };
  }
  if (kind === "count") return formatDecimal(value);
  return formatDecimal(value);
}

function pluralize(token, numeric) {
  const pairs = [
    ["cup", "cups"],
    ["tablespoon", "tablespoons"],
    ["teaspoon", "teaspoons"],
    ["stick", "sticks"],
  ];
  const lower = token.toLowerCase();
  for (const [singular, plural] of pairs) {
    if (lower !== singular && lower !== plural) continue;
    const next = numeric > 0 && numeric <= 1 ? singular : plural;
    if (token[0] && token[0] === token[0].toUpperCase()) return next[0].toUpperCase() + next.slice(1);
    return next;
  }
  return token;
}

function formatCount(value) {
  return formatDecimal(value).text;
}

function isWholeCount(value) {
  const numeric = formatDecimal(value).numeric;
  return Math.abs(numeric - Math.round(numeric)) < 1e-9;
}

function readLeading(line) {
  const first = readAmount(line);
  if (!first) return null;
  let end = first.length;
  const values = [first.value];
  let separator = "";
  const range = /^(\s*(?:-|–|—|to)\s*)/i.exec(line.slice(end));
  if (range) {
    const second = readAmount(line.slice(end + range[0].length));
    if (second) {
      separator = range[1];
      values.push(second.value);
      end += range[0].length + second.length;
    }
  }
  const after = line.slice(end);
  const space = /^\s*/.exec(after)[0];
  const unit = readUnit(after.slice(space.length));
  if (unit) end += space.length + unit.length;
  return { values, separator, unit: unit ? unit.token : "", space: unit ? space : "", end };
}

function isTemperature(rest) {
  return /^\s*(?:°\s*[fc]?|℃|℉|度|華氏|华氏|攝氏|摄氏|[fc]\b|fahrenheit\b|celsius\b|degrees?(?:\s*[fc])?\b)/i.test(rest);
}

function isTime(rest) {
  return /^\s*(?:minutes?|mins?|hours?|hrs?|seconds?|secs?)\b/i.test(rest) || /^\s*(?:分钟|分鐘|小时|小時|秒)/.test(rest);
}

function isPan(rest) {
  return /^\s*(?:-\s*)?(?:inch(?:es)?|in|cm)\b/i.test(rest)
    || /^\s*(?:英寸|厘米|公分|吋)/.test(rest)
    || /^\s*[x×]\s*\d/.test(rest)
    || /^\s*["″]/.test(rest);
}

function hasPan(line) {
  for (let index = 0; index < line.length; index += 1) {
    if (!/[\d½⅓⅔¼¾⅛⅜⅝⅞]/.test(line[index])) continue;
    if (index > 0 && /\d/.test(line[index - 1])) continue;
    const amount = readAmount(line.slice(index));
    if (!amount) continue;
    if (isPan(line.slice(index + amount.length))) return true;
  }
  return false;
}

function scaleMeasureToken(value, token) {
  const formatted = formatMeasure(value, token);
  return { text: formatted.text, word: pluralize(token, formatted.numeric), numeric: formatted.numeric };
}

function scaleTail(tail, factor) {
  let out = "";
  let index = 0;
  while (index < tail.length) {
    const plus = /^(?:\s*)(?:\+|plus)\s+/i.exec(tail.slice(index));
    if (plus) {
      const start = index + plus[0].length;
      const amount = readAmount(tail.slice(start));
      if (amount) {
        const after = start + amount.length;
        const space = /^\s*/.exec(tail.slice(after))[0];
        const unit = readUnit(tail.slice(after + space.length));
        if (unit) {
          const scaled = scaleMeasureToken(amount.value * factor, unit.token);
          const gap = space ? " " : "";
          out += `${plus[0]}${scaled.text}${gap}${scaled.word}`;
          index = after + space.length + unit.length;
          continue;
        }
      }
    }
    if (tail[index] === "(" || tail[index] === "（") {
      const endMark = tail[index] === "（" ? "）" : ")";
      const close = tail.indexOf(endMark, index + 1);
      if (close !== -1) {
        const inner = tail.slice(index + 1, close);
        const trimmed = inner.trim();
        const prefix = /^(?:約|约|about|≈)\s*/i.exec(trimmed);
        const body = prefix ? trimmed.slice(prefix[0].length) : trimmed;
        const amount = readAmount(body);
        if (amount) {
          const after = body.slice(amount.length);
          const space = /^\s*/.exec(after)[0];
          const unit = readUnit(after.slice(space.length));
          if (unit && after.slice(space.length + unit.length).trim() === "") {
            const scaled = scaleMeasureToken(amount.value * factor, unit.token);
            const gap = space ? " " : "";
            const lead = prefix ? prefix[0] : "";
            out += `${tail[index]}${lead}${scaled.text}${gap}${scaled.word}${endMark}`;
            index = close + 1;
            continue;
          }
        }
      }
    }
    out += tail[index];
    index += 1;
  }
  return out;
}

function eggNote(count, gramsEach, kind) {
  const grams = formatMass(count * gramsEach);
  if (kind === "yolk") return `≈ ${grams} g yolk (1 large yolk ≈ 14 g, King Arthur)`;
  if (kind === "white") return `≈ ${grams} g white (1 large white ≈ 35 g, King Arthur)`;
  return `≈ ${grams} g beaten egg (1 large egg ≈ 50 g, King Arthur)`;
}

function countStatus(line, values) {
  if (values.every((value) => isWholeCount(value))) return { status: "scaled", note: "", noteKind: "", noteGrams: "" };
  const count = values[values.length - 1];
  if (/\byolks?\b|蛋黃|蛋黄/i.test(line)) return { status: "check", note: eggNote(count, 14, "yolk"), noteKind: "yolk", noteGrams: formatMass(count * 14) };
  if (/\bwhites?\b|蛋白/i.test(line)) return { status: "check", note: eggNote(count, 35, "white"), noteKind: "white", noteGrams: formatMass(count * 35) };
  if (/\beggs?\b|雞蛋|鸡蛋/i.test(line)) return { status: "check", note: eggNote(count, 50, "egg"), noteKind: "egg", noteGrams: formatMass(count * 50) };
  return { status: "check", note: "not a whole number — check the recipe", noteKind: "count", noteGrams: "" };
}

function skippedKind(line) {
  let sawTemperature = false;
  let sawTime = false;
  for (let index = 0; index < line.length; index += 1) {
    if (!/[\d½⅓⅔¼¾⅛⅜⅝⅞]/.test(line[index])) continue;
    if (index > 0 && /\d/.test(line[index - 1])) continue;
    const amount = readAmount(line.slice(index));
    if (!amount) continue;
    const rest = line.slice(index + amount.length);
    if (isTemperature(rest)) sawTemperature = true;
    else if (isTime(rest)) sawTime = true;
  }
  if (sawTemperature) return "temperature";
  if (sawTime) return "time";
  return "";
}

function findHalf(line) {
  for (let index = 0; index < line.length; index += 1) {
    if (line[index] !== "半") continue;
    const after = line.slice(index + 1);
    const space = /^\s*/.exec(after)[0];
    const unit = readUnit(after.slice(space.length));
    if (!unit) continue;
    return { index, space, unit: unit.token, unitLength: unit.length };
  }
  return null;
}

function scaleHalf(line, found, factor) {
  const before = line.slice(0, found.index);
  const after = line.slice(found.index + 1 + found.space.length + found.unitLength);
  const value = 0.5 * factor;
  if (unitKind(found.unit) === "count") {
    const text = `${before}${formatCount(value)} ${found.unit}${scaleTail(after, factor)}`;
    return withCountNote(line, [value], text);
  }
  const scaled = scaleMeasureToken(value, found.unit);
  const text = `${before}${scaled.text} ${found.unit}${scaleTail(after, factor)}`;
  return { status: "scaled", text, reason: "", note: "", noteKind: "", noteGrams: "" };
}

function findQuantity(line) {
  for (let index = 0; index < line.length; index += 1) {
    const ch = line[index];
    if (!/[\d½⅓⅔¼¾⅛⅜⅝⅞]/.test(ch)) continue;
    if (index > 0 && /\d/.test(line[index - 1])) continue;
    const amount = readAmount(line.slice(index));
    if (!amount) continue;
    const after = line.slice(index + amount.length);
    const space = /^\s*/.exec(after)[0];
    const rest = after.slice(space.length);
    if (isTemperature(rest) || isTime(rest) || isPan(rest)) continue;
    const unit = readUnit(rest);
    if (unit) return { index, amount, space, unit: unit.token, unitLength: unit.length };
  }
  return null;
}

function withCountNote(line, values, text) {
  const mark = countStatus(line, values);
  const status = mark.noteKind === "egg" || mark.noteKind === "yolk" || mark.noteKind === "white" ? "scaled" : mark.status;
  return { status, text, reason: "", note: mark.note, noteKind: mark.noteKind, noteGrams: mark.noteGrams };
}

function scaleFound(line, found, factor) {
  const before = line.slice(0, found.index);
  const after = line.slice(found.index + found.amount.length + found.space.length + found.unitLength);
  const value = found.amount.value * factor;
  if (unitKind(found.unit) === "count") {
    const text = `${before}${formatCount(value)}${found.space}${found.unit}${scaleTail(after, factor)}`;
    return withCountNote(line, [value], text);
  }
  const scaled = scaleMeasureToken(value, found.unit);
  const text = `${before}${scaled.text}${found.space}${found.unit}${scaleTail(after, factor)}`;
  return { status: "scaled", text, reason: "", note: "", noteKind: "", noteGrams: "" };
}

function hasPinch(line) {
  return /\bpinch\b/i.test(line) || /少許|少许/.test(line);
}

export function scaleLine(rawLine, factor) {
  const line = normalize(rawLine).trim();
  if (!line) return blankLine();
  if (/^\d+\.\s+\S/.test(line) && !/^\d+\.\d/.test(line)) return kept(line, "step");
  if (hasPan(line)) return kept(line, "pan");
  const leading = readLeading(line);
  if (!leading) {
    const found = findQuantity(line);
    if (found) return scaleFound(line, found, factor);
    const half = findHalf(line);
    if (half) return scaleHalf(line, half, factor);
    if (hasPinch(line)) return kept(line, "pinch");
    const skipped = skippedKind(line);
    if (skipped) return kept(line, skipped);
    if (/to taste/i.test(line)) return kept(line, "taste");
    return kept(line, "quantity");
  }
  if (hasPinch(line) && !leading.unit && !findQuantity(line.slice(leading.end))) return kept(line, "pinch");
  const rest = line.slice(leading.end);
  if (isTemperature(rest)) return kept(line, "temperature");
  if (isTime(rest)) return kept(line, "time");
  if (isPan(rest)) return kept(line, "pan");
  const scaledValues = leading.values.map((value) => value * factor);
  let head;
  if (leading.unit) {
    const parts = scaledValues.map((value) => scaleMeasureToken(value, leading.unit));
    const word = pluralize(leading.unit, Math.max(...parts.map((part) => part.numeric)));
    head = `${parts.map((part) => part.text).join(leading.separator)}${leading.space}${word}`;
  } else {
    head = scaledValues.map((value) => formatCount(value)).join(leading.separator);
  }
  const text = `${head}${scaleTail(rest, factor)}`;
  if (leading.unit && unitKind(leading.unit) === "count") return withCountNote(line, scaledValues, text);
  if (!leading.unit) {
    if (/to taste/i.test(line)) return kept(line, "taste");
    const mark = countStatus(line, scaledValues);
    const status = mark.noteKind === "egg" || mark.noteKind === "yolk" || mark.noteKind === "white" ? "scaled" : mark.status;
    return { status, text, reason: "", note: mark.note, noteKind: mark.noteKind, noteGrams: mark.noteGrams };
  }
  return { status: "scaled", text, reason: "", note: "", noteKind: "", noteGrams: "" };
}

function blankLine() {
  return { status: "unchanged", text: "", reason: "blank", note: "", noteKind: "", noteGrams: "" };
}

function kept(text, reason) {
  return { status: "unchanged", text, reason, note: "", noteKind: "", noteGrams: "" };
}

export function scaleRecipe(text, factor) {
  const raw = String(text ?? "");
  const rows = raw.split(/\r\n|\n|\r/);
  if (raw.length > 20000 || rows.length > 200) return { ok: false, reason: "recipe" };
  if (!raw.trim()) return { ok: true, lines: [] };
  return { ok: true, lines: rows.map((row) => scaleLine(row, factor)) };
}

export function preferSavedScaleMode(mode) {
  return mode === "multiplier" || mode === "servings" || mode === "pan" ? mode : "";
}

export function factorForMode(state) {
  const mode = preferSavedScaleMode(state.mode) || "multiplier";
  if (mode === "servings") return checkServings(state.original, state.needed);
  if (mode === "pan") {
    if (!checkPan(state.from).ok || !checkPan(state.to).ok) return { ok: false, reason: "pan" };
    return { ok: true, factor: panFactor(state.from, state.to) };
  }
  return checkMultiplier(state.multiplier);
}

export function checkMultiplier(value) {
  if (!(value >= 0.1 && value <= 20)) return { ok: false, reason: "multiplier" };
  return { ok: true, factor: value };
}

export function checkServings(original, needed) {
  if (!(original >= 1 && original <= 1000)) return { ok: false, reason: "servings" };
  if (!(needed >= 1 && needed <= 1000)) return { ok: false, reason: "servings" };
  return { ok: true, factor: needed / original };
}

export function checkPan(pan) {
  const limit = pan.unit === "cm" ? [5, 100] : [2, 40];
  const values = pan.shape === "rect" ? [pan.a, pan.b] : [pan.a];
  if (values.some((value) => !(value >= limit[0] && value <= limit[1]))) return { ok: false, reason: "pan" };
  return { ok: true };
}
