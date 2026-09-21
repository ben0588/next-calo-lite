# 蛋白質追蹤與建議區間規格書 (Protein Tracking Specification)

本文件定義 CaloLite 的「蛋白質 (Protein)」選填速記與科學建議攝取區間聯動機制。

---

## 1. 核心設計理念

* **完全自由選填**：蛋白質不是強迫欄位。只想記熱量的使用者可直接留空；有重訓、增肌或減脂需求的使用者可填寫蛋白質克數 (g)。
* **體重與活動量動態聯動**：若使用者曾在設定填寫個人體態（體重與活動量 PAL），系統自動根據運動營養學公式換算出每日最佳蛋白質克數建議範圍。
* **雙指標進度儀表**：進度條卡片自動同步呈現「已攝取克數」與「目標範圍」，當達到低標時轉為達成徽章。

---

## 2. 蛋白質建議區間計算演算法

依據國民健康署國人膳食營養素參考攝取量 (DRIs) 與國際運動營養學會 (ISSN) 標準：

| 日常活動強度 (PAL) | 係數範圍 (g / kg 體重) | 適用對象 |
| :--- | :--- | :--- |
| **久坐族群** (`<= 1.25`) | `體重 × 1.1 ~ 1.2 g` | 上班族、學生、少運動之基本肌肉維護 |
| **輕度活動** (`1.26 ~ 1.4`) | `體重 × 1.2 ~ 1.4 g` | 每週 1~3 次輕度運動、日常需走動者 |
| **中度活動** (`1.41 ~ 1.6`) | `體重 × 1.4 ~ 1.6 g` | 每週 3~5 次中高強度訓練、減脂防掉肌肉 |
| **高強度運動** (`> 1.6`) | `體重 × 1.6 ~ 1.8 g` | 密集阻力重訓、運動員或高修復需求者 |

### 計算公式實作 (`lib/tdee.ts`)
```ts
export function calculateProteinRange(
  weight: number,
  activityLevel: number
): { min: number; max: number } {
  if (weight <= 0) return { min: 0, max: 0 };

  let minMultiplier = 1.1;
  let maxMultiplier = 1.2;

  if (activityLevel > 1.6) {
    minMultiplier = 1.6;
    maxMultiplier = 1.8;
  } else if (activityLevel > 1.4) {
    minMultiplier = 1.4;
    maxMultiplier = 1.6;
  } else if (activityLevel > 1.25) {
    minMultiplier = 1.2;
    maxMultiplier = 1.4;
  }

  return {
    min: Math.round(weight * minMultiplier),
    max: Math.round(weight * maxMultiplier),
  };
}
```

---

## 3. 蛋白質狀態判定流程圖 (Protein State Flowchart)

```mermaid
flowchart TD
    Start(["使用者輸入飲食紀錄"]) --> CheckInput{"是否有輸入蛋白質 (protein)？"}
    
    CheckInput -->|"否 (留空)"| SaveOnlyCalo["僅累計熱量，不影響蛋白質指標"]
    CheckInput -->|"是 (填寫數值)"| ValidateProtein{"驗證：0 <= protein <= 500？"}
    
    ValidateProtein -->|"否"| RejectInput["忽略無效蛋白質數值"]
    ValidateProtein -->|"是"| SaveProtein["儲存至 IndexedDB，並累計今日蛋白質總量"]
    
    SaveProtein --> CheckProfile{"是否有個人體態資料 (體重與活動量)？"}
    CheckProfile -->|"無"| ShowTotalOnly["僅顯示累計數值 (例如：『蛋白質 45g』)"]
    CheckProfile -->|"有"| CalcRange["呼叫 calculateProteinRange 計算目標區間 (min ~ max)"]
    
    CalcRange --> CompareTarget{"已攝取是否達到低標？ (current >= min)"}
    CompareTarget -->|"未達成"| ShowProgress["進度指示：45 / 75~90g (進行中)"]
    CompareTarget -->|"已達成"| ShowSuccess["顯示綠色達成徽章 (達標)"]
```

---

## 4. 數值精度與呈現規範 (Decimal Precision & Formatting)

- **輸入精度**：支援小數點後 1 位輸入（原生表單屬性 `step="0.1"`，範圍 `0 <= protein <= 500`）。
- **四捨五入防抖**：存入前透過 `Math.round(parsedProtein * 10) / 10` 四捨五入至第 1 位小數，累加計算亦執行精度收斂，杜絕 IEEE 754 浮點數精度漂移（如 `25.300000000000004`）。
- **呈現規則**：
  - 當數值為整數時，省略尾隨小數點（如 `12g`、`20g`）。
  - 當數值含小數時，顯示至第 1 位（如 `12.5g`、`24.8g`）。
- **快捷標籤聯動**：點擊快捷食物標籤 (Quick Chips) 時，完整回填包含小數點的蛋白質數值至輸入表單。