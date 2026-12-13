#!/usr/bin/env python3
"""產生 PWA icon：方格紙底、聖誕禮物盒（紅盒、綠緞帶、墨色框線與硬陰影，Jerry UI 配色）。

用法：python3 scripts/build-icons.py [輸出目錄，預設 site/icons]
需要 Python Playwright 與 Chromium（pip install playwright && playwright install chromium）。
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "site" / "icons")

# (檔名, 邊長, 禮物佔畫面比例)；maskable 要把內容收在中央 80% 安全區內。
ICONS = [
    ("icon-192.png", 192, 0.78),
    ("icon-512.png", 512, 0.78),
    ("icon-maskable-512.png", 512, 0.6),
    ("apple-touch-icon.png", 180, 0.72),
    ("favicon-32.png", 32, 0.94),
]

# 100×100 座標的禮物盒；線寬與陰影跟著縮放，小尺寸時仍看得出輪廓。
GIFT = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 108 108" width="%(px)s" height="%(px)s">
  <g stroke="#171e34" stroke-width="5" stroke-linejoin="round">
    <!-- 硬陰影 -->
    <rect x="16" y="45" width="76" height="51" fill="#171e34" stroke="none"/>
    <rect x="10" y="31" width="86" height="18" fill="#171e34" stroke="none"/>
    <!-- 盒身與盒蓋 -->
    <rect x="12" y="41" width="76" height="51" fill="#ed735f"/>
    <rect x="6" y="27" width="86" height="18" fill="#ed735f"/>
    <!-- 緞帶 -->
    <rect x="41" y="41" width="16" height="51" fill="#398a70"/>
    <rect x="41" y="27" width="16" height="18" fill="#398a70"/>
    <!-- 蝴蝶結 -->
    <path d="M49 27 C36 6, 16 12, 26 25 C30 29, 40 28, 49 27 Z" fill="#398a70"/>
    <path d="M49 27 C62 6, 82 12, 72 25 C68 29, 58 28, 49 27 Z" fill="#398a70"/>
    <circle cx="49" cy="26" r="6" fill="#fffefa"/>
  </g>
</svg>"""

HTML = """<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:%(size)dpx;height:%(size)dpx;overflow:hidden}
body{background-color:#f5f3ed;
  background-image:linear-gradient(rgba(23,30,52,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(23,30,52,.07) 1px,transparent 1px);
  background-size:%(grid)spx %(grid)spx;display:grid;place-items:center}
svg{display:block}
</style></head><body>%(gift)s</body></html>"""


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for name, size, scale in ICONS:
            page = browser.new_page(viewport={"width": size, "height": size})
            grid = max(size / 12, 4)
            gift = GIFT % {"px": round(size * scale)}
            page.set_content(HTML % {"size": size, "grid": grid, "gift": gift})
            page.screenshot(path=str(OUT / name))
            page.close()
            print(f"已輸出 {OUT / name}")
        browser.close()


if __name__ == "__main__":
    main()
