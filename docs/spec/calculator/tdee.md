# TDEE 與 BMR 科學試算小助手規格書 (TDEE Calculator Specification)

本文件定義 CaloLite 的「TDEE / BMR 科學試算模組」，協助使用者依據個人生理參數（性別、年齡、身高、體重）與活動量係數，科學精準推估基礎代謝率 (BMR) 與每日總消耗熱量 (TDEE)，並支援一鍵套用至個人目標。

---

## 1. 科學計算公式 (Mifflin-St Jeor 方程式)

本系統採用目前國際醫學界公認最準確之 **Mifflin-St Jeor 公式**：

### 基礎代謝率 (BMR) 公式
* **男性**：`BMR = 10 × 體重(kg) + 6.25 × 身高(cm) - 5 × 年齡 + 5`
* **女性**：`BMR = 10 × 體重(kg) + 6.25 × 身高(cm) - 5 × 年齡 - 161`

### 每日總能量消耗 (TDEE) 公式
`TDEE = BMR × 活動量係數 (PAL)`

| 活動等級 | PAL 係數 | 說明 |
| :--- | :--- | :--- |
| **久坐少動** | `1.2` | 上班族、學生、幾乎不運動 |
| **輕度活動** | `1.375` | 每週輕度運動 1–3 天（慢跑、瑜珈） |
| **中度活動** | `1.55` | 每週中度運動 3–5 天（規律重訓或有氧） |
| **高強度活動** | `1.725` | 每週密集重訓或高強度訓練 6–7 天 |

---

## 2. 試算與套用流程圖 (Calculator Flowchart)

```mermaid
flowchart TD
    Start(["使用者展開 TDEE 試算"]) --> CheckConsent{"是否已同意免責條款？\n(calo_tdee_disclaimer_accepted)"}
    CheckConsent -->|"否 (首次使用)"| ShowDisclaimer["展示使用前須知與免責卡片\n(含服務條款連結與同意按鈕)"]
    ShowDisclaimer --> UserAgree["使用者點擊『我已充分了解並同意』"]
    UserAgree --> SaveConsent["持久化至 localStorage 並廣播事件解鎖"]
    SaveConsent --> InputForm

    CheckConsent -->|"是"| LoadCached["讀取先前快取之 UserProfile"]
    LoadCached --> InputForm["輸入參數：性別、年齡、身高、體重、活動強度"]
    
    InputForm --> Validate{"數值檢驗是否合法？\n(年齡 10-120、身高 50-250、體重 20-300)"}
    Validate -->|"否"| ShowHint["提示輸入合法人體範圍數值"]
    
    Validate -->|"是"| CalcBMR["計算 BMR (Mifflin-St Jeor 公式)"]
    CalcBMR --> CalcTDEE["計算 TDEE = BMR × PAL"]
    CalcTDEE --> CalcFatLoss["計算高效減脂建議值：TDEE × 0.8 (-20%)\n(底限不得低於 BMR)"]
    CalcFatLoss --> CalcProtein["計算蛋白質建議區間 (g)"]
    
    CalcProtein --> RenderResults["呈現基礎指標與雙模式套用按鈕：\nBMR、TDEE、高效減脂 (-20%)、維持體重"]
    
    RenderResults --> ActionSelect{"使用者點選操作"}
    ActionSelect -->|"點擊『高效減脂 (-20%)』"| ApplyFatLoss["目標熱量設為 Math.max(BMR, TDEE × 0.8)"]
    ActionSelect -->|"點擊『維持體重』"| ApplyTdee["目標熱量設為 TDEE"]
    
    ApplyFatLoss --> SaveAndClose["儲存 UserProfile 與目標至 IndexedDB 並關閉彈窗"]
    ApplyTdee --> SaveAndClose
```

---

## 3. 健康安全防護底限與法律免責

* **醫療免責授權機制（方案 B 實作）**：使用者初次展開試算時，必須明確閱讀並點擊「我已充分了解並同意，開始試算」，系統記錄於 `localStorage`（鍵名：`calo_tdee_disclaimer_accepted`）。此舉既兼顧法律防護，又透過手風琴內部切換避免多層彈窗疊加破壞 UX。
* **防範極端低熱量危機（不觸發生存飢餓模式）**：系統計算「高效減脂 (-20%)」熱量時，**強制受限不得低於 BMR 基礎代謝數值**。若 `Math.round(TDEE × 0.8) < BMR`，則自動校正為 `BMR`，防止使用者因熱量赤字過激導致代謝適應、內分泌紊亂或肌肉大量流失。
* **本地快取持久化**：使用者計算後，個人生理參數自動保存於 IndexedDB (`calo_lite_user_profile`)，下次開啟無需重複填寫。