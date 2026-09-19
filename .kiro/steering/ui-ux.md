---
inclusion: always
---

# UI/UX 與介面美學設計規範 (UI & Visual Hierarchy)

本規範整合 [`docs/DESIGN.md`](../../DESIGN.md) 之 Cal.com SaaS 設計系統與現代前端互動標準，所有前端介面元件開發必須嚴格落實。

---

## 1. 空間節奏與防沾黏原則 (Spacing & Breathing Room)

- **8px 基礎空間律動**：
  - 嚴禁垂直相鄰元件的間距為 0px 或 2px。相鄰行距、標籤與文字、說明與數值之間，至少保留 `gap-2` 或 `mb-2` (8px) 以上的呼吸空間。
  - 內部清單、分隔線上下留白一律採用標準 `{spacing.xs}` (8px) 或 `{spacing.sm}` (12px)，杜絕文字擠壓沾黏。
- **階層對比 (Clear Hierarchy)**：
  - 同一區塊嚴禁重複顯示相同的狀態（例如：頂部已有年份，下方圖表標題列禁止再重複堆疊年份）。
  - 主標題 (`font-semibold text-foreground`) 與副標/數值標籤 (`text-muted-foreground`) 必須有明確的主從關係，避免兩行次級小字緊貼疊加。

---

## 2. 膠囊切換器與導航一體化 (Integrated Pill Capsules)

- **一體化膠囊 (Pill Wrapper)**：
  - 翻頁導覽器 `[‹] 日期 [›]` 應封裝為一體成型膠囊盒（`bg-muted/50 border border-border/70 rounded-full`），內嵌微型圓形箭頭與置中文字，避免箭頭與文字疏離。
  - 外部附屬操作按鈕（如「回當期」）必須與主翻頁器保持至少 `ml-2` (8px) 之安全間隙，禁止緊貼沾黏。
- **對稱平衡 (Symmetrical Nav Pills)**：
  - 切換膠囊群（如「週 / 月 / 年」）各選項應保持等寬對稱（`min-w-[36px]`），外框微邊距 `p-0.5`，按壓時具備 `active:scale-95` 微互動反饋。

---

## 3. 防抖動佈局規範 (Zero CLS & Rigid Frames)

- **外框尺寸像素鎖定**：
  - 包含週、月、年等多維度切換之圖表容器，外框高度必須 100% 嚴格齊平（如 `h-[268px]`），內部透過 `flex-1 min-h-0` 讓圖表畫布自適應，切換維度時外框尺寸完全靜止。
- **文字盒定寬錨定**：
  - 包含翻頁按鈕之容器，中央文字區域應設置定寬槽，避免文字字元長短造成翻頁按鈕在螢幕上水平忽左忽右跳躍。
