// 三步精靈：綽號 → 禮物 → 分享給主揪。所有資料只存在頁面記憶體，關閉即消失。
import { parseDict, toInitials, buildMessage } from "./lib/initials.js";
import { giftStepTitle } from "./lib/labels.js";
import config from "./config.js";

// PWA：註冊失敗不影響工具本身。updateViaCache 讓瀏覽器檢查 sw.js 更新時不吃 HTTP 快取。
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {});
}

const $ = (id) => document.getElementById(id);
const steps = ["step1-title", "step2-title", "step3-title"].map(
  (id) => document.querySelector(`[aria-labelledby="${id}"]`),
);
const note = $("result-note");
const nickname = $("nickname");
const gift = $("gift");

$("step2-title").textContent = giftStepTitle(config.priceLimit);

const dictReady = fetch("data/initials-dict.txt")
  .then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  })
  .then(parseDict);
dictReady.catch(() => {}); // 失敗在送出禮物時才回報

function show(index, focus) {
  steps.forEach((step, i) => { step.hidden = i !== index; });
  note.hidden = index !== 2;
  focus?.focus();
}

function fail(input, status, message) {
  input.closest(".field").classList.add("is-invalid");
  input.setAttribute("aria-invalid", "true");
  JerryUI.setStatus(status, message, "error");
  input.focus();
}

function clear(input, status) {
  input.closest(".field").classList.remove("is-invalid");
  input.removeAttribute("aria-invalid");
  JerryUI.setStatus(status, "");
}

$("step1-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const status = $("step1-status");
  const value = nickname.value.trim();
  if (!value) return fail(nickname, status, "請輸入名字或綽號，例如：小明");
  if (Array.from(value).length > 20) return fail(nickname, status, "名字或綽號請在 20 字以內");
  clear(nickname, status);
  show(1, gift);
});

$("step2-back").addEventListener("click", () => show(0, nickname));

$("step2-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const status = $("step2-status");
  const value = gift.value.trim();
  if (!value) return fail(gift, status, "請輸入想要的禮物，例如：藍牙耳機");
  if (Array.from(value).length > 40) return fail(gift, status, "禮物名稱請在 40 字以內");

  let dict;
  try {
    dict = await dictReady;
  } catch {
    return fail(gift, status, "注音字典載入失敗，請檢查網路後重新整理頁面");
  }
  clear(gift, status);

  const result = toInitials(dict, value);
  JerryUI.setResult($("message"), buildMessage(nickname.value, result.text), "success");
  JerryUI.setResult($("real-gift"), `請紀錄自己實際禮物名稱：${value}`);
  JerryUI.setStatus(
    $("step3-status"),
    result.unmapped.length
      ? `「${result.unmapped.join("、")}」查不到注音，已保留原字；請確認後再分享給主揪`
      : "請把上面的文字分享或複製給主揪",
    result.unmapped.length ? "error" : "ok",
  );
  show(2, steps[2].querySelector("[data-share]"));
});

$("step3-back").addEventListener("click", () => show(1, gift));

$("restart").addEventListener("click", () => {
  nickname.value = "";
  gift.value = "";
  JerryUI.setResult($("message"), "");
  JerryUI.setResult($("real-gift"), "");
  show(0, nickname);
});
