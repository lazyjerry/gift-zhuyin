// 禮物名稱 → 開頭注音。字典格式見 scripts/build-dict.mjs。

export function parseDict(text) {
  const chars = new Map();
  const phrases = new Map();
  let section = "";
  for (const line of text.split("\n")) {
    if (!line) continue;
    if (line.startsWith("#")) { section = line; continue; }
    const [word, count, initials] = line.split("\t");
    const entry = { count: Number(count), initials: Array.from(initials) };
    if (section === "#C") chars.set(word, entry);
    else if (section === "#P") phrases.set(word, entry);
  }
  let total = 0;
  let maxLen = 1;
  for (const { count } of chars.values()) total += count;
  for (const [word, { count }] of phrases) {
    total += count;
    maxLen = Math.max(maxLen, Array.from(word).length);
  }
  return { chars, phrases, logTotal: Math.log(total + 1), maxLen: Math.min(maxLen, 6) };
}

const score = (dict, count) => Math.log(count + 1) - dict.logTotal;

// 依詞頻斷詞（Viterbi），回傳每個字的開頭注音；不在字典裡的字為 null。
function readInitials(dict, chars) {
  const n = chars.length;
  const best = new Array(n + 1).fill(-Infinity);
  const back = new Array(n + 1);
  best[0] = 0;
  for (let i = 0; i < n; i++) {
    const entry = dict.chars.get(chars[i]);
    const single = best[i] + (entry ? score(dict, entry.count) : -dict.logTotal);
    if (single > best[i + 1]) { best[i + 1] = single; back[i + 1] = { start: i, phrase: null }; }
    let word = chars[i];
    for (let len = 2; len <= dict.maxLen && i + len <= n; len++) {
      word += chars[i + len - 1];
      const phrase = dict.phrases.get(word);
      if (!phrase) continue;
      const s = best[i] + score(dict, phrase.count);
      if (s > best[i + len]) { best[i + len] = s; back[i + len] = { start: i, phrase }; }
    }
  }
  const out = new Array(n);
  for (let end = n; end > 0;) {
    const { start, phrase } = back[end];
    for (let k = start; k < end; k++) {
      out[k] = phrase ? phrase.initials[k - start] : dict.chars.get(chars[k])?.initials[0] ?? null;
    }
    end = start;
  }
  return out;
}

const IS_HAN = /\p{Script=Han}/u;

/**
 * @returns {{ text: string, unmapped: string[] }}
 *   text：每個漢字換成開頭注音，其他字元原樣保留（空白收斂）
 *   unmapped：字典裡查不到、只能原樣保留的漢字
 */
export function toInitials(dict, text) {
  const chars = Array.from(text.trim().replace(/\s+/g, " "));
  const initials = readInitials(dict, chars);
  const unmapped = chars.filter((ch, i) => !initials[i] && IS_HAN.test(ch));
  return { text: chars.map((ch, i) => initials[i] ?? ch).join(""), unmapped };
}

export function buildMessage(nickname, initials) {
  return `${nickname.trim()} 想要的禮物是：${initials}！`;
}
