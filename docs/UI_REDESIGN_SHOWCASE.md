# CaloLite 介面世代大演進：從 Cal.com SaaS 到 Apple 現代健康美學

> **版本里程碑**：v2.0 Visual Evolution  
> **演進核心**：告別工具表單的生硬冰冷感，轉向 Apple HIG 與 Apple Health 水潤毛玻璃（Glassmorphism）的高級生活美學。

---

## 📸 新舊版本實機對照

### 1. 舊版介面 (Cal.com SaaS 時代)
> 偏向 B2B 排程後台風格：純白平底、水泥灰塊輸入框、單薄橫向進度條與厚重黑色方塊按鈕。

![舊版 Cal.com 風格介面](/public/images/20261001-old.png)

---

### 2. 新版介面 (Apple HIG & Health Ecosystem 時代)
> 結合 Apple Health 標誌性環形閉環（Activity Ring）、羊皮淺灰畫布 (`#f5f5f7`)、純白懸浮毛玻璃卡片與曜石墨黑全圓角膠囊按鈕。

| 狀態 A：今日全新開局 (空白待記錄) | 狀態 B：代謝重置日 (琥珀金漸層閉環) | 狀態 C：日常達標 (翡翠綠漸層閉環) |
| :---: | :---: | :---: |
| ![今日開局](/public/images/20261001-new-0.png) | ![代謝重置日](/public/images/20261001-new-1.png) | ![日常達標](/public/images/20261001-new-2.png) |

---

## 🔍 四大核心維度深度對比

| 對比維度 | 舊版設計 (Cal.com 體系) | 新版設計 (Apple Glassmorphism 體系) | 心理與體驗升級點 |
| :--- | :--- | :--- | :--- |
| **核心儀表板** | **單薄橫向進度條**<br>• 類似檔案下載條或問卷完成度<br>• 數值分散四周，文字擁擠 | **Apple Activity Ring 雙軸環形儀表**<br>• 左側直徑 114px 精密 SVG 漸層圓環<br>• 圓心大字直覺聚焦「剩餘/超標額度」<br>• 右側整合蛋白質微膠囊與行內編輯 | **生理閉環成就感拉滿**<br>使用者每次打開首頁，直覺看到「能量圓環」，激發每天關閉圓環的健康動力。 |
| **色彩與漸層** | **高對比生硬純色**<br>• 刺眼亮紅、死板草綠<br>• 純黑長方形按鈕 | **Apple 克制微漸層與語意色彩**<br>• 重置日：香檳琥珀金微漸層 (`#fbbf24` → `#f59e0b`)<br>• 日常攝取：翡翠薄荷綠微漸層 (`#30d158` → `#25a244`)<br>• 超標警示：珊瑚玫瑰紅微漸層 (`#ff453a` → `#e02d23`) | **高級感與視覺舒適度倍增**<br>移除廉價高飽和色，呈現高級健康穿戴裝置等級的光澤感。 |
| **表單與輸入框** | **泥濘深灰水泥塊**<br>• 全域 input 採用厚重 `bg-muted`<br>• 線框圖（Wireframe）泥濘感重 | **純白微浮動晶透盒**<br>• `bg-white dark:bg-zinc-800`<br>• 極細透明微邊框 `border-black/[0.08]`<br>• 搭配微弱環境陰影 `shadow-xs` | **消除填表心理壓力**<br>輸入框不再像冷冰冰的公文表單，而是通透輕盈的記錄槽，呼吸感充足。 |
| **按鈕與控制項** | **生硬直角/小圓角**<br>• 全寬大方塊按鈕<br>• 分段器與日期切換鬆散 | **Apple 階層化全圓角膠囊 (Pill System)**<br>• 主按鈕：Apple 曜石墨黑全圓角膠囊 (`rounded-full`)<br>• 日期導航：一體化膠囊盒 (`[‹] 日期 [›]` + 今日)<br>• 餐別切換：正統 iOS 圓潤 Segmented Control | **極致圓潤與親和手感**<br>全域按鈕具備 `active:scale-[0.98]` 彈性微回饋，拇指觸控面積嚴格遵守 ≥ 44px。 |

---

## 🎨 核心 Design Tokens 演進表

```css
/* 舊版：Cal.com SaaS Tokens */
:root {
  --color-background: #ffffff;      /* 純白平面底 */
  --color-card: #f5f5f5;            /* 單調平面淺灰卡片 */
  --color-muted: #e8e8ed;           /* 厚重水泥灰 (造成 input 泥濘感的主因) */
  --color-primary: #111111;         /* 粗黑方塊主色 */
  --color-success: #10b981;         /* 刺眼草綠 */
}

/* 新版：Apple HIG & Glassmorphism Tokens */
:root {
  --color-background: #f5f5f7;      /* Apple 羊皮淺灰畫布 (Canvas Parchment) */
  --color-foreground: #1d1d1f;      /* Apple Ink 曜石墨黑主字 */
  --color-card: rgba(255, 255, 255, 0.85); /* 水潤毛玻璃卡片 (配合 backdrop-blur-2xl) */
  --color-muted: #f2f2f7;           /* Apple System Gray 6 極淡純淨灰 */
  --color-primary: #1d1d1f;         /* 旗艦墨黑膠囊主色 */
  --color-accent: #0071e3;          /* Apple Action Blue (僅用於微型標籤與焦點外環) */
  --color-border: rgba(0, 0, 0, 0.08); /* 精密微透明細邊框 */
  --color-success: #34c759;         /* Apple Health 標誌性健康綠 */
}
```

---

## 💡 設計哲學轉變總結

1. **從「冷冰冰的資料庫」到「有溫度的高級生活助理」**：
   原本的設計過於追求 SaaS 管理後台的極簡，忽略了飲食與減重記錄本身帶有強烈的**生活感、情緒價值與心理獎勵需求**。Apple 環形進度儀表盤的引入，讓「記錄熱量」不再是一項枯燥的記帳任務，而是一場每天「為身體能量畫上完美閉環」的儀式。

2. **徹底消除「灰階泥濘感」**：
   過去誤將 `bg-muted` 作為所有輸入框的背景，造成畫面出現大塊水泥色污塊；改用純白晶透盒配合柔和外層畫布後，整體層次立刻展現出 iOS 原生 Widget 的典雅與明亮。

3. **統一且嚴謹的 Local-First 隱私承諾**：
   在美學大升級的同時，全站將隱私承諾與架構說明完整對齊現代「本機優先（Local-First）與自主雲端同步」，使 CaloLite 在外觀美感、程式結構與使用者信任度三方面皆達到頂尖水準。
