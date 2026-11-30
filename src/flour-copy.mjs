import { KING_ARTHUR_URL, cupsCopy } from "./cups-copy.mjs";
import { formatScoop } from "./cups.mjs";
import {
  USDA_GRAMS,
  compareFlours,
  cupAnswer,
  cupOunces,
  flourCompute,
  gramTable,
  heroGrams,
  tidyCount,
  usCupGrams,
} from "./flour.mjs";

export { KING_ARTHUR_URL };

export function flourName(id, lang) {
  return flourCopy[lang].types.find((item) => item[0] === id)[1];
}

export function presentFlour(result, lang) {
  const copy = flourCopy[lang];
  const grams = heroGrams(result);
  const unit = lang === "en" ? "g" : copy.g;
  const gramsBit = `${grams} ${unit}`;
  const cupWord = lang === "en" && result.cupsExact > 1.005 ? "cups" : copy.cup;
  const cupsBit = `${cupAnswer(result)} ${cupWord}`;
  const forward = result.hero === "grams" || (result.hero !== "cups" && result.direction !== "grams");
  const scoop = formatScoop(result.scoopParts, cupsCopy[lang].units);
  const compared = compareFlours(result).map((row) => ({
    id: row.ingredient,
    name: flourName(row.ingredient, lang),
    value: forward ? `${heroGrams(row)} ${unit}` : `${cupAnswer(row)} ${lang === "en" && row.cupsExact > 1.005 ? "cups" : copy.cup}`,
    usda: USDA_GRAMS[row.ingredient],
  }));
  return {
    hero: forward ? gramsBit : cupsBit,
    cups: cupsBit,
    tbsp: `${tidyCount(result.tbspText)} ${copy.tbsp}`,
    tsp: `${tidyCount(result.tspText)} ${copy.tsp}`,
    ml: `${result.mlText} ${copy.ml}`,
    oz: `${result.ozText} ${copy.oz}`,
    grams: gramsBit,
    fixed: result.gramsFixed,
    scoop,
    compared,
    copyText: [forward ? gramsBit : cupsBit, cupsBit, scoop, `${result.ozText} ${copy.oz}`, `${result.mlText} ${copy.ml}`]
      .filter(Boolean)
      .join(" · "),
    ingredient: result.ingredient,
  };
}

export function quickLines(lang) {
  const copy = flourCopy[lang];
  const row = (id) => {
    const grams = usCupGrams(id);
    const usda = USDA_GRAMS[id];
    if (lang === "en") {
      const label = id === "ap" ? "All-purpose" : id === "bread" ? "Bread flour" : "Whole wheat";
      return id === "ap"
        ? `${label}: ${grams} g per US cup (USDA ${usda} g)`
        : `${label}: ${grams} g (USDA ${usda} g)`;
    }
    const label = flourName(id, lang);
    return id === "ap" ? `${label}：每美制杯 ${grams} 克（USDA ${usda} 克）` : `${label}：${grams} 克（USDA ${usda} 克）`;
  };
  return [copy.quickLead, row("ap"), row("bread"), row("whole")];
}

export function exampleRows(lang) {
  const hero = (raw, options = {}) => presentFlour(flourCompute(raw, { ingredient: "ap", system: "us", direction: "cups", ...options }).result, lang).hero;
  if (lang === "zh-cn") {
    return [
      ["1 杯中筋", hero("1 cup")],
      ["1/4 杯", hero("1/4 cup")],
      ["250 克中筋", hero("250 g", { direction: "grams" })],
      ["1 杯高筋", hero("1 cup", { ingredient: "bread" })],
      ["1 杯全麦", hero("1 cup", { ingredient: "whole" })],
      ["1 杯中筋，公制杯", hero("1 cup", { system: "metric" })],
    ];
  }
  if (lang === "zh-tw") {
    return [
      ["1 杯中筋", hero("1 cup")],
      ["1/4 杯", hero("1/4 cup")],
      ["250 克中筋", hero("250 g", { direction: "grams" })],
      ["1 杯高筋", hero("1 cup", { ingredient: "bread" })],
      ["1 杯全麥", hero("1 cup", { ingredient: "whole" })],
      ["1 杯中筋，公制杯", hero("1 cup", { system: "metric" })],
    ];
  }
  return [
    ["1 cup all-purpose", hero("1 cup")],
    ["1/4 cup", hero("1/4 cup")],
    ["250 g all-purpose", hero("250 g", { direction: "grams" })],
    ["1 cup bread", hero("1 cup", { ingredient: "bread" })],
    ["1 cup whole wheat", hero("1 cup", { ingredient: "whole" })],
    ["1 cup all-purpose, metric", hero("1 cup", { system: "metric" })],
  ];
}

export function faqEntries(lang) {
  const ap = usCupGrams("ap");
  const bread = usCupGrams("bread");
  const whole = usCupGrams("whole");
  const cups250 = flourCompute("250 g", { ingredient: "ap", direction: "grams" });
  const view250 = presentFlour(cups250.result, lang);
  if (lang === "zh-cn") {
    return [
      ["1 杯面粉是多少克？", `本页 1 美制杯中筋面粉是 ${ap} 克。USDA 是 ${USDA_GRAMS.ap} 克。`],
      ["为什么各网站数字不一样？", `填杯的方法和数据来源不同。本页用 King Arthur 的 ${ap} / ${bread} / ${whole} 克，并把 USDA 的 ${USDA_GRAMS.ap} / ${USDA_GRAMS.bread} / ${USDA_GRAMS.whole} 写在旁边。`],
      ["杯子要怎么填？", "用勺子把面粉轻轻舀进杯子，再刮平。这里不写舀满一杯会重多少。"],
      ["250 克是几杯？", `本页是 ${view250.hero}，大约 ${view250.scoop}。若按 USDA 每杯 ${USDA_GRAMS.ap} 克，则是 2 杯。`],
      ["高筋和全麦呢？", `高筋 ${bread} 克，USDA ${USDA_GRAMS.bread} 克。全麦 ${whole} 克，USDA ${USDA_GRAMS.whole} 克。`],
    ];
  }
  if (lang === "zh-tw") {
    return [
      ["1 杯麵粉是多少克？", `本頁 1 美制杯中筋麵粉是 ${ap} 克。USDA 是 ${USDA_GRAMS.ap} 克。`],
      ["為什麼各網站數字不一樣？", `填杯的方法和數據來源不同。本頁用 King Arthur 的 ${ap} / ${bread} / ${whole} 克，並把 USDA 的 ${USDA_GRAMS.ap} / ${USDA_GRAMS.bread} / ${USDA_GRAMS.whole} 寫在旁邊。`],
      ["杯子要怎麼填？", "用勺子把麵粉輕輕舀進杯子，再刮平。這裡不寫舀滿一杯會重多少。"],
      ["250 克是幾杯？", `本頁是 ${view250.hero}，大約 ${view250.scoop}。若按 USDA 每杯 ${USDA_GRAMS.ap} 克，則是 2 杯。`],
      ["高筋和全麥呢？", `高筋 ${bread} 克，USDA ${USDA_GRAMS.bread} 克。全麥 ${whole} 克，USDA ${USDA_GRAMS.whole} 克。`],
    ];
  }
  return [
    ["How many grams in 1 cup of flour?", `1 US cup of all-purpose flour is ${ap} g on this page. USDA lists ${USDA_GRAMS.ap} g.`],
    ["Why do websites disagree?", `The scoop method and the data source differ. This page uses King Arthur's ${ap} / ${bread} / ${whole} and shows USDA ${USDA_GRAMS.ap} / ${USDA_GRAMS.bread} / ${USDA_GRAMS.whole} beside them.`],
    ["How should I fill the cup?", "Spoon the flour lightly into the cup, then sweep off the excess. This page does not give a number for a scooped cup."],
    ["How many cups is 250 g?", `${view250.hero} here, about ${view250.scoop}. At USDA ${USDA_GRAMS.ap} g per cup it would be 2 cups.`],
    ["What about bread and whole wheat?", `Bread flour is ${bread} g and USDA lists ${USDA_GRAMS.bread} g. Whole wheat is ${whole} g and USDA lists ${USDA_GRAMS.whole} g.`],
  ];
}

export function sourceParagraphs(lang) {
  const ap = usCupGrams("ap");
  const bread = usCupGrams("bread");
  const whole = usCupGrams("whole");
  const oz = cupOunces("ap");
  if (lang === "zh-cn") {
    return [
      `杯重来自这个网站已有的换算。中筋和高筋都是每美制杯 ${ap} 克，全麦是 ${whole} 克，出自 King Arthur 食材重量表。1 杯中筋是 ${oz} 盎司，King Arthur 写成 4 1/4 盎司。`,
      `USDA FoodData Central 的杯重是中筋 ${USDA_GRAMS.ap} 克、高筋 ${USDA_GRAMS.bread} 克、全麦 ${USDA_GRAMS.whole} 克。本页仍用 ${ap}、${bread} 和 ${whole}。`,
      "公制杯和英制杯按 250 毫升和 284.13 毫升，从美制杯的克数换算过来。",
    ];
  }
  if (lang === "zh-tw") {
    return [
      `杯重來自這個網站已有的換算。中筋和高筋都是每美制杯 ${ap} 克，全麥是 ${whole} 克，出自 King Arthur 食材重量表。1 杯中筋是 ${oz} 盎司，King Arthur 寫成 4 1/4 盎司。`,
      `USDA FoodData Central 的杯重是中筋 ${USDA_GRAMS.ap} 克、高筋 ${USDA_GRAMS.bread} 克、全麥 ${USDA_GRAMS.whole} 克。本頁仍用 ${ap}、${bread} 和 ${whole}。`,
      "公制杯和英制杯按 250 毫升和 284.13 毫升，從美制杯的克數換算過來。",
    ];
  }
  return [
    `Cup weights come from this site's converter. All-purpose and bread flour are ${ap} g per US cup, and whole wheat is ${whole} g, from the King Arthur ingredient weight chart. 1 cup of all-purpose flour is ${oz} oz, and King Arthur writes 4 1/4 oz.`,
    `USDA FoodData Central lists ${USDA_GRAMS.ap} g, ${USDA_GRAMS.bread} g and ${USDA_GRAMS.whole} g for those cups. This page keeps ${ap}, ${bread} and ${whole}.`,
    "Metric and UK cups are the US-cup gram weight scaled by 250 mL and 284.13 mL.",
  ];
}

export function gapParagraphs(lang) {
  if (lang === "zh-cn") {
    return [
      "这里不算其他面粉，例如低筋、蛋糕粉、黑麦。输入这些词时不会当成中筋。",
      "不写舀满一杯会重多少克。糖在另一页。这里不算营养。",
    ];
  }
  if (lang === "zh-tw") {
    return [
      "這裡不算其他麵粉，例如低筋、蛋糕粉、黑麥。輸入這些詞時不會當成中筋。",
      "不寫舀滿一杯會重多少克。糖在另一頁。這裡不算營養。",
    ];
  }
  return [
    "This page does not cover other flours such as cake, pastry or rye. It will not guess them as all-purpose flour.",
    "It does not give a number for how much heavier a scooped cup is. Sugar is on the previous page. Nutrition and calories are not covered.",
  ];
}

const ounces = cupOunces("ap");
const twoCupUsda = USDA_GRAMS.ap * 2;

export const flourCopy = {
  en: {
    privacy: "What you type stays in this browser and is never sent.",
    limits: "Grams greater than 0 up to 100,000. Cups greater than 0 up to 1,000.",
    quickLead: "1 US cup of all-purpose flour is 120 g on this page.",
    amount: "Amount",
    opening: "1 cup",
    types: [
      ["ap", "All-purpose"],
      ["bread", "Bread"],
      ["whole", "Whole wheat"],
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
    rows: { cups: "Cups", tbsp: "Tablespoons", tsp: "Teaspoons", ml: "Milliliters", oz: "Ounces", scoop: "Kitchen measure" },
    copy: "Copy result",
    copied: "Copied",
    copyFail: "Select the result text and copy it",
    print: "Print",
    compareTitle: "Same amount, three flours",
    differTitle: "Sources differ",
    differ: `This page uses ${usCupGrams("ap")} / ${usCupGrams("bread")} / ${usCupGrams("whole")}. USDA lists ${USDA_GRAMS.ap} / ${USDA_GRAMS.bread} / ${USDA_GRAMS.whole}. 1 cup of all-purpose flour is ${ounces} oz, and King Arthur writes 4 1/4 oz.`,
    twoCups: `2 cups of all-purpose flour are ${usCupGrams("ap") * 2} g here. At USDA ${USDA_GRAMS.ap} g per cup that would be ${twoCupUsda} g.`,
    levelTitle: "Spoon and level",
    level: "King Arthur's usual method is to spoon the flour lightly into the cup, then sweep off the excess.",
    chartLink: "King Arthur ingredient weight chart",
    fractionTitle: "Cups to grams",
    fractionHead: ["Cups", "All-purpose", "Bread", "Whole wheat"],
    gramTitle: "Grams to cups",
    gramHead: ["Grams", "All-purpose", "Bread", "Whole wheat", "USDA 125 g"],
    guess: "This page does not guess “{text}”. Pick All-purpose, Bread, or Whole wheat.",
    howtoTitle: "How to use",
    steps: [
      "Pick All-purpose, Bread or Whole wheat. This page starts at 1 cup of all-purpose flour.",
      "Enter an Amount in cups, grams, ounces or millilitres, and choose Cups to grams or Grams to cups. Switch US cup, Metric cup or UK cup if you need to.",
      "Read the Result, then Copy result or Print.",
    ],
    exampleTitle: "Example",
    before: "Before",
    after: "After",
    faqTitle: "Questions",
    sourcesTitle: "Where the numbers come from",
    gapTitle: "What this does not cover",
  },
  "zh-cn": {
    privacy: "你输入的内容只留在这个浏览器里，不会发送出去。",
    limits: "克数大于 0、最多 100,000。杯数大于 0、最多 1,000。",
    quickLead: "本页 1 美制杯中筋面粉是 120 克。",
    amount: "数量",
    opening: "1 杯",
    types: [
      ["ap", "中筋"],
      ["bread", "高筋"],
      ["whole", "全麦"],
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
    rows: { cups: "杯", tbsp: "汤匙", tsp: "茶匙", ml: "毫升", oz: "盎司", scoop: "厨房量法" },
    copy: "复制结果",
    copied: "已复制",
    copyFail: "请选中结果文字再复制",
    print: "打印",
    compareTitle: "同样的量，三种面粉",
    differTitle: "来源不一样",
    differ: `本页用 ${usCupGrams("ap")} / ${usCupGrams("bread")} / ${usCupGrams("whole")}。USDA 写成 ${USDA_GRAMS.ap} / ${USDA_GRAMS.bread} / ${USDA_GRAMS.whole}。1 杯中筋是 ${ounces} 盎司，King Arthur 写成 4 1/4 盎司。`,
    twoCups: `2 杯中筋在本页是 ${Number(usCupGrams("ap")) * 2} 克。若按 USDA 每杯 ${USDA_GRAMS.ap} 克，则是 ${twoCupUsda} 克。`,
    levelTitle: "舀进杯子再刮平",
    level: "King Arthur 的常用做法是用勺子把面粉轻轻舀进杯子，再把多余的刮掉。",
    chartLink: "King Arthur 食材重量表",
    fractionTitle: "杯转克",
    fractionHead: ["杯", "中筋", "高筋", "全麦"],
    gramTitle: "克转杯",
    gramHead: ["克", "中筋", "高筋", "全麦", "USDA 125 克"],
    guess: "这里不猜「{text}」。请选中筋、高筋或全麦。",
    howtoTitle: "怎么用",
    steps: [
      "先选中筋、高筋或全麦。本页一开始是 1 杯中筋面粉。",
      "输入数量，单位可以是杯、克、盎司或毫升，并选杯转克或克转杯。需要时再选美制杯、公制杯或英制杯。",
      "看结果，然后复制结果或打印。",
    ],
    exampleTitle: "例子",
    before: "换算前",
    after: "换算后",
    faqTitle: "常见问题",
    sourcesTitle: "这些数字从哪来",
    gapTitle: "这里不算哪些",
  },
  "zh-tw": {
    privacy: "你輸入的內容只留在這個瀏覽器，不會送出去。",
    limits: "克數大於 0、最多 100,000。杯數大於 0、最多 1,000。",
    quickLead: "本頁 1 美制杯中筋麵粉是 120 克。",
    amount: "數量",
    opening: "1 杯",
    types: [
      ["ap", "中筋"],
      ["bread", "高筋"],
      ["whole", "全麥"],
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
    rows: { cups: "杯", tbsp: "湯匙", tsp: "茶匙", ml: "毫升", oz: "盎司", scoop: "廚房量法" },
    copy: "複製結果",
    copied: "已複製",
    copyFail: "請選中結果文字再複製",
    print: "列印",
    compareTitle: "同樣的量，三種麵粉",
    differTitle: "來源不一樣",
    differ: `本頁用 ${usCupGrams("ap")} / ${usCupGrams("bread")} / ${usCupGrams("whole")}。USDA 寫成 ${USDA_GRAMS.ap} / ${USDA_GRAMS.bread} / ${USDA_GRAMS.whole}。1 杯中筋是 ${ounces} 盎司，King Arthur 寫成 4 1/4 盎司。`,
    twoCups: `2 杯中筋在本頁是 ${Number(usCupGrams("ap")) * 2} 克。若按 USDA 每杯 ${USDA_GRAMS.ap} 克，則是 ${twoCupUsda} 克。`,
    levelTitle: "舀進杯子再刮平",
    level: "King Arthur 的常用做法是用勺子把麵粉輕輕舀進杯子，再把多餘的刮掉。",
    chartLink: "King Arthur 食材重量表",
    fractionTitle: "杯轉克",
    fractionHead: ["杯", "中筋", "高筋", "全麥"],
    gramTitle: "克轉杯",
    gramHead: ["克", "中筋", "高筋", "全麥", "USDA 125 克"],
    guess: "這裡不猜「{text}」。請選中筋、高筋或全麥。",
    howtoTitle: "怎麼用",
    steps: [
      "先選中筋、高筋或全麥。本頁一開始是 1 杯中筋麵粉。",
      "輸入數量，單位可以是杯、克、盎司或毫升，並選杯轉克或克轉杯。需要時再選美制杯、公制杯或英制杯。",
      "看結果，然後複製結果或列印。",
    ],
    exampleTitle: "例子",
    before: "換算前",
    after: "換算後",
    faqTitle: "常見問題",
    sourcesTitle: "這些數字從哪來",
    gapTitle: "這裡不算哪些",
  },
};
