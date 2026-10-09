# 多維度熱量趨勢規劃書 (週 / 月 / 年 Multi-Timeframe Trend Plan)
> **狀態**：✅ 已驗收完成 (Completed)  
> **建立日期**：2026-09-17  
> **完成日期**：2026-09-17  
> **適用專案**：CaloLite (Next.js 16 / React 19 / Tailwind 4)  
> **設計規範遵循**：[`docs/DESIGN.md`](../../DESIGN.md) (Cal.com SaaS 設計系統)

---

## 1. 核心訴求與設計目標

本規劃書旨在將 CaloLite 既有的「近 7 日微趨勢」升級為兼具宏觀週期與微觀下鑽的**多維度趨勢分析中心（週 / 月 / 年）**：

1. **宏觀洞察長期飲食趨勢**：
   * **週視圖 (Week)**：掌握近 7 日每日節奏、熱量高低波動。
   * **月視圖 (Month)**：一覽單月（28~31 天）熱量達標率、連貫性與平準赤字。
   * **年視圖 (Year)**：對比全年 12 個月份的月均攝取熱量，回顧四季減脂/維持成果。
2. **極致互動與下鑽 (Drill-down)**：
   * 點擊「年視圖」柱狀圖上的某個月份，自動下鑽至該「月視圖」。
   * 點擊「月視圖」柱狀圖上的某一天，自動選定該日並展開當日飲食明細清單。
3. **指標即時聯動 (Reactive Metrics)**：
   * 下方的四大統計指標卡（日均熱量、累計赤字/盈餘、達標天數比率、日均蛋白質）隨選定時段動態重新計算。
4. **嚴格遵循 DESIGN.md 規範**：
   * 採用 Cal.com 經典的 `nav-pill-group` 膠囊切換器。
   * 統一卡片底色 (`#f5f5f5`)、12px 圓角 (`rounded.lg`)、微陰影與黑白極簡墨色主調。

---

## 2. 介面視覺與互動規範 (UI & Interaction Specs)

### 2.1 頂部極簡導覽列與摘要卡片翻頁合流 (`TrendSummaryCard` + `nav-pill-group`)

依照 `docs/DESIGN.md` 與 `.agents/skills/ui-ux/SKILL.md` 規範，於 2026-09-19 進行視覺去重與防抖重構：
* **頂部極簡單行導覽 (`TrendNavPills`)**：
  * 左側：「返回紀錄」小按鈕，右側緊湊型 `nav-pill-group`（`週` · `月` · `年` 等寬 `min-w-[36px]` 對稱平衡），高度僅佔 36px。
  * 徹底移除原本獨立佔據一整排的日期翻頁列，消除與下方灰色摘要卡片重複出現日期的視覺怪異感。
* **週期翻頁一體化膠囊與防沾黏導覽 (`TrendSummaryCard`)**：
  * **一體成型膠囊盒**：翻頁按鈕 `[‹]` 與 `[›]` 以及日期封裝於統一微底色膠囊（`bg-muted/60 border border-border/80 rounded-full p-0.5`），日期於膠囊內部定寬居中，兼具聚攏感與 100% 防抖。
  * **當期按鈕安全間距**：「回當期」按鈕保持 `ml-2`（8px）獨立呼吸間距，徹底消除與右箭頭邊緣沾黏吸附的視覺瑕疵。
  * **數據網格疏解**：三欄指標上方分隔線升級為 `pt-2.5 mt-1`（10px），與上方提示文字保持良好階層。
* **圖表卡片雙列疏解與等高像素鎖定（Zero CLS 零抖動）**：
  * **消除雙列沾黏**：第一排 Segmented Tabs 與第二排指標摘要列之間增加標準 `mb-2`（8px）呼吸間距，徹底分開標籤與下方標題。
  * **清理贅餘資訊**：移除第一排右側重複的年份字樣，由第二排統一呈現起迄數據，層次錯落有致。
  * 週 (`MicroTrend`)、月 (`MonthlyBarChart`)、年 (`YearlyBarChart`) 卡片外框規格 100% 統一鎖定為 `h-[268px]`，SVG 畫布等比適應，切換維度時下方飲食明細完全靜止、零抖動。
* **規範整合 (.kiro/steering/ui-ux.md)**：
  * 正式建立全域 Steering 規範，強制落實 `docs/DESIGN.md` 之 8px 空間律動、防沾黏、階層留白與 Zero CLS 準則。

### 2.2 三大時間維度圖表繪製規格

| 維度 | X 軸單元 | 柱體數量 | 柱寬 (Bar Width) | 圖表特殊視覺元素 | 下鑽行為 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **週 (Week)** | 星期簡寫 (日~六) | 7 根柱 | 24px (大) | 虛線目標熱量基準線、超標紅柱/達標灰黑柱 | 點選某日直接選取 |
| **月 (Month)** | 日期序號 (1~31) | 28~31 根柱 | 6~8px (適應等寬) | 週末背景微淡陰影槽、超標警戒標記 | 點選某日展開當日清單 |
| **年 (Year)** | 月份 (1~12月) | 12 根柱 | 16px (中) | 全年平均目標基準線、當前月份專屬高亮 | 點選該月直接跳入月視圖 |

* **高度與比例**：圖表卡片高度嚴格固定為 268px，保持在行動裝置直向螢幕中不過度佔用空間且切換完全不推擠。
* **選取狀態反饋**：被選中的單元柱呈現黑底高亮 (`#111111`)，並在頂部浮出 Tooltip 顯示當日/當月精確數值。

### 2.3 統計摘要卡聯動 (`TrendSummaryCard`)

下方 4 張卡片（`rounded.lg`，背景 `#f5f5f5`，內邊距 16px）：

1. **區間日均熱量 (Average Calories)**：
   * 週：7 天日均值。
   * 月：該月實際記錄天數之日均值。
   * 年：全年度有效記錄天數之總平均值。
2. **總赤字 / 盈餘 (Total Deficit / Surplus)**：
   * 公式：$\sum (\text{每日目標熱量} - \text{每日實攝熱量})$。
   * 數值為正顯示綠色赤字（減脂進度良好），數值為負顯示琥珀色微盈餘。
3. **達標率 (Target Compliance)**：
   * 週：呈現「X / 7 天」。
   * 月：呈現「X / 當月總天數 (例如 24/31 天)」。
   * 年：呈現「全年達標百分比 (例如 78%)」。
4. **日均蛋白質 (Average Protein)**：
   * 對照使用者 TDEE 身體參數目標範圍，標示是否符合營養均衡標準。

---

## 3. 前端架構與演算法設計 (Component & Logic Architecture)

```
components/
├── trend/
│   ├── trend-container.tsx         # [NEW] 趨勢總容器 (nav-pill-group 狀態管理、翻頁導航)
│   ├── charts/
│   │   ├── weekly-bar-chart.tsx    # [REFACTOR] 原 micro-trend.tsx 重構為週視圖
│   │   ├── monthly-bar-chart.tsx   # [NEW] 月度連續柱狀圖 (支援 28-31 天自適應排版)
│   │   └── yearly-bar-chart.tsx    # [NEW] 年度 12 個月月均對比圖
│   └── trend-metric-cards.tsx      # [REFACTOR] 原 trend-summary-card.tsx 增強動態維度適配
```

### 3.1 聚合計算演算法 (Data Aggregation Engine)

在客戶端 Hook `useTrendMetrics(timeframe, anchorDate)` 內進行高效記憶化計算（`useMemo`）：

```typescript
export type TimeframeMode = "week" | "month" | "year";

export interface TimeframeRange {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  label: string;     // 例如 "2026年 9月" 或 "2026年度"
}

// 根據時間戳快速歸納單月每日總量
export function aggregateMonthlyData(entries: CaloEntry[], year: number, month: number) {
  // 取得該月總天數 (28~31)
  const daysInMonth = new Date(year, month, 0).getDate();
  // 建立日期 Map 進行 O(N) 累加
  // ...
}

// 根據時間戳快速歸納年度各月份月均量
export function aggregateYearlyData(entries: CaloEntry[], year: number) {
  // 建立 12 個月的累計與天數陣列
  // ...
}
```

---

## 4. 推進時程與開發里程碑 (Milestones)

* **Phase 1：膠囊導航與狀態抽象**
  * 在 `components/trend/` 建立 `nav-pill-group` 膠囊切換元件與前後週期翻頁控制器。
  * 抽象 `useTrendTimeframe` 狀態 Hook（管理 `currentMode` 與 `anchorDate`）。
* **Phase 2：月趨勢圖表與自適應 SVG 實作**
  * 實作 `MonthlyBarChart`，適配 28~31 天等寬條形，加入週末淡色槽與超標色階。
  * 支援點擊單日，自動選中並同步更新下方詳細資料。
* **Phase 3：年趨勢圖表與下鑽互動**
  * 實作 `YearlyBarChart`，呈現 1~12 月月均熱量柱。
  * 實作下鑽（Drill-down）互動：點擊月份柱體自動將模式切換為「月」，並錨定至該月份。
* **Phase 4：指標統計卡整合與視覺收斂**
  * 確保所有尺寸、邊框、陰影嚴格對齊 `docs/DESIGN.md`。
  * 驗證在 iPhone PWA、Android Chrome 與桌機高解析度螢幕下的極致清晰度。
