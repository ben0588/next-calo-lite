# 歷史日期導航規格書 (Date Navigation Specification)

本文件定義 CaloLite 首頁的「歷史日期導航 (Date Navigator)」模組，涵蓋前後日切換、返回今天快捷鍵、自訂日期區間查詢與 Flatpickr 整合機制。

---

## 1. 設計目標與互動規範

* **單日極速切換**：左右方向鍵（36x36 圓形按鈕）快速切換前後一天。
* **返回今天**：非今日時浮現「回到今天」按鈕，一鍵還原當日視圖。
* **未來日期防呆**：若已至今日，向右切換按鈕自動處於禁用狀態（`disabled`），防止使用者記錄未來未知飲食。
* **區間查詢支援**：點擊日期文字可展開 Flatpickr 日曆，支援單選某一日或多日範圍比對。

---

## 2. 日期導航流程圖 (Date Navigation Flowchart)

```mermaid
flowchart TD
    Start(["初始進入首頁"]) --> SetToday["預設選定：今日 (YYYY-MM-DD)"]
    SetToday --> RenderNav["渲染導航列：顯示『YYYY-MM-DD (今天)』"]
    
    RenderNav --> UserAction{"使用者操作行為"}
    
    UserAction -->|"點擊向左 (前一天)"| PrevDay["日期往前偏移 1 天 (offsetDays = -1)"]
    PrevDay --> UpdateRange["更新 selectedRange"]
    
    UserAction -->|"點擊向右 (後一天)"| CheckFuture{"selectedRange < todayDate？"}
    CheckFuture -->|"否 (已是今日)"| DisableNext["按鈕禁用 (disabled，不可點擊)"]
    CheckFuture -->|"是 (過去某日)"| NextDay["日期往後偏移 1 天 (offsetDays = +1)"]
    NextDay --> UpdateRange
    
    UserAction -->|"點擊『回到今天』"| ResetToday["重設日期為 todayDate"]
    ResetToday --> UpdateRange

    UserAction -->|"點擊日期輸入框"| OpenPicker["彈出 Flatpickr 日曆選單"]
    OpenPicker --> SelectDate["使用者挑選單日或日期區間"]
    SelectDate --> UpdateRange
    
    UpdateRange --> FilterEntries["首頁重新過濾對應日期的飲食紀錄"]
```

---

## 3. 日期過濾與補記時序圖 (Date Query & Backfill Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor User as 使用者
    participant Nav as DateNavigator 元件
    participant Page as 首頁 (app/page.tsx)
    participant List as 飲食明細清單
    participant Form as 新增表單

    User->>Nav: 點擊切換至 3 天前 (例如 2026-09-16)
    Nav->>Page: onRangeChange({ startDate: "2026-09-16", endDate: "2026-09-16" })
    
    Page->>Page: 過濾 entries 中 createdAt 屬於 2026-09-16 之項目
    Page->>List: 重新渲染 3 天前的明細項目
    Page->>Page: 重算該日總攝取與進度條
    
    opt 使用者在過去日期補記飲食
        User->>Form: 輸入食物並送出
        Form->>Page: 補記時間戳自動錨定在「該日」的時間點
        Page->>Page: 儲存至 IndexedDB
        Page-->>List: 列表即時新增該筆補記資料
    end
```

---

## 4. 介面與資料格式規範

### DateRange 格式
```ts
export interface DateRange {
  /** 起始日期字串 (YYYY-MM-DD) */
  startDate: string;
  /** 結束日期字串 (YYYY-MM-DD) */
  endDate: string;
}
```

### DateNavigatorProps 介面
```ts
interface DateNavigatorProps {
  /** 目前選定之日期或區間 */
  selectedRange: DateRange;
  /** 系統當前日期字串 (YYYY-MM-DD) */
  todayDate: string;
  /** 日期變更通知回調函式 */
  onRangeChange: (newRange: DateRange) => void;
}
```