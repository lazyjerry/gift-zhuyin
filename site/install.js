// 安裝教學：依裝置切到對應分頁、提醒 App 內建瀏覽器無法安裝；
// 瀏覽器發出 beforeinstallprompt（Android Chrome、桌面 Chrome／Edge）時顯示「安裝 App」按鈕。

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {});
}

const ua = navigator.userAgent;
// iPadOS 預設回報成 Mac，要用觸控點數區分。
const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(ua);
const inAppBrowser = /\bLine\/|FBAN|FBAV|Instagram/i.test(ua);
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

const platform = isIOS ? "ios" : isAndroid ? "android" : "desktop";
// 中文接英文要空一格，所以空白放在名稱裡。
const names = { ios: " iPhone／iPad", android: " Android 手機", desktop: "電腦" };

const status = document.getElementById("detected");
const installButton = document.getElementById("install-app");

document.querySelector(`[data-tab="${platform}"]`)?.click();
document.getElementById("in-app-note").hidden = !inAppBrowser;

if (standalone) {
  JerryUI.setStatus(status, "你已經從主畫面開啟，安裝完成。", "ok");
} else {
  JerryUI.setStatus(status, `偵測到你使用${names[platform]}，下方已切到對應的安裝步驟。`);
}

let deferredPrompt = null;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredPrompt = event;
  installButton.hidden = false;
});

installButton.addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  installButton.hidden = true;
  if (outcome !== "accepted") JerryUI.setStatus(status, "已取消安裝，之後可以照下方步驟再安裝。");
});

window.addEventListener("appinstalled", () => {
  installButton.hidden = true;
  JerryUI.setStatus(status, "安裝完成，可以從主畫面的「交換禮物工具」圖示開啟。", "ok");
});
