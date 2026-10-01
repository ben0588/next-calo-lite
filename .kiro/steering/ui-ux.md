---
inclusion: always
---

# UI/UX 與介面美學設計規範 (UI & Visual Hierarchy)

本規範整合 [`docs/DESIGN.md`](../../DESIGN.md) 之 **Apple 現代介面美學 (Apple HIG & Health Ecosystem)** 與現代前端互動標準，所有前端介面元件開發必須嚴格落實。

---

## 1. 空間節奏與呼吸感 (Spacing & Breathing Room)

- **8px 基礎空間律動**：
  - 嚴禁垂直相鄰元件的間距為 0px 或 2px。相鄰行距、標籤與文字、說明與數值之間，至少保留 `gap-2` 或 `mb-2` (8px) 以上的呼吸空間。
  - 卡片內距一律採用 Apple 標準 `{spacing.lg}` (20px~24px)，內容清單相鄰留白至少 `{spacing.xs}` (8px) 或 `{spacing.sm}` (12px)，杜絕擠壓感。
- **階層對比 (Clear Hierarchy)**：
  - 主標題與關鍵數據採用 Apple SF Pro 視覺階層 (`font-semibold text-foreground tracking-tight`)，次級文字採用柔和灰階 (`text-muted-foreground`)，維持清晰優雅的主從關係。
  - 同一區塊嚴禁重複顯示相同的狀態（例如：頂部已有年份，下方圖表標題列禁止再重複堆疊年份）。

---

## 2. Apple 圓角階層與膠囊切換器 (Apple Radii & Capsule System)

- **階層化圓角 (Hierarchical Rounded Scale)**：
  - **按鈕與小標籤**：一律採用全圓角膠囊型 `{rounded.full}` / `rounded-full`（如：餐別切換器、主要 CTA 按鈕、速選標籤）。
  - **內容卡片**：採用 Apple 經典大圓角 `{rounded.lg}` / `rounded-2xl` (16px~18px)，賦予介面溫潤、高親和力的現代手感。
  - **輸入框與小型控件**：採用 `{rounded.md}` / `rounded-xl` (10px~12px)。
- **一體化膠囊切換器 (Integrated Pill Wrapper)**：
  - 日期導覽器 `[‹] 日期 [›]` 應封裝為一體成型膠囊盒（`bg-muted border border-border/60 rounded-full`），內嵌微型圓形箭頭與置中文字，避免箭頭與文字疏離。
  - 外部附屬操作按鈕（如「今日」）必須與主翻頁器保持至少 `ml-2` (8px) 安全間隙，禁止緊貼沾黏。
- **對稱平衡切換器 (Symmetrical Nav Pills)**：
  - 切換膠囊群（如「早 / 午 / 晚」或「週 / 月 / 年」）各選項應保持等寬對稱，內框微邊距 `p-1`，按壓時具備 `active:scale-[0.98]` 觸覺反饋。

---

## 3. 視覺深度與微浮層材質 (Apple Soft Elevation & Materials)

- **淺色畫布懸浮卡片 (Floating Cards on Parchment)**：
  - 頁面畫布採用 Apple 經典羊皮淺灰（`#f5f5f7`），卡片採用純白高亮（`#ffffff`），搭配極細邊框（`border border-black/[0.04]` 或 `border-border/60`）與柔和微陰影（`shadow-sm shadow-black/[0.03]`），營造正統 iOS 懸浮卡片層次。
- **嚴禁生硬死黑與高飽和度色塊**：
  - 文字主色採用 Apple 墨水黑（`#1d1d1f`），避免純黑（`#000000`）造成的刺眼視覺疲勞。
  - 主要互動色採用 Apple Action Blue (`#0071e3`) 或 Health Emerald (`#34c759`)，警告紅採用 Apple Red (`#ff3b30`)，保持精緻柔和的語意色彩。

---

## 4. Apple Health 環形儀表閉環心理學 (Activity Ring & Circular Gauges)

- **閉環成就感優先 (Ring Completion Psychology)**：
  - 首頁核心指標推薦採用 **環形進度儀表 (Circular Ring / Gauge)** 取代單薄的橫條進度條，中央直覺展示「剩餘額度」，外圈圓弧呈現已攝取進度，賦予使用者完成「今日閉環」的心理獎勵。
  - SVG 圓弧進度軌跡一律套用 `strokeLinecap="round"`，營造有機圓潤的健康活力感。
- **營養素微型進度條 (Macro Sub-meters)**：
  - 蛋白質、碳水等次要指標採用對比清晰但低彩度的微膠囊條輔助，不喧賓奪主。

---

## 5. 防抖動佈局規範 (Zero CLS & Rigid Frames)

- **外框尺寸像素鎖定**：
  - 包含多維度切換之圖表容器，外框高度必須 100% 嚴格齊平（如 `h-[268px]`），內部透過 `flex-1 min-h-0` 讓圖表畫布自適應，切換維度時外框尺寸完全靜止。
- **文字盒定寬錨定**：
  - 包含翻頁按鈕之容器，中央文字區域應設置定寬槽，避免文字字元長短造成翻頁按鈕在螢幕上水平忽左忽右跳躍。

---

## 6. 圖表摘要列語意唯一性 (Summary Row Semantic Priority)

- **宏觀優先原則**：
  - 圖表摘要列在**預設狀態**下必須展示**宏觀統計值**（如月均熱量、達標天數、年均攝取），而非重複呈現參數或靜態目標數值。
- **互動下鑽原則**：
  - 僅在使用者**主動點擊/互動**後，摘要列才可切換為選取日的單筆細節（如「選取 9/19：600 kcal」）。
- **同區塊禁止重複原則**：
  - 同一卡片內（頂部膠囊列、摘要列、圖表本體）嚴禁出現兩次相同的數值。

---

## 7. 觸控目標與數值格式 (Touch Targets & Numeric Formatting)

- **44px 有效觸控目標**：
  - 所有可互動元件（按鈕、翻頁箭頭、圖表柱體 slot）的有效點擊面積必須 ≥ 44px。
- **數值等寬格式**：
  - 所有數值型數字（熱量 kcal、體重 kg、腰圍 cm、日期數字）一律套用 `font-mono tabular-nums tracking-tight`，杜絕數字字元寬度變動時造成的行寬抖動（CLS）。

---

## 8. Apple 觸覺回饋式雙態互動 (Two-State Interaction & Micro-feedback)

- **乾淨低干擾反饋**：
  - 元件只需定義兩種狀態：**預設 (Default)** 與 **啟用/按壓 (Active/Pressed)**。
  - 按壓按鈕或切換膠囊時，採用細緻的 `active:scale-[0.98] transition-transform duration-100`，營造 Apple 標誌性的彈性質感。

---

## 9. 狀態切換與加載骨架規範 (State Transition & Skeleton Zero-Jitter)

- **加載動態體驗 (animate-pulse)**：
  - 元件在狀態切換、資料加載或首頁刷新時，呈現 `animate-pulse` 閃動微光反饋。
- **加載前後 1:1 外框嚴格鎖定 (Strict 1:1 Frame Alignment)**：
  - 同一個 UI 元件在加載態與就緒態之間，外框尺寸（寬、高、Padding、邊框）必須嚴格保持 1:1 絕對一致，嚴禁加載完成後出現任何跳動或位移。

---

## 10. 行動端流暢捲動規範 (Mobile-Friendly Natural Scroll)

- **視窗無阻捲動**：行動端佈局禁止在外層 `html` / `body` 任意設定 `overflow-hidden`，應維持自然流暢的 App-Shell（`min-h-dvh overflow-y-auto`）。
- **小螢幕無截斷**：面對 iPhone SE 等短螢幕裝置（高度 ≤ 667px），確保表單下方之按鈕、今日清單與 Footer 皆可藉由滑動順暢觸達。
