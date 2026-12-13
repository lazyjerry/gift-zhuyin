# 交換禮物注音提示

把想要的禮物轉成開頭注音，產生一段提示文字分享給交換禮物的主揪。主揪拿到「小明 想要的禮物是：ㄌㄧㄦㄐ！」，猜得到方向卻不會被爆雷。

線上網址：<https://gift-zhuyin.pages.dev/>

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/lazyjerry/gift-zhuyin)

![操作示範：輸入綽號與禮物、產生開頭注音、複製給主揪、安裝教學](docs/screenshots/demo.gif)

## 功能

精靈式三步驟：

1. 輸入參加者名字或綽號。
2. 輸入禮物名稱（標題會帶上金額，例如「輸入禮物名稱（500 元內）」或「（300-500 元之間）」，可在設定檔修改），每個中文字換成開頭注音；英文與數字原樣保留。破音字依詞語讀音判斷，例如「銀行」是 ㄧㄏ。
3. 按「建立禮物提示」產生 `{綽號} 想要的禮物是：{開頭注音}！`，用系統分享面板傳給主揪，旁邊另有複製按鈕（電腦的分享面板未必能複製），並提示自己記下實際禮物名稱。

字典查不到的罕用字會原樣保留，並在結果下方提醒。

可安裝成 PWA（App 名稱「交換禮物工具」），安裝後離線也能轉換。`/install` 是安裝教學頁，依 iPhone／iPad、Android、電腦切到對應步驟，在 LINE 等 App 內建瀏覽器開啟時提醒改用瀏覽器；瀏覽器支援時直接顯示「安裝 App」按鈕。

## 截圖

| 1. 輸入綽號 | 2. 輸入禮物名稱 |
|---|---|
| ![第一步：輸入綽號](docs/screenshots/step1-desktop.png) | ![第二步：輸入禮物名稱](docs/screenshots/step2-desktop.png) |

| 3. 分享給主揪（桌機） | 3. 分享給主揪（手機） |
|---|---|
| ![第三步桌機版](docs/screenshots/step3-desktop.png) | ![第三步手機版](docs/screenshots/step3-mobile.png) |

| 安裝教學（手機） |
|---|
| ![安裝教學手機版](docs/screenshots/install-mobile.png) |

## 隱私

- 轉換在瀏覽器裡完成，不傳送輸入內容，沒有資料庫、沒有追蹤碼。
- 不使用 localStorage 或 cookie，關閉或重新整理頁面後資料即消失。
- Service worker 只快取網站本身的靜態檔與字典，不快取任何輸入內容。

## 設定

設定集中在 `site/config.js`：

```js
export default {
  // 禮物金額（元），顯示在第二步標題：
  //   填數字 500         → 「輸入禮物名稱（500 元內）」
  //   填區間 [300, 500]  → 「輸入禮物名稱（300-500 元之間）」
  //   填 0               → 不顯示金額
  priceLimit: 500,
};
```

修改步驟：

1. 打開 `site/config.js`，修改 `priceLimit`：
   - 只有上限：填數字，例如 `1000` → 「輸入禮物名稱（1,000 元內）」
   - 金額區間：填 `[最低, 最高]`，例如 `[300, 500]` → 「輸入禮物名稱（300-500 元之間）」；順序寫反會自動排好，最低填 `0` 等於只有上限
   - 不顯示金額：填 `0`
2. 存檔後重新部署（見下方「部署」）。用「Deploy to Cloudflare」建立的 repo，推送到 main 就會自動重新部署。
3. 已安裝成 App 的使用者，下次連網開啟時就會拿到新設定。

## 本機開發

純靜態網站，不需要建置。

```sh
npm test                         # 跑轉換邏輯測試（node:test）
python3 -m http.server -d site   # 本機預覽，開 http://localhost:8000/
```

## 重產字典

`site/data/initials-dict.txt` 由 [zhuyin-keymap](https://github.com/lazyjerry/zhuyin-keymap) 的 `public/data/zhuyin-dict.txt` 抽出：

```sh
npm run dict:build -- <zhuyin-dict.txt 路徑> site/data/initials-dict.txt
```

格式：`#C` 段是「字、詞頻、最常用讀音的開頭注音」，`#P` 段是「詞、詞頻、每個字的開頭注音」。

## 重產 icon

```sh
python3 scripts/build-icons.py   # 輸出到 site/icons/，需要 Playwright
```

## 部署

### 一鍵部署

按上方的「Deploy to Cloudflare」按鈕，Cloudflare 會把這個 repo 複製到你的 GitHub 帳號，並以 Workers 靜態資產部署 `site/`（設定在 `wrangler.jsonc`），之後推送到 main 就會自動重新部署。不需要建置指令與任何密鑰。

### 手動部署

部署成 Workers 靜態資產：

```sh
npx wrangler deploy
```

部署到 Cloudflare Pages 時要明確指定目錄，因為 `wrangler.jsonc` 是 Workers 格式：

```sh
npx wrangler pages deploy site --project-name <專案名稱> --branch main
```

## 專案結構

```text
site/
  index.html          工具頁（Jerry UI 元件）
  install.html        安裝教學頁
  install.js          偵測裝置、安裝按鈕
  app.js              三步精靈流程、註冊 service worker
  config.js           網站設定（禮物金額上限）
  sw.js               PWA 離線快取（Network First）
  manifest.webmanifest
  icons/              PWA icon（scripts/build-icons.py 產生）
  lib/initials.js     禮物名稱 → 開頭注音、產生提示文字
  lib/labels.js       由設定組出畫面文字
  data/initials-dict.txt
  jerry-ui.css / jerry-ui.js / jerry.png   Jerry UI 固定檔
scripts/build-dict.mjs  字典產生腳本
scripts/build-icons.py  icon 產生腳本
tests/                  轉換邏輯測試
```

## 授權

MIT。字典資料來自 McBopomofo（MIT），見 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
