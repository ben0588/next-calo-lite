# 標籤管理與推薦排除規劃書 (Tag Blacklist & Exclusion Plan)

> **狀態**：✅ 已實作完成 (Completed)  
> **建立日期**：2026-10-15  
> **完成日期**：2026-10-17（聚焦方案 A「純隱藏/黑名單推薦排除」，不更動歷史紀錄）  
> **目標階段**：第七階段 (Phase 7)  
> **適用專案**：CaloLite (Next.js 16 / React 19 / Tailwind 4)  
> **規範遵循**：[`docs/DESIGN.md`](../../DESIGN.md) (Apple-design-analysis 設計系統) 與 [`.kiro/steering/architecture.md`](../../.kiro/steering/architecture.md) (Cloud Sync Protocol)

---

## 1. 產品核心訴求與邊界守則 (Core Principles & Guardrails)

目前 CaloLite 的「常用速選標籤列 (`QuickChips`)」、「食物自動補全 (`FoodAutocomplete`)」與「標籤庫抽屜 (`FoodLibraryDrawer`)」均採智慧演算法，由使用者歷史飲食紀錄（`entries`）依出現頻率與餐別動態推算。

### 解決的真實痛點
1. **錯別字殘留**：過去曾不慎輸入錯字食物（例如將「無糖豆漿」誤打成「無糖豆江」），該錯字食物會永久殘留在標籤候選名單中。
2. **短期飲食或過期偏好**：某段時間頻繁食用某種特定外食（如減脂期短期吃特定便當），之後不再食用，卻始終佔據首頁 Top 9 常用標籤寶貴版位。
3. **測試與誤操作干擾**：測試或手滑輸入的食物名稱無法自推薦池中移除，影響日常 3 秒速記流暢度。

### 核心邊界與防線 (Guiding Principles)
1. **零歷史資料破壞（方案 A 核心精神）**：
   - **本功能僅作用於「推薦池過濾與黑名單排除」**。
   - **歷史飲食紀錄完全不受任何影響**：過往所有日期的流水帳條目、熱量加總、蛋白質加總 100% 完整保留，絕不刪改任何歷史數據。
2. **極致輕量與 3 秒速記心智模型**：
   - 隱藏標籤為一鍵完成操作，**不跳出繁瑣的二選一確認對話框**。
   - 隱藏後立即透過 Apple 風格輕量 Toast 提供「復原 (Undo)」操作（5 秒緩衝期），確保容錯率。
3. **資料主權與隨時復原**：
   - 在標籤庫抽屜提供清晰的「已隱藏標籤」專屬管理分頁，隨時支援一鍵取消隱藏（恢復推薦）。
4. **雲端漫遊協議相容 (Cloud Sync Protocol)**：
   - 隱藏標籤清單視為使用者偏好設定之一，嚴格遵循工作區 `.kiro/steering/architecture.md` 規範之 4 大必改檔案清單，支援 IndexedDB 離線存取、JSON 備份與 Upstash Redis 跨裝置雙向同步。

---

## 2. 資料模型與正規化設計 (Data Schema & Normalization)

### 2.1 正規化比對規則 (Tag Normalization)
為避免因全形/半形空白或英文字母大小寫差異導致過濾失效，全域統一採用正規化字串作為比對鍵值：

```typescript
/**
 * 食物標籤名稱正規化函式
 * 規則：去除頭尾半形與全形空白（\s 與 \u3000），並轉為小寫
 */
export function normalizeTagName(name: string): string {
  return name.trim().replace(/^[\s\u3000]+|[\s\u3000]+$/g, "").toLowerCase();
}
```

### 2.2 黑名單資料結構 (TypeScript Model)

在全域型別中新增 `HiddenTagRecord`：

```typescript
export interface HiddenTagRecord {
  /** 正規化食物鍵值（例如 '無糖豆江'、'latte'） */
  normalizedName: string;
  /** 使用者最初隱藏時的原始顯示名稱（例如 '無糖豆江'、'Latte'） */
  originalName: string;
  /** 隱藏建立時間戳記（毫秒，Date.now()） */
  hiddenAt: number;
}
```

### 2.3 推薦過濾行為約定
- **推薦池排除**：
  在計算 `QuickChips`、`FoodAutocomplete`、`FoodLibraryDrawer` 推薦名單時，建立 `Set<string>` 快速比對：
  ```typescript
  const hiddenSet = new Set(hiddenTags.map(t => t.normalizedName));
  if (hiddenSet.has(normalizeTagName(entry.name))) continue;
  ```
- **手動再次輸入之行為**：
  若使用者日後在輸入框手動完整輸入已被隱藏的食物名稱並送出，系統**正常新增該筆飲食紀錄**，但**不會**自動將其移出黑名單。若要讓該食物重回推薦池，使用者需至標籤庫的「已隱藏」分頁主動點擊「恢復」。

---

## 3. 雲端同步與持久化規範 (Cloud Sync Protocol — 4 大必改檔案)

依據工作區 [`.kiro/steering/architecture.md`](../../.kiro/steering/architecture.md) 規範，本偏好設定嚴格實作以下 4 大檔案改動：

### 3.1 雲端負載與合併演算法 (`lib/utils/sync-merge.ts`)
1. **擴充 Payload 模型**：
   在 `CloudSyncPayload` interface 新增欄位：
   ```typescript
   export interface CloudSyncPayload {
     // ...既有欄位
     hiddenTags?: HiddenTagRecord[];
   }
   ```
2. **LWW 時間戳仲裁**：
   在第 3 區塊（偏好設定合併）中，依 `isCloudNewerForConfig`（比對 `exportedAt`）決定新版：
   ```typescript
   const mergedHiddenTags = isCloudNewerForConfig
     ? cloud.hiddenTags ?? local.hiddenTags ?? []
     : local.hiddenTags ?? cloud.hiddenTags ?? [];
   ```
3. **變更偵測矩陣**：
   在 `hasLocalChanges` 與 `hasCloudChanges` 的變更偵測清單中，加入 `JSON.stringify(cloud.hiddenTags) !== JSON.stringify(local.hiddenTags)` 比對。
4. **寫入 Merged 快照**：
   將 `hiddenTags: mergedHiddenTags` 寫入回傳的 `merged: CloudSyncPayload` 物件。

### 3.2 跨裝置同步核心 Hook (`hooks/useCrossDeviceSync.ts`)
1. **定義 Storage Key**：
   ```typescript
   const HIDDEN_TAGS_STORAGE_KEY = "calo_lite_hidden_tags";
   ```
2. **本機快照收集 (`getLocalSnapshot`)**：
   在 `Promise.all` 讀取陣列中補上 `get<HiddenTagRecord[]>(HIDDEN_TAGS_STORAGE_KEY)`，並賦值給快照物件。
3. **雲端新版回寫 (`syncNow`)**：
   當 `mergeResult.hasLocalChanges` 為真時，將雲端最新 `hiddenTags` 加入 `writePromises` 寫入 IndexedDB。
4. **安全驗證守衛 (`validateSyncPayload`)**：
   加入 `Array.isArray(payload.hiddenTags)` 防禦性檢查，確保反序列化資料結構合法。

### 3.3 全域資料中心 Provider (`components/providers/calo-provider.tsx`)
1. **全域 State 與介面**：
   - 提供 `hiddenTags: HiddenTagRecord[]` 狀態。
   - 導出操作函式：
     - `hideTag(name: string): Promise<void>`
     - `unhideTag(normalizedName: string): Promise<void>`
2. **初始加載與事件刷新 (`loadData`)**：
   在 `loadData()` 於首頁初始化載入，以及監聽到 `calo_data_synced` 廣播時，自 IndexedDB 重新讀取並刷新 `hiddenTags`。
3. **時間戳更新與異動廣播**：
   在 `hideTag` 與 `unhideTag` 成功寫入 IndexedDB 後，落實標準廣播協議：
   ```typescript
   if (typeof window !== "undefined") {
     localStorage.setItem(CONFIG_UPDATED_AT_KEY, Date.now().toString());
   }
   dispatchLocalMutation(); // 觸發 2 秒防抖自動推播至雲端 Redis
   ```

### 3.4 手動備份與還原 (`components/settings-modal.tsx`)
1. **JSON 匯出**：在匯出快照物件中封裝 `hiddenTags` 陣列。
2. **JSON 匯入防禦**：在解析 JSON 備份檔時驗證 `hiddenTags` 格式，透過 Provider 或 IndexedDB 安全還原。

---

## 4. 前端元件與互動設計 (UI & UX)

遵守 Apple 設計風格指南（細緻微動效、低干擾、無多餘警示彈窗）：

### 4.1 首頁常用速選膠囊 (`QuickChips`)
- **操作方式**：
  - 行動端：長按膠囊 600ms。
  - 桌機端：右鍵點擊膠囊。
- **互動反饋**：
  - 呼出輕量 iOS 風格懸浮微選單：`[ 隱藏此標籤 ]`。
  - 點擊後，膠囊以 Spring 物理彈簧曲線縮小淡出，排名下一位的常用食物平滑補位。
  - 畫面底部淡入輕量 Toast：
    `已隱藏「無糖豆漿」` 搭配右側藍色高亮按鈕 `[ 復原 ]`（維持 5 秒，點擊立即恢復）。

### 4.2 標籤庫抽屜 (`FoodLibraryDrawer`)
- **右上角「管理」開關**：
  - 預設模式：點擊卡片直接帶入輸入框。
  - 點擊「管理」進入編輯模式：食物卡片右上角淡入 Apple 紅色微型圓形減號徽章（`-`）。
  - 點擊減號徽章：**直接執行隱藏**，該卡片即刻收合淡出，並彈出底部 Toast「已隱藏 [復原]」。
- **已隱藏分頁 (Hidden Tags Tab)**：
  - 抽屜頂部分頁由原本的餐別分類，額外在最右側加入 `已隱藏` 分頁。
  - 顯示所有處於黑名單的食物卡片（採微灰次要色調，顯示食物名稱與隱藏日期）。
  - 卡片右側提供 `[ 恢復 ]` 按鈕，點擊後即刻解除黑名單，重回候選池。

### 4.3 輸入自動補全 (`FoodAutocomplete`)
- 輸入關鍵字時，聯想下拉清單即時排除符合 `hiddenSet.has(normalizeTagName(name))` 之項目，維持推薦精準乾淨。

---

## 5. 驗收標準 (Definition of Done)

- [x] **歷史數據完整性**：
  - 隱藏任何標籤後，過往日期的飲食流水帳清單、當日與歷史的總熱量、蛋白質加總統計**100% 維持不變**。
- [x] **即時推薦排除**：
  - 標籤一經隱藏，首頁 `QuickChips`、搜尋聯想與食物庫中即刻消失，下一順位食物自動遞補。
- [x] **流暢操作與復原**：
  - 支援首頁膠囊長按/右鍵隱藏，並具備 5 秒 Toast「復原」功能。
  - 食物庫抽屜支援切換至「已隱藏」分頁，可隨時點擊「恢復」。
- [x] **雲端同步與備份**：
  - 在裝置 A 隱藏標籤後，裝置 B 於背景同步後能自動對齊隱藏清單。
  - 手動匯出 JSON 備份再匯入後，已隱藏標籤清單 100% 保持一致。
- [x] **效能無損**：
  - 標籤過濾運算採用 `Set<string>` 常數時間複雜度，不造成首頁渲染延遲。
