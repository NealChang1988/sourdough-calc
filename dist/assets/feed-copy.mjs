import { KA_HOURS, WINDOW_HOURS, feedOnHand, feedRecipe, feedTarget } from "./feed.mjs";

const KA_FEED = "https://www.kingarthurbaking.com/recipes/feeding-and-maintaining-your-sourdough-starter-recipe";
const KA_RATIOS = "https://www.kingarthurbaking.com/blog/2025/03/13/sourdough-feeding-ratios";
const KA_SCHEDULE = "https://www.kingarthurbaking.com/blog/2025/08/27/sourdough-starter-feeding-schedule";
const KA_2026 = "https://www.kingarthurbaking.com/blog/2026/05/20/sourdough-starter-feeding-schedule";

export const FEED_LINKS = { recipe: KA_FEED, ratios: KA_RATIOS, schedule: KA_SCHEDULE, later: KA_2026 };

function dayPrefix(lang) {
  if (lang === "zh-cn") return "次日";
  if (lang === "zh-tw") return "隔天";
  return "next day";
}

export function formatWhen(part, lang) {
  if (!part) return "";
  if (part.dayOffset > 0) return `${dayPrefix(lang)} ${part.clock}`;
  return part.clock;
}

export function formatWindow(window, lang) {
  if (!window) return "";
  if (window.start.dayOffset > 0 && window.start.dayOffset === window.end.dayOffset) {
    return `${dayPrefix(lang)} ${window.start.clock}–${window.end.clock}`;
  }
  return `${formatWhen(window.start, lang)}–${formatWhen(window.end, lang)}`;
}

function gram(n, lang) {
  return lang === "en" ? `${n} g` : `${n} 克`;
}

export function presentFeed(result, lang) {
  const copy = feedCopy[lang];
  if (!result.ok) return { ok: false, message: copy.errors[result.reason] };
  const figures = `${gram(result.starter, lang)} + ${gram(result.flour, lang)} + ${gram(result.water, lang)}`;
  let diff = "";
  if (result.diff !== 0) {
    const amount = Math.abs(result.diff);
    const way = result.diff < 0 ? copy.under : copy.over;
    diff = copy.diff.replace("{actual}", gram(result.actual, lang)).replace("{amount}", gram(amount, lang)).replace("{way}", way).replace("{target}", gram(result.target, lang));
  }
  let time = "";
  if (result.kind === "range") {
    time = result.window ? copy.window.replace("{range}", formatWindow(result.window, lang)) : copy.windowPlain;
  } else if (result.kind === "about") {
    time = result.about
      ? copy.about.replace("{hours}", String(result.about.hours)).replace("{clock}", formatWhen(result.about, lang))
      : copy.aboutPlain.replace("{hours}", String(result.aboutHours));
  } else {
    time = copy.noRange;
  }
  const experiment = "";
  const summary = `${figures} = ${gram(result.actual, lang)} (${result.ratio})`;
  return {
    ok: true,
    figures,
    starter: gram(result.starter, lang),
    flour: gram(result.flour, lang),
    water: gram(result.water, lang),
    total: gram(result.actual, lang),
    diff,
    ratio: result.ratio,
    time,
    experiment,
    timeNote: result.timeOk ? "" : copy.timeFormat,
    copyText: [summary, diff, time, experiment].filter(Boolean).join(" "),
  };
}

export function quickLines(lang) {
  const copy = feedCopy[lang];
  const rows = [1, 2, 4].map((n) => feedTarget(180, n));
  const line = (result, words) => {
    if (lang === "en") {
      return words
        ? `180 g at ${result.ratio}: ${result.starter} g starter + ${result.flour} g flour + ${result.water} g water`
        : `180 g at ${result.ratio}: ${result.starter} + ${result.flour} + ${result.water}`;
    }
    return words
      ? `180 克、${result.ratio}：${copy.starterName} ${result.starter} 克 + ${copy.flourName} ${result.flour} 克 + ${copy.waterName} ${result.water} 克`
      : `180 克、${result.ratio}：${result.starter} + ${result.flour} + ${result.water}`;
  };
  return [copy.quickLead, line(rows[0], true), line(rows[1], false), line(rows[2], false)];
}

export function exampleRows(lang) {
  const even = feedTarget(180, 1);
  const hand = feedOnHand(20, 5);
  const recipe = feedRecipe(227, 50, 23);
  const window = formatWindow(feedTarget(180, 1, "08:00").window, lang);
  if (lang === "zh-cn") {
    return [
      ["180 克、1:1:1", `${even.starter} 克 + ${even.flour} 克 + ${even.water} 克`],
      ["20 克酸种、1:5:5", `${hand.flour} 克面粉 + ${hand.water} 克水（合计 ${hand.actual} 克）`],
      ["食谱 227 克 + 留种 50 克 + 损耗 23 克", `${recipe.starter} 克 + ${recipe.flour} 克 + ${recipe.water} 克`],
      ["08:00", `成熟 ${window}`],
    ];
  }
  if (lang === "zh-tw") {
    return [
      ["180 克、1:1:1", `${even.starter} 克 + ${even.flour} 克 + ${even.water} 克`],
      ["20 克酸種、1:5:5", `${hand.flour} 克麵粉 + ${hand.water} 克水（合計 ${hand.actual} 克）`],
      ["食譜 227 克 + 留種 50 克 + 耗損 23 克", `${recipe.starter} 克 + ${recipe.flour} 克 + ${recipe.water} 克`],
      ["08:00", `成熟 ${window}`],
    ];
  }
  return [
    ["180 g at 1:1:1", `${even.starter} g + ${even.flour} g + ${even.water} g`],
    ["20 g starter at 1:5:5", `${hand.flour} g flour + ${hand.water} g water (${hand.actual} g total)`],
    ["227 g recipe + 50 g keep + 23 g loss", `${recipe.starter} g + ${recipe.flour} g + ${recipe.water} g`],
    ["08:00", `ripe ${window}`],
  ];
}

export function workedRows() {
  return [
    feedTarget(180, 1),
    feedTarget(180, 2),
    feedTarget(180, 4),
    feedTarget(300, 5),
  ];
}

export function faqEntries(lang) {
  const built = feedRecipe(227, 50, 23);
  if (lang === "zh-cn") {
    return [
      ["1:5:5 是什么意思？", "1 份酸种、5 份面粉、5 份水，都按重量。"],
      ["为什么不用杯量？", "1 杯面粉是 120 克，1 杯水大约 226 克，不能当成 1:1。请用秤。"],
      ["什么时候能用？", `1:1:1 大约 ${WINDOW_HOURS[0]}–${WINDOW_HOURS[1]} 小时。1:2:2 大约 ${KA_HOURS[2]} 小时，1:4:4 大约 ${KA_HOURS[4]} 小时（King Arthur）。1:3:3、1:2.5:2.5 和 1:5:5 没有小时数，请看酸种本身。King Arthur 测过 4、8、12 小时，那不是本页给 1:1:1 的成熟时间。`],
      ["食谱只要一点点，怎么喂？", `用食谱加留种。King Arthur 的例子是 227 + 50 + 23 = 300 克，结果是 ${built.starter} + ${built.flour} + ${built.water}。`],
      ["隔多久喂一次？", "室温大约每 24 小时一次，或一天两次、大约隔 12 小时。冷藏大约每周一次，喂完后在室温放大约 1–2 小时再放回。"],
    ];
  }
  if (lang === "zh-tw") {
    return [
      ["1:5:5 是什麼意思？", "1 份酸種、5 份麵粉、5 份水，都按重量。"],
      ["為什麼不用杯量？", "1 杯麵粉是 120 克，1 杯水大約 226 克，不能當成 1:1。請用秤。"],
      ["什麼時候能用？", `1:1:1 大約 ${WINDOW_HOURS[0]}–${WINDOW_HOURS[1]} 小時。1:2:2 大約 ${KA_HOURS[2]} 小時，1:4:4 大約 ${KA_HOURS[4]} 小時（King Arthur）。1:3:3、1:2.5:2.5 和 1:5:5 沒有小時數，請看酸種本身。King Arthur 測過 4、8、12 小時，那不是本頁給 1:1:1 的成熟時間。`],
      ["食譜只要一點點，怎麼餵？", `用食譜加留種。King Arthur 的例子是 227 + 50 + 23 = 300 克，結果是 ${built.starter} + ${built.flour} + ${built.water}。`],
      ["隔多久餵一次？", "室溫大約每 24 小時一次，或一天兩次、大約隔 12 小時。冷藏大約每週一次，餵完後在室溫放大約 1–2 小時再放回。"],
    ];
  }
  return [
    ["What does 1:5:5 mean?", "1 part starter, 5 parts flour, and 5 parts water, by weight."],
    ["Why not measure this by cups?", "1 cup of flour is 120 g and 1 cup of water is about 226 g, so cups are not a 1:1 substitute. Weigh it."],
    ["When will it be ready?", `1:1:1 is about ${WINDOW_HOURS[0]}–${WINDOW_HOURS[1]} hours. 1:2:2 is about ${KA_HOURS[2]} hours and 1:4:4 is about ${KA_HOURS[4]} hours (King Arthur). 1:3:3, 1:2.5:2.5 and 1:5:5 have no hour figure; watch the starter. King Arthur tested 4, 8 and 12 hours, and that test is not the ready time this page shows for 1:1:1.`],
    ["How do I feed just enough for a recipe?", `Use Recipe + keep. King Arthur's example is 227 + 50 + 23 = 300 g, which comes out to ${built.starter} + ${built.flour} + ${built.water}.`],
    ["What rhythm should I use?", "At room temperature, about every 24 hours, or twice a day about every 12 hours. In the fridge, about once a week, then about 1–2 hours at room temperature after feeding."],
  ];
}

export function sourceParagraphs(lang) {
  const sample = feedTarget(180, 1);
  const built = feedRecipe(227, 50, 23);
  if (lang === "zh-cn") {
    return [
      `目标总量 T、比例 1:n:n 时，酸种是 T ÷ (1 + 2n)，面粉和水各是 n 倍酸种。现有酸种 S 时，面粉和水各是 n × S。食谱加留种时，总量是食谱需要 + 留种 + 额外损耗，酸种固定为留种，面粉和水平分剩下的重量。克数都四舍五入到整克。`,
      `King Arthur 2025-03-13 的喂养比例文章给出 180 克在 1:1:1、1:2:2、1:4:4 的分法（这里是 ${sample.starter} / ${sample.flour} / ${sample.water} 这一行），以及 4、8、12 小时的测试。`,
      `King Arthur 的喂养与维持食谱给出 50 + 50 + 50、大约 6–8 小时的成熟范围，以及大约 24 小时、每周、喂后大约 1–2 小时的节奏。2025-08-27 的时间表文章把 227 + 50 再加损耗收成 300 克，也就是 ${built.starter} + ${built.flour} + ${built.water}。`,
      `1:5:5 和更高的比例，King Arthur 没有给出小时数。2026-05-20 的时间表文章把放回冰箱前写成 “a few hours”，所以本页采用食谱页的大约 1–2 小时。`,
    ];
  }
  if (lang === "zh-tw") {
    return [
      `目標總量 T、比例 1:n:n 時，酸種是 T ÷ (1 + 2n)，麵粉和水各是 n 倍酸種。現有酸種 S 時，麵粉和水各是 n × S。食譜加留種時，總量是食譜需要 + 留種 + 額外耗損，酸種固定為留種，麵粉和水平分剩下的重量。克數都四捨五入到整克。`,
      `King Arthur 2025-03-13 的餵養比例文章給出 180 克在 1:1:1、1:2:2、1:4:4 的分法（這裡是 ${sample.starter} / ${sample.flour} / ${sample.water} 這一列），以及 4、8、12 小時的測試。`,
      `King Arthur 的餵養與維持食譜給出 50 + 50 + 50、大約 6–8 小時的成熟範圍，以及大約 24 小時、每週、餵後大約 1–2 小時的節奏。2025-08-27 的時間表文章把 227 + 50 再加耗損收成 300 克，也就是 ${built.starter} + ${built.flour} + ${built.water}。`,
      `1:5:5 和更高的比例，King Arthur 沒有給出小時數。2026-05-20 的時間表文章把放回冰箱前寫成 “a few hours”，所以本頁採用食譜頁的大約 1–2 小時。`,
    ];
  }
  return [
    `For a target total T at 1:n:n, starter is T ÷ (1 + 2n) and flour and water are each n times the starter. For starter on hand S, flour and water are each n × S. For a recipe, the total is recipe + keep + extra loss, the starter stays at the amount you keep, and flour and water split the rest. Each weight is rounded half-up to a whole gram.`,
    `King Arthur's 13 March 2025 feeding-ratio article gives the 180 g rows at 1:1:1, 1:2:2, and 1:4:4 (the ${sample.starter} / ${sample.flour} / ${sample.water} row here) and the 4, 8, and 12 hour test.`,
    `King Arthur's feeding-and-maintaining recipe gives 50 + 50 + 50, the about 6–8 hour ripe window, and the about-24-hour, weekly, and about 1–2 hour rhythm. The 27 August 2025 schedule article builds 227 + 50 plus loss, rounded to 300 g, which is ${built.starter} + ${built.flour} + ${built.water}.`,
    `King Arthur gives no hour figure for 1:5:5 or higher. The 20 May 2026 schedule article says “a few hours” before the fridge, which is why this page uses the recipe page's about 1–2 hours.`,
  ];
}

export function gapParagraphs(lang) {
  if (lang === "zh-cn") {
    return [
      "这里不算其他水合，也不算面粉种类或水温。室温更高会更快，但没有再给小时数。",
      "不会在这台设备上保存提醒或时间表。",
    ];
  }
  if (lang === "zh-tw") {
    return [
      "這裡不算其他水合，也不算麵粉種類或水溫。室溫更高會更快，但沒有再給小時數。",
      "不會在這台裝置上保存提醒或時間表。",
    ];
  }
  return [
    "This page does not cover other hydrations, flour type, or water temperature. Warmer rooms are faster, and it does not say by how many hours.",
    "It does not store a reminder or a schedule on this device.",
  ];
}

export const feedCopy = {
  en: {
    privacy: "What you type stays in this browser and is never sent.",
    limits: "Totals from 10 to 5,000 g. Starter at least 1 g and less than the target. Ratio 1:n:n with n from 1 to 20.",
    assume: "This assumes a 100% hydration starter (equal flour and water by weight).",
    quickLead: "A 1:n:n feed is starter, flour and water by weight, at 100% hydration (equal flour and water).",
    starterName: "starter",
    flourName: "flour",
    waterName: "water",
    modes: [
      ["target", "Target total"],
      ["hand", "Starter on hand"],
      ["recipe", "Recipe + keep"],
    ],
    target: "Target",
    ratio: "Ratio",
    starter: "Starter",
    recipe: "Recipe needs",
    keep: "Keep",
    extra: "Extra loss",
    fedAt: "Fed at",
    custom: "Custom",
    presets: ["1:1:1", "1:2:2", "1:4:4", "1:5:5"],
    openingTarget: "180",
    openingHand: "50",
    openingRecipe: "227",
    openingKeep: "50",
    openingExtra: "23",
    result: "Result",
    totalLabel: "Total",
    ratioLabel: "Ratio",
    under: "under",
    over: "over",
    diff: "Rounded total {actual} ({amount} {way} the {target} target).",
    window: "About 6–8 hours after feeding: {range}.",
    windowPlain: "About 6–8 hours after feeding.",
    about: "About {hours} hours after feeding ({clock}).",
    aboutPlain: "About {hours} hours after feeding.",
    noRange: "King Arthur gives no hour figure for this ratio. Watch the starter.",
    experiment: "A King Arthur test at about {f}°F / {c}°C was about {hours} hours ({clock}). Every starter is different.",
    higher: "King Arthur says a higher ratio can stretch the feeding interval, but gives no hour figure. Watch the starter.",
    timeFormat: "Enter a time like 08:00.",
    copy: "Copy result",
    copied: "Copied",
    copyFail: "Select the result text and copy it",
    print: "Print",
    explainTitle: "What 1:5:5 means",
    explain: "1:5:5 = 1 part starter, 5 parts flour, 5 parts water by weight.",
    volumeTitle: "Why not by volume",
    volume: "King Arthur: 1 cup of flour is 120 g and 1 cup of water is about 226 g, so cups are not a 1:1 substitute.",
    volumeLink: "Feeding and Maintaining Your Sourdough Starter",
    rhythmTitle: "Routine feeding rhythms",
    rhythm: "At room temperature, about every 24 hours, or twice a day about every 12 hours. In the fridge, about once a week, then about 1–2 hours at room temperature after feeding before it goes back. Warmer rooms go faster.",
    tableTitle: "Worked examples",
    tableHead: ["Feed", "Starter", "Flour", "Water", "Total"],
    howtoTitle: "How to use",
    steps: [
      "Pick Target total, Starter on hand, or Recipe + keep, then enter the grams. This page starts at 180 g and 1:1:1.",
      "Choose a Ratio — 1:1:1, 1:2:2, 1:4:4, 1:5:5, or Custom — or, in Recipe + keep, enter Recipe needs, Keep, and Extra loss.",
      "Read the Result, set Fed at if you want the clock times, then Copy result or Print.",
    ],
    exampleTitle: "Example",
    before: "Before",
    after: "After",
    faqTitle: "Questions",
    sourcesTitle: "Where the numbers come from",
    gapTitle: "What this does not cover",
    errors: {
      format: "Enter a number greater than 0, for example 180.",
      total: "Enter a total from 10 to 5,000 g, for example 180.",
      starter: "Enter at least 1 g of starter, or a larger total or a lower ratio.",
      less: "Starter must be less than the target total.",
      tooBig: "That feed would be over 5,000 g. Use less starter or a lower ratio.",
      ratio: "Enter a whole number from 1 to 20 for the ratio.",
    },
  },
  "zh-cn": {
    privacy: "你输入的内容只留在这个浏览器里，不会发送出去。",
    limits: "总量 10 到 5,000 克。酸种至少 1 克，且小于总量。比例 1:n:n，n 为 1 到 20。",
    assume: "这里按 100% 水合的酸种计算，面粉和水的重量相等。",
    quickLead: "1:n:n 是按重量计的酸种、面粉和水，按 100% 水合（面粉与水等重）。",
    starterName: "酸种",
    flourName: "面粉",
    waterName: "水",
    modes: [
      ["target", "目标总量"],
      ["hand", "现有酸种"],
      ["recipe", "食谱加留种"],
    ],
    target: "总量",
    ratio: "比例",
    starter: "酸种",
    recipe: "食谱需要",
    keep: "留种",
    extra: "额外损耗",
    fedAt: "喂的时间",
    custom: "自订",
    presets: ["1:1:1", "1:2:2", "1:4:4", "1:5:5"],
    openingTarget: "180",
    openingHand: "50",
    openingRecipe: "227",
    openingKeep: "50",
    openingExtra: "23",
    result: "结果",
    totalLabel: "合计",
    ratioLabel: "比例",
    under: "少",
    over: "多",
    diff: "四舍五入后合计 {actual}（比目标 {target}{way} {amount}）。",
    window: "喂养后大约 6–8 小时：{range}。",
    windowPlain: "喂养后大约 6–8 小时。",
    about: "喂养后大约 {hours} 小时（{clock}）。",
    aboutPlain: "喂养后大约 {hours} 小时。",
    noRange: "这个比例 King Arthur 没有给出小时数。请看酸种自己的变化。",
    experiment: "King Arthur 在大约 {f}°F / {c}°C 测过一次，大约 {hours} 小时（{clock}）。每个酸种都不一样。",
    higher: "King Arthur 说更高的比例可以拉长喂养间隔，但没有给出小时数。请看这个酸种自己的变化。",
    timeFormat: "请填时间，例如 08:00。",
    copy: "复制结果",
    copied: "已复制",
    copyFail: "请选中结果文字再复制",
    print: "打印",
    explainTitle: "1:5:5 是什么意思",
    explain: "1:5:5 = 1 份酸种、5 份面粉、5 份水，按重量。",
    volumeTitle: "为什么不用杯量",
    volume: "King Arthur：1 杯面粉是 120 克，1 杯水大约 226 克，所以杯不能当成 1:1。",
    volumeLink: "Feeding and Maintaining Your Sourdough Starter",
    rhythmTitle: "平时怎么喂",
    rhythm: "室温大约每 24 小时喂一次，或一天两次、大约隔 12 小时。冷藏大约每周一次，喂完后在室温放大约 1–2 小时再放回。室温更高会更快。",
    tableTitle: "算例",
    tableHead: ["喂法", "酸种", "面粉", "水", "合计"],
    howtoTitle: "怎么用",
    steps: [
      "先选目标总量、现有酸种或食谱加留种，再输入克数。本页一开始是 180 克、1:1:1。",
      "选比例：1:1:1、1:2:2、1:4:4、1:5:5 或自订；若用食谱加留种，就输入食谱需要、留种和额外损耗。",
      "看结果，需要时钟时间再设喂的时间，然后复制结果或打印。",
    ],
    exampleTitle: "例子",
    before: "换算前",
    after: "换算后",
    faqTitle: "常见问题",
    sourcesTitle: "这些数字从哪来",
    gapTitle: "这里不算哪些",
    errors: {
      format: "请输入大于 0 的数字，例如 180。",
      total: "总量请填 10 到 5,000 克，例如 180。",
      starter: "酸种至少填 1 克，或加大总量，或把比例调低。",
      less: "酸种必须小于总量。",
      tooBig: "这样喂出来会超过 5,000 克。请少放一点酸种，或把比例调低。",
      ratio: "比例请填 1 到 20 的整数。",
    },
  },
  "zh-tw": {
    privacy: "你輸入的內容只留在這個瀏覽器，不會送出去。",
    limits: "總量 10 到 5,000 克。酸種至少 1 克，且小於總量。比例 1:n:n，n 為 1 到 20。",
    assume: "這裡按 100% 水合的酸種計算，麵粉和水的重量相等。",
    quickLead: "1:n:n 是按重量計的酸種、麵粉和水，按 100% 水合（麵粉與水等重）。",
    starterName: "酸種",
    flourName: "麵粉",
    waterName: "水",
    modes: [
      ["target", "目標總量"],
      ["hand", "現有酸種"],
      ["recipe", "食譜加留種"],
    ],
    target: "總量",
    ratio: "比例",
    starter: "酸種",
    recipe: "食譜需要",
    keep: "留種",
    extra: "額外耗損",
    fedAt: "餵的時間",
    custom: "自訂",
    presets: ["1:1:1", "1:2:2", "1:4:4", "1:5:5"],
    openingTarget: "180",
    openingHand: "50",
    openingRecipe: "227",
    openingKeep: "50",
    openingExtra: "23",
    result: "結果",
    totalLabel: "合計",
    ratioLabel: "比例",
    under: "少",
    over: "多",
    diff: "四捨五入後合計 {actual}（比目標 {target}{way} {amount}）。",
    window: "餵養後大約 6–8 小時：{range}。",
    windowPlain: "餵養後大約 6–8 小時。",
    about: "餵養後大約 {hours} 小時（{clock}）。",
    aboutPlain: "餵養後大約 {hours} 小時。",
    noRange: "這個比例 King Arthur 沒有給出小時數。請看酸種自己的變化。",
    experiment: "King Arthur 在大約 {f}°F / {c}°C 測過一次，大約 {hours} 小時（{clock}）。每個酸種都不一樣。",
    higher: "King Arthur 說更高的比例可以拉長餵養間隔，但沒有給出小時數。請看這個酸種自己的變化。",
    timeFormat: "請填時間，例如 08:00。",
    copy: "複製結果",
    copied: "已複製",
    copyFail: "請選中結果文字再複製",
    print: "列印",
    explainTitle: "1:5:5 是什麼意思",
    explain: "1:5:5 = 1 份酸種、5 份麵粉、5 份水，按重量。",
    volumeTitle: "為什麼不用杯量",
    volume: "King Arthur：1 杯麵粉是 120 克，1 杯水大約 226 克，所以杯不能當成 1:1。",
    volumeLink: "Feeding and Maintaining Your Sourdough Starter",
    rhythmTitle: "平時怎麼餵",
    rhythm: "室溫大約每 24 小時餵一次，或一天兩次、大約隔 12 小時。冷藏大約每週一次，餵完後在室溫放大約 1–2 小時再放回。室溫更高會更快。",
    tableTitle: "算例",
    tableHead: ["餵法", "酸種", "麵粉", "水", "合計"],
    howtoTitle: "怎麼用",
    steps: [
      "先選目標總量、現有酸種或食譜加留種，再輸入克數。本頁一開始是 180 克、1:1:1。",
      "選比例：1:1:1、1:2:2、1:4:4、1:5:5 或自訂；若用食譜加留種，就輸入食譜需要、留種和額外耗損。",
      "看結果，需要時鐘時間再設餵的時間，然後複製結果或列印。",
    ],
    exampleTitle: "例子",
    before: "換算前",
    after: "換算後",
    faqTitle: "常見問題",
    sourcesTitle: "這些數字從哪來",
    gapTitle: "這裡不算哪些",
    errors: {
      format: "請輸入大於 0 的數字，例如 180。",
      total: "總量請填 10 到 5,000 克，例如 180。",
      starter: "酸種至少填 1 克，或加大總量，或把比例調低。",
      less: "酸種必須小於總量。",
      tooBig: "這樣餵出來會超過 5,000 克。請少放一點酸種，或把比例調低。",
      ratio: "比例請填 1 到 20 的整數。",
    },
  },
};
