import { KING_ARTHUR_URL } from "./cups-copy.mjs";
import {
  PAN_ROWS,
  SAMPLE,
  VANILLA,
  formatFactor,
  sampleFor,
  vanillaFor,
  panFactor,
  round6to13,
  round9to13,
  scaleLine,
  scaleRecipe,
} from "./scale.mjs";

export { KING_ARTHUR_URL, SAMPLE, VANILLA, sampleFor, vanillaFor };
export const ATK_URL = "https://www.americastestkitchen.com/articles/8002-cake-pan-sizes";

const REASONS = {
  en: {
    step: "step",
    temperature: "temperature",
    time: "time",
    pan: "pan size",
    quantity: "no quantity",
    pinch: "pinch",
    taste: "to taste",
    blank: "",
  },
  "zh-cn": {
    step: "步骤",
    temperature: "温度",
    time: "时间",
    pan: "烤模尺寸",
    quantity: "没有数量",
    pinch: "一小撮",
    taste: "适量",
    blank: "",
  },
  "zh-tw": {
    step: "步驟",
    temperature: "溫度",
    time: "時間",
    pan: "烤模尺寸",
    quantity: "沒有數量",
    pinch: "一小撮",
    taste: "適量",
    blank: "",
  },
};

export function reasonText(reason, lang) {
  return REASONS[lang][reason] || "";
}

export function statusText(status, lang) {
  const words = {
    en: { scaled: "scaled", unchanged: "unchanged", check: "check" },
    "zh-cn": { scaled: "已缩放", unchanged: "不缩放", check: "请核对" },
    "zh-tw": { scaled: "已縮放", unchanged: "不縮放", check: "請核對" },
  };
  return words[lang][status];
}

export function noteText(line, lang) {
  if (!line.noteKind) return "";
  if (line.noteKind === "count") {
    if (lang === "zh-cn") return "不是整数，请核对食谱";
    if (lang === "zh-tw") return "不是整數，請核對食譜";
    return "not a whole number — check the recipe";
  }
  const grams = line.noteGrams;
  if (lang === "zh-cn") {
    if (line.noteKind === "yolk") return `约 ${grams} 克蛋黄（1 个大蛋黄约 14 克，King Arthur）`;
    if (line.noteKind === "white") return `约 ${grams} 克蛋白（1 个大蛋白约 35 克，King Arthur）`;
    return `约 ${grams} 克打散的鸡蛋（1 个大鸡蛋约 50 克，King Arthur）`;
  }
  if (lang === "zh-tw") {
    if (line.noteKind === "yolk") return `約 ${grams} 克蛋黃（1 個大蛋黃約 14 克，King Arthur）`;
    if (line.noteKind === "white") return `約 ${grams} 克蛋白（1 個大蛋白約 35 克，King Arthur）`;
    return `約 ${grams} 克打散的雞蛋（1 個大雞蛋約 50 克，King Arthur）`;
  }
  return line.note;
}

export function quickLines(lang) {
  const nine = formatFactor(round9to13());
  const six = formatFactor(round6to13());
  if (lang === "zh-cn") {
    return [
      `9 英寸圆模缩放到 13×9 烤模，本页系数是 ${nine}。`,
      `ATK 对照表写 1.8；6 英寸圆模缩放到 13×9 是 ${six}，不是 4.0。`,
      "烘烤时间和温度不会缩放。",
      "你贴上的内容只留在这个浏览器里，不会发送出去。",
    ];
  }
  if (lang === "zh-tw") {
    return [
      `9 吋圓模縮放到 13×9 烤模，本頁係數是 ${nine}。`,
      `ATK 對照表寫 1.8；6 吋圓模縮放到 13×9 是 ${six}，不是 4.0。`,
      "烘烤時間和溫度不會縮放。",
      "你貼上的內容只留在這個瀏覽器，不會送出去。",
    ];
  }
  return [
    `A 9-inch round pan scaled to a 13×9 pan is ×${nine} on this page.`,
    `ATK's chart writes 1.8; a 6-inch round to a 13×9 is ×${six}, not 4.0.`,
    "Baking time and temperature are not scaled.",
    "What you paste stays in this browser and is never sent.",
  ];
}

export function exampleRows(lang) {
  const sampleText = sampleFor(lang);
  const sample = scaleRecipe(sampleText, 1.5).lines;
  if (lang !== "en") {
    const rows = sampleText.split("\n").map((line, index) => [line, sample[index].text]);
    const eggRaw = lang === "zh-tw" ? "雞蛋 2 顆" : "鸡蛋 2 颗";
    const eggs = scaleLine(eggRaw, 0.75);
    const pan = lang === "zh-tw" ? "9 吋圓模 → 13×9" : "9 英寸圆模 → 13×9";
    return [...rows, [pan, `×${formatFactor(round9to13())}`], [`${eggRaw} ×0.75`, `${eggs.text} ${noteText(eggs, lang)}`]];
  }
  const butter = scaleLine("1/2 cup (113 g) butter, softened", 2);
  const can = scaleLine("1 (14-ounce) can tomatoes", 2);
  const eggs = scaleLine("2 large eggs", 0.75);
  const factor = formatFactor(round9to13());
  if (lang === "zh-cn") {
    return [
      ["2 1/4 cups（×1.5）", sample[0].text],
      ["1/2 cup 黄油（×2）", butter.text],
      ["1 (14-ounce) can（×2）", can.text],
      ["9 英寸圆模 → 13×9", `×${factor}`],
      ["2 large eggs（×0.75）", `${eggs.text} ${noteText(eggs, lang)}`],
    ];
  }
  if (lang === "zh-tw") {
    return [
      ["2 1/4 cups（×1.5）", sample[0].text],
      ["1/2 cup 奶油（×2）", butter.text],
      ["1 (14-ounce) can（×2）", can.text],
      ["9 吋圓模 → 13×9", `×${factor}`],
      ["2 large eggs（×0.75）", `${eggs.text} ${noteText(eggs, lang)}`],
    ];
  }
  return [
    ["2 1/4 cups (270 g) ×1.5", sample[0].text],
    ["1/2 cup (113 g) butter ×2", butter.text],
    ["1 (14-ounce) can ×2", can.text],
    ["9-inch round → 13×9", `×${factor}`],
    ["2 large eggs ×0.75", `${eggs.text} ${noteText(eggs, "en")}`],
  ];
}

export function vanillaRows(lang = "en") {
  return scaleRecipe(vanillaFor(lang), round9to13()).lines;
}

export function panTable(lang = "en") {
  return PAN_ROWS.map((row) => ({
    label: lang === "en" ? row.label : row[lang],
    factor: formatFactor(panFactor(row.from, row.to)),
    atk: row.atk,
  }));
}

export function faqEntries(lang) {
  const nine = formatFactor(round9to13());
  if (lang === "zh-cn") {
    return [
      ["怎么按烤模缩放？", `用两个烤模的面积比，深度要一样。9 英寸圆模到 13×9 是 ${nine}，不是 ATK 对照表的 1.8。`],
      ["为什么温度和烘烤时间没变？", "它们不缩放。King Arthur 说时间可能短 5% 到 50%；食谱减半时，从原来时间的一半开始检查，看表面来判断。"],
      ["鸡蛋怎么办？", "1 个大鸡蛋约 50 克打散的蛋液。蛋黄约 14 克，蛋白约 35 克。ATK 说一个大鸡蛋大约 4 汤匙。"],
      ["为什么 113 克乘 2 是 226 克，不是 227 克？", "这里按食谱自己写的克数缩放，不用黄油换算页的一杯 227 克。"],
      ["我的食谱会被上传或保存吗？", "不会。它不会离开这个浏览器，也不会放进网址。"],
    ];
  }
  if (lang === "zh-tw") {
    return [
      ["怎麼依烤模縮放？", `用兩個烤模的面積比，深度要一樣。9 吋圓模到 13×9 是 ${nine}，不是 ATK 對照表的 1.8。`],
      ["為什麼溫度和烘烤時間沒變？", "它們不縮放。King Arthur 說時間可能短 5% 到 50%；食譜減半時，從原來時間的一半開始檢查，看表面來判斷。"],
      ["雞蛋怎麼辦？", "1 個大雞蛋約 50 克打散的蛋液。蛋黃約 14 克，蛋白約 35 克。ATK 說一個大雞蛋大約 4 湯匙。"],
      ["為什麼 113 克乘 2 是 226 克，不是 227 克？", "這裡依食譜自己寫的克數縮放，不用奶油換算頁的一杯 227 克。"],
      ["我的食譜會被上傳或保存嗎？", "不會。它不會離開這個瀏覽器，也不會放進網址。"],
    ];
  }
  return [
    ["How do I scale by pan size?", `Use the exact area ratio, and keep the same depth. A 9-inch round to a 13×9 is ${nine}, not ATK's 1.8.`],
    ["Why didn't the temperature or bake time change?", "Baking time and temperature are not scaled. King Arthur reports time can be 5%–50% shorter; when halving a recipe they suggest starting to check at half the original time. Judge by how it looks."],
    ["What about eggs?", "One large egg is about 50 g of beaten egg. A yolk is about 14 g and a white is about 35 g (King Arthur). ATK says one large egg is about 4 tablespoons."],
    ["Why is 113 g × 2 shown as 226 g, not 227 g?", "This tool scales the grams the recipe wrote. It does not replace them with the butter page's 227 g cup."],
    ["Is my recipe uploaded or saved?", "No. It never leaves this browser and is not put in the URL."],
  ];
}

export function sourceParagraphs(lang) {
  if (lang === "zh-cn") {
    return [
      "烤模系数是新烤模面积除以原来烤模面积，1 英寸 = 2.54 厘米。显示到小数点后三位。",
      "ATK 蛋糕烤模对照表是另一份来源，本页不用它的一位小数。9 英寸圆模到 13×9，ATK 写 1.8，本页是精确的 1.839；6 英寸圆模到 13×9，ATK 写 4.0，本页是 4.138。",
      "鸡蛋重量（50 克、14 克、35 克）来自 King Arthur 食材重量表。烘烤时间的 5% 到 50%，以及减半时从一半时间开始检查，也来自 King Arthur。",
      "分数就近取整，以及这一行怎么判断要不要缩放，是本站自己的规则。",
    ];
  }
  if (lang === "zh-tw") {
    return [
      "烤模係數是新烤模面積除以原來烤模面積，1 吋 = 2.54 公分。顯示到小數點後三位。",
      "ATK 蛋糕烤模對照表是另一份來源，本頁不用它的一位小數。9 吋圓模到 13×9，ATK 寫 1.8，本頁是精確的 1.839；6 吋圓模到 13×9，ATK 寫 4.0，本頁是 4.138。",
      "雞蛋重量（50 克、14 克、35 克）來自 King Arthur 食材重量表。烘烤時間的 5% 到 50%，以及減半時從一半時間開始檢查，也來自 King Arthur。",
      "分數就近取整，以及這一行怎麼判斷要不要縮放，是本站自己的規則。",
    ];
  }
  return [
    "A pan factor is the new pan's area divided by the original pan's area. 1 inch = 2.54 cm. The factor is exact, then shown to 3 decimals.",
    "The ATK cake-pan chart is the other source, and this page does not use its 1-decimal figures. ATK writes 1.8 for a 9-inch round to a 13×9; this page uses the exact 1.839. ATK writes 4.0 for a 6-inch round to a 13×9; this page uses 4.138.",
    "Egg weights, 50 g, 14 g and 35 g, come from the King Arthur ingredient weight chart. King Arthur also reports that baking time can be 5%–50% shorter, and that a halved recipe should be checked from half the original time.",
    "Nearest-fraction rounding and the line parser are this site's rules.",
  ];
}

export function gapParagraphs(lang) {
  if (lang === "zh-cn") {
    return [
      "这里不校准烘烤时间或温度。",
      "没有酵母或膨松剂的非线性规则，因为没有可引用的数字。",
      "不保存、不分享你贴上的食谱，也没有广告。",
    ];
  }
  if (lang === "zh-tw") {
    return [
      "這裡不校準烘烤時間或溫度。",
      "沒有酵母或膨鬆劑的非線性規則，因為沒有可引用的數字。",
      "不保存、不分享你貼上的食譜，也沒有廣告。",
    ];
  }
  return [
    "This page does not calibrate baking time or temperature.",
    "There is no non-linear rule for yeast or leavening, because there is no sourced figure.",
    "The pasted recipe is not stored or shared, and there are no ads.",
  ];
}

export const scaleCopy = {
  en: {
    privacy: "What you type stays in this browser and is never sent.",
    limits: "Multiplier 0.1 to 20. Servings 1 to 1,000. Pan size 2 to 40 inches (5 to 100 cm). Up to 200 lines or 20,000 characters.",
    depth: "The two pans must be the same depth.",
    bake: "Baking time is not scaled. King Arthur reports it can be 5%–50% shorter; when halving a recipe they suggest starting to check at half the original time. Judge by how it looks.",
    yeast: "Yeast doughs may ferment faster in a smaller batch. Judge by how the dough looks, not by the clock.",
    or: "OR",
    multiplier: "Multiplier",
    servings: "Servings",
    pan: "Pan size",
    originalServings: "Original servings",
    neededServings: "Needed servings",
    originalPan: "Original pan",
    newPan: "New pan",
    shapes: [
      ["round", "Round"],
      ["square", "Square"],
      ["rect", "Rectangular"],
    ],
    units: [
      ["in", "in"],
      ["cm", "cm"],
    ],
    recipe: "Recipe",
    result: "Result",
    factorLabel: "Factor",
    copy: "Copy result",
    copied: "Copied",
    copyFail: "Select the result text and copy it",
    reset: "Reset",
    print: "Print",
    openingMultiplier: "1.5",
    openingOriginal: "12",
    openingNeeded: "18",
    openingFrom: { shape: "round", unit: "in", a: "9", b: "" },
    openingTo: { shape: "rect", unit: "in", a: "13", b: "9" },
    errors: {
      multiplier: "Enter a multiplier from 0.1 to 20, for example 1.5.",
      servings: "Enter servings from 1 to 1,000, for example 12.",
      pan: "Enter a pan from 2 to 40 inches (5 to 100 cm), for example 9.",
      recipe: "Paste at most 200 lines or 20,000 characters.",
    },
    chartTitle: "Pan factors",
    chartHead: ["Pans", "This page", "ATK chart"],
    chartNote: "ATK's 1-decimal chart is shown beside the exact factor. This page does not use it.",
    vanillaTitle: "Vanilla cake, 9-inch round to 13×9",
    howtoTitle: "How to use",
    steps: [
      "Choose Multiplier, Servings or Pan size. This page starts at Multiplier ×1.5.",
      "Paste one ingredient per line into Recipe, or keep the sample. Set Original servings and Needed servings, or Original pan and New pan, if you are not using the multiplier.",
      "Read the Result, then Copy result, Reset or Print.",
    ],
    exampleTitle: "Example",
    before: "Before",
    after: "After",
    faqTitle: "Questions",
    sourcesTitle: "Where the numbers come from",
    gapTitle: "What this does not cover",
    atk: "ATK cake-pan chart",
    ka: "King Arthur ingredient weight chart",
    shortcuts: ["0.5", "2", "3"],
  },
  "zh-cn": {
    privacy: "你输入的内容只留在这个浏览器里，不会发送出去。",
    limits: "倍数 0.1 到 20。份数 1 到 1,000。烤模 2 到 40 英寸（5 到 100 厘米）。最多 200 行或 20,000 字。",
    depth: "两个烤模的深度要一样。",
    bake: "烘烤时间不会缩放。King Arthur 提到时间可能短 5% 到 50%；食谱减半时，他们建议从原来时间的一半开始检查。看表面来判断。",
    yeast: "酵母面团在小份量里可能发酵得更快。看面团本身，不要只看时钟。",
    or: "或",
    multiplier: "倍数",
    servings: "份数",
    pan: "烤模",
    originalServings: "原来份数",
    neededServings: "需要份数",
    originalPan: "原来烤模",
    newPan: "新烤模",
    shapes: [
      ["round", "圆"],
      ["square", "方"],
      ["rect", "长方"],
    ],
    units: [
      ["in", "英寸"],
      ["cm", "厘米"],
    ],
    recipe: "食谱",
    result: "结果",
    factorLabel: "系数",
    copy: "复制结果",
    copied: "已复制",
    copyFail: "请选中结果文字再复制",
    reset: "重置",
    print: "打印",
    openingMultiplier: "1.5",
    openingOriginal: "12",
    openingNeeded: "18",
    openingFrom: { shape: "round", unit: "in", a: "9", b: "" },
    openingTo: { shape: "rect", unit: "in", a: "13", b: "9" },
    errors: {
      multiplier: "倍数请填 0.1 到 20，例如 1.5。",
      servings: "份数请填 1 到 1,000，例如 12。",
      pan: "烤模请填 2 到 40 英寸（5 到 100 厘米），例如 9。",
      recipe: "最多贴 200 行或 20,000 字。",
    },
    chartTitle: "烤模系数",
    chartHead: ["烤模", "本页", "ATK 对照表"],
    chartNote: "ATK 的一位小数写在精确系数旁边。本页不用那个数。",
    vanillaTitle: "香草蛋糕，9 英寸圆模到 13×9",
    howtoTitle: "怎么用",
    steps: [
      "先选倍数、份数或烤模。本页一开始是倍数 ×1.5。",
      "在食谱里每行贴一项食材，或留着示例。如果不用倍数，再填原来份数和需要份数，或原来烤模和新烤模。",
      "看结果，然后复制结果、重置或打印。",
    ],
    exampleTitle: "例子",
    before: "缩放前",
    after: "缩放后",
    faqTitle: "常见问题",
    sourcesTitle: "这些数字从哪来",
    gapTitle: "这里不算哪些",
    atk: "ATK 蛋糕烤模对照表",
    ka: "King Arthur 食材重量表",
    shortcuts: ["0.5", "2", "3"],
  },
  "zh-tw": {
    privacy: "你輸入的內容只留在這個瀏覽器，不會送出去。",
    limits: "倍數 0.1 到 20。份數 1 到 1,000。烤模 2 到 40 吋（5 到 100 公分）。最多 200 行或 20,000 字。",
    depth: "兩個烤模的深度要一樣。",
    bake: "烘烤時間不會縮放。King Arthur 提到時間可能短 5% 到 50%；食譜減半時，他們建議從原來時間的一半開始檢查。看表面來判斷。",
    yeast: "酵母麵團在小份量裡可能發酵得更快。看麵團本身，不要只看時鐘。",
    or: "或",
    multiplier: "倍數",
    servings: "份數",
    pan: "烤模",
    originalServings: "原來份數",
    neededServings: "需要份數",
    originalPan: "原來烤模",
    newPan: "新烤模",
    shapes: [
      ["round", "圓"],
      ["square", "方"],
      ["rect", "長方"],
    ],
    units: [
      ["in", "吋"],
      ["cm", "公分"],
    ],
    recipe: "食譜",
    result: "結果",
    factorLabel: "係數",
    copy: "複製結果",
    copied: "已複製",
    copyFail: "請選中結果文字再複製",
    reset: "重設",
    print: "列印",
    openingMultiplier: "1.5",
    openingOriginal: "12",
    openingNeeded: "18",
    openingFrom: { shape: "round", unit: "in", a: "9", b: "" },
    openingTo: { shape: "rect", unit: "in", a: "13", b: "9" },
    errors: {
      multiplier: "倍數請填 0.1 到 20，例如 1.5。",
      servings: "份數請填 1 到 1,000，例如 12。",
      pan: "烤模請填 2 到 40 吋（5 到 100 公分），例如 9。",
      recipe: "最多貼 200 行或 20,000 字。",
    },
    chartTitle: "烤模係數",
    chartHead: ["烤模", "本頁", "ATK 對照表"],
    chartNote: "ATK 的一位小數寫在精確係數旁邊。本頁不用那個數。",
    vanillaTitle: "香草蛋糕，9 吋圓模到 13×9",
    howtoTitle: "怎麼用",
    steps: [
      "先選倍數、份數或烤模。本頁一開始是倍數 ×1.5。",
      "在食譜裡每行貼一項食材，或留著示例。如果不用倍數，再填原來份數和需要份數，或原來烤模和新烤模。",
      "看結果，然後複製結果、重設或列印。",
    ],
    exampleTitle: "例子",
    before: "縮放前",
    after: "縮放後",
    faqTitle: "常見問題",
    sourcesTitle: "這些數字從哪來",
    gapTitle: "這裡不算哪些",
    atk: "ATK 蛋糕烤模對照表",
    ka: "King Arthur 食材重量表",
    shortcuts: ["0.5", "2", "3"],
  },
};
