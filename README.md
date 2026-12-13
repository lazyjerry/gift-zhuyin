# 交換禮物注音提示

把想要的禮物轉成開頭注音，產生一段提示文字交給交換禮物的主揪。主揪拿到「小明 想要的禮物是：ㄌㄧㄦㄐ！」，猜得到方向卻不會被爆雷。

線上網址：<https://gift-zhuyin.pages.dev/>

## 功能

精靈式三步驟：

1. 輸入參加者名字或綽號。
2. 輸入禮物名稱，每個中文字換成開頭注音；英文與數字原樣保留。破音字依詞語讀音判斷，例如「銀行」是 ㄧㄏ。
3. 產生 `{綽號} 想要的禮物是：{開頭注音}！`，可一鍵複製給主揪，並提示自己記下實際禮物名稱。

字典查不到的罕用字會原樣保留，並在結果下方提醒。

## 隱私

- 轉換在瀏覽器裡完成，不傳送輸入內容，沒有資料庫、沒有追蹤碼。
- 不使用 localStorage 或 cookie，關閉或重新整理頁面後資料即消失。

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

## 部署

Cloudflare Pages，輸出目錄為 `site/`：

```sh
npx wrangler pages deploy --project-name gift-zhuyin --branch main
```

## 專案結構

```text
site/
  index.html          頁面（Jerry UI 元件）
  app.js              三步精靈流程
  lib/initials.js     禮物名稱 → 開頭注音、產生提示文字
  data/initials-dict.txt
  jerry-ui.css / jerry-ui.js / jerry.png   Jerry UI 固定檔
scripts/build-dict.mjs  字典產生腳本
tests/                  轉換邏輯測試
```

## 授權

MIT。字典資料來自 McBopomofo（MIT），見 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
