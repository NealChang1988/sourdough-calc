import { KING_ARTHUR_URL, cupsCopy, fdcUrl } from "./cups-copy.mjs";
import { ingredientById } from "./cups.mjs";
import {
  KA_GRAMS,
  SUGARS,
  compareSugars,
  cupAnswer,
  fractionTable,
  gramTable,
  heroGrams,
  kaCups,
  spreadFactor,
  sugarCompute,
  tidyCount,
  usCupGrams,
} from "./sugar.mjs";

export { KING_ARTHUR_URL, fdcUrl };

export function sugarName(id, lang) {
  return sugarCopy[lang].types.find((item) => item[0] === id)[1];
}

function cupWord(result, lang, singular) {
  return lang === "en" && result.cupsExact > 1.005 ? "cups" : singular;
}

export function presentSugar(result, lang) {
  const copy = sugarCopy[lang];
  const cups = cupsCopy[lang];
  const grams = heroGrams(result);
  const gramsBit = lang === "en" ? `${grams} g` : `${grams} ${copy.g}`;
  const cupsBit = `${cupAnswer(result)} ${cupWord(result, lang, copy.cup)}`;
  const forward = result.hero === "grams" || (result.hero !== "cups" && result.direction !== "grams");
  const unit = lang === "en" ? "g" : copy.g;
  const compared = compareSugars(result)
    .map((row) => {
      const name = sugarName(row.ingredient, lang);
      const value = forward ? `${heroGrams(row)} ${unit}` : `${cupAnswer(row)} ${cupWord(row, lang, copy.cup)}`;
      return { id: row.ingredient, name, value, ka: KA_GRAMS[row.ingredient] };
    });
  return {
    hero: forward ? gramsBit : cupsBit,
    cups: cupsBit,
    tbsp: `${tidyCount(result.tbspText)} ${copy.tbsp}`,
    tsp: `${tidyCount(result.tspText)} ${copy.tsp}`,
    ml: `${result.mlText} ${copy.ml}`,
    oz: `${result.ozText} ${copy.oz}`,
    grams: gramsBit,
    fixed: result.gramsFixed,
    compared,
    copyText: `${gramsBit} = ${cupsBit} · ${tidyCount(result.tbspText)} ${copy.tbsp} · ${result.mlText} ${copy.ml} · ${result.ozText} ${copy.oz}`,
    ingredient: result.ingredient,
    name: cups.names[result.ingredient],
  };
}

export function quickLines(lang) {
  const copy = sugarCopy[lang];
  const row = (id) => {
    const grams = usCupGrams(id);
    const ka = KA_GRAMS[id];
    if (lang === "en") {
      const label = id === "sugar" ? "Granulated" : id === "brown" ? "Packed brown" : "Unsifted powdered";
      return id === "sugar"
        ? `${label}: ${grams} g per US cup (King Arthur ${ka} g)`
        : `${label}: ${grams} g (King Arthur ${ka} g)`;
    }
    const label = sugarName(id, lang);
    const prefix = id === "sugar" ? `${label}：每美制杯 ` : `${label}：`;
    return `${prefix}${grams} 克（King Arthur ${ka} 克）`;
  };
  return [copy.quickLead, row("sugar"), row("brown"), row("powdered")];
}

export function exampleRows(lang) {
  const show = (raw, ingredient, system = "us") => {
    const out = sugarCompute(raw, { ingredient, system, direction: "cups" });
    return presentSugar(out.result, lang).hero;
  };
  if (lang === "zh-cn") {
    return [
      ["1 杯细砂糖", show("1 cup", "sugar")],
      ["200 克细砂糖", presentSugar(sugarCompute("200 g", { ingredient: "sugar", direction: "grams" }).result, lang).hero],
      ["1 杯红糖（压实）", show("1 cup", "brown")],
      ["1 杯糖粉（未过筛）", show("1 cup", "powdered")],
      ["1 杯细砂糖，公制杯", show("1 cup", "sugar", "metric")],
    ];
  }
  if (lang === "zh-tw") {
    return [
      ["1 杯細砂糖", show("1 cup", "sugar")],
      ["200 克細砂糖", presentSugar(sugarCompute("200 g", { ingredient: "sugar", direction: "grams" }).result, lang).hero],
      ["1 杯紅糖（壓實）", show("1 cup", "brown")],
      ["1 杯糖粉（未過篩）", show("1 cup", "powdered")],
      ["1 杯細砂糖，公制杯", show("1 cup", "sugar", "metric")],
    ];
  }
  return [
    ["1 cup granulated", show("1 cup", "sugar")],
    ["200 g granulated", presentSugar(sugarCompute("200 g", { ingredient: "sugar", direction: "grams" }).result, lang).hero],
    ["1 cup packed brown", show("1 cup", "brown")],
    ["1 cup unsifted powdered", show("1 cup", "powdered")],
    ["1 cup granulated, metric", show("1 cup", "sugar", "metric")],
  ];
}

export function faqEntries(lang) {
  const white = usCupGrams("sugar");
  const brown = usCupGrams("brown");
  const powdered = usCupGrams("powdered");
  const metric = sugarCompute("1 cup", { ingredient: "sugar", system: "metric", direction: "cups" });
  const tbsp = sugarCompute("1 tbsp", { ingredient: "sugar", direction: "cups" });
  const metricGrams = presentSugar(metric.result, "en").grams.replace(" g", "");
  const tbspGrams = presentSugar(tbsp.result, "en").grams.replace(" g", "");
  if (lang === "zh-cn") {
    return [
      ["1 杯糖是多少克？", `本页 1 美制杯细砂糖是 ${white} 克。King Arthur 的表是 ${KA_GRAMS.sugar} 克。`],
      ["红糖要压实吗？", `要。本页压实红糖是 ${brown} 克一杯。King Arthur 是 ${KA_GRAMS.brown} 克。`],
      ["糖粉过筛了吗？", `本页用未过筛的糖粉，${powdered} 克一杯。King Arthur 是 ${KA_GRAMS.powdered} 克。`],
      ["为什么公制杯是 211 克多？", `公制杯是 250 毫升，细砂糖是 ${metricGrams} 克。`],
      ["可以用汤匙吗？", `可以。1 美制汤匙细砂糖是 ${tbspGrams} 克。`],
    ];
  }
  if (lang === "zh-tw") {
    return [
      ["1 杯糖是多少克？", `本頁 1 美制杯細砂糖是 ${white} 克。King Arthur 的表是 ${KA_GRAMS.sugar} 克。`],
      ["紅糖要壓實嗎？", `要。本頁壓實紅糖是 ${brown} 克一杯。King Arthur 是 ${KA_GRAMS.brown} 克。`],
      ["糖粉過篩了嗎？", `本頁用未過篩的糖粉，${powdered} 克一杯。King Arthur 是 ${KA_GRAMS.powdered} 克。`],
      ["為什麼公制杯是 211 克多？", `公制杯是 250 毫升，細砂糖是 ${metricGrams} 克。`],
      ["可以用湯匙嗎？", `可以。1 美制湯匙細砂糖是 ${tbspGrams} 克。`],
    ];
  }
  return [
    ["How many grams in 1 cup of sugar?", `1 US cup of granulated sugar is ${white} g on this page. King Arthur lists ${KA_GRAMS.sugar} g.`],
    ["Is brown sugar packed?", `Yes. Packed brown sugar is ${brown} g per US cup here. King Arthur lists ${KA_GRAMS.brown} g.`],
    ["Is powdered sugar sifted?", `This page uses unsifted powdered sugar, ${powdered} g per US cup. King Arthur lists ${KA_GRAMS.powdered} g.`],
    ["Why do I get 211 g in a metric cup?", `A 250 mL cup holds ${metricGrams} g of granulated sugar.`],
    ["Can I use tablespoons?", `Yes. 1 US tablespoon of granulated sugar is ${tbspGrams} g.`],
  ];
}

export function sourceParagraphs(lang) {
  const ids = { sugar: "169655", brown: "168833", powdered: "169656" };
  if (lang === "zh-cn") {
    return [
      `杯重来自这个网站已有的换算。细砂糖 1 美制杯 ${usCupGrams("sugar")} 克（USDA FDC ${ids.sugar}），压实红糖 ${usCupGrams("brown")} 克（FDC ${ids.brown}，条目写的是压实一杯），未过筛糖粉 ${usCupGrams("powdered")} 克（FDC ${ids.powdered}，条目写的是未过筛一杯）。`,
      `King Arthur 食材重量表写成 ${KA_GRAMS.sugar}、${KA_GRAMS.brown} 和 ${KA_GRAMS.powdered} 克。本页仍用 ${usCupGrams("sugar")}、${usCupGrams("brown")} 和 ${usCupGrams("powdered")}。`,
      "公制杯和英制杯按 250 毫升和 284.13 毫升，从美制杯的克数换算过来。",
    ];
  }
  if (lang === "zh-tw") {
    return [
      `杯重來自這個網站已有的換算。細砂糖 1 美制杯 ${usCupGrams("sugar")} 克（USDA FDC ${ids.sugar}），壓實紅糖 ${usCupGrams("brown")} 克（FDC ${ids.brown}，條目寫的是壓實一杯），未過篩糖粉 ${usCupGrams("powdered")} 克（FDC ${ids.powdered}，條目寫的是未過篩一杯）。`,
      `King Arthur 食材重量表寫成 ${KA_GRAMS.sugar}、${KA_GRAMS.brown} 和 ${KA_GRAMS.powdered} 克。本頁仍用 ${usCupGrams("sugar")}、${usCupGrams("brown")} 和 ${usCupGrams("powdered")}。`,
      "公制杯和英制杯按 250 毫升和 284.13 毫升，從美制杯的克數換算過來。",
    ];
  }
  return [
    `Cup weights come from this site's converter. Granulated sugar is ${usCupGrams("sugar")} g per US cup (USDA FDC ${ids.sugar}). Packed brown sugar is ${usCupGrams("brown")} g (FDC ${ids.brown}, the portion named cup packed). Unsifted powdered sugar is ${usCupGrams("powdered")} g (FDC ${ids.powdered}, the portion named cup unsifted).`,
    `The King Arthur ingredient weight chart lists ${KA_GRAMS.sugar} g, ${KA_GRAMS.brown} g and ${KA_GRAMS.powdered} g. This page keeps ${usCupGrams("sugar")}, ${usCupGrams("brown")} and ${usCupGrams("powdered")}.`,
    "Metric and UK cups are the US-cup gram weight scaled by 250 mL and 284.13 mL.",
  ];
}

export function gapParagraphs(lang) {
  if (lang === "zh-cn") {
    return [
      "这里不算细砂糖以外的糖，例如冰糖、黑糖块。输入这些词时不会当成细砂糖。",
      "红糖只用“压实一杯”的重量，不再猜你压得松还是紧。面粉另有页面，这里不算营养。",
    ];
  }
  if (lang === "zh-tw") {
    return [
      "這裡不算細砂糖以外的糖，例如冰糖、黑糖塊。輸入這些詞時不會當成細砂糖。",
      "紅糖只用「壓實一杯」的重量，不再猜你壓得鬆還是緊。麵粉另有頁面，這裡不算營養。",
    ];
  }
  return [
    "This page does not cover other sugars such as caster, superfine or turbinado. It will not guess them as granulated sugar.",
    "Brown sugar uses the packed cup weight and does not measure how tightly you packed it. Flour is a later page. Nutrition and calories are not covered.",
  ];
}

export const sugarCopy = {
  en: {
    privacy: "What you type stays in this browser and is never sent.",
    limits: "Grams greater than 0 up to 100,000. Cups greater than 0 up to 1,000.",
    quickLead: "1 US cup of granulated sugar is 200 g on this page.",
    amount: "Amount",
    opening: "1 cup",
    types: [
      ["sugar", "Granulated"],
      ["brown", "Packed brown"],
      ["powdered", "Unsifted powdered"],
    ],
    directions: [
      ["cups", "Cups to grams"],
      ["grams", "Grams to cups"],
    ],
    systems: [
      ["us", "US cup"],
      ["metric", "Metric cup"],
      ["uk", "UK cup"],
    ],
    g: "g",
    cup: "cup",
    tbsp: "tbsp",
    tsp: "tsp",
    ml: "ml",
    oz: "oz",
    result: "Result",
    rows: { cups: "Cups", tbsp: "Tablespoons", tsp: "Teaspoons", ml: "Milliliters", oz: "Ounces" },
    copy: "Copy result",
    copied: "Copied",
    copyFail: "Select the result text and copy it",
    print: "Print",
    compareTitle: "Same amount, three sugars",
    spread: `Same cup, up to ${spreadFactor()}× the weight.`,
    differTitle: "Sources differ",
    differ: `This page uses ${usCupGrams("sugar")} / ${usCupGrams("brown")} / ${usCupGrams("powdered")}. The King Arthur ingredient weight chart lists ${KA_GRAMS.sugar} / ${KA_GRAMS.brown} / ${KA_GRAMS.powdered}.`,
    kaNote: `500 g of granulated sugar is ${gramTable().find((row) => row.grams === 500).cells[0]} cups here. At King Arthur's ${KA_GRAMS.sugar} g per cup it would be ${kaCups(500, "sugar")} cups.`,
    fractionTitle: "Cups to grams",
    fractionHead: ["Cups", "Granulated", "Packed brown", "Unsifted powdered"],
    gramTitle: "Grams to cups",
    gramHead: ["Grams", "Granulated", "Packed brown", "Unsifted powdered"],
    packedNote: "USDA's portions are named cup packed and cup unsifted. King Arthur's brown-sugar line is packed. A sifted powdered figure is not used here.",
    guess: "This page does not guess “{text}”. Pick Granulated, Packed brown, or Unsifted powdered.",
    howtoTitle: "How to use",
    steps: [
      "Pick Granulated, Packed brown or Unsifted powdered. This page starts at 1 cup of granulated sugar.",
      "Enter an Amount in cups, grams, tablespoons or teaspoons, and choose Cups to grams or Grams to cups. Switch US cup, Metric cup or UK cup if you need to.",
      "Read the Result, then Copy result or Print.",
    ],
    exampleTitle: "Example",
    before: "Before",
    after: "After",
    faqTitle: "Questions",
    sourcesTitle: "Where the numbers come from",
    gapTitle: "What this does not cover",
    chartLink: "King Arthur ingredient weight chart",
  },
  "zh-cn": {
    privacy: "你输入的内容只留在这个浏览器里，不会发送出去。",
    limits: "克数大于 0、最多 100,000。杯数大于 0、最多 1,000。",
    quickLead: "本页 1 美制杯细砂糖是 200 克。",
    amount: "数量",
    opening: "1 杯",
    types: [
      ["sugar", "细砂糖"],
      ["brown", "红糖（压实）"],
      ["powdered", "糖粉（未过筛）"],
    ],
    directions: [
      ["cups", "杯转克"],
      ["grams", "克转杯"],
    ],
    systems: [
      ["us", "美制杯"],
      ["metric", "公制杯"],
      ["uk", "英制杯"],
    ],
    g: "克",
    cup: "杯",
    tbsp: "汤匙",
    tsp: "茶匙",
    ml: "毫升",
    oz: "盎司",
    result: "结果",
    rows: { cups: "杯", tbsp: "汤匙", tsp: "茶匙", ml: "毫升", oz: "盎司" },
    copy: "复制结果",
    copied: "已复制",
    copyFail: "请选中结果文字再复制",
    print: "打印",
    compareTitle: "同样的量，三种糖",
    spread: `同一杯，最多相差 ${spreadFactor()} 倍。`,
    differTitle: "来源不一样",
    differ: `本页用 ${usCupGrams("sugar")} / ${usCupGrams("brown")} / ${usCupGrams("powdered")}。King Arthur 食材重量表写成 ${KA_GRAMS.sugar} / ${KA_GRAMS.brown} / ${KA_GRAMS.powdered}。`,
    kaNote: `500 克细砂糖在本页是 ${gramTable().find((row) => row.grams === 500).cells[0]} 杯。若按 King Arthur 的每杯 ${KA_GRAMS.sugar} 克，则是 ${kaCups(500, "sugar")} 杯。`,
    fractionTitle: "杯转克",
    fractionHead: ["杯", "细砂糖", "红糖（压实）", "糖粉（未过筛）"],
    gramTitle: "克转杯",
    gramHead: ["克", "细砂糖", "红糖（压实）", "糖粉（未过筛）"],
    packedNote: "美国农业部的份量名称是“压实一杯”和“未过筛一杯”。King Arthur 的红糖也标成压实。这里不用过筛后的糖粉数字。",
    guess: "这里不猜「{text}」。请选细砂糖、红糖（压实）或糖粉（未过筛）。",
    howtoTitle: "怎么用",
    steps: [
      "先选细砂糖、红糖（压实）或糖粉（未过筛）。本页一开始是 1 杯细砂糖。",
      "输入数量，单位可以是杯、克、汤匙或茶匙，并选杯转克或克转杯。需要时再选美制杯、公制杯或英制杯。",
      "看结果，然后复制结果或打印。",
    ],
    exampleTitle: "例子",
    before: "换算前",
    after: "换算后",
    faqTitle: "常见问题",
    sourcesTitle: "这些数字从哪来",
    gapTitle: "这里不算哪些",
    chartLink: "King Arthur 食材重量表",
  },
  "zh-tw": {
    privacy: "你輸入的內容只留在這個瀏覽器，不會送出去。",
    limits: "克數大於 0、最多 100,000。杯數大於 0、最多 1,000。",
    quickLead: "本頁 1 美制杯細砂糖是 200 克。",
    amount: "數量",
    opening: "1 杯",
    types: [
      ["sugar", "細砂糖"],
      ["brown", "紅糖（壓實）"],
      ["powdered", "糖粉（未過篩）"],
    ],
    directions: [
      ["cups", "杯轉克"],
      ["grams", "克轉杯"],
    ],
    systems: [
      ["us", "美制杯"],
      ["metric", "公制杯"],
      ["uk", "英制杯"],
    ],
    g: "克",
    cup: "杯",
    tbsp: "湯匙",
    tsp: "茶匙",
    ml: "毫升",
    oz: "盎司",
    result: "結果",
    rows: { cups: "杯", tbsp: "湯匙", tsp: "茶匙", ml: "毫升", oz: "盎司" },
    copy: "複製結果",
    copied: "已複製",
    copyFail: "請選中結果文字再複製",
    print: "列印",
    compareTitle: "同樣的量，三種糖",
    spread: `同一杯，最多相差 ${spreadFactor()} 倍。`,
    differTitle: "來源不一樣",
    differ: `本頁用 ${usCupGrams("sugar")} / ${usCupGrams("brown")} / ${usCupGrams("powdered")}。King Arthur 食材重量表寫成 ${KA_GRAMS.sugar} / ${KA_GRAMS.brown} / ${KA_GRAMS.powdered}。`,
    kaNote: `500 克細砂糖在本頁是 ${gramTable().find((row) => row.grams === 500).cells[0]} 杯。若按 King Arthur 的每杯 ${KA_GRAMS.sugar} 克，則是 ${kaCups(500, "sugar")} 杯。`,
    fractionTitle: "杯轉克",
    fractionHead: ["杯", "細砂糖", "紅糖（壓實）", "糖粉（未過篩）"],
    gramTitle: "克轉杯",
    gramHead: ["克", "細砂糖", "紅糖（壓實）", "糖粉（未過篩）"],
    packedNote: "美國農業部的份量名稱是「壓實一杯」和「未過篩一杯」。King Arthur 的紅糖也標成壓實。這裡不用過篩後的糖粉數字。",
    guess: "這裡不猜「{text}」。請選細砂糖、紅糖（壓實）或糖粉（未過篩）。",
    howtoTitle: "怎麼用",
    steps: [
      "先選細砂糖、紅糖（壓實）或糖粉（未過篩）。本頁一開始是 1 杯細砂糖。",
      "輸入數量，單位可以是杯、克、湯匙或茶匙，並選杯轉克或克轉杯。需要時再選美制杯、公制杯或英制杯。",
      "看結果，然後複製結果或列印。",
    ],
    exampleTitle: "例子",
    before: "換算前",
    after: "換算後",
    faqTitle: "常見問題",
    sourcesTitle: "這些數字從哪來",
    gapTitle: "這裡不算哪些",
    chartLink: "King Arthur 食材重量表",
  },
};

export function sourceLinks() {
  return SUGARS.map((id) => ({ id, href: fdcUrl(ingredientById(id).fdc), fdc: ingredientById(id).fdc }));
}
