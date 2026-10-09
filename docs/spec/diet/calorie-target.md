# 每日熱量目標與進度條規格書 (Calorie Target & Progress Specification)

本文件定義 CaloLite 首頁的「每日熱量目標與進度追蹤」功能，包含目標預算設定、行內即時編輯、進度條百分比計算、超標告警與蛋白質雙指標整合。

---

## 1. 功能概述與視覺目標

* **直覺掌握預算**：卡片頂部突出顯示「今日已攝取」、「目標上限」與「剩餘額度 (或超出額度)」。
* **零跳轉行內修改**：點擊鉛筆圖示即可在原地展開數字輸入框，即時調整目標熱量。
* **高對比進度條**：進度條寬度平滑過渡（`transition-all duration-300`），超標時以紅色高亮警示。
* **雙指標聯動**：當使用者有記錄蛋白質時，卡片內同步呈現蛋白質攝取與個人建議目標區間。

---

## 2. 熱量狀態流程圖 (Calorie State Flowchart)

```mermaid
flowchart TD
    Start(["接收今日總攝取 current 與 目標 target"]) --> CalcRatio["計算攝取比例：ratio = current / target * 100"]
    CalcRatio --> CheckLimit{"是否超出目標？ (current > target)"}
    
    CheckLimit -->|"否 (未超標)"| NormalState["正常進度狀態"]
    NormalState --> RenderNormalBar["進度條：主題色 (Primary)\n寬度：ratio% (上限 100%)"]
    NormalState --> ShowRemaining["顯示：剩餘 (target - current) kcal"]
    
    CheckLimit -->|"是 (已超標)"| OverState["超標警示狀態"]
    OverState --> RenderOverBar["進度條：警示紅 (Rose-500)\n寬度：滿格 100%"]
    OverState --> ShowOver["顯示：超出 (current - target) kcal (高亮提醒)"]

    NormalState --> CheckProtein{"是否有蛋白質數據？"}
    OverState --> CheckProtein
    
    CheckProtein -->|"有"| ShowProteinBar["渲染蛋白質進度徽章與目標區間"]
    CheckProtein -->|"無"| End(["渲染完成"])
    ShowProteinBar --> End
```

---

## 3. 行內編輯生命週期時序圖 (Inline Edit Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor User as 使用者
    participant Card as CalorieProgress 卡片
    participant Form as 行內編輯表單
    participant Context as CaloProvider
    participant IDB as IndexedDB

    User->>Card: 點擊目標旁之「編輯鉛筆」按鈕
    Card->>Form: isEditing = true，聚焦數值輸入框
    
    alt 取消編輯
        User->>Form: 點擊「取消」或按 Esc
        Form->>Card: isEditing = false，還原原數值
    else 儲存新目標
        User->>Form: 輸入新熱量 (例如 2200) 並按 Enter
        Form->>Form: 驗證：500 <= target <= 10000
        Form->>Context: updateTargetCalories(2200)
        Context->>IDB: set("calo_lite_target_calories", 2200)
        IDB-->>Context: 儲存成功
        Context-->>Card: 更新 targetCalories 屬性
        Card->>Card: isEditing = false，進度條動態重繪
    end
```

---

## 4. 數值規範與邊界條件

1. **熱量目標限制**：
   * 最小值：`500 kcal`（防範過度節食危險）。
   * 最大值：`10,000 kcal`（合理日常範圍上限）。
   * 預設值：`2000 kcal`。
2. **進度條百分比演算法**：
   ```ts
   const percentage = Math.min(Math.max(Math.round((current / target) * 100), 0), 100);
   ```
   * 視覺進度條最大鎖定在 `100%`，避免超標時寬度超出卡片容器。
   * 超標時（`current > target`），進度條顏色轉為 `bg-rose-500`，並在數值標籤以紅色醒目標註 `+X kcal`。