# 常用速選標籤規格書 (Quick Chips Specification)

本文件定義 CaloLite 首頁的「常用速選標籤 (Quick Chips)」功能。該功能透過純本機演算法自動分析歷史飲食紀錄，即時萃取出現頻率最高的前 5 項食物，提供使用者一鍵帶入輸入表單，達成「3 秒極速記帳」的核心體驗。

---

## 1. 設計定位與價值

* **零手動維護**：使用者不需要像傳統記帳 App 手動建立「常用清單」或「我的最愛」，系統全自動依據記錄行為持續動態演算。
* **最新數值優先**：若同一食物名稱在歷史上曾記錄過不同熱量或蛋白質，標籤自動以「最後一次記錄」的最新數值為準。
* **零干擾冷啟動**：新用戶或尚未有紀錄時，組件完全隱藏（`return null`），不佔據任何介面高度。

---

## 2. 點擊帶入時序圖 (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor User as 使用者
    participant Page as 首頁 (app/page.tsx)
    participant Chip as QuickChips 元件
    participant Provider as CaloProvider (IndexedDB)
    participant Form as 記帳表單 (Form Input)

    Provider->>Page: 傳入最新 entries 飲食條目
    Page->>Chip: props: entries + onSelect 回調
    Chip->>Chip: useMemo 執行頻率統計與排序 (取 Top 5)
    Chip->>User: 渲染水平滑動膠囊標籤 (例如 "拿鐵 180 kcal")
    
    User->>Chip: 點擊特定食物標籤
    Chip->>Page: 觸發 onSelect(name, calories, protein)
    Page->>Form: setFormData({ name, calories, protein })
    Form-->>User: 輸入框即時填入名稱、熱量與蛋白質
    
    opt 快速送出
        User->>Form: 按下 Enter 鍵或點擊新增
        Form->>Provider: addEntry(name, calories, protein)
        Provider-->>Page: 儲存至 IndexedDB 並刷新畫面
    end
```

---

## 3. 統計排序演算法流程圖 (Algorithm Flowchart)

```mermaid
flowchart TD
    Start(["接收全量 entries"]) --> CheckEmpty{"條目是否為空？"}
    CheckEmpty -->|"是"| ReturnEmpty["回傳空陣列（組件不渲染）"]
    CheckEmpty -->|"否"| InitMap["建立 Map 映射表"]
    
    InitMap --> LoopEntry["走訪單筆 entry"]
    LoopEntry --> NormalizeKey["去頭尾空白 & 轉小寫正規化 Key"]
    
    NormalizeKey --> CheckExist{"Map 中是否存在該 Key？"}
    CheckExist -->|"否"| AddNew["新增項目：count = 1，紀錄目前數值"]
    CheckExist -->|"是"| IncCount["次數 count 累計 + 1"]
    
    IncCount --> CheckNewer{"此筆時間戳是否比現存最新？"}
    CheckNewer -->|"是"| UpdateValue["更新為最新熱量、蛋白質與名稱"]
    CheckNewer -->|"否"| KeepValue["保持現有最新數值"]
    
    AddNew --> HasMore{"還有下一筆條目？"}
    UpdateValue --> HasMore
    KeepValue --> HasMore
    
    HasMore -->|"是"| LoopEntry
    HasMore -->|"否"| ToArray["Map 轉為陣列 Array"]
    
    ToArray --> SortArray["執行雙重仲裁排序"]
    SortArray --> SortRule1["1. 出現次數 count 大者優先"]
    SortRule1 --> SortRule2["2. 次數相同時，以最後記錄時間最新者優先"]
    SortRule2 --> SliceTop5["取前 5 名：sorted.slice(0, 5)"]
    SliceTop5 --> End(["輸出 Top 5 常用食物"])
```

---

## 4. 資料結構與介面規格

### FrequentFood（統計聚合模型）
```ts
interface FrequentFood {
  /** 顯示名稱（保留最新記錄之大小寫與空格） */
  name: string;
  /** 攝取熱量 (kcal) */
  calories: number;
  /** 蛋白質克數 (g，選填) */
  protein?: number;
  /** 歷史累計出現次數 */
  count: number;
  /** 最後記錄時間戳記 (毫秒數，用於時間仲裁與數值更新) */
  lastRecordedAt: number;
}
```

### QuickChipsProps（組件介面）
```ts
interface QuickChipsProps {
  /** 全量歷史飲食條目 */
  entries: CaloEntry[];
  /** 點擊標籤後之選擇回調函式 */
  onSelect: (name: string, calories: number, protein?: number) => void;
}
```

---

## 5. UI 與排版規格 (Cal.com SaaS 風格)

* **容器佈局**：
  * 水平流動排版：`flex items-center gap-1.5 overflow-x-auto no-scrollbar`。
  * 支援行動端單指滑動瀏覽，隱藏捲軸保持極簡。
  * **桌面端滑鼠拖曳滾動 (Drag-to-Scroll)**：透過 `useDragScroll` Hook 支援桌面環境按住滑鼠左鍵橫向拖曳滑動，並具備垂直滑鼠滾輪轉換水平滾動支援。
  * **手勢游標與防誤觸機制**：常態下顯示 `cursor-grab`，按壓拖曳中呈現 `cursor-grabbing select-none`；位移超過門檻（> 5px）判定為拖曳並在放開時阻斷 `click` 捕獲事件，杜絕誤填食物資料。
* **標籤膠囊 (Chip)**：
  * **高度**：`h-7` (28px)，維持高密度資訊視覺。
  * **形狀**：`rounded-full` 圓角膠囊。
  * **色系**：背景 `bg-muted/40`、細線邊框 `border border-border`、文字 `text-card-foreground`。
  * **熱量標籤**：次要文字 `text-muted-foreground font-normal text-[11px]`。
  * **互動微動畫**：點擊回饋縮放 `active:scale-95 transition-all`。