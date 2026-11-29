import { CHART, convertOven, format1 } from "./oven.mjs";

const BBC = "https://www.bbcgoodfood.com/howto/guide/conversion-guides";
export { BBC };

function gasLine(result, lang) {
  const copy = ovenCopy[lang];
  if (!result.gas) return copy.noGas;
  const delta = result.gas.delta;
  const signed = delta === 0 ? "0" : `${delta > 0 ? "+" : "−"}${format1(Math.abs(delta))}`;
  return copy.gasLine
    .replace("{mark}", result.gas.label)
    .replace("{chart}", format1(result.gas.chartC))
    .replace("{entered}", format1(result.exactC))
    .replace("{delta}", signed);
}

export function presentOven(result, lang) {
  const copy = ovenCopy[lang];
  const heroUnit = result.parsed.unit === "c" && result.parsed.oven !== "fan" ? "f" : "c";
  const hero = heroUnit === "c" ? `${format1(result.exactC)}°C` : `${format1(result.exactF)}°F`;
  const other = heroUnit === "c" ? `${format1(result.exactF)}°F` : `${format1(result.exactC)}°C`;
  return {
    hero,
    other,
    gas: gasLine(result, lang),
    fan: `${format1(result.fanC)}°C / ${format1(result.fanF)}°F`,
    dial: `${result.dialC}°C`,
    chart: result.chart
      ? copy.chartLine
          .replace("{c}", format1(result.chart.c))
          .replace("{f}", result.chart.f == null ? copy.noChartF : `${result.chart.f}°F`)
          .replace("{fan}", format1(result.chart.fan))
          .replace("{mark}", result.chart.gas)
      : "",
    copyText: [hero, other, gasLine(result, lang), `${copy.fanLabel} ${format1(result.fanC)}°C / ${format1(result.fanF)}°F`].join(" · "),
  };
}

export function quickLines(lang) {
  const base = convertOven("350F");
  const row = CHART.find((item) => item.gas === "4");
  const copy = ovenCopy[lang];
  return [
    copy.quickLead
      .replace("{c}", format1(base.exactC))
      .replace("{chart}", format1(row.c)),
    copy.quickRows[0].replace("{c}", format1(row.c)).replace("{f}", String(row.f)).replace("{fan}", format1(row.fan)),
    copy.quickRows[1],
    copy.quickRows[2],
  ];
}

export function exampleRows(lang) {
  const base = convertOven("350F");
  const c180 = convertOven("180C");
  const gas4 = convertOven("gas mark 4");
  const gas3 = convertOven("gas mark 3");
  const fan = convertOven("fan 160");
  if (lang === "zh-cn") {
    return [
      ["350°F", `${format1(base.exactC)}°C（Gas Mark 4，−${format1(Math.abs(base.gas.delta))}°C；风扇 ${format1(base.fanC)}°C / ${format1(base.fanF)}°F；对照表 ${format1(base.chart.c)}°C）`],
      ["180°C", `${format1(c180.exactF)}°F（对照表 ${c180.chart.f}°F，Gas Mark 4）`],
      ["Gas Mark 4", `${format1(gas4.exactC)}°C／对照表 ${gas4.chart.f}°F（精确 ${format1(gas4.exactF)}°F）`],
      ["风扇 160", `传统烤箱 ${format1(fan.exactC)}°C`],
      ["500°F 和 90°C", "这个范围没有 Gas Mark"],
      ["Gas Mark 3", `${format1(gas3.exactC)}°C／${gas3.chart.f}°F`],
    ];
  }
  if (lang === "zh-tw") {
    return [
      ["350°F", `${format1(base.exactC)}°C（Gas Mark 4，−${format1(Math.abs(base.gas.delta))}°C；旋風 ${format1(base.fanC)}°C / ${format1(base.fanF)}°F；對照表 ${format1(base.chart.c)}°C）`],
      ["180°C", `${format1(c180.exactF)}°F（對照表 ${c180.chart.f}°F，Gas Mark 4）`],
      ["Gas Mark 4", `${format1(gas4.exactC)}°C／對照表 ${gas4.chart.f}°F（精確 ${format1(gas4.exactF)}°F）`],
      ["旋風 160", `傳統烤箱 ${format1(fan.exactC)}°C`],
      ["500°F 和 90°C", "這個範圍沒有 Gas Mark"],
      ["Gas Mark 3", `${format1(gas3.exactC)}°C／${gas3.chart.f}°F`],
    ];
  }
  return [
    ["350°F", `${format1(base.exactC)}°C (gas mark 4, −${format1(Math.abs(base.gas.delta))}°C; fan ${format1(base.fanC)}°C / ${format1(base.fanF)}°F; chart ${format1(base.chart.c)}°C)`],
    ["180°C", `${format1(c180.exactF)}°F (chart ${c180.chart.f}°F, gas mark 4)`],
    ["gas mark 4", `${format1(gas4.exactC)}°C / chart ${gas4.chart.f}°F (exact ${format1(gas4.exactF)}°F)`],
    ["fan 160", `conventional ${format1(fan.exactC)}°C`],
    ["500°F and 90°C", "No gas mark in this range"],
    ["gas mark 3", `${format1(gas3.exactC)}°C / ${gas3.chart.f}°F`],
  ];
}

export function faqEntries(lang) {
  const base = convertOven("350F");
  const c180 = convertOven("180C");
  if (lang === "zh-cn") {
    return [
      ["为什么 350°F 不是 180°C？", `精确换算是 ${format1(base.exactC)}°C。对照表把它写成 180°C。180°C 精确是 ${format1(c180.exactF)}°F，对照表写成 350°F。`],
      ["风扇烤箱要低多少？", "低 20°C，也就是 36°F。有的网站写成大约 25°F，本页不用那个数。"],
      ["Gas Mark 3 是多少？", "160°C，不是 170°C。"],
      ["为什么 500°F 和 90°C 没有 Gas Mark？", "对照表只覆盖 100°C 到 250°C。"],
      ["这是在校准我家的烤箱吗？", "不是。这是对照表换算，不是校准。"],
    ];
  }
  if (lang === "zh-tw") {
    return [
      ["為什麼 350°F 不是 180°C？", `精確換算是 ${format1(base.exactC)}°C。對照表把它寫成 180°C。180°C 精確是 ${format1(c180.exactF)}°F，對照表寫成 350°F。`],
      ["旋風烤箱要低多少？", "低 20°C，也就是 36°F。有的網站寫成大約 25°F，本頁不用那個數。"],
      ["Gas Mark 3 是多少？", "160°C，不是 170°C。"],
      ["為什麼 500°F 和 90°C 沒有 Gas Mark？", "對照表只覆蓋 100°C 到 250°C。"],
      ["這是在校準我家的烤箱嗎？", "不是。這是對照表換算，不是校準。"],
    ];
  }
  return [
    ["Why isn't 350°F equal to 180°C?", `The exact conversion is ${format1(base.exactC)}°C. The chart writes 180°C. 180°C is exactly ${format1(c180.exactF)}°F, and the chart writes 350°F.`],
    ["How much cooler is a fan oven?", "20°C, which is 36°F. Some sites say about 25°F. This page does not use that."],
    ["What is gas mark 3?", "160°C, not 170°C."],
    ["Why is there no gas mark for 500°F or 90°C?", "The chart covers 100°C to 250°C."],
    ["Is this a calibration of my oven?", "No. This is a chart conversion, not a calibration."],
  ];
}

export function sourceParagraphs(lang) {
  if (lang === "zh-cn") {
    return [
      "摄氏和华氏用公式 °C = (°F − 32) × 5/9。",
      "11 行的摄氏和风扇温度来自 BBC Good Food 换算指南。Gas Mark 1/2 到 9 的华氏列来自 Which? 和 Hoover 的对照（250°F 到 475°F）。这两处华氏是从检索摘要核对的，不是全文，而且都没有 Gas Mark 1/4 的华氏，所以本页只给出精确的 230°F。",
      "Tallyloft 把 Gas Mark 3 写成 170°C，也有人把风扇差写成大约 25°F。本页不用这两个数，因为它们和 BBC、Which?、Hoover 不一致。最近的 Gas Mark 如果距离相同，取较高的一档；四舍五入到 5 是本页的刻度显示。",
    ];
  }
  if (lang === "zh-tw") {
    return [
      "攝氏和華氏用公式 °C = (°F − 32) × 5/9。",
      "11 行的攝氏和旋風溫度來自 BBC Good Food 換算指南。Gas Mark 1/2 到 9 的華氏列來自 Which? 和 Hoover 的對照（250°F 到 475°F）。這兩處華氏是從檢索摘要核對的，不是全文，而且都沒有 Gas Mark 1/4 的華氏，所以本頁只給出精確的 230°F。",
      "Tallyloft 把 Gas Mark 3 寫成 170°C，也有人把旋風差寫成大約 25°F。本頁不用這兩個數，因為它們和 BBC、Which?、Hoover 不一致。最近的 Gas Mark 如果距離相同，取較高的一檔；四捨五入到 5 是本頁的刻度顯示。",
    ];
  }
  return [
    "Celsius and Fahrenheit use °C = (°F − 32) × 5/9.",
    "The 11-row Celsius and fan columns come from the BBC Good Food conversion guides. The chart Fahrenheit column, gas mark 1/2 at 250°F through gas mark 9 at 475°F, comes from Which? and Hoover. Those Fahrenheit figures were checked from search excerpts, not the full pages, and neither gives a Fahrenheit figure for gas mark 1/4, so this page shows only the exact 230°F.",
    "Tallyloft's gas mark 3 at 170°C, and a fan rule of about 25°F, are not used. They disagree with BBC, Which? and Hoover. If two gas marks are equally close, this page picks the higher mark. Rounding the dial to the nearest 5 is this site's display rule.",
  ];
}

export function gapParagraphs(lang) {
  if (lang === "zh-cn") {
    return [
      "这里不算真实烤箱和刻度差了多少，也不给一个校准数字。这是对照表换算，不是校准。",
      "不算空气炸锅或烧烤模式，也不改烹饪时间。",
    ];
  }
  if (lang === "zh-tw") {
    return [
      "這裡不算真實烤箱和刻度差了多少，也不給一個校準數字。這是對照表換算，不是校準。",
      "不算氣炸鍋或燒烤模式，也不改烹飪時間。",
    ];
  }
  return [
    "This page does not say how far a real oven runs off the dial, and it does not give a calibration number. This is a chart conversion, not a calibration.",
    "Air-fryer and grill modes are not covered, and neither are cook-time adjustments.",
  ];
}

export const ovenCopy = {
  en: {
    privacy: "What you type stays in this browser and is never sent.",
    limits: "Fahrenheit 100 to 600. Celsius 40 to 320. Gas mark 1/4 to 9.",
    quickLead: "350°F is {c}°C on this page (the chart writes {chart}°C, gas mark 4).",
    quickRows: [
      "Gas mark 4 is {c}°C / {f}°F / fan {fan}°C.",
      "A fan oven is 20°C (36°F) lower than a conventional oven.",
      "500°F and 90°C have no gas mark.",
    ],
    amount: "Amount",
    opening: "350",
    units: [
      ["f", "°F"],
      ["c", "°C"],
      ["gas", "Gas Mark"],
    ],
    ovens: [
      ["conventional", "Conventional oven"],
      ["fan", "Fan oven"],
    ],
    result: "Result",
    otherLabel: "Other scale",
    gasLabel: "Gas mark",
    fanLabel: "Fan oven",
    dialLabel: "Rounded to 5",
    chartLabel: "Chart",
    noGas: "No gas mark in this range",
    noChartF: "—",
    gasLine: "Gas mark {mark} (chart {chart}°C, you entered {entered}°C: {delta}°C)",
    chartLine: "Chart {c}°C, gas mark {mark}, fan {fan}°C, {f}",
    whyTitle: "Why 350°F is not 180°C",
    why: "350°F is exactly 176.7°C. The chart writes 180°C. 180°C is exactly 356°F. The chart writes 350°F.",
    chartTitle: "Gas mark chart",
    chartHead: ["Gas mark", "°C", "Fan °C", "Chart °F"],
    chartNote: "Gas mark 1/4 has no chart °F. The exact conversion of 110°C is 230°F.",
    tie: "If two gas marks are equally close, this page picks the higher mark.",
    copy: "Copy result",
    copied: "Copied",
    copyFail: "Select the result text and copy it",
    print: "Print",
    errors: {
      format: "Enter a temperature, for example 350.",
      f: "Enter a Fahrenheit temperature from 100 to 600, for example 350.",
      c: "Enter a Celsius temperature from 40 to 320, for example 180.",
      gas: "Enter a gas mark from 1/4 to 9, for example 4.",
    },
    howtoTitle: "How to use",
    steps: [
      "Enter an Amount in °F, °C or Gas Mark. This page starts at 350°F.",
      "Choose Conventional oven or Fan oven if the recipe is for a fan oven.",
      "Read the Result, then Copy result or Print.",
    ],
    exampleTitle: "Example",
    before: "Before",
    after: "After",
    faqTitle: "Questions",
    sourcesTitle: "Where the numbers come from",
    gapTitle: "What this does not cover",
    bbc: "BBC Good Food conversion guides",
  },
  "zh-cn": {
    privacy: "你输入的内容只留在这个浏览器里，不会发送出去。",
    limits: "华氏 100 到 600。摄氏 40 到 320。Gas Mark 1/4 到 9。",
    quickLead: "本页 350°F 是 {c}°C（对照表写 {chart}°C，Gas Mark 4）。",
    quickRows: [
      "Gas Mark 4 是 {c}°C／{f}°F／风扇 {fan}°C。",
      "风扇烤箱比传统烤箱低 20°C（36°F）。",
      "500°F 和 90°C 没有 Gas Mark。",
    ],
    amount: "温度",
    opening: "350",
    units: [
      ["f", "华氏"],
      ["c", "摄氏"],
      ["gas", "Gas Mark"],
    ],
    ovens: [
      ["conventional", "传统烤箱"],
      ["fan", "风扇烤箱"],
    ],
    result: "结果",
    otherLabel: "另一温标",
    gasLabel: "Gas Mark",
    fanLabel: "风扇烤箱",
    dialLabel: "四舍五入到 5",
    chartLabel: "对照表",
    noGas: "这个范围没有 Gas Mark",
    noChartF: "—",
    gasLine: "Gas Mark {mark}（对照表 {chart}°C，你输入的是 {entered}°C：{delta}°C）",
    chartLine: "对照表 {c}°C，Gas Mark {mark}，风扇 {fan}°C，{f}",
    whyTitle: "为什么 350°F 不是 180°C",
    why: "350°F 精确是 176.7°C。对照表写成 180°C。180°C 精确是 356°F。对照表写成 350°F。",
    chartTitle: "Gas Mark 对照表",
    chartHead: ["Gas Mark", "°C", "风扇 °C", "对照表 °F"],
    chartNote: "Gas Mark 1/4 没有对照表华氏。110°C 的精确换算是 230°F。",
    tie: "如果两个 Gas Mark 一样近，本页取较高的一档。",
    copy: "复制结果",
    copied: "已复制",
    copyFail: "请选中结果文字再复制",
    print: "打印",
    errors: {
      format: "请输入温度，例如 350。",
      f: "华氏请填 100 到 600，例如 350。",
      c: "摄氏请填 40 到 320，例如 180。",
      gas: "Gas Mark 请填 1/4 到 9，例如 4。",
    },
    howtoTitle: "怎么用",
    steps: [
      "输入温度，单位可以是华氏、摄氏或 Gas Mark。本页一开始是 350°F。",
      "如果食谱是给风扇烤箱用的，再选传统烤箱或风扇烤箱。",
      "看结果，然后复制结果或打印。",
    ],
    exampleTitle: "例子",
    before: "换算前",
    after: "换算后",
    faqTitle: "常见问题",
    sourcesTitle: "这些数字从哪来",
    gapTitle: "这里不算哪些",
    bbc: "BBC Good Food 换算指南",
  },
  "zh-tw": {
    privacy: "你輸入的內容只留在這個瀏覽器，不會送出去。",
    limits: "華氏 100 到 600。攝氏 40 到 320。Gas Mark 1/4 到 9。",
    quickLead: "本頁 350°F 是 {c}°C（對照表寫 {chart}°C，Gas Mark 4）。",
    quickRows: [
      "Gas Mark 4 是 {c}°C／{f}°F／旋風 {fan}°C。",
      "旋風烤箱比傳統烤箱低 20°C（36°F）。",
      "500°F 和 90°C 沒有 Gas Mark。",
    ],
    amount: "溫度",
    opening: "350",
    units: [
      ["f", "華氏"],
      ["c", "攝氏"],
      ["gas", "Gas Mark"],
    ],
    ovens: [
      ["conventional", "傳統烤箱"],
      ["fan", "旋風烤箱"],
    ],
    result: "結果",
    otherLabel: "另一溫標",
    gasLabel: "Gas Mark",
    fanLabel: "旋風烤箱",
    dialLabel: "四捨五入到 5",
    chartLabel: "對照表",
    noGas: "這個範圍沒有 Gas Mark",
    noChartF: "—",
    gasLine: "Gas Mark {mark}（對照表 {chart}°C，你輸入的是 {entered}°C：{delta}°C）",
    chartLine: "對照表 {c}°C，Gas Mark {mark}，旋風 {fan}°C，{f}",
    whyTitle: "為什麼 350°F 不是 180°C",
    why: "350°F 精確是 176.7°C。對照表寫成 180°C。180°C 精確是 356°F。對照表寫成 350°F。",
    chartTitle: "Gas Mark 對照表",
    chartHead: ["Gas Mark", "°C", "旋風 °C", "對照表 °F"],
    chartNote: "Gas Mark 1/4 沒有對照表華氏。110°C 的精確換算是 230°F。",
    tie: "如果兩個 Gas Mark 一樣近，本頁取較高的一檔。",
    copy: "複製結果",
    copied: "已複製",
    copyFail: "請選中結果文字再複製",
    print: "列印",
    errors: {
      format: "請輸入溫度，例如 350。",
      f: "華氏請填 100 到 600，例如 350。",
      c: "攝氏請填 40 到 320，例如 180。",
      gas: "Gas Mark 請填 1/4 到 9，例如 4。",
    },
    howtoTitle: "怎麼用",
    steps: [
      "輸入溫度，單位可以是華氏、攝氏或 Gas Mark。本頁一開始是 350°F。",
      "如果食譜是給旋風烤箱用的，再選傳統烤箱或旋風烤箱。",
      "看結果，然後複製結果或列印。",
    ],
    exampleTitle: "例子",
    before: "換算前",
    after: "換算後",
    faqTitle: "常見問題",
    sourcesTitle: "這些數字從哪來",
    gapTitle: "這裡不算哪些",
    bbc: "BBC Good Food 換算指南",
  },
};
