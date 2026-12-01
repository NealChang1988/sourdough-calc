import {
  FACTORS,
  SOURCES,
  STYLE_IDS,
  TEXT,
  chartRows,
  computePlan,
  escapeHtml,
  fieldLabel,
  formatFactorMetric,
  formatGrams,
  resultInner,
  twelveInch,
} from "./ball-weight.mjs";

const DEFAULT_PLAN_INPUT = {
  style: "new-york",
  thickness: "standard",
  unit: "in",
  rows: [{ size: "12", width: "", count: "4" }],
};

function oz(ball) {
  return ball.ounces.toFixed(1);
}

function answers(lang) {
  const balls = twelveInch();
  if (lang === "zh-cn") {
    return {
      dough: `一张 12 英寸披萨，那不勒斯大约要 ${balls.neo.grams} 克（${oz(balls.neo)} 盎司）面团，纽约风大约 ${balls.ny.grams} 克（${oz(balls.ny)} 盎司），薄而脆的饼皮大约 ${balls.thin.grams} 克（${oz(balls.thin)} 盎司）。厚一点的盘烤会更多。`,
      ounces: `纽约风约 ${oz(balls.ny)} 盎司，那不勒斯约 ${oz(balls.neo)} 盎司，薄脆皮约 ${oz(balls.thin)} 盎司。这些是本页尺寸计算器在 12 英寸、标准厚薄下的结果。12 英寸披萨还有一份常见范围，见上面的表：薄皮 9–11 盎司，中等 12–16 盎司，厚饼 16–20 盎司以上。各风格的配方计算器仍按克计算。`,
      grams: `纽约风 ${balls.ny.grams} 克，那不勒斯 ${balls.neo.grams} 克，薄脆皮 ${balls.thin.grams} 克。`,
    };
  }
  if (lang === "zh-tw") {
    return {
      dough: `一張 12 吋披薩，那不勒斯大約要 ${balls.neo.grams} 克（${oz(balls.neo)} 盎司）麵團，紐約風大約 ${balls.ny.grams} 克（${oz(balls.ny)} 盎司），薄而脆的餅皮大約 ${balls.thin.grams} 克（${oz(balls.thin)} 盎司）。厚一點的盤烤會更多。`,
      ounces: `紐約風約 ${oz(balls.ny)} 盎司，那不勒斯約 ${oz(balls.neo)} 盎司，薄脆皮約 ${oz(balls.thin)} 盎司。這些是本頁尺寸計算器在 12 吋、標準厚薄下的結果。12 吋披薩還有一份常見範圍，見上面的表：薄皮 9–11 盎司，中等 12–16 盎司，厚餅 16–20 盎司以上。各風格的配方計算器仍按克計算。`,
      grams: `紐約風 ${balls.ny.grams} 克，那不勒斯 ${balls.neo.grams} 克，薄脆皮 ${balls.thin.grams} 克。`,
    };
  }
  return {
    dough: `A 12-inch pizza needs about ${balls.neo.grams} g (${oz(balls.neo)} oz) of dough for Neapolitan style, about ${balls.ny.grams} g (${oz(balls.ny)} oz) for New York style, and about ${balls.thin.grams} g (${oz(balls.thin)} oz) for a thin, crispy crust. Thicker pan styles use more.`,
    ounces: `About ${oz(balls.ny)} oz for New York, ${oz(balls.neo)} oz for Neapolitan, and ${oz(balls.thin)} oz for a thin, crispy crust. Those figures come from this page's size calculator at 12 inch and Standard thickness. A common range for a 12-inch pizza is in the table above (9–11 oz thin, 12–16 oz medium, 16–20+ oz thick). Style recipe calculators stay in grams.`,
    grams: `About ${balls.ny.grams} g for New York, ${balls.neo.grams} g for Neapolitan, and ${balls.thin.grams} g for a thin, crispy crust.`,
  };
}

function twelveInchBlock(lang) {
  const rows =
    lang === "zh-cn"
      ? [
          ["薄皮", "9–11 盎司", "≈ 255–310 克"],
          ["中等", "12–16 盎司", "≈ 340–455 克"],
          ["厚饼", "16–20+ 盎司", "≈ 455–570+ 克"],
        ]
      : lang === "zh-tw"
        ? [
            ["薄皮", "9–11 盎司", "≈ 255–310 克"],
            ["中等", "12–16 盎司", "≈ 340–455 克"],
            ["厚餅", "16–20+ 盎司", "≈ 455–570+ 克"],
          ]
        : [
            ["Thin", "9–11 oz", "≈ 255–310 g"],
            ["Medium", "12–16 oz", "≈ 340–455 g"],
            ["Thick", "16–20+ oz", "≈ 455–570+ g"],
          ];
  const heads =
    lang === "zh-cn"
      ? ["12 英寸饼皮", "盎司（常见范围）", "大约（克）"]
      : lang === "zh-tw"
        ? ["12 吋餅皮", "盎司（常見範圍）", "大約（克）"]
        : ["12-inch crust", "Ounces (common range)", "About (grams)"];
  const title =
    lang === "zh-cn" ? "12 英寸盎司速查" : lang === "zh-tw" ? "12 吋盎司速查" : "12-inch ounce quick answer";
  const notes =
    lang === "zh-cn"
      ? [
          "这些范围是 12 英寸披萨的常见起点，并没有锁死某一种风格。",
          "本页的尺寸计算器（按披萨尺寸算面团球重量）会同时给出克和盎司。12 英寸、标准厚薄时，现在大约是那不勒斯 8.8 盎司（250 克）、纽约风 10.2 盎司（289 克）、薄脆皮 7.4 盎司（208 克）。这些数字可以落在上面的常见范围之外，这没有问题。",
          "各个风格的配方计算器按克计算。本站那里的起步球重是：250 克约 8.8 盎司（那不勒斯和当日；比薄皮常见的 9–11 盎司略少，想进入那一档就把克数调高），400 克约 14.1 盎司（纽约风，落在中等的 12–16 盎司里），450 克约 15.9 盎司（西西里）。450 克是给长方形烤盘的，不是 12 英寸圆饼。换算用的是尺寸计算器已经在用的每盎司 28.35 克。8.8、14.1 和 15.9 都是大约的数。",
        ]
      : lang === "zh-tw"
        ? [
            "這些範圍是 12 吋披薩的常見起點，並沒有鎖死某一種風格。",
            "本頁的尺寸計算器（依披薩尺寸算麵團球重量）會同時給出克和盎司。12 吋、標準厚薄時，現在大約是那不勒斯 8.8 盎司（250 克）、紐約風 10.2 盎司（289 克）、薄脆皮 7.4 盎司（208 克）。這些數字可以落在上面的常見範圍之外，這沒有問題。",
            "各個風格的配方計算器按克計算。本站那裡的起步球重是：250 克約 8.8 盎司（那不勒斯和當日；比薄皮常見的 9–11 盎司略少，想進入那一檔就把克數調高），400 克約 14.1 盎司（紐約風，落在中等的 12–16 盎司裡），450 克約 15.9 盎司（西西里）。450 克是給長方形烤盤的，不是 12 吋圓餅。換算用的是尺寸計算器已經在用的每盎司 28.35 克。8.8、14.1 和 15.9 都是大約的數。",
          ]
        : [
            "These ranges are a common starting guide for a 12-inch pizza, not a lock to one style.",
            "This page's size calculator already outputs both grams and ounces for the size and style you pick. At 12 inch and Standard thickness it currently gives about 8.8 oz (250 g) Neapolitan, 10.2 oz (289 g) New York, and 7.4 oz (208 g) thin crust — which can sit outside those common ranges, and that is all right.",
            "The individual style recipe calculators use grams. This site's starting ball weights there are 250 g ≈ 8.8 oz (Neapolitan and Same-Day; a bit under the thin 9–11 oz range — raise the grams if you want to land in that band), 400 g ≈ 14.1 oz (New York, in the medium 12–16 oz range), and 450 g ≈ 15.9 oz (Sicilian), which is for a rectangular pan, not a 12-inch round. Conversion uses the same 28.35 g per ounce the size tool already uses. The figures 8.8, 14.1, and 15.9 are about.",
          ];
  const body = rows
    .map((cells) => `<tr>${cells.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`)
    .join("");
  return `<section id="twelve-inch-ounces">
<h3>${escapeHtml(title)}</h3>
<div class="chart-scroll"><table class="chart"><thead><tr>${heads.map((head) => `<th>${escapeHtml(head)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>
${notes.map((note) => `<p>${escapeHtml(note)}</p>`).join("")}
</section>`;
}

function ounceFaq(lang) {
  if (lang === "zh-cn") {
    return `<section class="faq"><h2>常见问题</h2><h3>这个计算器用盎司还是克？</h3><p>这一页的尺寸计算器同时显示克和盎司。纽约风、那不勒斯和其他风格的配方计算器按每个面团球的克数计算。250 克大约 8.8 盎司；400 克大约 14.1 盎司。</p></section>`;
  }
  if (lang === "zh-tw") {
    return `<section class="faq"><h2>常見問題</h2><h3>這個計算器用盎司還是克？</h3><p>這一頁的尺寸計算器同時顯示克和盎司。紐約風、那不勒斯和其他風格的配方計算器按每個麵團球的克數計算。250 克大約 8.8 盎司；400 克大約 14.1 盎司。</p></section>`;
  }
  return `<section class="faq"><h2>Questions</h2><h3>Does this calculator use ounces or grams?</h3><p>The size calculator on this page shows both grams and ounces. The style recipe calculators (New York, Neapolitan, and the others) use grams per dough ball. 250 g is about 8.8 oz; 400 g is about 14.1 oz.</p></section>`;
}

function chartHtml(lang) {
  const copy = TEXT[lang];
  const rows = chartRows()
    .map((row) => {
      const diameter =
        lang === "zh-cn"
          ? `${row.inches} 英寸（约 ${row.cmAbout} 厘米）`
          : lang === "zh-tw"
            ? `${row.inches} 吋（約 ${row.cmAbout} 公分）`
            : `${row.inches} in (≈${row.cmAbout} cm)`;
      const cell = (ball) => `${formatGrams(ball.grams)} g / ${oz(ball)} oz`;
      return `<tr><td>${escapeHtml(diameter)}</td><td>${cell(row.neo)}</td><td>${cell(row.ny)}</td><td>${cell(row.thin)}</td></tr>`;
    })
    .join("");
  const heads = copy.chartHeads.map((head) => `<th>${escapeHtml(head)}</th>`).join("");
  return `<div class="chart-scroll"><table class="chart"><thead><tr>${heads}</tr></thead><tbody>${rows}</tbody></table></div>
<p>${escapeHtml(copy.chartNote)}</p>`;
}

function sourceHtml(lang) {
  const copy = TEXT[lang];
  const links = SOURCES.map(
    (url, index) => `<a href="${escapeHtml(url)}">${escapeHtml(copy.sourceLinks[index])}</a>`,
  ).join(lang === "en" ? ", " : "、");
  const lines =
    lang === "zh-cn"
      ? [
          "面团球的盎司＝披萨面积（平方英寸）× 厚度系数（每平方英寸几盎司）。克数＝盎司 × 28.35。",
          "每个标准系数，是公开范围的中间值，或是来源给出的单个数字。",
          `数字来自 Pizza Today 和 Pizza Making 论坛：${links}。`,
          "这是起点，不是规定。请按你的烤箱和手感再调整。",
          "纽约风的数字，各来源并不一致。有些店的西西里比 0.12–0.15 oz/in² 更厚。有些师傅做那不勒斯时，宁可直接选一颗球的重量，不用厚度系数。Lehmann 说的「直径每一英寸 1 盎司」比这些标准更重，这里不把它当默认。",
        ]
      : lang === "zh-tw"
        ? [
            "麵團球的盎司＝披薩面積（平方英吋）× 厚度係數（每平方英吋幾盎司）。克數＝盎司 × 28.35。",
            "每個標準係數，是公開範圍的中間值，或是來源給出的單一數字。",
            `數字來自 Pizza Today 和 Pizza Making 論壇：${links}。`,
            "這是起點，不是規定。請按你的烤箱和手感再調整。",
            "紐約風的數字，各來源並不一致。有些店的西西里比 0.12–0.15 oz/in² 更厚。有些師傅做那不勒斯時，寧可直接選一顆球的重量，不用厚度係數。Lehmann 說的「直徑每一英吋 1 盎司」比這些標準更重，這裡不把它當預設。",
          ]
        : [
            "Dough-ball ounces equal the pizza area in square inches times a thickness factor, in ounces per square inch. Grams equal those ounces times 28.35.",
            "Each standard factor is the published mid-point of a range, or the single value a source gives.",
            `The figures come from Pizza Today and the Pizza Making forum: ${links}.`,
            "This is a starting point, not a rule. Adjust for your oven and how the dough feels.",
            "New York figures disagree across sources. Some shops' Sicilian is thicker than 0.12–0.15 oz/in². Some bakers prefer a ball weight over a thickness factor for Neapolitan. Lehmann's “1 ounce per inch of diameter” is heavier than these standards and is not the default.",
          ];
  return lines
    .map((line) => `<p>${line.includes("<a ") ? line : escapeHtml(line)}</p>`)
    .join("");
}

function radioRow(name, value, label, checked, extra = "") {
  return `<label><input type="radio" name="${name}" value="${value}"${checked ? " checked" : ""}> ${extra}${escapeHtml(label)}</label>`;
}

export function renderBallWeight(lang) {
  const copy = TEXT[lang];
  const plan = computePlan({ ...DEFAULT_PLAN_INPUT, lang });
  const styles = STYLE_IDS.map((id) =>
    radioRow("bw-style", id, copy.styleOption[id], id === "new-york"),
  ).join("");
  const notches = ["thinner", "standard", "thicker"]
    .map((id) => {
      const grams = plan.previews[id];
      return `<label><input type="radio" name="bw-thickness" value="${id}"${id === "standard" ? " checked" : ""}> <span class="notch"><span>${escapeHtml(copy.thicknessName[id])}</span><span class="hint" data-preview="${id}">${formatGrams(grams)} g</span></span></label>`;
    })
    .join("");
  const spoken = answers(lang);
  return `<section id="dough-ball-weight" class="ball-weight">
<h2>${escapeHtml(copy.h2)}</h2>
<p class="ball-lede">${escapeHtml(copy.lede)}</p>
<form id="ball-weight" data-lang="${lang}">
<div class="ball-top">
<div>
<fieldset class="modes">
<legend>${escapeHtml(copy.unit)}</legend>
${radioRow("bw-unit", "in", copy.unitName.in, true)}
${radioRow("bw-unit", "cm", copy.unitName.cm, false)}
</fieldset>
<div id="bw-rows">
<div class="ball-size-row" data-row>
<label class="field"><span class="label" data-size-label>${escapeHtml(fieldLabel(lang, "diameter", "in"))}</span><input data-size inputmode="decimal" value="12"></label>
<label class="field" data-width-field hidden><span class="label" data-width-label>${escapeHtml(fieldLabel(lang, "width", "in"))}</span><input data-width inputmode="decimal"></label>
<label class="field"><span class="label">${escapeHtml(copy.count)}</span><input data-count inputmode="numeric" value="4"></label>
<button type="button" class="secondary" data-remove disabled>${escapeHtml(copy.remove)}</button>
</div>
</div>
</div>
<section class="card result" id="bw-result" aria-live="polite">
<div id="bw-result-body">${resultInner(plan)}</div>
<div class="actions">
<a id="bw-handoff" class="go" href="${escapeHtml(plan.href)}">${escapeHtml(plan.button)}</a>
<button type="button" id="bw-copy" class="secondary">${escapeHtml(copy.copy)}</button>
<button type="button" class="secondary" id="bw-use-sicilian" hidden>${escapeHtml(copy.useSicilian)}</button>
</div>
<textarea id="bw-copy-text" hidden readonly></textarea>
</section>
</div>
<p class="actions ball-add"><button type="button" class="secondary" id="bw-add">${escapeHtml(copy.addRow)}</button></p>
<p class="hint">${escapeHtml(copy.oneStyle)}</p>
<fieldset class="modes">
<legend>${escapeHtml(copy.style)}</legend>
${styles}
</fieldset>
<fieldset class="modes" id="bw-thickness">
<legend>${escapeHtml(copy.thickness)}</legend>
${notches}
</fieldset>
<p class="hint">${escapeHtml(copy.quick)}</p>
<div class="chips" data-quick-unit="in">${[8, 10, 12, 14, 16, 18].map((n) => `<button type="button" data-quick="${n}">${n}</button>`).join("")}</div>
<div class="chips" data-quick-unit="cm" hidden>${[20, 25, 30, 35, 40].map((n) => `<button type="button" data-quick="${n}">${n}</button>`).join("")}</div>
<details>
<summary>${escapeHtml(copy.advanced)}</summary>
<label class="field"><span class="label">${escapeHtml(copy.advanced)}</span><input data-custom-tf inputmode="decimal"></label>
<p class="hint" data-tf-metric>≈ ${formatFactorMetric(FACTORS["new-york"].standard)} g/cm²</p>
</details>
<div id="bw-own" hidden>
<label class="field"><span class="label">${escapeHtml(copy.known)}</span><input data-known inputmode="decimal"></label>
<fieldset class="modes">
<legend>${escapeHtml(copy.weightUnit)}</legend>
${radioRow("bw-weight-unit", "g", "g", true)}
${radioRow("bw-weight-unit", "oz", "oz", false)}
</fieldset>
<label class="field"><span class="label">${escapeHtml(copy.knownSize)}</span><input data-reference inputmode="decimal"></label>
<p data-own-tf></p>
</div>
</form>
<!--hub-intro-->
<p>${escapeHtml(copy.explain)}</p>
${twelveInchBlock(lang)}
<h3>${escapeHtml(copy.qDough)}</h3>
<p>${escapeHtml(spoken.dough)}</p>
<h3>${escapeHtml(copy.qOz)}</h3>
<p>${escapeHtml(spoken.ounces)}</p>
<h3>${escapeHtml(copy.qG)}</h3>
<p>${escapeHtml(spoken.grams)}</p>
${ounceFaq(lang)}
<h2>${escapeHtml(copy.chartTitle)}</h2>
${chartHtml(lang)}
<h2>${escapeHtml(copy.sourcesTitle)}</h2>
${sourceHtml(lang)}
</section>
<script type="module" src="/assets/ball-weight.js"></script>`;
}

export function renderBallWidget(lang, styleId, hubHref) {
  const copy = TEXT[lang];
  const oven =
    styleId === "neapolitan"
      ? `<fieldset class="modes"><legend>${escapeHtml(copy.oven)}</legend>${radioRow("bw-oven", "hot", copy.styleOption["neo-hot"], true)}${radioRow("bw-oven", "home", copy.styleOption["neo-home"], false)}</fieldset>`
      : "";
  return `<details data-ball-widget data-style="${escapeHtml(styleId)}">
<summary>${escapeHtml(copy.widgetSummary)}</summary>
<div class="fields">
${oven}
<label class="field"><span class="label">${escapeHtml(styleId === "sicilian" ? fieldLabel(lang, "length", "in") : fieldLabel(lang, "diameter", "in"))}</span><input data-widget-size inputmode="decimal">${styleId === "sicilian" ? `<span class="hint">9x13</span>` : ""}</label>
<p class="error" data-widget-error hidden></p>
<p class="hint" data-widget-hint hidden></p>
<p><a href="${escapeHtml(hubHref)}">${escapeHtml(copy.widgetLink)}</a></p>
</div>
</details>`;
}

export function renderBallGuide(lang, hubHref) {
  const copy = TEXT[lang];
  return `<p>${escapeHtml(copy.guideBefore)} <a href="${escapeHtml(hubHref)}">${escapeHtml(copy.guideLink)}</a></p>`;
}
