// 由設定值組出畫面文字。

const TITLE = "輸入禮物名稱";
const money = (n) => n.toLocaleString("en-US");

// 第二步標題的金額說明。priceLimit 可以是：
//   數字 500        → 「500 元內」；0 或無效值不顯示金額
//   區間 [300, 500] → 「300-500 元之間」；順序顛倒會自動排好，下限 0 視同「500 元內」，上下限相同為「500 元」
export function giftStepTitle(priceLimit) {
  if (Array.isArray(priceLimit)) {
    if (priceLimit.length !== 2) return TITLE;
    const [low, high] = priceLimit.map(Number).sort((a, b) => a - b);
    if (!Number.isFinite(low) || !Number.isFinite(high) || high <= 0) return TITLE;
    if (low <= 0) return `${TITLE}（${money(high)} 元內）`;
    if (low === high) return `${TITLE}（${money(high)} 元）`;
    return `${TITLE}（${money(low)}-${money(high)} 元之間）`;
  }
  const limit = Number(priceLimit);
  if (!Number.isFinite(limit) || limit <= 0) return TITLE;
  return `${TITLE}（${money(limit)} 元內）`;
}
