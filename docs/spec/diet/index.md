# 飲食速記功能模組規格 (Diet Module Specification)

本文件定義 CaloLite 的核心模組——「飲食速記 (Diet Entry)」，涵蓋食物速記、熱量累計、蛋白質追蹤、常用標籤與歷史日期導航。

---

## 1. 模組架構總覽

```
docs/spec/diet/
├── index.md              ← 本文件：模組總覽與時序
├── quick-chips.md        ← 常用速選標籤（Top 5 高頻食物）
├── calorie-target.md     ← 每日熱量預算、進度條與超標警示（待補全）
├── date-navigation.md    ← 歷史日期導航與 Flatpickr 整合（待補全）
└── protein.md            ← 蛋白質 (g) 追蹤與體重係數建議（待補全）
```

---

## 2. 飲食記帳核心生命週期時序圖 (Core Diet Flow Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor User as 使用者
    participant Page as 首頁 (app/page.tsx)
    participant Quick as QuickChips 快捷標籤
    participant Form as 輸入表單
    participant Context as CaloProvider
    participant Progress as CalorieProgress 進度條
    participant IDB as 本機 IndexedDB

    User->>Page: 進入 CaloLite
    Page->>Quick: 顯示歷史高頻標籤 (例如：茶葉蛋 75 kcal)
    
    alt 使用快捷標籤
        User->>Quick: 點選標籤
        Quick->>Form: 自動填入名稱、熱量、蛋白質
    else 手動輸入
        User->>Form: 輸入食物名稱
        User->>Form: 按下 Enter 鍵
        Form->>Form: 自動將焦點移至熱量數值輸入框 (3秒速記流暢度)
        User->>Form: 輸入熱量 (可選填蛋白質)
    end

    User->>Form: 點擊「新增」或按 Enter 送出
    Form->>Context: addEntry(name, calories, protein, recordTimestamp)
    
    Context->>Context: 產生 UUID、記錄 createdAt / updatedAt
    Context->>IDB: set("calo_lite_all_entries", updatedEntries)
    IDB-->>Context: 寫入完成
    
    Context-->>Page: 更新 entries 狀態
    Page->>Progress: 動態重算當日總熱量、剩餘額度與蛋白質進度
    Progress-->>User: 數值與進度條即時動畫更新
```

---

## 3. 資料模型 (Data Model)

```ts
export interface CaloEntry {
  /** 唯一識別碼 (UUID 或 timestamp 字串) */
  id: string;
  /** 食物或餐點名稱 */
  name: string;
  /** 熱量數值 (正整數，單位：kcal) */
  calories: number;
  /** 蛋白質克數 (選填，正數，單位：g) */
  protein?: number;
  /** 建立時間戳記 (毫秒數，決定屬於哪一日的紀錄) */
  createdAt: number;
  /** 最後更新時間戳記 (用於跨裝置 LWW 同步) */
  updatedAt?: number;
  /** 軟刪除時間戳記 (若存在代表已刪除，作為墓碑防跨裝置復活) */
  deletedAt?: number;
}
```

---

## 4. 輸入驗證與邊界保護

1. **食物名稱**：去除首尾空白，不允許全空白字串。
2. **熱量 (Calories)**：必須為合法正整數，有效範圍 `1 <= calories <= 10000`。
3. **蛋白質 (Protein)**：選填，若輸入則限制在 `0 <= protein <= 500` 克，精確至小數點後 1 位 (0.1g)，整數時不帶零顯示。
4. **Enter 跳格機制**：在食物名稱框按下 Enter 鍵時，自動阻擋表單送出並將游標聚焦移至熱量輸入框，保持盲打快速輸入體驗。