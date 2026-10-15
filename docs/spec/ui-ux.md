# 介面美學與交互體驗規格書 (UI/UX Specification)

本文件定義 CaloLite 的視覺階層、空間節奏、防抖動原則以及多狀態載入過渡規範。

---

## 1. 空間節奏與防沾黏原則 (Spacing & Hierarchy)

- **8px 空間律動**：相鄰元件間距至少保留 `gap-2` (8px) 以上，清單項目與分隔線上下留白標準化，杜絕文字緊貼擠壓。
- **階層唯一性**：同一介面區塊內禁止重複堆疊相同語意的數值或狀態（例如：頂部已有年份，下方圖表標題列不再重複呈現年份）。

---

## 2. 防抖動佈局規範 (Zero CLS & Rigid Frames)

- **外框尺寸像素鎖定**：切換日、週、月、年等多維度時，外層卡片容器高度保持一致，透過內部 `flex-1 min-h-0` 讓畫布彈性縮放，外框絕不跳躍。
- **數值等寬呈現**：所有動態數據（kcal、kg、cm、時間）套用 `font-mono tabular-nums tracking-tight`，避免字元寬度不同引發的抖動。

---

## 3. 狀態切換與加載骨架規範 (State Transition & Skeleton Zero-Jitter)

- **加載動態體驗 (animate-pulse)**：
  - 元件在狀態切換、資料加載或首頁刷新時，必須呈現 `animate-pulse` 閃動微光反饋，給予使用者明確的系統響應感知。
- **加載前後 1:1 外框嚴格鎖定 (Strict 1:1 Frame Alignment)**：
  - **核心準則**：同一個 UI 元件在加載態（Skeleton/Pulse）與就緒態（Ready）之間，外框尺寸（寬、高、Padding、邊框）必須嚴格保持 1:1 絕對一致，**嚴禁在加載完成後出現任何尺寸伸縮、文字跳動或圖標位移**。
  - **多態專屬匹配**：
    - 已登入態：加載時呈現 36px 圓形 `animate-pulse` 閃動模式，平滑切換至 36px 圓形頭像。
    - 未登入態：加載時呈現長橢圓 `animate-pulse` 閃動模式，平滑切換至長橢圓「☁️ 登入同步」按鈕；圖標與文字水平垂直精準居中，杜絕因字型加載導致的左右偏位。

---

## 4. 行動端流暢捲動規範 (Mobile-Friendly Natural Scroll)

- **視窗無阻捲動**：行動端佈局禁止在外層 `html` / `body` 任意設定 `overflow-hidden`，應維持自然流暢的 App-Shell（`min-h-dvh overflow-y-auto`）。
- **小螢幕無截斷**：面對 iPhone SE 等短螢幕裝置（高度 ≤ 667px），確保表單下方之按鈕、今日清單與 Footer 皆可藉由滑動順暢觸達，杜絕內容被瀏覽器視窗硬性切斷。

---

## 5. 彈窗與抽屜小螢幕適應規範 (Modal & Drawer Responsive Ergonomics)

- **高度空間極大化**：在短螢幕裝置上，全螢幕 Modal 容器最大高度放寬至 `max-h-[92dvh]`，內邊距收斂為 `p-3.5` ~ `p-4`（桌機維持 `p-5`），保留最大可用垂直空間。
- **保留顯著滾動指示**：在內容可滾動之 Modal 區塊中，**嚴禁套用 `no-scrollbar` 隱藏滾軸**；必須保留細緻平滑的滾輪線索，讓使用者能清楚感知內容可向下延伸。
- **手風琴內部獨立滾軸限制 (Accordion Internal Scroll Bounds)**：面對小螢幕裝置（如 375x667），手風琴展開內容容器一律套用 `max-h-[220px] sm:max-h-none overflow-y-auto`，防止單一選項展開時高度失控，將下方的其他手風琴分類與底部的操作按鈕推擠出視窗邊界。
- **預填推薦值防斷層**：表單於初次展開且無歷史存檔時，應自動帶入推薦標準參考值（如 28 歲/175cm/70kg），打開即呈現計算結果卡片，避免空狀態與 placeholder 造成的認知歧義。

---

## 6. 觸控目標與互動模型 (Touch Target & Interaction)

- **44px 有效觸控面積**：行動裝置上所有可點擊元件（按鈕、柱體 Slot）有效觸發範圍均 ≥ 44px。
- **雙態極簡模型**：按鈕僅定義 Default 與 Active 兩態，去除多餘的 Hover 放大漸變，保持 Apple-design-analysis 沉穩設計風格。
