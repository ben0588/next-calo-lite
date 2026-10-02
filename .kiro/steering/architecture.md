---
inclusion: always
---

# 架構與跨裝置雲端同步規範 (Architecture & Cloud Sync Protocol)

本專案 CaloLite 支援本機 IndexedDB 離線存取與基於 Upstash Redis 的跨裝置無縫漫遊。
為杜絕「本機有功能、換台裝置設定就遺失」的斷層現象，本文件制定全域強制之架構與同步清單。

---

## 核心原則：零孤立狀態 (Zero Isolated State)

- **狀態一致性**：凡是在本機持久化儲存（IndexedDB / LocalStorage）的使用者資料，在登入 OAuth 後，**必須 100% 具備跨裝置雲端同步與雙向合併能力**，嚴禁建立僅存於本機的孤立設定。
- **LWW 雙向仲裁 (Last-Write-Wins)**：設定類資料以快照時間戳 `exportedAt` 進行衝突仲裁，新版覆蓋舊版。
- **防抖即時上傳**：使用者於介面異動任何設定，必須在 2 秒內透過背景防抖機制自動推播至雲端，無需使用者手動點擊保存。

---

## 新增/擴充偏好設定的 4 大必改檔案清單 (The 4-Step Checklist)

當專案新增任何**使用者偏好設定、目標數值、體態參數、計算模型或排程規則**時，**必須同時依序完成以下 4 大檔案之改動**：

### 1. 雲端負載與合併演算法 (`lib/utils/sync-merge.ts`)
- [ ] **擴充 Payload 模型**：在 `CloudSyncPayload` interface 擴充該設定型別（例如 `refeedSettings?: RefeedSettings | null;`）。
- [ ] **LWW 時間戳仲裁**：在 `mergeSnapshots` 第 3 區塊（偏好設定合併），使用 `isCloudNewerForConfig` 比對新舊並回傳最新值。
- [ ] **變更偵測矩陣**：在 `hasLocalChanges` 與 `hasCloudChanges` 的 `JSON.stringify` 比較清單中加入該設定，確保兩端差異能觸發回寫或上傳。
- [ ] **寫入 Merged 快照**：將合併後結果塞入回傳的 `merged: CloudSyncPayload` 物件。

### 2. 跨裝置同步核心 Hook (`hooks/useCrossDeviceSync.ts`)
- [ ] **定義 Storage Key**：新增或確認該設定對應的 IndexedDB 常數鍵名（如 `calo_lite_xxx_settings`）。
- [ ] **本機快照收集 (`getLocalSnapshot`)**：在 `Promise.all` 中補上 `get<T>(STORAGE_KEY)`，並填入回傳物件中打包上傳。
- [ ] **雲端新版回寫 (`syncNow`)**：在 `mergeResult.hasLocalChanges` 區塊，將雲端最新值推入 `writePromises` 寫回本機 IndexedDB。
- [ ] **安全驗證守衛 (`validateSyncPayload`)**：在反序列化驗證函式中，加入該欄位的型別安全防禦檢查，防止竄改注入。

### 3. 全域資料中心 Provider (`components/providers/calo-provider.tsx`)
- [ ] **初始加載與事件刷新 (`loadData`)**：確保 `loadData()` 於首屏及 `calo_data_synced` 廣播觸發時，能自動從 IndexedDB 重新讀取並刷新 State。
- [ ] **時間戳更新與異動廣播**：在該設定的更新函式（如 `updateXxxSettings`）中，**必須執行以下兩行**：
  ```ts
  if (typeof window !== "undefined") {
    localStorage.setItem(CONFIG_UPDATED_AT_KEY, Date.now().toString());
  }
  dispatchLocalMutation(); // 觸發 2 秒防抖背景自動上傳雲端
  ```

### 4. 手動備份與還原 (`components/settings-modal.tsx`)
- [ ] **JSON 匯出**：在匯出備份物件中包含該設定。
- [ ] **JSON 匯入防禦**：在解析 JSON 備份檔時進行防禦性型別檢查，並透過 `restoreBackup` 還原至本機庫。

---

## 提交前自我檢核 (Pre-Commit Verification)

在交付任何偏好設定功能前，AI 助手必須自我核對：
- [ ] 電腦端修改該設定後，是否能在 DevTools Network 看到帶有該欄位的 `POST /api/sync`？
- [ ] 清空手機端本機快取後登入，該設定是否能自動同步呈現？
- [ ] 手動匯出 JSON 備份檔，該欄位是否完整保留？
