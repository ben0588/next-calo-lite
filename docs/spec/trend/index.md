# 多維度熱量趨勢分析規格書 (Trend Analysis Specification)

本文件定義 CaloLite 的「多維度熱量趨勢 (Trend Analysis)」分析模組，包含週 (Week)、月 (Month)、年 (Year) 三層級時間跨度切換、動態指標卡聯動、連續條形圖與點擊下鑽能力。

---

## 1. 核心設計架構

* **Cal.com 膠囊分頁組件 (`nav-pill-group`)**：極簡切換週/月/年，切換時維持零高度破版抖動。
* **月度自適應連續圖表**：支援 28~31 天動態自適應排版，週末以淡槽提示，長按/懸停顯示當日明細 Tooltip。
* **年度柱狀圖點擊下鑽 (Drilldown)**：點擊任一月份柱狀體，自動將時間維度切換至該「月度視圖」，提供順暢的資料探索體驗。
* **全域指標卡聯動**：上方四大指標卡（總攝取、日均熱量、熱量赤字/盈餘、體重變化）隨選定時段實時動態聚合。

---

## 2. 時間維度切換與下鑽流程圖 (Timeframe & Drilldown Flowchart)

```mermaid
flowchart TD
    Start(["進入趨勢分析頁 (/trend)"]) --> DefaultView["預設載入：本月 (Month) 視圖"]
    DefaultView --> CalcMetrics["根據選定時段聚合歷史 entries 與 metrics"]
    CalcMetrics --> RenderDashboard["渲染四大指標卡 + 對應圖表"]
    
    RenderDashboard --> UserInteraction{"使用者操作"}
    
    UserInteraction -->|"點選『週』分頁"| SwitchWeek["切換為 7 天連續對比折線/條形圖"]
    UserInteraction -->|"點選『年』分頁"| SwitchYear["切換為 12 個月份均值長條圖"]
    
    SwitchYear --> ClickMonthBar["點擊年度圖表中特定月份 (例如 7 月)"]
    ClickMonthBar --> TriggerDrilldown["觸發下鑽 (Drilldown) 動作"]
    TriggerDrilldown --> AutoSwitchMonth["自動切換為『月視圖』並將目標月份設為 7 月"]
    AutoSwitchMonth --> CalcMetrics
    
    SwitchWeek --> CalcMetrics
```

---

## 3. 四大指標卡計算規則 (`lib/trend-aggregator.ts`)

1. **總熱量攝取 (Total Intake)**：選取區間內所有飲食條目的熱量總和 (kcal)。
2. **每日平均熱量 (Daily Average)**：`總攝取熱量 / 區間天數`。
3. **熱量赤字 / 盈餘 (Deficit / Surplus)**：`每日目標總量 - 總攝取熱量`。
   * 赤字（攝取 < 目標）：綠色顯示，代表健康消耗。
   * 盈餘（攝取 > 目標）：紅色顯示，代表過量攝取。
4. **體重淨變化 (Weight Trend)**：區間內第一筆體重與最後一筆體重的差值 (kg)。