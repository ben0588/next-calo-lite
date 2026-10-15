# 標籤手動管理與自訂刪除規劃書 (Custom Tag Management & Manual Deletion Plan)

> **狀態**：📋 規劃中 (Planned / Backlog)  
> **建立日期**：2026-10-15  
> **目標階段**：第七階段 (Phase 7)  
> **適用專案**：CaloLite (Next.js 16 / React 19 / Tailwind 4)  
> **設計規範遵循**：[`docs/DESIGN.md`](../../DESIGN.md) (Apple-design-analysis 設計系統) 與 [`.kiro/steering/ui-ux.md`](../../.kiro/steering/ui-ux.md)

---

## 1. 產品核心訴求與邊界守則 (Core Principles & Guardrails)

目前 CaloLite 的「常用速選標籤列 (`QuickChips`)」與「標籤庫抽屜 (`FoodLibraryDrawer`)」均採智慧演算法，由使用者全量歷史飲食紀錄（`entries`）依出現頻率與餐別動態推算。

然而在真實使用情境中，常衍生下列痛點：
1. **錯別字殘留**：初期曾不慎輸入過錯字食物（例如將「無糖豆漿」誤打成「無糖豆江」），該錯字食物會永久殘留在標籤候選名單中。
2. **短期飲食或過期偏好**：某段時間頻繁食用某種特定外食（如減脂期短期吃特定便當），之後不再食用，卻始終佔據首頁 Top 9 常用標籤寶貴版位。
3. **誤操作污染**：測試或手滑輸入的離譜數值標籤無法單獨清除，除非使用者逐一找出所有歷史日期的飲食流水帳並逐筆刪除。

### 核心防線 (Guiding Principles)
1. **極致隱私與資料主權**：
   - 使用者應享有對個人食物推薦池的完整掌控權，支援「將標籤從常用列表隱藏 / 移除」。
2. **維持 3 秒速記心智模型**：
   - 預設模式保持極簡乾淨；進入編輯/管理狀態時才顯示刪除把手，避免在日常速記時產生誤觸風險。
3. **兩種刪除層級的精準定義**：
   - **層級 A（常用標籤隱藏 / 黑名單）**：僅不再出現在 `QuickChips`、`FoodAutocomplete` 與 `FoodLibraryDrawer` 的推薦中，但**保留歷史飲食紀錄的真實流水帳與熱量統計**。
   - **層級 B（歷史全面抹除）**：提供進階選項，可連同歷史所有包含該名稱之未刪除紀錄一併批次軟刪除（帶明確二次防呆對話框）。
4. **Local-First 與備份同步相容**：
   - 隱藏/黑名單標籤集合納入 IndexedDB 與 `CaloBackupPayload`，跨裝置同步時自動對齊。

---

## 2. 資料模型設計 (Data Schema)

在 `calo-provider` 與 IndexedDB 中新增標籤黑名單管理：

```typescript
export interface HiddenTagRecord {
  /** 正規化食物名稱（去除首尾空白的小寫鍵值，如 'latte'） */
  normalizedName: string;
  /** 原始顯示名稱（如 '拿鐵'） */
  originalName: string;
  /** 隱藏時間戳記（毫秒） */
  hiddenAt: number;
  /** 是否已被解除隱藏（軟刪除旗標） */
  deletedAt?: number;
}

export interface TagSettings {
  /** 隱藏標籤清單 */
  hiddenTags: HiddenTagRecord[];
}
```

### 演算法整合邊界
- **`QuickChips` 推薦計算**：
  在遍歷歷史 `entries` 時，加入 `if (hiddenTagSet.has(normalizedName)) continue;`，立即將該標籤從推薦中完全排除。
- **`FoodAutocomplete` 自動補全**：
  即時聯想下拉清單同步過濾隱藏標籤。
- **`FoodLibraryDrawer` 標籤庫抽屜**：
  預設隱藏已排除項目，抽屜頂部或底部提供「管理已隱藏標籤」入口，方便隨時恢復誤刪項目。

---

## 3. 前端元件與互動設計 (UI & UX)

### 3.1 標籤庫抽屜管理模式 (`FoodLibraryDrawer`)
- **右上角新增「管理」按鈕**：
  - 點擊「管理」後進入編輯模式，所有食物卡片右側浮現 Apple 風格紅色微型減號徽章（`-` / 垃圾桶圖示）。
  - 點擊特定標籤的刪除徽章，彈出輕量確認 ActionSheet / Dialog：
    - **選項 1**：`從常用標籤中隱藏`（推薦，不影響歷史統計）。
    - **選項 2**：`徹底清除包含此食物的所有歷史紀錄 (N 筆)`（警示紅底）。
- **已隱藏標籤管理分頁**：
  - 抽屜 Tab 額外提供 `已隱藏` 分頁，列出所有曾隱藏之項目，支援「一鍵復原」。

### 3.2 首頁常用速選膠囊長按快捷操作 (`QuickChips`)
- 在行動端長按（Long Press 600ms）或桌機端右鍵點擊某顆食物膠囊，跳出懸浮選單：`[隱藏此標籤]`。
- 點擊後膠囊以 Spring 動態向內縮小淡出，下一名候選食物平滑補位，手感如 iOS 刪除 App 般直覺流暢。

---

## 4. 跨裝置備份與雲端同步整合

- 升級 `CaloBackupPayload`，新增 `hiddenTags?: HiddenTagRecord[]` 欄位。
- 備份匯出與匯入皆能完整保留使用者的標籤偏好。
- 雲端漫遊管線（Upstash Redis）原子同步黑名單變更。

---

## 5. 驗收標準 (Definition of Done)

- [ ] 在標籤庫抽屜或長按膠囊能於 2 次點擊內完成標籤隱藏。
- [ ] 隱藏後的標籤立即自首頁 `QuickChips`、搜尋聯想與推薦清單消失，且下一項頻率食物能自動順暢遞補。
- [ ] 歷史日期的飲食流水帳與總熱量完全不受影響（除非選擇全面抹除）。
- [ ] 提供「已隱藏標籤管理」可隨時檢視並復原誤刪標籤。
- [ ] JSON 備份還原與雲端同步能 100% 保持標籤管理狀態一致。
