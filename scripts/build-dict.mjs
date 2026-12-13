// 從 zhuyin-keymap 的注音字典（McBopomofo 詞庫產生）抽出「字／詞 → 開頭注音」的精簡字典。
// 用法：node scripts/build-dict.mjs <zhuyin-dict.txt> <輸出檔>
// 輸出格式：
//   #C 段：字<TAB>詞頻<TAB>最常用讀音的開頭注音
//   #P 段：詞<TAB>詞頻<TAB>第一種讀音每個字的開頭注音
import { readFileSync, writeFileSync } from "node:fs";

const [src, out] = process.argv.slice(2);
if (!src || !out) {
  console.error("用法：node scripts/build-dict.mjs <zhuyin-dict.txt> <輸出檔>");
  process.exit(1);
}

const IS_SYMBOL = /^[ㄅ-ㄯㆠ-ㆿ]$/u;
const initial = (syllable) => Array.from(syllable)[0];

const chars = [];
const phrases = [];
let section = "";
for (const line of readFileSync(src, "utf8").split("\n")) {
  if (!line) continue;
  if (line.startsWith("#")) { section = line; continue; }
  const [word, count, readings] = line.split("\t");
  if (section === "#C") {
    if (IS_SYMBOL.test(word)) continue;
    chars.push(`${word}\t${count}\t${initial(readings.split(",")[0])}`);
  } else if (section === "#P") {
    const first = readings.split("|")[0].split(" ");
    phrases.push(`${word}\t${count}\t${first.map(initial).join("")}`);
  }
}

writeFileSync(out, ["#C", ...chars, "#P", ...phrases, ""].join("\n"));
console.log(`已輸出 ${out}：${chars.length} 字、${phrases.length} 詞`);
