# 本機資料備份與還原規格書 (Backup & Restore Specification)

本文件定義 CaloLite 的「資料備份與還原 (Data Backup & Restore)」功能，保障使用者的資料自主所有權 (Data Ownership)，支援標準 JSON 格式的一鍵匯出與本機還原。

---

## 1. 設計定位

* **無廠商鎖定 (No Lock-in)**：使用者不需要依賴任何雲端伺服器，即可將所有歷史記錄以公開、可讀的 JSON 格式完整下載至個人電腦或手機。
* **版本向後兼容**：還原引擎自動識別 v1（舊單日飲食）與 v2（全量飲食 + 身體指標 + 個人設定），平滑遷移舊版備份檔案。
* **資料安全驗證**：匯入時進行結構與邊界校驗，防止無效或損毀之 JSON 導致應用程式崩潰。

---

## 2. 備份匯出與還原時序圖 (Backup & Restore Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor User as 使用者
    participant UI as SettingsModal 設定視窗
    participant Provider as CaloProvider (資料層)
    participant Browser as 瀏覽器檔案系統
    participant IDB as 本機 IndexedDB

    rect rgb(240, 248, 255)
        Note over User, Browser: 匯出備份流程 (Export)
        User->>UI: 點擊「匯出資料備份」
        UI->>Provider: exportBackup()
        Provider->>Provider: 組裝 BackupPayload v2 物件
        Provider->>Browser: 建立 Blob 並觸發下載：calo-lite-backup-YYYYMMDD.json
        Browser-->>User: 儲存 JSON 檔案至本地硬碟
    end

    rect rgb(255, 250, 240)
        Note over User, Browser: 還原備份流程 (Restore)
        User->>UI: 點擊「匯入備份檔案」並選取 JSON 檔案
        UI->>UI: FileReader 讀取檔案內容並 JSON.parse
        UI->>UI: 執行結構完整性校驗 (驗證 entries 是否為陣列)
        UI->>Provider: restoreBackup(entries, target, profile, metrics, settings)
        Provider->>IDB: 平行寫入 ALL_ENTRIES, TARGET, METRICS 等資料庫 Key
        IDB-->>Provider: 寫入成功
        Provider-->>UI: 刷新 React 全域狀態
        UI-->>User: 彈出成功通知：「已成功還原 N 筆紀錄」
    end
```

---

## 3. 備份檔案結構規格 (Payload v2)

```json
{
  "version": 2,
  "exportedAt": 1726752000000,
  "targetCalories": 2000,
  "entries": [
    {
      "id": "entry_1726752100000",
      "name": "燕麥拿鐵",
      "calories": 180,
      "protein": 5,
      "createdAt": 1726752100000,
      "updatedAt": 1726752100000
    }
  ],
  "userProfile": {
    "gender": "male",
    "age": 28,
    "height": 175,
    "weight": 70,
    "activityLevel": 1.4
  },
  "metrics": [
    {
      "id": "metric_2026-09-19",
      "date": "2026-09-19",
      "weightKg": 70.2,
      "waistCm": 79.5,
      "updatedAt": 1726752000000
    }
  ],
  "metricSettings": {
    "trackWeight": true,
    "trackWaist": true
  }
}
```

---

## 4. 容錯與校驗防護機制

1. **檔案類型過濾**：檔案選取器限定 `accept=".json,application/json"`。
2. **JSON 解析防護**：使用 `try...catch` 包覆 `JSON.parse`，若格式錯誤提示「檔案格式不符合 JSON 規範」。
3. **版本自適應相容**：
   * 若偵測為舊版 v1 格式（無 metrics 與 profile），自動將其補齊為預設空值後寫入，不遺失任何歷史飲食數據。

---

## 5. 本機資料清空與防呆機制 (Local Data Erasure)

1. **一鍵抹除自主權 (Right to Erasure)**：
   * 使用者無須打開瀏覽器開發人員工具 (DevTools)，可隨時於「偏好設定 > 資料備份」點擊「清空本機資料」。
2. **Apple 二次確認防呆 Dialog**：
   * 點擊清空時展開高優先級確認彈窗，提供「先下載備份 (.json) 再清空」與「直接清空」雙操作選項，杜絕手滑誤觸導致資料遺失。
3. **雲端同步保護隔離**：
   * 若使用者處於已登入狀態，執行清空本機時會自動寫入 `calo_lite_sync_paused = true`（暫停保護態），防止背景自動同步再次自雲端拉取舊資料覆蓋本機清空狀態；雲端備份本身完整保留不受影響。