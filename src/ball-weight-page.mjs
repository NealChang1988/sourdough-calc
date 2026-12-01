import {
  FACTORS,
  SOURCES,
  STYLE_IDS,
  TEXT,
  chartRows,
  computePlan,
  escapeHtml,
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
      ounces: `纽约风约 ${oz(balls.ny)} 盎司，那不勒斯约 ${oz(balls.neo)} 盎司，薄脆皮约 ${oz(balls.thin)} 盎司。`,
      grams: `纽约风 ${balls.ny.grams} 克，那不勒斯 ${balls.neo.grams} 克，薄脆皮 ${balls.thin.grams} 克。`,
    };
  }
  if (lang === "zh-tw") {
    return {
      dough: `一張 12 吋披薩，那不勒斯大約要 ${balls.neo.grams} 克（${oz(balls.neo)} 盎司）麵團，紐約風大約 ${balls.ny.grams} 克（${oz(balls.ny)} 盎司），薄而脆的餅皮大約 ${balls.thin.grams} 克（${oz(balls.thin)} 盎司）。厚一點的盤烤會更多。`,
      ounces: `紐約風約 ${oz(balls.ny)} 盎司，那不勒斯約 ${oz(balls.neo)} 盎司，薄脆皮約 ${oz(balls.thin)} 盎司。`,
      grams: `紐約風 ${balls.ny.grams} 克，那不勒斯 ${balls.neo.grams} 克，薄脆皮 ${balls.thin.grams} 克。`,
    };
  }
  return {
    dough: `A 12-inch pizza needs about ${balls.neo.grams} g (${oz(balls.neo)} oz) of dough for Neapolitan style, about ${balls.ny.grams} g (${oz(balls.ny)} oz) for New York style, and about ${balls.thin.grams} g (${oz(balls.thin)} oz) for a thin, crispy crust. Thicker pan styles use more.`,
    ounces: `About ${oz(balls.ny)} oz for New York, ${oz(balls.neo)} oz for Neapolitan, and ${oz(balls.thin)} oz for a thin, crispy crust.`,
    grams: `About ${balls.ny.grams} g for New York, ${balls.neo.grams} g for Neapolitan, and ${balls.thin.grams} g for a thin, crispy crust.`,
  };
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
      const cell = (ball) => `${formatGrams(ball.grams)} g／${oz(ball)} oz`;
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
<p>${escapeHtml(copy.explain)}</p>
<form id="ball-weight" data-lang="${lang}" autocomplete="off">
<fieldset class="modes">
<legend>${escapeHtml(copy.style)}</legend>
${styles}
</fieldset>
<fieldset class="modes" id="bw-thickness">
<legend>${escapeHtml(copy.thickness)}</legend>
${notches}
</fieldset>
<fieldset class="modes">
<legend>${escapeHtml(copy.unit)}</legend>
${radioRow("bw-unit", "in", copy.unitName.in, true)}
${radioRow("bw-unit", "cm", copy.unitName.cm, false)}
</fieldset>
<div id="bw-rows">
<div class="ball-size-row" data-row>
<label class="field"><span class="label" data-size-label>${escapeHtml(copy.diameter)}</span><input data-size inputmode="decimal" autocomplete="off" value="12"></label>
<label class="field" data-width-field hidden><span class="label">${escapeHtml(copy.width)}</span><input data-width inputmode="decimal" autocomplete="off"></label>
<label class="field"><span class="label">${escapeHtml(copy.count)}</span><input data-count inputmode="numeric" autocomplete="off" value="4"></label>
<button type="button" class="secondary" data-remove disabled>${escapeHtml(copy.remove)}</button>
</div>
</div>
<p class="actions"><button type="button" class="secondary" id="bw-add">${escapeHtml(copy.addRow)}</button></p>
<p class="hint">${escapeHtml(copy.quick)}</p>
<div class="chips" data-quick-unit="in">${[8, 10, 12, 14, 16, 18].map((n) => `<button type="button" data-quick="${n}">${n}</button>`).join("")}</div>
<div class="chips" data-quick-unit="cm" hidden>${[20, 25, 30, 35, 40].map((n) => `<button type="button" data-quick="${n}">${n}</button>`).join("")}</div>
<details>
<summary>${escapeHtml(copy.advanced)}</summary>
<label class="field"><span class="label">${escapeHtml(copy.advanced)}</span><input data-custom-tf inputmode="decimal" autocomplete="off"></label>
<p class="hint" data-tf-metric>≈ ${formatFactorMetric(FACTORS["new-york"].standard)} g/cm²</p>
</details>
<div id="bw-own" hidden>
<label class="field"><span class="label">${escapeHtml(copy.known)}</span><input data-known inputmode="decimal" autocomplete="off"></label>
<fieldset class="modes">
<legend>${escapeHtml(copy.weightUnit)}</legend>
${radioRow("bw-weight-unit", "g", "g", true)}
${radioRow("bw-weight-unit", "oz", "oz", false)}
</fieldset>
<label class="field"><span class="label">${escapeHtml(copy.knownSize)}</span><input data-reference inputmode="decimal" autocomplete="off"></label>
<p data-own-tf></p>
</div>
</form>
<section class="card result" id="bw-result" aria-live="polite">
${resultInner(plan)}
</section>
<h3>${escapeHtml(copy.qDough)}</h3>
<p>${escapeHtml(spoken.dough)}</p>
<h3>${escapeHtml(copy.qOz)}</h3>
<p>${escapeHtml(spoken.ounces)}</p>
<h3>${escapeHtml(copy.qG)}</h3>
<p>${escapeHtml(spoken.grams)}</p>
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
  const sizeLabel = styleId === "sicilian" ? `${copy.length} × ${copy.width}` : copy.diameter;
  return `<details data-ball-widget data-style="${escapeHtml(styleId)}">
<summary>${escapeHtml(copy.widgetSummary)}</summary>
<div class="fields">
${oven}
<label class="field"><span class="label">${escapeHtml(sizeLabel)}</span><input data-widget-size inputmode="decimal" autocomplete="off">${styleId === "sicilian" ? `<span class="hint">9x13</span>` : ""}</label>
<p class="error" data-widget-error hidden></p>
<p><a href="${escapeHtml(hubHref)}">${escapeHtml(copy.widgetLink)}</a></p>
</div>
</details>`;
}

export function renderBallGuide(lang, hubHref) {
  const copy = TEXT[lang];
  return `<p>${escapeHtml(copy.guideBefore)} <a href="${escapeHtml(hubHref)}">${escapeHtml(copy.guideLink)}</a></p>`;
}
