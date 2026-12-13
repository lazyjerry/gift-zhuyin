import { test } from "node:test";
import assert from "node:assert/strict";
import { giftStepTitle } from "../site/lib/labels.js";

test("禮物步驟標題帶上金額上限", () => {
  assert.equal(giftStepTitle(500), "輸入禮物名稱（500 元內）");
  assert.equal(giftStepTitle(1000), "輸入禮物名稱（1,000 元內）");
});

test("金額上限是 0 或無效值時不顯示金額", () => {
  assert.equal(giftStepTitle(0), "輸入禮物名稱");
  assert.equal(giftStepTitle(undefined), "輸入禮物名稱");
  assert.equal(giftStepTitle("abc"), "輸入禮物名稱");
});

test("金額區間顯示為「最低-最高 元之間」", () => {
  assert.equal(giftStepTitle([300, 500]), "輸入禮物名稱（300-500 元之間）");
  assert.equal(giftStepTitle([1000, 2000]), "輸入禮物名稱（1,000-2,000 元之間）");
  assert.equal(giftStepTitle([500, 300]), "輸入禮物名稱（300-500 元之間）");
});

test("金額區間的邊界情況", () => {
  assert.equal(giftStepTitle([0, 500]), "輸入禮物名稱（500 元內）");
  assert.equal(giftStepTitle([500, 500]), "輸入禮物名稱（500 元）");
  assert.equal(giftStepTitle([300]), "輸入禮物名稱");
  assert.equal(giftStepTitle([300, "abc"]), "輸入禮物名稱");
});
