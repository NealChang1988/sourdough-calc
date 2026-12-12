import { breadAbout } from "./data/bread-about.mjs";
import { breads } from "./data/breads.mjs";
import { hydrationCopy, KEPT_HYDRATION } from "./data/hydration-notes.mjs";
import { OLD_BALL_COUNTS, pizzaStyles } from "./data/pizza.mjs";
import { CONTENT_LANGS, FAMILIES, LANGS, ui } from "./i18n.mjs";

const FEATURED_IDS = [
  "hydration-75",
  "hydration-70",
  "pizza-neapolitan",
  "bread-focaccia",
  "bread-bagel",
  "bread-country-sourdough",
];

function homePage() {
  const title = {};
  const h1 = {};
  const description = {};
  const intro = {};
  for (const lang of CONTENT_LANGS) {
    title[lang] = ui[lang].home.title;
    h1[lang] = ui[lang].home.h1;
    description[lang] = ui[lang].home.description;
    intro[lang] = ui[lang].home.intro;
  }
  return {
    id: "home",
    kind: "home",
    category: "home",
    slug: { en: "", "zh-cn": "", "zh-tw": "" },
    title,
    h1,
    description,
    intro,
    preset: {
      mode: "flour",
      flour: 500,
      hydration: 75,
      starter: 20,
      salt: 2,
      yeast: 0,
      balls: 4,
      gramsPerBall: 250,
    },
  };
}

function hubPages() {
  return ["hydration", "pizza", "bread", "starter", "salt"].map((category) => {
    const slug = {};
    const title = {};
    const h1 = {};
    const description = {};
    const intro = {};
    const faq = {};
    for (const lang of CONTENT_LANGS) {
      const hub = ui[lang].hubs[category];
      slug[lang] = hub.slug;
      title[lang] = hub.title;
      h1[lang] = hub.h1;
      description[lang] = hub.description;
      intro[lang] = Array.isArray(hub.intro) ? hub.intro : [hub.intro];
      if (hub.faq) faq[lang] = hub.faq;
    }
    return {
      id: `hub-${category}`,
      kind: "hub",
      category,
      slug,
      title,
      h1,
      description,
      intro,
      faq: Object.keys(faq).length ? faq : null,
      preset:
        category === "starter"
          ? { mode: "flour", flour: 500, hydration: 75, starter: 20, salt: 2, yeast: 0, balls: 4, gramsPerBall: 250 }
          : category === "salt"
            ? { mode: "flour", flour: 500, hydration: 70, starter: 20, salt: 2, yeast: 0, balls: 4, gramsPerBall: 250 }
            : category === "hydration"
              ? { mode: "flour", flour: 500, hydration: 70, starter: 20, salt: 2, yeast: 0, balls: 4, gramsPerBall: 250 }
              : null,
    };
  });
}

function hydrationSlug(lang, n) {
  if (lang === "en") return `${n}-hydration-sourdough-calculator`;
  if (lang === "zh-cn") return `${n}-shuihe-suanzhong-jisuanqi`;
  return `${n}-shuihe-suan-zhong-jisuan`;
}

export function nearestHydration(n) {
  return KEPT_HYDRATION.reduce((best, candidate) => {
    const bestDist = Math.abs(n - best);
    const dist = Math.abs(n - candidate);
    if (dist < bestDist || (dist === bestDist && candidate < best)) return candidate;
    return best;
  });
}

function hydrationPages() {
  return KEPT_HYDRATION.map((n) => {
    const copy = hydrationCopy[n];
    const sharedTitle = {
      en: `${n}% Hydration Sourdough Calculator`,
      "zh-cn": `${n}% 水合酸种计算器`,
      "zh-tw": `${n}% 水合酸種計算`,
    };
    const title =
      n === 75
        ? {
            en: "75% Sourdough Hydration Calculator — Editable Ratio, Online",
            "zh-cn": "75% 酸种水合计算器 — 可改比例、在线计算",
            "zh-tw": "75% 酸種水合計算機 — 可改比例、線上計算",
          }
        : sharedTitle;
    const h1 =
      n === 75
        ? {
            en: "75% Sourdough Hydration Calculator",
            "zh-cn": "75% 酸种水合计算器",
            "zh-tw": "75% 酸種水合計算機",
          }
        : sharedTitle;
    return {
      id: `hydration-${n}`,
      kind: "tool",
      category: "hydration",
      slug: {
        en: hydrationSlug("en", n),
        "zh-cn": hydrationSlug("zh-cn", n),
        "zh-tw": hydrationSlug("zh-tw", n),
      },
      title,
      h1,
      description: copy.description,
      intro: {
        en: [copy.intro.en],
        "zh-cn": [copy.intro["zh-cn"]],
        "zh-tw": [copy.intro["zh-tw"]],
      },
      preset: {
        mode: "flour",
        flour: 500,
        hydration: n,
        starter: 20,
        salt: 2,
        yeast: 0,
        balls: 4,
        gramsPerBall: 250,
      },
      adjust: copy.adjust ?? null,
      faq: copy.faq ?? null,
      neighbor: n,
    };
  });
}

function pizzaSlug(lang, style) {
  return lang === "en" ? style.slug.en : style.slug.zh;
}

function pizzaBallSlug(lang, style, balls) {
  if (lang === "en") return `${style.slug.en}-${balls}-${balls === 1 ? "ball" : "balls"}`;
  return `${style.slug.zh}-${balls}-qiu`;
}

function pizzaPages() {
  return pizzaStyles.map((style) => {
    const title = {
      en: style.name.en,
      "zh-cn": style.name["zh-cn"],
      "zh-tw": style.name["zh-tw"],
    };
    const intro = {};
    for (const lang of CONTENT_LANGS) {
      const gap = lang === "en" ? " " : "";
      intro[lang] = [`${style.method[lang]}${gap}${style.ballsNote[lang]}`];
      if (style.ounceNote?.[lang]) intro[lang].push(style.ounceNote[lang]);
    }
    return {
      id: `pizza-${style.id}`,
      kind: "tool",
      category: "pizza",
      styleId: style.id,
      slug: {
        en: pizzaSlug("en", style),
        "zh-cn": pizzaSlug("zh-cn", style),
        "zh-tw": pizzaSlug("zh-tw", style),
      },
      title,
      h1: title,
      description: style.about,
      intro,
      preset: {
        mode: "balls",
        flour: 500,
        hydration: style.hydration,
        starter: style.starter,
        salt: style.salt,
        yeast: style.yeast,
        balls: 4,
        gramsPerBall: style.ballGrams,
      },
    };
  });
}

const BALL_PRESET = {
  ciabatta: [4, 228],
  brioche: [1, 614],
  "rye-loaf": [1, 825],
  pita: [8, 82],
  "dinner-rolls": [10, 84],
  "whole-wheat-loaf": [1, 896],
  "english-muffins": [8, 82],
  "cinnamon-rolls": [8, 101],
  "hamburger-buns": [9, 92],
  croissant: [8, 97],
  "no-knead": [1, 902],
  challah: [1, 792],
  "soft-pretzels": [8, 100],
  naan: [4, 168],
  "multigrain-loaf": [1, 907],
  "sourdough-bagels": [8, 107.5],
  "skillet-bread": [1, 684],
  "garlic-knots": [20, 33.34],
  calzone: [4, 206],
  "kaiser-rolls": [10, 80.45],
  breadsticks: [16, 41.2],
  lavash: [4, 153.9],
  "rye-sourdough": [1, 977.4],
  bialy: [10, 79.3],
  "hoagie-rolls": [8, 103],
  "pane-toscano": [1, 960],
  "spelt-sourdough": [1, 980],
  "sandwich-loaf": [1, 840],
  "hot-dog-buns": [10, 82.55],
  "pullman-loaf": [1, 845],
  "sourdough-focaccia": [1, 1012.5],
  "whole-wheat-sourdough": [1, 1046],
  "overnight-white": [1, 871.3],
  "soft-rolls": [12, 70],
  "sourdough-sandwich": [1, 940],
  "sourdough-baguette": [4, 237.5],
  "seeded-sourdough": [1, 1021],
  "high-hydration-sourdough": [1, 1035],
  "olive-sourdough": [1, 970],
  miche: [1, 1950],
  "sourdough-ciabatta": [4, 255.3],
  "poolish-baguette": [4, 254],
  "low-hydration-sourdough": [1, 920],
  "pain-de-campagne": [1, 995],
  "sourdough-rolls": [8, 117.5],
  "sourdough-pizza": [5, 192.5],
  "hard-rolls": [8, 100.5],
  batard: [1, 980],
  "sourdough-pita": [8, 93.4],
  ficelle: [4, 172.8],
  schiacciata: [1, 863],
  "pane-pugliese": [1, 990],
  filone: [1, 853.5],
  "spelt-loaf": [1, 864],
};

// New breads stay out of older pages' related lists so those pages keep the same four links.
const ADDED_BREADS = new Set(["bread-croissant"]);

function breadPages() {
  return breads.map((item) => {
    const title = {
      en: `${item.name.en} Baker's Percentage`,
      "zh-cn": `${item.name["zh-cn"]}烘焙百分比`,
      "zh-tw": `${item.name["zh-tw"]}烘焙百分比`,
    };
    const about = breadAbout[item.id];
    if (!about?.en || !about["zh-cn"] || !about["zh-tw"]) throw new Error(`missing bread description ${item.id}`);
    const description = { en: about.en, "zh-cn": about["zh-cn"], "zh-tw": about["zh-tw"] };
    const intro = {
      en: [about.en],
      "zh-cn": [about["zh-cn"]],
      "zh-tw": [about["zh-tw"]],
    };
    return {
      id: `bread-${item.id}`,
      kind: "tool",
      category: item.id === "pizza-dough" ? "pizza" : "bread",
      family: item.family,
      slug: {
        en: item.slug.en,
        "zh-cn": item.slug.zh,
        "zh-tw": item.slug.zhTw || item.slug.zh,
      },
      title,
      h1: title,
      description,
      intro,
      preset: {
        mode: "flour",
        flour: item.flour,
        hydration: item.hydration,
        starter: item.starter,
        salt: item.salt,
        yeast: item.yeast,
        balls: BALL_PRESET[item.id]?.[0] ?? 4,
        gramsPerBall: BALL_PRESET[item.id]?.[1] ?? 250,
      },
    };
  });
}

function cupsPage() {
  const h1 = {
    en: "Grams to Cups Converter",
    "zh-cn": "克转杯换算器",
    "zh-tw": "克轉杯換算器",
  };
  return {
    id: "cups",
    kind: "convert",
    category: "convert",
    slug: {
      en: "grams-to-cups-converter",
      "zh-cn": "ke-zhuan-bei-huansuanqi",
      "zh-tw": "ke-zhuan-bei-huansuan",
    },
    title: {
      en: "Grams to Cups and Cups to Grams Converter",
      "zh-cn": h1["zh-cn"],
      "zh-tw": h1["zh-tw"],
    },
    h1,
    description: {
      en: "US, metric, and UK cup weights for flour, sugar, butter, water, and other baking ingredients.",
      "zh-cn": "用美制杯、公制杯或英制杯，换算面粉、细砂糖、黄油、水和其它烘焙食材。",
      "zh-tw": "用美制杯、公制杯或英制杯，換算麵粉、細砂糖、奶油、水和其它烘焙食材。",
    },
    intro: {
      en: [
        "Convert grams and cups for one baking ingredient, including spoons, milliliters, and ounces.",
      ],
      "zh-cn": ["把单一种烘焙食材从克换算成量杯，或从量杯换算成克，并同时列出汤匙、茶匙、毫升和重量盎司。"],
      "zh-tw": ["把單一種類的烘焙食材從克換算成量杯，或從量杯換算成克，並一併列出湯匙、茶匙、毫升與重量盎司。"],
    },
  };
}

function scalePage() {
  return {
    id: "scale",
    kind: "scale",
    category: "convert",
    slug: {
      en: "recipe-scaler",
      "zh-cn": "shipu-suofang",
      "zh-tw": "shipu-suofang",
    },
    title: {
      en: "Recipe Scaler: Scale a Recipe by Servings or Pan Size",
      "zh-cn": "食谱缩放：按份数或烤模大小调整份量",
      "zh-tw": "食譜縮放：依份數或烤模大小調整份量",
    },
    h1: {
      en: "Recipe Scaler",
      "zh-cn": "食谱份量缩放器",
      "zh-tw": "食譜份量縮放器",
    },
    description: {
      en: "Scale a recipe up or down by a multiplier, servings or pan size. Paste your ingredients; nothing leaves your browser.",
      "zh-cn": "按倍数、份数或烤模大小放大缩小食谱。贴上食材即可，内容不会离开你的浏览器。",
      "zh-tw": "依倍數、份數或烤模大小放大縮小食譜。貼上食材即可，內容不會離開你的瀏覽器。",
    },
    intro: {
      en: ["Scale a recipe by a multiplier, by servings or by pan size."],
      "zh-cn": ["按倍数、份数或烤模大小缩放食谱。"],
      "zh-tw": ["依倍數、份數或烤模大小縮放食譜。"],
    },
  };
}

function ovenPage() {
  return {
    id: "oven",
    kind: "oven",
    category: "convert",
    slug: {
      en: "oven-temperature-converter",
      "zh-cn": "kaoxiang-wendu-huansuan",
      "zh-tw": "kaoxiang-wendu-huansuan",
    },
    title: {
      en: "Oven Temperature Converter: °F, °C, Gas Mark and Fan Oven",
      "zh-cn": "烤箱温度换算：华氏、摄氏、Gas Mark 与风扇烤箱",
      "zh-tw": "烤箱溫度換算：華氏、攝氏、Gas Mark 與旋風烤箱",
    },
    h1: {
      en: "Oven Temperature Converter",
      "zh-cn": "烤箱温度换算器",
      "zh-tw": "烤箱溫度換算器",
    },
    description: {
      en: "Convert oven temperatures between °F, °C, gas mark and fan oven, with a full chart.",
      "zh-cn": "华氏、摄氏、Gas Mark 和风扇烤箱的温度换算，附完整对照表。",
      "zh-tw": "華氏、攝氏、Gas Mark 和旋風烤箱的溫度換算，附完整對照表。",
    },
    intro: {
      en: ["Convert oven temperatures between °F, °C, gas mark and fan oven."],
      "zh-cn": ["在华氏、摄氏、Gas Mark 和风扇烤箱之间换算温度。"],
      "zh-tw": ["在華氏、攝氏、Gas Mark 和旋風烤箱之間換算溫度。"],
    },
  };
}

function flourPage() {
  return {
    id: "flour",
    kind: "flour",
    category: "convert",
    slug: {
      en: "cups-to-grams-flour",
      "zh-cn": "bei-zhuan-ke-mianfen",
      "zh-tw": "bei-zhuan-ke-mianfen",
    },
    title: {
      en: "1 Cup of Flour in Grams (and Grams to Cups)",
      "zh-cn": "一杯面粉多少克？面粉杯与克互换",
      "zh-tw": "一杯麵粉幾克？麵粉杯與克互換",
    },
    h1: {
      en: "Flour Cups to Grams Converter",
      "zh-cn": "面粉的杯转克换算器",
      "zh-tw": "麵粉的杯轉克換算器",
    },
    description: {
      en: "1 US cup of all-purpose flour is 120 g. Convert flour from cups to grams and grams to cups, with other sources' numbers.",
      "zh-cn": "1 美制杯中筋面粉是 120 克。面粉杯换克、克换杯，并列出其他来源的数字。",
      "zh-tw": "1 美制杯中筋麵粉是 120 克。麵粉杯換克、克換杯，並列出其他來源的數字。",
    },
    intro: {
      en: ["Convert flour between cups and grams, for all-purpose, bread and whole wheat flour."],
      "zh-cn": ["把中筋、高筋和全麦面粉，在杯和克之间换算。"],
      "zh-tw": ["把中筋、高筋和全麥麵粉，在杯和克之間換算。"],
    },
  };
}

function sugarPage() {
  return {
    id: "sugar",
    kind: "sugar",
    category: "convert",
    slug: {
      en: "cups-to-grams-sugar",
      "zh-cn": "bei-zhuan-ke-tang",
      "zh-tw": "bei-zhuan-ke-tang",
    },
    title: {
      en: "1 Cup of Sugar in Grams (Granulated, Brown, Powdered)",
      "zh-cn": "一杯糖多少克？细砂糖、红糖、糖粉杯转克",
      "zh-tw": "一杯糖幾克？細砂糖、紅糖、糖粉杯轉克",
    },
    h1: {
      en: "Sugar Cups to Grams Converter",
      "zh-cn": "糖的杯转克换算器",
      "zh-tw": "糖的杯轉克換算器",
    },
    description: {
      en: "1 US cup of granulated sugar is 200 g. Convert cups, tablespoons and grams for white, brown and powdered sugar.",
      "zh-cn": "1 美制杯细砂糖是 200 克。换算细砂糖、红糖和糖粉的杯、汤匙和克。",
      "zh-tw": "1 美制杯細砂糖是 200 克。換算細砂糖、紅糖和糖粉的杯、湯匙和克。",
    },
    intro: {
      en: ["Convert sugar between cups, tablespoons and grams, for granulated, packed brown and unsifted powdered sugar."],
      "zh-cn": ["把细砂糖、压实红糖和未过筛糖粉，在杯、汤匙和克之间换算。"],
      "zh-tw": ["把細砂糖、壓實紅糖和未過篩糖粉，在杯、湯匙和克之間換算。"],
    },
  };
}

function feedPage() {
  return {
    id: "feed",
    kind: "feed",
    category: "starter",
    slug: {
      en: "sourdough-starter-feeding-calculator",
      "zh-cn": "suanzhong-weiyang-jisuanqi",
      "zh-tw": "suan-zhong-weiyang-jisuan",
    },
    title: {
      en: "Sourdough Starter Feeding Calculator and Schedule (1:1:1, 1:5:5)",
      "zh-cn": "酸种喂养计算器：比例 1:1:1、1:5:5 与时间",
      "zh-tw": "酸種餵養計算器：比例 1:1:1、1:5:5 與時間",
    },
    h1: {
      en: "Sourdough Starter Feeding Calculator",
      "zh-cn": "酸种喂养计算器",
      "zh-tw": "酸種餵養計算器",
    },
    description: {
      en: "How much flour and water to feed your sourdough starter at 1:1:1, 1:2:2 or 1:5:5, or to build an exact amount, with a ripe-time window.",
      "zh-cn": "酸种按 1:1:1、1:2:2、1:5:5 喂养要加多少面粉和水，或喂到刚好需要的量，并给出成熟时间范围。",
      "zh-tw": "酸種按 1:1:1、1:2:2、1:5:5 餵養要加多少麵粉和水，或餵到剛好需要的量，並給出成熟時間範圍。",
    },
    intro: {
      en: ["Work out how much flour and water to add when you feed a sourdough starter."],
      "zh-cn": ["算出喂养酸种时要加多少面粉和水。"],
      "zh-tw": ["算出餵養酸種時要加多少麵粉和水。"],
    },
  };
}

function spoonsPage() {
  return {
    id: "spoons",
    kind: "spoons",
    category: "convert",
    slug: {
      en: "tablespoons-teaspoons-to-grams",
      "zh-cn": "tangchi-chachi-zhuan-ke",
      "zh-tw": "tangchi-chachi-zhuan-ke",
    },
    title: {
      en: "Tablespoons to Grams (and Teaspoons to Grams) by Ingredient",
      "zh-cn": "汤匙、茶匙换算成克（各种食材）",
      "zh-tw": "湯匙、茶匙換算成克（各種食材）",
    },
    h1: {
      en: "Tablespoons and Teaspoons to Grams",
      "zh-cn": "汤匙、茶匙转克换算器",
      "zh-tw": "湯匙、茶匙轉克換算器",
    },
    description: {
      en: "Tablespoons and teaspoons to grams for flour, sugar, butter, honey, salt and more, with US and metric spoons.",
      "zh-cn": "面粉、糖、黄油、蜂蜜、盐等食材的汤匙、茶匙换算成克，含美制和公制汤匙。",
      "zh-tw": "麵粉、糖、奶油、蜂蜜、鹽等食材的湯匙、茶匙換算成克，含美制和公制湯匙。",
    },
    intro: {
      en: ["Pick an ingredient and convert tablespoons, teaspoons and grams."],
      "zh-cn": ["选一种食材，就能在汤匙、茶匙和克之间换算。"],
      "zh-tw": ["選一種食材，就能在湯匙、茶匙和克之間換算。"],
    },
  };
}

function butterPage() {
  return {
    id: "butter",
    kind: "butter",
    category: "convert",
    slug: {
      en: "butter-conversion",
      "zh-cn": "huangyou-huansuan",
      "zh-tw": "naiyou-huansuan",
    },
    title: {
      en: "Butter in Grams: Stick, Cup and Tablespoon Converter",
      "zh-cn": "黄油多少克？一条、半杯、一汤匙黄油换算",
      "zh-tw": "奶油幾克？一條、半杯、一湯匙奶油換算",
    },
    h1: {
      en: "Butter Converter: Sticks, Cups and Tablespoons to Grams",
      "zh-cn": "黄油换算器：条、杯、汤匙转克",
      "zh-tw": "奶油換算器：條、杯、湯匙轉克",
    },
    description: {
      en: "One US stick of butter is 4 oz, 8 tablespoons or 1/2 cup: 113 g. Convert sticks, cups, tablespoons and grams.",
      "zh-cn": "一条黄油是 4 盎司、8 汤匙、半杯：113 克。换算条、杯、汤匙和克。",
      "zh-tw": "一條奶油是 4 盎司、8 湯匙、半杯：113 克。換算條、杯、湯匙和克。",
    },
    intro: {
      en: ["One US stick of butter is 4 oz (113 g), 8 tablespoons, or half a cup."],
      "zh-cn": ["一条美制黄油是 4 盎司（113 克）、8 汤匙，也就是半杯。"],
      "zh-tw": ["一條美制奶油是 4 盎司（113 克）、8 湯匙，也就是半杯。"],
    },
  };
}

function assertPages(list) {
  const ids = new Set();
  const slugs = { en: new Set(), "zh-cn": new Set(), "zh-tw": new Set() };
  const titles = { en: new Set(), "zh-cn": new Set(), "zh-tw": new Set() };
  for (const page of list) {
    if (ids.has(page.id)) throw new Error(`duplicate id ${page.id}`);
    ids.add(page.id);
    for (const lang of CONTENT_LANGS) {
      const slug = page.slug[lang];
      if (!/^[a-z0-9-]*$/.test(slug)) throw new Error(`bad slug ${page.id} ${lang} ${slug}`);
      if (slugs[lang].has(slug)) throw new Error(`duplicate slug ${lang} ${slug}`);
      slugs[lang].add(slug);
      for (const field of ["title", "h1", "description"]) {
        const value = page[field][lang];
        if (!value || !value.trim()) throw new Error(`missing ${field} ${page.id} ${lang}`);
      }
      const paragraphs = page.intro[lang];
      const minIntro = page.kind === "feed" || page.kind === "scale" ? 12 : page.kind === "butter" || page.kind === "spoons" || page.kind === "sugar" || page.kind === "flour" || page.kind === "oven" ? 20 : 40;
      if (!paragraphs?.length || paragraphs.some((p) => p.trim().length < minIntro)) {
        throw new Error(`short intro ${page.id} ${lang}`);
      }
      if (titles[lang].has(page.title[lang])) throw new Error(`duplicate title ${lang} ${page.title[lang]}`);
      titles[lang].add(page.title[lang]);
      if (
        page.kind !== "hub" &&
        page.category !== "bread" &&
        page.id !== "bread-pizza-dough" &&
        page.description[lang] === page.intro[lang].join(" ")
      ) {
        throw new Error(`description copies intro ${page.id} ${lang}`);
      }
    }
    if (page.kind === "home" || page.kind === "tool") {
      const preset = page.preset;
      for (const key of ["hydration", "starter", "salt", "yeast", "flour", "balls", "gramsPerBall"]) {
        if (!Number.isFinite(preset[key]) || preset[key] < 0) throw new Error(`bad preset ${page.id} ${key}`);
      }
      if (preset.mode === "flour" && !(preset.flour > 0)) throw new Error(`bad flour ${page.id}`);
      if (preset.mode === "balls" && (!(preset.balls > 0) || !(preset.gramsPerBall > 0))) {
        throw new Error(`bad balls ${page.id}`);
      }
    }
  }
  const tools = list.filter((page) => page.kind === "tool");
  const expectedTools = KEPT_HYDRATION.length + pizzaStyles.length + breads.length;
  if (tools.length !== expectedTools) throw new Error(`long-tail count ${tools.length}`);
  for (const id of FEATURED_IDS) {
    if (!ids.has(id)) throw new Error(`missing featured ${id}`);
  }
}

export const pages = [
  homePage(),
  ...hubPages(),
  ...hydrationPages(),
  ...pizzaPages(),
  ...breadPages(),
  cupsPage(),
  butterPage(),
  spoonsPage(),
  feedPage(),
  sugarPage(),
  flourPage(),
  ovenPage(),
  scalePage(),
];

assertPages(pages);

const byId = new Map(pages.map((page) => [page.id, page]));

export function featuredPages() {
  return FEATURED_IDS.map((id) => byId.get(id));
}

export function hubGroups(hub, lang) {
  const tools = pages.filter((page) => page.kind === "tool" && page.category === hub.category);
  if (hub.category === "pizza") {
    return [{ title: "", pages: tools }];
  }
  if (hub.category === "bread") {
    return FAMILIES.map((family) => ({
      title: ui[lang].families[family],
      pages: tools.filter((page) => page.family === family),
    })).filter((group) => group.pages.length > 0);
  }
  return [{ title: "", pages: tools }];
}

function nearest(page, candidates, limit) {
  return candidates
    .filter((item) => item.id !== page.id)
    .sort((a, b) => Math.abs(a.neighbor - page.neighbor) - Math.abs(b.neighbor - page.neighbor) || a.neighbor - b.neighbor)
    .slice(0, limit);
}

export function relatedPages(page) {
  if (page.kind === "home") return featuredPages();
  if (page.kind !== "tool") return [];
  const tools = pages.filter((item) => item.kind === "tool");
  if (page.category === "hydration") {
    return nearest(
      page,
      tools.filter((item) => item.category === page.category),
      4,
    );
  }
  if (page.category === "pizza") {
    const styles = tools.filter((item) => item.category === "pizza" && item.id !== page.id);
    const index = styles.findIndex((item) => item.id > page.id);
    const start = index === -1 ? 0 : index;
    return styles.slice(start).concat(styles.slice(0, start)).slice(0, 4);
  }
  if (page.category === "bread") {
    const family = tools.filter(
      (item) =>
        item.family === page.family &&
        item.id !== page.id &&
        (ADDED_BREADS.has(page.id) || !ADDED_BREADS.has(item.id)),
    );
    const index = family.findIndex((item) => item.id > page.id);
    const start = index === -1 ? 0 : index;
    const ordered = family.slice(start).concat(family.slice(0, start));
    return ordered.slice(0, 4);
  }
  return [];
}

export function toolCount() {
  return pages.filter((page) => page.kind === "tool").length;
}

function langPath(lang, slug) {
  if (!slug) return `/${lang}/`;
  return `/${lang}/${slug}/`;
}

const STARTER_PERCENTS = [10, 15, 20, 25, 30, 35, 40];
const SALT_PERCENTS = [1.5, 1.8, 2, 2.2, 2.5, 3];

function starterSlug(lang, n) {
  if (lang === "en") return `${n}-percent-sourdough-starter`;
  if (lang === "zh-cn") return `${n}-suanzhong-bili`;
  return `${n}-suan-zhong-bili`;
}

function saltSlug(lang, n) {
  const bit = String(n).replace(".", "-");
  return lang === "en" ? `${bit}-salt-bakers-percentage` : `${bit}-yan-baifenbi`;
}

// Each pair was the same dough on two URLs. The kept id is the stronger search phrase.
const MERGED_BREADS = [
  {
    to: "bread-sourdough-sandwich",
    from: {
      en: "sandwich-sourdough-bakers-percentage",
      "zh-cn": "suanzhong-tusi",
      "zh-tw": "suanzhong-tusi",
    },
  },
  {
    to: "bread-country-sourdough",
    from: {
      en: "boule-bakers-percentage",
      "zh-cn": "yuanxing-suanzhong",
      "zh-tw": "yuanxing-suanzhong",
    },
  },
];

function legacyRules(lang) {
  const rules = [];
  for (let n = 60; n <= 90; n += 1) {
    const target = nearestHydration(n);
    if (target === n) continue;
    rules.push({
      from: langPath(lang, hydrationSlug(lang, n)),
      to: langPath(lang, hydrationSlug(lang, target)),
    });
  }
  for (const style of pizzaStyles) {
    for (const balls of OLD_BALL_COUNTS) {
      rules.push({
        from: langPath(lang, pizzaBallSlug(lang, style, balls)),
        to: langPath(lang, pizzaSlug(lang, style)),
      });
    }
  }
  for (const n of STARTER_PERCENTS) {
    rules.push({
      from: langPath(lang, starterSlug(lang, n)),
      to: langPath(lang, ui[lang].hubs.starter.slug),
    });
  }
  for (const n of SALT_PERCENTS) {
    rules.push({
      from: langPath(lang, saltSlug(lang, n)),
      to: langPath(lang, ui[lang].hubs.salt.slug),
    });
  }
  for (const merged of MERGED_BREADS) {
    const target = byId.get(merged.to);
    rules.push({
      from: langPath(lang, merged.from[lang]),
      to: langPath(lang, target.slug[lang]),
    });
  }
  return rules;
}

function englishPath(page) {
  return langPath("en", page.slug.en || "");
}

export function redirectRules() {
  const rules = legacyRules("en");
  const toEnglish = new Map();
  for (const page of pages) {
    for (const lang of ["zh-cn", "zh-tw"]) {
      toEnglish.set(langPath(lang, page.slug[lang] || ""), englishPath(page));
    }
  }
  for (const lang of ["zh-cn", "zh-tw"]) {
    const legacy = legacyRules(lang);
    const legacyFrom = new Set(legacy.map((rule) => rule.from));
    for (const rule of legacy) {
      const to = toEnglish.get(rule.to);
      if (!to) throw new Error(`no English target for ${rule.to}`);
      rules.push({ from: rule.from, to });
    }
    for (const page of pages) {
      const from = langPath(lang, page.slug[lang] || "");
      if (legacyFrom.has(from)) throw new Error(`live Chinese URL is also a legacy redirect ${from}`);
      rules.push({ from, to: englishPath(page) });
    }
  }
  return rules;
}

export function staticRedirects() {
  const rules = [{ from: "/", to: "/en/", status: 302 }];
  for (const rule of redirectRules()) {
    rules.push({ from: rule.from, to: rule.to, status: 301 });
    const bare = rule.from.replace(/\/$/, "");
    if (bare !== rule.from) rules.push({ from: bare, to: rule.to, status: 301 });
  }
  return rules;
}

function assertRedirects() {
  const live = new Set();
  for (const page of pages) {
    for (const lang of LANGS) live.add(langPath(lang, page.slug[lang] || ""));
  }
  const seen = new Set();
  for (const rule of redirectRules()) {
    if (rule.from === rule.to) throw new Error(`redirect loop ${rule.from}`);
    if (seen.has(rule.from)) throw new Error(`duplicate redirect ${rule.from}`);
    seen.add(rule.from);
    if (!live.has(rule.to)) throw new Error(`redirect target missing ${rule.to}`);
    if (live.has(rule.from)) throw new Error(`redirect source is still a page ${rule.from}`);
    if (rule.from.startsWith("/zh-") && !rule.to.startsWith("/en/")) {
      throw new Error(`Chinese redirect does not land on English ${rule.from} -> ${rule.to}`);
    }
  }
}

assertRedirects();

function linkFor(page, lang) {
  return { href: langPath(lang, page.slug[lang] || ""), label: page.h1[lang] };
}

export function navModel(lang = "en") {
  const hydrationHub = byId.get("hub-hydration");
  const pizzaHub = byId.get("hub-pizza");
  const breadHub = byId.get("hub-bread");
  const starterHub = byId.get("hub-starter");
  const saltHub = byId.get("hub-salt");
  const hydrationTools = pages.filter((page) => page.kind === "tool" && page.category === "hydration");
  const cupIds = ["cups", "butter", "spoons", "feed", "sugar", "flour", "oven", "scale"];
  return {
    brand: "DoughCalc",
    home: langPath(lang, ""),
    items: [
      {
        type: "menu",
        label: ui[lang].categories.hydration,
        groups: [{ title: "", links: [linkFor(hydrationHub, lang), ...hydrationTools.map((page) => linkFor(page, lang))] }],
      },
      {
        type: "menu",
        label: ui[lang].categories.pizza,
        groups: hubGroups(pizzaHub, lang).map((group) => ({
          title: group.title,
          links: [linkFor(pizzaHub, lang), ...group.pages.map((page) => linkFor(page, lang))],
        })),
      },
      {
        type: "menu",
        label: ui[lang].categories.bread,
        groups: [
          { title: "", links: [linkFor(breadHub, lang)] },
          ...hubGroups(breadHub, lang).map((group) => ({
            title: group.title,
            links: group.pages.map((page) => linkFor(page, lang)),
          })),
        ],
      },
      { type: "link", href: langPath(lang, starterHub.slug[lang]), label: ui[lang].categories.starter },
      { type: "link", href: langPath(lang, saltHub.slug[lang]), label: ui[lang].categories.salt },
      {
        type: "menu",
        label: ui[lang].cupsNav,
        groups: [{ title: "", links: cupIds.map((id) => linkFor(byId.get(id), lang)) }],
      },
    ],
  };
}

export function searchEntries(lang = "en") {
  const entries = pages.map((page) => linkFor(page, lang));
  entries.push({ href: "/privacy/", label: "Privacy" }, { href: "/about/", label: "About" });
  return entries;
}

export function homeFeatured(lang = "en") {
  return [
    { href: "#calc", label: ui[lang].siteName },
    { href: langPath(lang, byId.get("hub-hydration").slug[lang]), label: ui[lang].categories.hydration },
    { href: langPath(lang, byId.get("hub-pizza").slug[lang]), label: ui[lang].categories.pizza },
    { href: langPath(lang, byId.get("hub-bread").slug[lang]), label: ui[lang].categories.bread },
    { href: langPath(lang, byId.get("cups").slug[lang]), label: ui[lang].cupsNav },
    { href: langPath(lang, byId.get("scale").slug[lang]), label: byId.get("scale").h1[lang] },
  ];
}

function byIds(ids) {
  return ids.map((id) => byId.get(id)).filter(Boolean);
}

export function footerRelated(page) {
  const custom = {
    home: ["hub-hydration", "hub-pizza", "hub-bread", "cups", "scale"],
    "hub-hydration": ["hydration-70", "hydration-75", "feed", "hub-starter"],
    "hub-starter": ["feed", "hub-hydration", "home", "scale"],
    "hub-salt": ["home", "hub-hydration", "hub-starter", "hub-bread"],
    "hub-pizza": ["pizza-neapolitan", "pizza-new-york", "bread-pizza-dough", "oven"],
    "hub-bread": ["bread-country-sourdough", "bread-focaccia", "bread-bagel", "bread-baguette", "hub-pizza"],
    cups: ["butter", "spoons", "flour", "sugar", "scale"],
    butter: ["cups", "spoons", "sugar", "flour"],
    spoons: ["butter", "cups", "sugar", "flour"],
    sugar: ["flour", "spoons", "butter", "cups"],
    flour: ["sugar", "cups", "spoons", "butter"],
    oven: ["hub-pizza", "hub-bread", "scale", "cups"],
    scale: ["oven", "cups", "flour", "home"],
    feed: ["hub-starter", "hub-hydration", "scale", "home"],
  };
  if (custom[page.id]) return byIds(custom[page.id]);
  const items = relatedPages(page).slice(0, 5);
  if (items.length >= 3) return items;
  const extras = [
    pages.find((item) => item.id === `hub-${page.category}`),
    byId.get("home"),
    byId.get("cups"),
    byId.get("scale"),
  ];
  for (const extra of extras) {
    if (!extra || extra.id === page.id || items.some((item) => item.id === extra.id)) continue;
    items.push(extra);
    if (items.length >= 4) break;
  }
  return items.slice(0, 5);
}
