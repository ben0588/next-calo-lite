# 智慧餐別時段聯動與食物即時補全功能規劃書 (Smart Meal Tags & Autocomplete Plan)
> **狀態**：✅ 已驗收完成 (Completed)  
> **建立日期**：2026-09-25  
> **完成日期**：2026-09-25  
> **適用專案**：CaloLite (Next.js 16 / React 19 / Tailwind 4)  
> **設計規範遵循**：[`docs/DESIGN.md`](../../DESIGN.md) (Cal.com SaaS 設計系統) 與 [`.kiro/steering/ui-ux.md`](../../.kiro/steering/ui-ux.md)

---

## 1. 產品核心訴求與痛點突破 (Product Philosophy)

CaloLite 核心價值在於「**3 秒極簡速記**」。使用者深度使用 4-5 天後，面臨以下資訊架構與輸入瓶頸：
1. **常用標籤被沖刷（頻率洗牌）**：目前全域僅維護 Top 10 標籤，當飲食多樣化或記錄偶發飲食時，固定常吃項目（如早餐黑咖啡、蛋餅）易被近期加權洗掉。
2. **標籤海（Tag Soup）盲點**：若粗暴擴充至 50 個標籤堆疊於彈窗中，肉眼檢索時間（Hick's Law 認知負荷）反而超過手動輸入 2 個字的時間。
3. **無痛升級原則**：
   - **不設偏好設定開關**：高頻操作應無縫整合於日常流程，開箱即用，拒絕過度設計。
   - **零額外打字負擔**：藉由時段自動推導與即時聯想，操作步數維持在 1~2 次點擊內。
   - **保持 100dvh 流暢手感**：首頁不因餐別分組而拆散為四個大卡片，維持單一時間倒序流水帳。

---

## 2. 核心架構解法：雙軌防線 (Two-Tier Architecture)

```
┌─────────────────────────────────────────────────────────────┐
│  第一防線：餐別時段聯動 (經典三餐時段分流，容量擴充 3 倍，畫面乾淨 10 顆)   │
│  [ 早餐 ]  [ ● 午餐 ]  [ 晚餐 ]  ← 依時間自動預設選取 (3 格等寬膠囊)  │
│  └─ 僅呈現午餐高頻 Top 8~10 標籤 ── 尾端附帶次級 [+ 更多] 膠囊   │
├─────────────────────────────────────────────────────────────┤
│  第二防線：名稱即時補全 (Autocomplete) + 垂直置中標籤庫 (Modal)   │
│  • 打字輸入 1 個字（如「蛋」）→ 智慧浮現歷史吃過的所有「蛋」紀錄      │
│  • 點選 [+ 更多] → 垂直水平置中彈窗（全部/早/午/晚），清晰不雜亂    │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. UI/UX 介面佈局與互動規範 (UI & Interaction Design)

### 3.1 首頁輸入卡片與清單佈局示意 (Wireframe)

```
┌──────────────────────────────────────────────────────────┐
│  熱量與飲食速記                                          │
│                                                          │
│  [ 早餐 ]  [ ● 午餐 ]  [ 晚餐 ]  [ 點心 ]   ← 44px 觸控膠囊群 │
├──────────────────────────────────────────────────────────┤
│  食物名稱                                                │
│  ┌────────────────────────────────────────────────────┐ │
│  │ 蛋                                                │ │
│  └────────────────────────────────────────────────────┘ │
│  ┌─ 歷史聯想下拉 (Autocomplete Dropdown) ──────────────┐ │
│  │ 🍳 茶葉蛋          75 kcal · 7g 蛋白質 (記錄 12 次) │ │
│  │ 🍳 水煮蛋          70 kcal · 6.5g 蛋白質 (記錄 8 次)│ │
│  │ 🍳 荷包蛋         120 kcal · 6g 蛋白質 (記錄 4 次)  │ │
│  └────────────────────────────────────────────────────┘ │
│                                                          │
│  常用速選 (午餐)                                         │
│  [ 雞肉便當 650k ] [ 燙青菜 80k ] [ 自助餐 700k ] [ ＋更多 ] │
│                                                          │
│  ┌───────────────────────┐  ┌────────────────────────┐  │
│  │ 熱量 (kcal)           │  │ 蛋白質 (g) (選填)      │  │
│  │ [ 650               ] │  │ [ 35                  ] │  │
│  └───────────────────────┘  └────────────────────────┘  │
│  [                ＋ 記錄此項飲食                     ]  │
└──────────────────────────────────────────────────────────┘
│                                                          │
│  今日飲食明細 (維持時間倒序流水帳，不分割卡片)           │
│  • 12:45  [午餐] 雞肉便當 650 kcal · 35g P   [刪除]       │
│  • 08:30  [早餐] 黑咖啡＋茶葉蛋 90 kcal · 7g P [刪除]     │
└──────────────────────────────────────────────────────────┘
```

### 3.2 時段自動判定規則 (Time-Aware Defaults)

使用者開啟首頁時，系統依據客戶端當前小時與分鐘自動高亮對應餐別，使用者可隨時手動點擊切換：

| 餐別名稱 | 識別碼 (`mealType`) | 自動選取時段區間 | 典型高頻飲食範例 |
| :--- | :--- | :--- | :--- |
| **早餐** | `breakfast` | `05:00` ~ `10:59` | 美式咖啡、燕麥奶、茶葉蛋、蛋餅、地瓜 |
| **午餐** | `lunch` | `11:00` ~ `16:29` | 雞肉便當、牛肉麵、乾麵、自助餐、下午茶/無糖茶 |
| **晚餐** | `dinner` | `16:30` ~ `04:59` | 鮭魚定食、火鍋、沙拉、清蒸魚、宵夜點心 |

> **跨時段補記與跨日行為 (經過 /grill-me 確認)**：
> 1. 當使用者在下午 15:30 手動切換至「午餐」補記便當：送出時記錄的時間戳維持為當前真實操作時間（15:30），`mealType` 標記為 `lunch`，系統絕不擅自竄改時間戳。
> 2. 當使用者在 `DateNavigator` 切換至歷史過去日期補填時，時段預設維持以「當前時分」為基準，亦可自由切換指定。

### 3.3 Cal.com 設計規範遵循 (Design Tokens)

- **餐別膠囊切換器 (Meal Segmented Control)**：
  - 容器：`bg-muted/50 border border-border/70 rounded-lg p-0.5 grid grid-cols-4 gap-1`
  - 項目：等寬對稱，預設態為 `text-muted-foreground hover:text-foreground text-xs font-medium py-1.5`；啟用態為 `bg-card text-foreground font-semibold shadow-2xs rounded-md`。符合 44px 最低觸控標準（點擊熱區延伸）。
- **「＋更多」按鈕**：
  - 次級低調定位：嚴禁突兀亮色，採 `bg-muted/30 border border-dashed border-border text-muted-foreground hover:text-foreground hover:border-foreground/30 active:scale-95`。
- **Autocomplete 浮層**：
  - `bg-card border border-border rounded-lg shadow-lg`，文字 `font-mono tabular-nums`，支援鍵盤上下鍵移動與 Enter 填入。
- **微型餐別徽章 (List Meal Badge)**：
  - 於明細清單中呈現：`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-muted/60 text-muted-foreground border border-border/50`。

---

## 4. 資料模型與向上向下相容性 (Data Schema & Compatibility)

### 4.1 飲食紀錄擴充欄位 (`CaloEntry`)

```typescript
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface CaloEntry {
  id: string;
  name: string;
  calories: number;
  protein?: number;
  createdAt: number;
  updatedAt?: number;
  deletedAt?: number;
  
  // 新增選填欄位：餐別標記（若歷史舊資料此欄為空，則依 createdAt 時間戳動態推導）
  mealType?: MealType;
}
```

### 4.2 歷史舊資料相容函式 (`lib/utils/meal-time.ts`)

```typescript
/**
 * 依時間戳或當前時間解析所屬餐別
 */
export function resolveMealType(timestamp: number = Date.now()): MealType {
  const date = new Date(timestamp);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const totalMinutes = hours * 60 + minutes;

  // 05:00 ~ 10:29 (300 ~ 629)
  if (totalMinutes >= 300 && totalMinutes < 630) return 'breakfast';
  // 10:30 ~ 13:59 (630 ~ 839)
  if (totalMinutes >= 630 && totalMinutes < 840) return 'lunch';
  // 17:00 ~ 20:29 (1020 ~ 1229)
  if (totalMinutes >= 1020 && totalMinutes < 1230) return 'dinner';
  // 14:00 ~ 16:59 (840 ~ 1019) 與 宵夜時段
  return 'snack';
}
```

### 4.3 備份與同步相容性 (Sync & Backup)
- `mealType` 為純選填欄位，現有 `BackupPayload`（v1、v2）匯入匯出無需升級主版本號。
- 跨裝置同步（`lib/utils/sync-merge.ts`）依照 LWW (Last-Write-Wins) 原則自動整合，舊客戶端同步此紀錄不會引發錯誤。

---

## 5. 核心演算法規格 (Core Algorithms)

### 5.1 餐別專屬高頻標籤聚合計算法 (`useMealChips`)

1. **資料源過濾**：
   - 提取所有未被軟刪除的紀錄 (`!deletedAt`)。
   - 若紀錄已有明確 `mealType`，則比對當前選定之餐別；若為舊紀錄無 `mealType`，調用 `resolveMealType(entry.createdAt)` 動態推導歸類。
2. **加權計分**：
   - 近 14 天記錄享 `RECENT_WEIGHT = 2.5` 倍權重。
   - 歷史舊記錄為 `BASE_WEIGHT = 1.0`。
3. **聚合去重**：
   - 依標準化食物名稱 (`name.trim().toLowerCase()`) 聚合次數、分數與最近數值（熱量、蛋白質）。
4. **輸出上限與冷啟動保護 (經過 /grill-me 確認)**：
   - 排序後輸出 Top 8~10 筆項目，保留最後 1 格為 `[＋更多]` 次級按鈕。
   - 若該餐別記錄為 0 筆：標籤容器維持固定高度，呈現輕量提示文字「記錄後自動產生速選推薦」，杜絕 CLS 畫面跳動；保留「＋更多」按鈕供隨時調用歷史全庫。

### 5.2 輸入框即時前綴聯想演算法 (Autocomplete Search)

1. **觸發門檻**：使用者於「食物名稱」輸入長度 $\ge 1$ 個字元。
2. **檢索範疇**：全量歷史食物資料庫（跨餐別，避免早餐想吃便當時打字找不到）。
3. **排序規則**：
   - 前綴完全相符優先（如輸入「蛋」優先呈現「蛋糕」、「蛋餅」）。
   - 包含模糊相符次之（如「茶葉蛋」）。
   - 同優先級別者，以**歷史記錄總次數 (Frequency)** 降序排列。
4. **最多呈現筆數**：至多 5 筆，行動端高密度排版。
5. **點選互動反饋 (經過 /grill-me 確認)**：
   - 點擊任一推薦項目，自動填入食物名稱、熱量與蛋白質。
   - **焦點自動跳轉至「熱量輸入框」**：使用者可直接確認或微調數值，敲擊 Enter 即可快速送出，兼顧極速與防呆。

### 5.3 抽屜式標籤庫 (Food Library Drawer) 規格

- **展現方式**：行動端底部滑出式抽屜 (Bottom Sheet)，附帶手勢下滑關閉與遮罩。
- **組織架構 (經過 /grill-me 確認)**：
  - 頂部：即時搜尋過濾框 (`SearchInput`)。
  - 分頁膠囊：`[全部] | [早餐] | [午餐] | [晚餐] | [點心]`（預設開啟當前選中餐別）。
  - 清單呈現：每頁以累計頻率降序排列（最多 50 項），呈現食物名稱、熱量與蛋白質。
  - 點擊行為：點選任意食物後，自動帶入表單並關閉抽屜，焦點自動落入「熱量輸入框」。

---

## 6. 元件分層與實作規劃 (Component Hierarchy)

| 分層 (Layer) | 檔案路徑 | 職責與調整內容 |
| :--- | :--- | :--- |
| **Util** | `lib/utils/meal-time.ts` | 建立 `resolveMealType`、時段判定常數與標籤對應表。 |
| **Component** | `components/meal-segment-control.tsx` | 四餐別分段切換膠囊，支援手動切換與時間自動預選。 |
| **Component** | `components/quick-chips.tsx` | 重構為接收 `selectedMeal: MealType`，只渲染該餐別之高頻標籤，末端附帶「＋更多」按鈕。 |
| **Component** | `components/food-autocomplete.tsx` | 浮層下拉補全組件，支援鍵盤導航與點擊自動帶入焦點移轉。 |
| **Component** | `components/food-library-drawer.tsx` | 底部輕量抽屜，呈現餐別分頁式完整歷史標籤清單（Top 50）。 |
| **Provider** | `components/providers/calo-provider.tsx` | `addEntry` 支援可選參數 `mealType?: MealType`，寫入 IndexedDB。 |
| **Page** | `app/page.tsx` | 整合餐別膠囊、補全下拉、重構後的快速標籤與明細清單餐別徽章。 |

---

## 7. 驗收標準 (Definition of Done)

- [x] **時段精準預設**：早上 08:00 開啟網站，餐別膠囊自動選中「早餐」，標籤顯示早餐常吃項；中午 12:00 開啟自動選中「午餐」。
- [x] **獨立標籤空間**：在「午餐」記錄火鍋，不會沖刷掉「早餐」前排的黑咖啡或燕麥。
- [x] **1 鍵補全與焦點跳轉**：在食物名稱輸入「蛋」，下拉即時出現歷史吃過的蛋類選項，點選後自動填入數值並將焦點移至熱量框。
- [x] **抽屜多餐別瀏覽**：點擊「＋更多」滑出抽屜，可依早/午/晚/點心分頁瀏覽最多 50 筆歷史常用食物，點選後帶入並關閉。
- [x] **明細清單流水帳與徽章**：今日紀錄維持時間倒序單一清單，每項清晰展示 `[早餐]`、`[午餐]` 等微型徽章。
- [x] **Zero CLS & 設計一致性**：餐別切換與標籤載入時，外框高度穩定不抖動；樣式嚴格遵循 Cal.com 語意 Token。
- [x] **向下相容性**：歷史匯出之備份檔案可正常還原，無 `mealType` 的歷史資料自動依記錄時間解析餐別。
