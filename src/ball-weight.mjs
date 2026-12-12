import { toHalfWidth } from "./formula.mjs";

export const G_PER_OZ = 28.35;
export const CM_PER_IN = 2.54;
export const MAX_ROWS = 6;

export const FACTORS = {
  "neo-hot": { thinner: 0.07, standard: 0.078, thicker: 0.08 },
  "neo-home": { thinner: 0.095, standard: 0.1025, thicker: 0.11 },
  "new-york": { thinner: 0.075, standard: 0.09, thicker: 0.105 },
  thin: { thinner: 0.05, standard: 0.065, thicker: 0.08 },
  thick: { thinner: 0.11, standard: 0.125, thicker: 0.14 },
  sicilian: { thinner: 0.12, standard: 0.125, thicker: 0.15 },
};

export const STYLE_IDS = ["neo-hot", "neo-home", "new-york", "thin", "thick", "sicilian", "own"];

const HANDOFF = {
  "neo-hot": "neapolitan",
  "neo-home": "neapolitan",
  "new-york": "new-york",
  thin: "thin",
  thick: "generic",
  sicilian: "sicilian",
  own: "generic",
};

const SLUGS = {
  neapolitan: { en: "neapolitan-pizza-dough", "zh-cn": "nabulesi-pisa", "zh-tw": "nabulesi-pisa" },
  "new-york": { en: "new-york-pizza-dough", "zh-cn": "niuyue-pisa", "zh-tw": "niuyue-pisa" },
  thin: { en: "thin-crust-pizza-dough", "zh-cn": "baopi-pisa", "zh-tw": "baopi-pisa" },
  sicilian: { en: "sicilian-pizza-dough", "zh-cn": "xixili-pisa", "zh-tw": "xixili-pisa" },
  generic: {
    en: "pizza-dough-bakers-percentage",
    "zh-cn": "pisa-miantuan",
    "zh-tw": "pisa-miantuan",
  },
};

export const CHART_INCHES = [8, 10, 12, 14, 16, 18];
export const CHART_CM_ABOUT = [20, 25, 30, 36, 41, 46];

export const SOURCES = [
  "https://pizzatoday.com/news/dough-ball-weights/130504/",
  "https://pizzatoday.com/news/the-perfect-pizza-dough-ball-weight-knead-to-know/614869/",
  "https://www.pizzamaking.com/forum/index.php/topic,39674.0.html",
  "https://www.pizzamaking.com/forum/index.php/topic,16216.0.html",
  "https://www.pizzamaking.com/forum/index.php?topic=23401.0",
];

const UNIT_SRC = "inches|inch|centimeters|centimeter|英吋|英寸|公分|厘米|cm|in|吋|寸|\"";
const UNIT_RE = new RegExp(`^(?:${UNIT_SRC})$`, "i");
const RECT_RE = new RegExp(
  `^(\\d+(?:\\.\\d+)?)\\s*(${UNIT_SRC})?\\s*(?:x|×|\\*|by)\\s*(\\d+(?:\\.\\d+)?)\\s*(${UNIT_SRC})?\\s*(${UNIT_SRC})?$`,
  "i",
);
const SINGLE_RE = new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*-?\\s*(${UNIT_SRC})?$`, "i");
const WEIGHT_RE = /^(\d+(?:\.\d+)?)\s*(grams|gram|ounces|ounce|oz|g|克)?$/i;
const COUNT_RE = /^(\d+)\s*(?:pizzas?|張|张)?$/i;

const en = {
  h2: "Dough ball weight by pizza size",
  lede: "Enter a pizza size to get the dough-ball weight in grams and ounces.",
  explain:
    "A thickness factor is ounces of dough per square inch of pizza (also called dough loading). A dough ball is the divided, rounded piece that is later stretched into one pizza.",
  oneStyle: "This calculation uses one style at a time.",
  colon: ": ",
  style: "Style",
  thickness: "Thickness",
  unit: "Unit",
  diameter: "Pizza diameter",
  length: "Length",
  width: "Width",
  count: "Number of pizzas",
  addRow: "Add a row",
  remove: "Remove",
  quick: "Quick sizes",
  advanced: "Thickness factor (oz/in²)",
  known: "Known ball weight",
  knownSize: "Size that weight was for",
  yourFactor: "Your thickness factor",
  weightUnit: "Weight unit",
  doughBall: "Dough ball weight",
  ballCount: "Number of dough balls",
  totalDough: "Total dough",
  factorUsed: "Thickness factor used",
  custom: "Custom thickness factor",
  seeRows: "see the rows above",
  copy: "Copy",
  copied: "Copied",
  copyFail: "Select the text and copy it",
  useSicilian: "Use Sicilian pan",
  mixedNote:
    "When sizes are mixed, the recipe uses the average ball weight; divide the actual balls using the rows above.",
  customSentence:
    "Custom thickness factor. Ounces of dough per square inch of pizza; this replaces the thinner, standard, and thicker choices.",
  ownExplain: "Ounces of dough per square inch of the pizza you measured.",
  middle: "the middle of",
  lowEnd: "the low end of",
  highEnd: "the high end of",
  towardLow: "toward the low end of",
  towardHigh: "toward the high end of",
  rangeSentence:
    "Ounces of dough per square inch of pizza; this is {place} the usual range {range} for this style.",
  in: "in",
  cm: "cm",
  unitName: { in: "in", cm: "cm" },
  styleName: {
    "neo-hot": "Neapolitan, very hot oven",
    "neo-home": "Neapolitan, home oven",
    "new-york": "New York",
    thin: "Thin-crust (crispy)",
    thick: "Thick round",
    sicilian: "Sicilian pan",
    own: "My own dough ball weight",
  },
  styleOption: {
    "neo-hot": "Neapolitan, very hot oven (about 430°C / 800°F)",
    "neo-home": "Neapolitan, home oven",
    "new-york": "New York",
    thin: "Thin-crust (crispy)",
    thick: "Thick round",
    sicilian: "Sicilian pan",
    own: "My own dough ball weight",
  },
  thicknessName: { thinner: "Thinner", standard: "Standard", thicker: "Thicker" },
  buttons: {
    neapolitan: "Use in the Neapolitan recipe",
    "new-york": "Use in the New York recipe",
    thin: "Use in the Thin-crust recipe",
    sicilian: "Use in the Sicilian recipe",
    generic: "Use in the pizza dough recipe",
  },
  errors: {
    parse: "Enter a size such as 12, 12 in, or 30cm",
    empty: "Enter a size such as 12, 12 in, or 30cm",
    range: "Size must be 4–36 in (10–91 cm)",
    "looks-cm": "Looks like cm? Add cm, for example 30cm",
    count: "Enter a whole number of pizzas",
    "count-total": "Enter at most 500 pizzas in total.",
    tf: "Thickness factor must be 0.03–0.30 oz/in².",
    weight: "Enter a weight from 10–6000 g (0.35–211 oz).",
    cap: "Each dough ball must be 6000 g or less.",
    rect: "That size is a rectangle. Choose Sicilian pan.",
    "need-rect": "Enter a length and a width, such as 9x13.",
    decimal: "Use a decimal point, for example 12.5.",
  },
  widgetSummary: "Not sure about the ball weight? Set it from pizza size",
  widgetLink: "Other sizes, pans, or mixed batches →",
  guideBefore: "Not sure about the ball weight?",
  guideLink: "Dough ball weight by pizza size",
  oven: "Oven",
  chartTitle: "Pizza dough ball size by pizza diameter",
  chartNote:
    "8, 10, 12, 14, 16, and 18 inches are about 20, 25, 30, 36, 41, and 46 cm. The grams in this table are computed from the inch sizes.",
  chartHeads: ["Diameter", "Neapolitan (very hot oven)", "New York", "Thin-crust (crispy)"],
  qDough: "How much dough for a 12 inch pizza?",
  qOz: "How many ounces of dough for a 12 inch pizza?",
  qG: "How many grams of dough for a 12 inch pizza?",
  sourcesTitle: "Where the numbers come from",
  sourceLinks: [
    "Pizza Today, dough ball weights",
    "Pizza Today, dough ball weight",
    "Pizza Making forum, topic 39674",
    "Pizza Making forum, topic 16216",
    "Pizza Making forum, topic 23401",
  ],
};

const zhCn = {
  h2: "按披萨尺寸算面团球重量",
  lede: "输入披萨尺寸，算出面团球的克数和盎司。",
  explain:
    "厚度系数是每一平方英寸披萨用多少盎司面团，也叫铺面量。面团球是先分成一份、搓圆，之后再拉开成一张披萨的面团。",
  oneStyle: "这一次只按一种风格来算。",
  colon: "：",
  style: "风格",
  thickness: "厚薄",
  unit: "单位",
  diameter: "披萨直径",
  length: "长度",
  width: "宽度",
  count: "披萨张数",
  addRow: "加一行",
  remove: "移除",
  quick: "常用尺寸",
  advanced: "厚度系数（oz/in²）",
  known: "已知的面团球重量",
  knownSize: "这个重量对应的尺寸",
  yourFactor: "你的厚度系数",
  weightUnit: "重量单位",
  doughBall: "每个面团球重量",
  ballCount: "面团球数量",
  totalDough: "面团总重",
  factorUsed: "使用的厚度系数",
  custom: "自定义厚度系数",
  seeRows: "见上面各行",
  copy: "复制",
  copied: "已复制",
  copyFail: "请选中文字再复制",
  useSicilian: "改用西西里盘烤",
  mixedNote: "尺寸不一样时，配方用的是平均每球克数；请照上面各行把实际的球分开。",
  customSentence: "自定义厚度系数。这是每一平方英寸披萨用多少盎司面团，用来代替偏薄、标准和偏厚。",
  ownExplain: "这是你量过的那张披萨，每一平方英寸用多少盎司面团。",
  middle: "中间",
  lowEnd: "偏低的一端",
  highEnd: "偏高的一端",
  towardLow: "偏低一侧",
  towardHigh: "偏高一侧",
  rangeSentence: "每一平方英寸披萨用多少盎司面团；这是这种风格常见范围 {range} 的{place}。",
  in: "英寸",
  cm: "厘米",
  unitName: { in: "英寸", cm: "厘米" },
  styleName: {
    "neo-hot": "那不勒斯（超高温炉，约 430°C）",
    "neo-home": "那不勒斯（家用烤箱）",
    "new-york": "纽约风",
    thin: "薄皮（酥脆）",
    thick: "厚圆饼",
    sicilian: "西西里盘烤（长方盘）",
    own: "用我自己的重量",
  },
  styleOption: {
    "neo-hot": "那不勒斯（超高温炉，约 430°C）",
    "neo-home": "那不勒斯（家用烤箱）",
    "new-york": "纽约风",
    thin: "薄皮（酥脆）",
    thick: "厚圆饼",
    sicilian: "西西里盘烤（长方盘）",
    own: "用我自己的重量",
  },
  thicknessName: { thinner: "偏薄", standard: "标准", thicker: "偏厚" },
  buttons: {
    neapolitan: "带入那不勒斯配方",
    "new-york": "带入纽约风配方",
    thin: "带入薄皮配方",
    sicilian: "带入西西里配方",
    generic: "带入披萨面团配方",
  },
  errors: {
    parse: "请输入例如 12、12 in、30cm",
    empty: "请输入例如 12、12 in、30cm",
    range: "尺寸要在 4–36 英寸（10–91 厘米）",
    "looks-cm": "这像是厘米？请加上 cm，例如 30cm",
    count: "请输入披萨的整数张数",
    "count-total": "披萨张数合计最多 500。",
    tf: "厚度系数要在 0.03–0.30 oz/in²。",
    weight: "重量要在 10–6000 克（0.35–211 盎司）。",
    cap: "每个面团球不能超过 6000 克。",
    rect: "这是长宽尺寸。请改选西西里盘烤。",
    "need-rect": "请输入长和宽，例如 9x13。",
    decimal: "小数请用点，例如 12.5。",
  },
  widgetSummary: "不确定每球几克？按披萨尺寸来设定",
  widgetLink: "其他尺寸、烤盘或混合批次 →",
  guideBefore: "不确定每球几克？",
  guideLink: "按披萨尺寸算面团球重量",
  oven: "烤箱",
  chartTitle: "按披萨直径看面团球大小",
  chartNote:
    "8、10、12、14、16、18 英寸大约是 20、25、30、36、41、46 厘米。表里的克数是按英寸尺寸算的。",
  chartHeads: ["直径", "那不勒斯（超高温炉）", "纽约风", "薄皮（酥脆）"],
  qDough: "12 英寸披萨要用多少面团？",
  qOz: "12 英寸披萨要多少盎司面团？",
  qG: "12 英寸披萨要多少克面团？",
  sourcesTitle: "数字从哪来",
  sourceLinks: [
    "Pizza Today：面团球重量",
    "Pizza Today：面团球该多重",
    "Pizza Making 论坛，话题 39674",
    "Pizza Making 论坛，话题 16216",
    "Pizza Making 论坛，话题 23401",
  ],
};

const zhTw = {
  h2: "依披薩尺寸算麵團球重量",
  lede: "輸入披薩尺寸，算出麵團球的克數和盎司。",
  explain:
    "厚度係數是每一平方英吋披薩用多少盎司麵團，也叫鋪麵量。麵團球是先分成一份、搓圓，之後再拉開成一張披薩的麵團。",
  oneStyle: "這一次只按一種風格來算。",
  colon: "：",
  style: "風格",
  thickness: "厚薄",
  unit: "單位",
  diameter: "披薩直徑",
  length: "長度",
  width: "寬度",
  count: "披薩張數",
  addRow: "新增一列",
  remove: "移除",
  quick: "常用尺寸",
  advanced: "厚度係數（oz/in²）",
  known: "已知的麵團球重量",
  knownSize: "這個重量對應的尺寸",
  yourFactor: "你的厚度係數",
  weightUnit: "重量單位",
  doughBall: "每顆麵團球重量",
  ballCount: "麵團球數量",
  totalDough: "麵團總重",
  factorUsed: "使用的厚度係數",
  custom: "自訂厚度係數",
  seeRows: "見上面各列",
  copy: "複製",
  copied: "已複製",
  copyFail: "請選取文字再複製",
  useSicilian: "改用西西里盤烤",
  mixedNote: "尺寸不一樣時，配方用的是平均每顆克數；請照上面各列把實際的球分開。",
  customSentence: "自訂厚度係數。這是每一平方英吋披薩用多少盎司麵團，用來代替偏薄、標準和偏厚。",
  ownExplain: "這是你量過的那張披薩，每一平方英吋用多少盎司麵團。",
  middle: "中間",
  lowEnd: "偏低的一端",
  highEnd: "偏高的一端",
  towardLow: "偏低一側",
  towardHigh: "偏高一側",
  rangeSentence: "每一平方英吋披薩用多少盎司麵團；這是這種風格常見範圍 {range} 的{place}。",
  in: "吋",
  cm: "公分",
  unitName: { in: "吋", cm: "公分" },
  styleName: {
    "neo-hot": "那不勒斯（超高溫爐，約 430°C）",
    "neo-home": "那不勒斯（家用烤箱）",
    "new-york": "紐約風",
    thin: "薄皮（酥脆）",
    thick: "厚圓餅",
    sicilian: "西西里盤烤（長方盤）",
    own: "用我自己的重量",
  },
  styleOption: {
    "neo-hot": "那不勒斯（超高溫爐，約 430°C）",
    "neo-home": "那不勒斯（家用烤箱）",
    "new-york": "紐約風",
    thin: "薄皮（酥脆）",
    thick: "厚圓餅",
    sicilian: "西西里盤烤（長方盤）",
    own: "用我自己的重量",
  },
  thicknessName: { thinner: "偏薄", standard: "標準", thicker: "偏厚" },
  buttons: {
    neapolitan: "帶入那不勒斯配方",
    "new-york": "帶入紐約風配方",
    thin: "帶入薄皮配方",
    sicilian: "帶入西西里配方",
    generic: "帶入披薩麵團配方",
  },
  errors: {
    parse: "請輸入例如 12、12 in、30cm",
    empty: "請輸入例如 12、12 in、30cm",
    range: "尺寸要在 4–36 吋（10–91 公分）",
    "looks-cm": "這像是公分？請加上 cm，例如 30cm",
    count: "請輸入披薩的整數張數",
    "count-total": "披薩張數合計最多 500。",
    tf: "厚度係數要在 0.03–0.30 oz/in²。",
    weight: "重量要在 10–6000 克（0.35–211 盎司）。",
    cap: "每顆麵團球不能超過 6000 克。",
    rect: "這是長寬尺寸。請改選西西里盤烤。",
    "need-rect": "請輸入長和寬，例如 9x13。",
    decimal: "小數請用點，例如 12.5。",
  },
  widgetSummary: "不確定每顆幾克？依披薩尺寸來設定",
  widgetLink: "其他尺寸、烤盤或混合批次 →",
  guideBefore: "不確定每顆幾克？",
  guideLink: "依披薩尺寸算麵團球重量",
  oven: "烤箱",
  chartTitle: "依披薩直徑看麵團球大小",
  chartNote:
    "8、10、12、14、16、18 吋大約是 20、25、30、36、41、46 公分。表裡的克數是按英吋尺寸算的。",
  chartHeads: ["直徑", "那不勒斯（超高溫爐）", "紐約風", "薄皮（酥脆）"],
  qDough: "12 吋披薩要用多少麵團？",
  qOz: "12 吋披薩要多少盎司麵團？",
  qG: "12 吋披薩要多少克麵團？",
  sourcesTitle: "數字從哪來",
  sourceLinks: [
    "Pizza Today：麵團球重量",
    "Pizza Today：麵團球該多重",
    "Pizza Making 論壇，討論串 39674",
    "Pizza Making 論壇，話題 16216",
    "Pizza Making 論壇，話題 23401",
  ],
};

export const TEXT = { en, "zh-cn": zhCn, "zh-tw": zhTw };

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function formatGrams(n) {
  return Math.round(n).toLocaleString("en-US");
}

export function formatStyleFactor(tf) {
  const four = tf.toFixed(4);
  return four.endsWith("0") ? tf.toFixed(3) : four;
}

export function formatFactorMetric(tf) {
  return ((tf * G_PER_OZ) / CM_PER_IN ** 2).toFixed(3);
}

export function formatQueryG(totalGrams, totalBalls) {
  const rounded = Math.round((totalGrams / totalBalls) * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(2);
}

export function ballFromArea(area, tf) {
  const exactOz = area * tf;
  return {
    exactOz,
    grams: Math.round(exactOz * G_PER_OZ),
    ounces: Math.round(exactOz * 10) / 10,
  };
}

export function ballFromRound(diameter, unit, tf) {
  const inches = unit === "cm" ? diameter / CM_PER_IN : diameter;
  return ballFromArea(Math.PI * (inches / 2) ** 2, tf);
}

export function areaOf(size) {
  const toIn = (value) => (size.unit === "cm" ? value / CM_PER_IN : value);
  if (size.shape === "rect") return toIn(size.a) * toIn(size.b);
  const diameter = toIn(size.a);
  return Math.PI * (diameter / 2) ** 2;
}

export function chartRows() {
  return CHART_INCHES.map((inches, index) => ({
    inches,
    cmAbout: CHART_CM_ABOUT[index],
    neo: ballFromRound(inches, "in", FACTORS["neo-hot"].standard),
    ny: ballFromRound(inches, "in", FACTORS["new-york"].standard),
    thin: ballFromRound(inches, "in", FACTORS.thin.standard),
  }));
}

export function twelveInch() {
  return {
    neo: ballFromRound(12, "in", FACTORS["neo-hot"].standard),
    ny: ballFromRound(12, "in", FACTORS["new-york"].standard),
    thin: ballFromRound(12, "in", FACTORS.thin.standard),
  };
}

function normalize(raw) {
  return toHalfWidth(String(raw ?? ""))
    .replaceAll("\uFF58", "x")
    .replaceAll("\uFF38", "x")
    .replace(/\s+/g, " ")
    .trim();
}

function stripThousands(text) {
  return text.replace(/(\d),(?=\d{3}(?:\D|$))/g, "$1");
}

function clean(raw) {
  return stripThousands(normalize(raw));
}

function decimalComma(text) {
  return /\d,\d/.test(text) && !/\d,\d{3}(?:\D|$)/.test(text);
}

function unitFamily(token) {
  if (!token) return null;
  if (!UNIT_RE.test(token)) return null;
  const lower = token.toLowerCase();
  if (lower === "cm" || lower.startsWith("centimeter") || token === "公分" || token === "厘米") return "cm";
  return "in";
}

function resolveUnit(tokens, unitToggle, bareRect) {
  const families = tokens.filter(Boolean).map(unitFamily);
  if (families.some((item) => !item)) return null;
  const unique = [...new Set(families)];
  if (unique.length > 1) return null;
  if (unique.length === 1) return { unit: unique[0], explicit: true };
  if (bareRect) return { unit: "in", explicit: false };
  return { unit: unitToggle === "cm" ? "cm" : "in", explicit: false };
}

function inRange(inches) {
  return inches >= 4 - 1e-9 && inches <= 36 + 1e-9;
}

function inchHint(size, unitToggle) {
  if (size.explicit || unitToggle === "cm" || size.unit !== "in") return false;
  const sides = size.shape === "rect" ? [size.a, size.b] : [size.a];
  return sides.some((side) => side >= 25 && side <= 36);
}

function finishSize(size, unitToggle) {
  if (
    size.shape === "round" &&
    !size.explicit &&
    unitToggle !== "cm" &&
    size.a >= 37 &&
    size.a <= 91
  ) {
    return { ok: false, error: "looks-cm" };
  }
  const sides = size.shape === "rect" ? [size.a, size.b] : [size.a];
  for (const side of sides) {
    const inches = size.unit === "cm" ? side / CM_PER_IN : side;
    if (!inRange(inches)) return { ok: false, error: "range" };
  }
  return { ok: true, ...size, hint: inchHint(size, unitToggle) };
}

export function parseSize(raw, unitToggle = "in") {
  const original = normalize(raw);
  if (!original) return { ok: false, error: "empty" };
  if (decimalComma(original)) return { ok: false, error: "decimal" };
  const text = stripThousands(original);
  const rect = text.match(RECT_RE);
  if (rect) {
    const unit = resolveUnit([rect[2], rect[4], rect[5]], unitToggle, true);
    if (!unit) return { ok: false, error: "parse" };
    return finishSize(
      { shape: "rect", a: Number(rect[1]), b: Number(rect[3]), unit: unit.unit, explicit: unit.explicit },
      unitToggle,
    );
  }
  const single = text.match(SINGLE_RE);
  if (!single) return { ok: false, error: "parse" };
  const unit = resolveUnit([single[2]], unitToggle, false);
  if (!unit) return { ok: false, error: "parse" };
  return finishSize(
    { shape: "round", a: Number(single[1]), b: null, unit: unit.unit, explicit: unit.explicit },
    unitToggle,
  );
}

export function parseCount(raw) {
  const text = clean(raw);
  if (!text) return { ok: false, error: "count" };
  const match = text.match(COUNT_RE);
  if (!match) return { ok: false, error: "count" };
  const count = Number(match[1]);
  if (!Number.isInteger(count) || count < 1) return { ok: false, error: "count" };
  if (count > 500) return { ok: false, error: "count-total" };
  return { ok: true, count };
}

export function parseWeight(raw, unitToggle = "g") {
  const text = clean(raw);
  if (!text) return { ok: false, error: "empty" };
  const match = text.match(WEIGHT_RE);
  if (!match) return { ok: false, error: "weight" };
  const value = Number(match[1]);
  if (!Number.isFinite(value)) return { ok: false, error: "weight" };
  let unit = unitToggle === "oz" ? "oz" : "g";
  if (match[2]) {
    const token = match[2].toLowerCase();
    unit = token === "g" || token === "gram" || token === "grams" || match[2] === "克" ? "g" : "oz";
  }
  if (unit === "g") {
    if (value < 10 - 1e-9 || value > 6000 + 1e-9) return { ok: false, error: "weight" };
    return { ok: true, grams: value, ounces: value / G_PER_OZ, unit: "g" };
  }
  if (value < 0.35 - 1e-9 || value > 211 + 1e-9) return { ok: false, error: "weight" };
  return { ok: true, grams: value * G_PER_OZ, ounces: value, unit: "oz" };
}

export function parseTf(raw) {
  const text = clean(raw);
  if (!text) return { ok: true, empty: true };
  if (!/^\d+(?:\.\d+)?$/.test(text)) return { ok: false, error: "tf" };
  const value = Number(text);
  if (!(value + 1e-12 >= 0.03 && value - 1e-12 <= 0.3)) return { ok: false, error: "tf" };
  return { ok: true, empty: false, value };
}

function isRectText(text) {
  return /(?:x|×|\*|by)/i.test(text);
}

function panIfNeeded(result, style) {
  if (style === "sicilian" && result && !result.ok && (result.error === "parse" || result.error === "empty")) {
    return { ok: false, error: "need-rect" };
  }
  return result;
}

function sizeOfRow(row, style, unitToggle) {
  const sizeText = clean(row.size);
  const widthText = clean(row.width);
  if (style === "sicilian" && widthText && sizeText && !isRectText(sizeText)) {
    const length = parseSize(sizeText, unitToggle);
    const width = parseSize(widthText, unitToggle);
    if (!length.ok) return panIfNeeded(length, style);
    if (!width.ok) return panIfNeeded(width, style);
    if (length.shape !== "round" || width.shape !== "round" || length.unit !== width.unit) {
      return { ok: false, error: "parse" };
    }
    return finishSize(
      {
        shape: "rect",
        a: length.a,
        b: width.a,
        unit: length.unit,
        explicit: length.explicit || width.explicit,
      },
      unitToggle,
    );
  }
  if (!sizeText) return panIfNeeded({ ok: false, error: "empty" }, style);
  const size = parseSize(sizeText, unitToggle);
  if (!size.ok) return panIfNeeded(size, style);
  if (style === "sicilian" && size.shape === "round") return { ok: false, error: "need-rect" };
  if (size.shape === "rect" && style !== "sicilian") return { ok: false, error: "rect" };
  return size;
}

function interpretRow(row, style, unitToggle) {
  const sizeText = clean(row?.size);
  const widthText = clean(row?.width);
  const countText = clean(row?.count);
  if (!sizeText && !widthText && !countText) return { skip: true };
  const size = sizeOfRow(row, style, unitToggle);
  if (!size.ok) return { error: size.error };
  const count = parseCount(countText);
  if (!count.ok) return { error: count.error };
  return { size, count: count.count };
}

function formatMeasure(n) {
  if (Number.isInteger(n)) return String(n);
  const text = String(n);
  if (/e/i.test(text)) return String(Math.round(n * 1000) / 1000);
  return text;
}

function formatSize(size, lang) {
  const label = TEXT[lang].unitName[size.unit];
  if (size.shape === "rect") return `${formatMeasure(size.a)} × ${formatMeasure(size.b)} ${label}`;
  return `${formatMeasure(size.a)} ${label}`;
}

function rowLine(lang, styleName, sizeLabel, thickName, row, lead = "g") {
  const grams = formatGrams(row.grams);
  const ounces = row.ounces.toFixed(1);
  const sub = formatGrams(row.subtotalGrams);
  const subOz = row.subtotalOz.toFixed(1);
  if (lang === "zh-cn") {
    return `${styleName} · ${sizeLabel} · ${thickName}：每个 ${grams} 克（${ounces} 盎司）× ${row.count} = ${sub} 克（${subOz} 盎司）`;
  }
  if (lang === "zh-tw") {
    return `${styleName} · ${sizeLabel} · ${thickName}：每顆 ${grams} 克（${ounces} 盎司）× ${row.count} = ${sub} 克（${subOz} 盎司）`;
  }
  if (lead === "oz") {
    return `${styleName} · ${sizeLabel} · ${thickName}: ${ounces} oz (${grams} g) per ball × ${row.count} = ${subOz} oz (${sub} g)`;
  }
  return `${styleName} · ${sizeLabel} · ${thickName}: ${grams} g (${ounces} oz) per ball × ${row.count} = ${sub} g (${subOz} oz)`;
}

function factorRange(style) {
  const factor = FACTORS[style];
  return `${formatStyleFactor(factor.thinner)}–${formatStyleFactor(factor.thicker)}`;
}

function standardPlace(style) {
  const factor = FACTORS[style];
  const mid = (factor.thinner + factor.thicker) / 2;
  if (Math.abs(factor.standard - mid) < 1e-9) return "middle";
  return factor.standard > mid ? "towardHigh" : "towardLow";
}

function sentenceFor(lang, style, kind, tf) {
  const copy = TEXT[lang];
  if (kind === "custom") return copy.customSentence;
  if (kind === "own") return `${copy.yourFactor}${copy.colon}${tf.toFixed(4)} oz/in². ${copy.ownExplain}`;
  const placeKey = kind === "thinner" ? "lowEnd" : kind === "thicker" ? "highEnd" : standardPlace(style);
  return copy.rangeSentence.replace("{place}", copy[placeKey]).replace("{range}", factorRange(style));
}

export function convertLengthText(text, fromUnit, toUnit) {
  const raw = String(text ?? "").trim();
  if (!raw || fromUnit === toUnit) return String(text ?? "");
  const n = Number(raw);
  if (!Number.isFinite(n)) return String(text ?? "");
  const converted = toUnit === "cm" ? n * CM_PER_IN : n / CM_PER_IN;
  const rounded = Math.round((converted + Math.sign(converted || 1) * 1e-10) * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

export function fieldLabel(lang, kind, unit) {
  const copy = TEXT[lang] || TEXT.en;
  const name = unit === "cm" ? copy.unitName.cm : copy.unitName.in;
  if ((lang || "en") === "en") return `${copy[kind]} (${name})`;
  return `${copy[kind]}（${name}）`;
}

function weightPair(lang, grams, ounces, lead = "g") {
  const shownGrams = formatGrams(grams);
  const shownOz = Number(ounces).toFixed(1);
  if (lang === "en" && lead === "oz") return `${shownOz} oz (${shownGrams} g)`;
  if (lang === "en") return `${shownGrams} g (${shownOz} oz)`;
  return `${shownGrams} 克（${shownOz} 盎司）`;
}

function message(lang, error) {
  return TEXT[lang].errors[error] || TEXT[lang].errors.parse;
}

function previewFor(style, row, unit) {
  if (!FACTORS[style] || !row) return null;
  const sizeText = clean(row.size);
  const widthText = clean(row.width);
  if (!sizeText && !widthText) return null;
  const size = sizeOfRow(row, style, unit);
  if (!size.ok) return null;
  const area = areaOf(size);
  return {
    thinner: ballFromArea(area, FACTORS[style].thinner).grams,
    standard: ballFromArea(area, FACTORS[style].standard).grams,
    thicker: ballFromArea(area, FACTORS[style].thicker).grams,
  };
}

function failed(lang, error, previews) {
  return {
    ok: false,
    error,
    errorText: error === "own-empty" ? "" : message(lang, error),
    previews,
    lang,
    rows: [],
  };
}

function finishPlan(lang, style, kind, tf, rowsIn, unit, previews, lead = "g") {
  const copy = TEXT[lang];
  const parsed = [];
  for (const row of rowsIn || []) {
    const one = interpretRow(row, style, unit);
    if (one.skip) continue;
    if (one.error) return failed(lang, one.error, previews);
    const exactOz = areaOf(one.size) * tf;
    const grams = Math.round(exactOz * G_PER_OZ);
    if (!Number.isFinite(grams) || grams <= 0) return failed(lang, "parse", previews);
    if (grams > 6000) return failed(lang, "cap", previews);
    const ounces = Math.round(exactOz * 10) / 10;
    const subtotalOz = Math.round(exactOz * one.count * 10) / 10;
    parsed.push({
      ...one,
      exactOz,
      grams,
      ounces,
      subtotalGrams: grams * one.count,
      subtotalOz,
    });
  }
  if (!parsed.length) return failed(lang, style === "sicilian" ? "need-rect" : "empty", previews);
  const totalBalls = parsed.reduce((sum, row) => sum + row.count, 0);
  if (totalBalls > 500) return failed(lang, "count-total", previews);
  const totalGrams = parsed.reduce((sum, row) => sum + row.subtotalGrams, 0);
  const totalExact = parsed.reduce((sum, row) => sum + row.exactOz * row.count, 0);
  const totalOz = Math.round(totalExact * 10) / 10;
  const thickName =
    kind === "custom" ? copy.custom : kind === "own" ? `${tf.toFixed(4)} oz/in²` : copy.thicknessName[kind];
  const styleName = copy.styleName[style];
  const rows = parsed.map((row) => {
    const sizeLabel = formatSize(row.size, lang);
    return { ...row, sizeLabel, line: rowLine(lang, styleName, sizeLabel, thickName, row, lead) };
  });
  const mixed = new Set(rows.map((row) => `${row.grams}|${row.ounces.toFixed(1)}`)).size > 1;
  const queryG = formatQueryG(totalGrams, totalBalls);
  const handoff = HANDOFF[style];
  const href = `/${lang}/${SLUGS[handoff][lang]}/?balls=${totalBalls}&g=${queryG}`;
  const tfText = kind === "custom" || kind === "own" ? tf.toFixed(4) : formatStyleFactor(tf);
  const perBallText = mixed ? copy.seeRows : weightPair(lang, rows[0].grams, rows[0].ounces, lead);
  const hint = parsed.some((row) => row.size.hint) ? copy.errors["looks-cm"] : "";
  const copyText = [...rows.map((row) => row.line), `Total: ${totalOz.toFixed(1)} oz`].join("\n");
  return {
    ok: true,
    error: null,
    errorText: "",
    previews,
    lang,
    rows,
    totalBalls,
    totalGrams,
    totalOz,
    mixed,
    perBallText,
    lead,
    tf,
    tfText,
    metricText: formatFactorMetric(tf),
    tfKind: kind,
    sentence: sentenceFor(lang, style, kind, tf),
    href,
    button: copy.buttons[handoff],
    copy: copyText,
    queryG,
    style,
    hint,
  };
}

export function ownFactor(weightText, weightUnit, referenceText, unitToggle = "in") {
  if (!clean(weightText)) return { ok: false, error: "own-empty" };
  const weight = parseWeight(weightText, weightUnit);
  if (!weight.ok) return weight;
  const size = parseSize(referenceText, unitToggle);
  if (!size.ok) return size;
  if (size.shape !== "round") return { ok: false, error: "rect" };
  const tf = weight.ounces / areaOf(size);
  if (!Number.isFinite(tf) || tf <= 0) return { ok: false, error: "parse" };
  return { ok: true, tf };
}

export function computePlan(input) {
  const lang = TEXT[input.lang] ? input.lang : "en";
  const lead = input.lead === "g" || input.lead === "oz" ? input.lead : lang === "en" ? "oz" : "g";
  const style = input.style || "new-york";
  const thickness = input.thickness || "standard";
  const unit = input.unit === "cm" ? "cm" : "in";
  const rows = input.rows || [];
  const previews = style === "own" ? null : previewFor(style, rows[0], unit);
  if (style === "own") {
    const factor = ownFactor(input.knownWeight, input.knownUnit || "g", input.referenceSize, unit);
    if (!factor.ok) return failed(lang, factor.error, null);
    return finishPlan(lang, style, "own", factor.tf, rows, unit, null, lead);
  }
  const custom = parseTf(input.customTf);
  if (!custom.ok) return failed(lang, "tf", previews);
  const kind = custom.empty ? thickness : "custom";
  const tf = custom.empty ? FACTORS[style][thickness] : custom.value;
  return finishPlan(lang, style, kind, tf, rows, unit, previews, lead);
}

function factorPair(lang, tfText, metricText) {
  if (lang === "en") return `${tfText} oz/in² (${metricText} g/cm²)`;
  return `${tfText} 盎司/in²（${metricText} 克/cm²）`;
}

export function resultInner(plan) {
  const copy = TEXT[plan.lang] || TEXT.en;
  if (!plan.ok) {
    if (!plan.errorText) return "";
    return `<p class="error" role="alert">${escapeHtml(plan.errorText)}</p>`;
  }
  const rows = plan.rows.map((row) => `<p class="row-line">${escapeHtml(row.line)}</p>`).join("");
  const mixed = plan.mixed ? `<p>${escapeHtml(copy.mixedNote)}</p>` : "";
  const factorLabel = plan.tfKind === "custom" ? copy.custom : copy.factorUsed;
  const total = weightPair(plan.lang, plan.totalGrams, plan.totalOz, plan.lead);
  const hint = plan.hint ? `<p class="hint">${escapeHtml(plan.hint)}</p>` : "";
  return `${hint}${rows}
<dl>
<div><dt>${escapeHtml(copy.doughBall)}</dt><dd>${escapeHtml(plan.perBallText)}</dd></div>
<div><dt>${escapeHtml(copy.ballCount)}</dt><dd>${plan.totalBalls}</dd></div>
<div><dt>${escapeHtml(copy.totalDough)}</dt><dd>${escapeHtml(total)}</dd></div>
<div><dt>${escapeHtml(factorLabel)}</dt><dd>${escapeHtml(factorPair(plan.lang, plan.tfText, plan.metricText))}</dd></div>
</dl>
<p>${escapeHtml(plan.sentence)}</p>
${mixed}`;
}

export function readBallQuery(search) {
  const text = String(search ?? "");
  const params = new URLSearchParams(text.startsWith("?") ? text.slice(1) : text);
  if (!params.has("balls") || !params.has("g")) return null;
  const ballsText = params.get("balls").trim();
  const gramsText = params.get("g").trim();
  const balls = Number(ballsText);
  const grams = Number(gramsText);
  if (!Number.isFinite(balls) || !Number.isFinite(grams)) return null;
  if (!(balls > 0) || !(grams > 0)) return null;
  if (balls > 1000 || grams > 6000) return null;
  return { balls, grams, ballsText, gramsText };
}

export function compactStyle(styleId, oven) {
  if (styleId === "neapolitan") return oven === "home" ? "neo-home" : "neo-hot";
  if (styleId === "thin-crust") return "thin";
  if (styleId === "sicilian") return "sicilian";
  if (styleId === "new-york") return "new-york";
  return null;
}

export function compactPlan({ styleId, oven, sizeText, unit = "in", lang = "en" }) {
  const style = compactStyle(styleId, oven);
  if (!style) return { ok: false, error: "style" };
  if (!clean(sizeText)) return { ok: false, error: "empty", errorText: "" };
  const plan = computePlan({
    lang,
    style,
    thickness: "standard",
    unit,
    rows: [{ size: sizeText, width: "", count: "1" }],
  });
  if (!plan.ok) return plan;
  return { ok: true, grams: plan.rows[0].grams, ounces: plan.rows[0].ounces, hint: plan.hint || "" };
}

export function compactApply(state, sizeText) {
  const plan = compactPlan({
    styleId: state.styleId,
    oven: state.oven || "hot",
    sizeText,
    unit: state.unit || "in",
    lang: state.lang || "en",
  });
  if (!plan.ok) {
    return {
      mode: state.mode,
      balls: state.balls,
      gramsPerBall: state.gramsPerBall,
      wrote: false,
      error: plan.error === "empty" ? null : plan.error,
      errorText: plan.error === "empty" ? "" : plan.errorText || "",
    };
  }
  return {
    mode: "balls",
    balls: state.balls,
    gramsPerBall: plan.grams,
    wrote: true,
    error: null,
    errorText: "",
    hint: plan.hint || "",
  };
}

function summaryWeight(lang, grams, ounces, lead) {
  const shownGrams = formatGrams(grams);
  const shownOz = Number(ounces).toFixed(1);
  if (lang === "en" && lead === "oz") return `${shownOz} oz (${shownGrams} g)`;
  if (lang === "en") return `${shownGrams} g (${shownOz} oz)`;
  return `${shownGrams} 克（${shownOz} 盎司）`;
}

export function ballQuery(input, globalUnit = "us") {
  const params = new URLSearchParams();
  params.set("bw", "1");
  params.set("unit", globalUnit === "metric" ? "metric" : "us");
  params.set("len", input.unit === "cm" ? "cm" : "in");
  params.set("style", input.style || "new-york");
  params.set("thick", input.thickness || "standard");
  params.set("tf", input.customTf || "");
  params.set("known", input.knownWeight || "");
  params.set("wunit", input.knownUnit === "oz" ? "oz" : "g");
  params.set("ref", input.referenceSize || "");
  const rows = input.rows?.length ? input.rows : [{ size: "", width: "", count: "" }];
  const kept = rows.slice(0, MAX_ROWS);
  params.set("rows", String(kept.length));
  kept.forEach((row, index) => {
    params.set(`s${index}`, row.size || "");
    params.set(`w${index}`, row.width || "");
    params.set(`c${index}`, row.count || "");
  });
  return params;
}

export function ballStateFromQuery(search) {
  const text = String(search ?? "");
  const params = new URLSearchParams(text.startsWith("?") ? text.slice(1) : text);
  if (params.get("bw") !== "1") return null;
  const count = Math.min(MAX_ROWS, Math.max(1, Number(params.get("rows")) || 1));
  const rows = [];
  for (let index = 0; index < count; index += 1) {
    rows.push({
      size: params.get(`s${index}`) ?? "",
      width: params.get(`w${index}`) ?? "",
      count: params.get(`c${index}`) ?? "",
    });
  }
  const style = STYLE_IDS.includes(params.get("style")) ? params.get("style") : "new-york";
  const thick = params.get("thick");
  const thickness = thick === "thinner" || thick === "standard" || thick === "thicker" ? thick : "standard";
  return {
    unit: params.get("unit") === "metric" ? "metric" : "us",
    len: params.get("len") === "cm" ? "cm" : "in",
    style,
    thickness,
    customTf: params.get("tf") ?? "",
    knownWeight: params.get("known") ?? "",
    knownUnit: params.get("wunit") === "oz" ? "oz" : "g",
    referenceSize: params.get("ref") ?? "",
    rows,
  };
}

export function ballSummary(input) {
  const lang = TEXT[input.lang] ? input.lang : "en";
  const copy = TEXT[lang];
  const unitName = input.unit === "cm" ? copy.cm : copy.in;
  const plan = computePlan({ ...input, lang });
  const lines = [`${copy.style}${copy.colon}${copy.styleName[input.style] || input.style}`];
  if (input.style === "own") {
    lines.push(`${copy.known}${copy.colon}${input.knownWeight || ""} ${input.knownUnit || "g"}`.trim());
    lines.push(`${copy.knownSize}${copy.colon}${input.referenceSize || ""} ${unitName}`.trim());
  } else if (String(input.customTf || "").trim()) {
    lines.push(`${copy.custom}${copy.colon}${String(input.customTf).trim()}`);
  } else {
    lines.push(`${copy.thickness}${copy.colon}${copy.thicknessName[input.thickness] || input.thickness}`);
  }
  for (const row of input.rows || []) {
    const width = String(row.width || "").trim();
    const size = `${row.size || ""}${width ? ` × ${width}` : ""} ${unitName}`.trim();
    lines.push(`${copy.diameter}${copy.colon}${size}`);
    lines.push(`${copy.count}${copy.colon}${row.count || ""}`);
  }
  if (!plan.ok) return lines.join("\n");
  plan.rows.forEach((row) => {
    lines.push(`${copy.doughBall}${copy.colon}${summaryWeight(lang, row.grams, row.ounces, plan.lead)}`);
  });
  lines.push(`${copy.ballCount}${copy.colon}${plan.totalBalls}`);
  lines.push(`${copy.totalDough}${copy.colon}${summaryWeight(lang, plan.totalGrams, plan.totalOz, plan.lead)}`);
  return lines.join("\n");
}

export const WIDGET_STYLES = new Set(["neapolitan", "new-york", "thin-crust", "sicilian"]);
export const LINK_STYLES = new Set(["roman-pan", "sourdough", "same-day", "cold-ferment"]);
