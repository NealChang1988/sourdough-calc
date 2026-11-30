import assert from "node:assert/strict";
import test from "node:test";
import { scaleLine } from "./scale.mjs";

function kept(raw, reason) {
  const out = scaleLine(raw, 2);
  assert.equal(out.text, raw, raw);
  assert.equal(out.status, "unchanged", raw);
  assert.equal(out.reason, reason, raw);
}

test("Chinese pan sizes stay pan size and are not scaled", () => {
  for (const raw of ["9 吋圓模", "9吋圓模", "20 公分圓模", "8 英寸圆模", "6吋戚風蛋糕模 1 個", "9-inch round pan", "18cm 圓模"]) {
    kept(raw, "pan");
  }
  assert.equal(scaleLine("6吋戚風蛋糕模 1 個", 2).text.includes("12"), false);
  assert.equal(scaleLine("6吋戚風蛋糕模 1 個", 2).text.includes("2 個"), false);
});

test("條 and 条 are shared count units", () => {
  assert.equal(scaleLine("奶油 1 條", 2).text, "奶油 2 條");
  assert.equal(scaleLine("奶油 半條", 2).text, "奶油 1 條");
  assert.equal(scaleLine("2 條 奶油", 2).text, "4 條 奶油");
  assert.equal(scaleLine("奶油 1 条", 2).text, "奶油 2 条");
  assert.equal(scaleLine("奶油 半条", 2).text, "奶油 1 条");
  for (const raw of ["奶油 1 條", "奶油 半條", "2 條 奶油", "奶油 1 条"]) {
    assert.equal(scaleLine(raw, 2).status, "scaled");
    assert.equal(scaleLine(raw, 2).reason, "");
  }
});

test("scaled lines keep the original punctuation", () => {
  assert.equal(scaleLine("麵粉 300 克，分 2 次加入", 2).text, "麵粉 600 克，分 2 次加入");
  assert.equal(scaleLine("麵粉 300 克，分 2 次加入", 2).status, "scaled");
  assert.equal(scaleLine("麵粉 300 克、過篩", 2).text, "麵粉 600 克、過篩");
  assert.equal(scaleLine("麵粉 300 克；過篩", 2).text, "麵粉 600 克；過篩");
  assert.equal(scaleLine("麵粉 300 克：過篩", 2).text, "麵粉 600 克：過篩");
  assert.equal(scaleLine("麵粉 300 克。過篩", 2).text, "麵粉 600 克。過篩");
  assert.equal(scaleLine("麵粉 300 克，分 2 次加入", 2).text.includes(","), false);
  assert.equal(scaleLine("高筋麵粉 300公克", 1.5).text, "高筋麵粉 450公克");
});
