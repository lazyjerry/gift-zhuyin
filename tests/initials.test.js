import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseDict, toInitials, buildMessage } from "../site/lib/initials.js";

const dict = parseDict(readFileSync(new URL("../site/data/initials-dict.txt", import.meta.url), "utf8"));

test("禮物名稱轉成每個字的開頭注音", () => {
  assert.equal(toInitials(dict, "藍芽耳機").text, "ㄌㄧㄦㄐ");
});

test("破音字依詞語讀音決定", () => {
  assert.equal(toInitials(dict, "銀行禮券").text, "ㄧㄏㄌㄑ");
});

test("英文與數字原樣保留，前後空白去掉、連續空白收成一格", () => {
  assert.equal(toInitials(dict, "  Switch   遊戲片 2 ").text, "Switch ㄧㄒㄆ 2");
});

test("字典裡沒有的漢字原樣保留並列出", () => {
  const result = toInitials(dict, "𠮷野家");
  assert.equal(result.text, "𠮷ㄧㄐ");
  assert.deepEqual(result.unmapped, ["𠮷"]);
});

test("產生給主揪的文字", () => {
  assert.equal(buildMessage(" 小明 ", "ㄌㄧㄦㄐ"), "小明 想要的禮物是：ㄌㄧㄦㄐ！");
});
