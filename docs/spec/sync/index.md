# 跨裝置雲端同步規格書 (Cross-Device Cloud Sync Specification)

本文件定義 CaloLite 的跨裝置資料同步機制，包含 OAuth 第三方身份驗證、Upstash Redis 快照儲存架構、LWW (Last-Write-Wins) 雙向無損合併演算法與資料流時序。

> **相關規格與實作筆記**：
> - 完整第三方登入 (OAuth) 流程圖、時序圖與函式呼叫鏈：[`oauth.md`](oauth.md)
> - Upstash Redis 技術規格與官方架構摘要：[`upstash-redis.md`](upstash-redis.md)
> - NextAuth v5 實戰學習筆記：[`../../notes/next-auth-guide.md`](../../notes/next-auth-guide.md)
> - Upstash Redis 與限流實戰筆記：[`../../notes/upstash-redis-guide.md`](../../notes/upstash-redis-guide.md)


---

## 1. 核心設計原則

1. **本機優先 (Local-First)**：
   IndexedDB 永遠是系統唯一的主儲存庫（Single Source of Truth）。即使離線或未登入，使用者所有功能均能 100% 完整使用。
2. **完全選用 (Opt-in)**：
   若無跨裝置（如手機與電腦）同步需求，使用者**完全不需登入**。登入功能僅作為啟用雲端備份的授權通道。
3. **資料最小化與穩定金鑰 (Stable Identity)**：
   不索取或儲存使用者大頭照（Avatar），將 OAuth Provider 永久不變的唯一 ID (`${provider}_${providerAccountId}`) 錨定為 JWT `sub` 與 Redis 隔離金鑰，確保跨手機、電腦各端皆指向同一份備份，杜絕孤兒 Key。
4. **雲端抹除獨立性與防回寫保護**：
   使用者可隨時執行「清空雲端備份」，此操作僅清除遠端 Redis 快照，本機 IndexedDB 的歷史數據毫髮無損；且清空後自動啟動暫停保護，避免背景焦點事件自動回寫資料庫，直到使用者手動點擊同步才重啟。

---

## 2. 系統狀態流程圖 (System State Flowchart)

```mermaid
flowchart TD
    Start(["開啟 CaloLite"]) --> CheckLocal["讀取 IndexedDB 本機資料"]
    CheckLocal --> RenderUI["渲染畫面"]
    
    RenderUI --> CheckAuth{"是否已登入？"}
    CheckAuth -->|"否 (未登入)"| IdleLocal["維持純本機離線運作"]
    IdleLocal --> TriggerLogin["點擊『登入同步』按鈕"]
    
    TriggerLogin --> ShowDialog["彈出登入確認視窗"]
    ShowDialog --> CheckboxConsent{"是否勾選同意條款？"}
    CheckboxConsent -->|"未勾選"| DisableBtn["禁用 Google 與 LINE 按鈕"]
    CheckboxConsent -->|"已勾選"| EnableBtn["啟用第三方登入按鈕"]
    
    EnableBtn --> ClickOAuth["點擊 Google 或 LINE 登入"]
    ClickOAuth --> OAuthCallback["OAuth 驗證成功回調"]
    
    CheckAuth -->|"是 (已登入)"| AutoSyncTrigger["觸發自動同步流程"]
    OAuthCallback --> AutoSyncTrigger
    
    AutoSyncTrigger --> NetworkCheck{"網路是否正常？"}
    NetworkCheck -->|"離線"| OfflineState["燈號：離線 (Offline)"]
    NetworkCheck -->|"在線"| StartSyncFlow["執行雙向同步流程"]
    StartSyncFlow --> Done(["同步完成 (綠燈)"])
```

---

## 3. 雙向同步時序圖 (Bidirectional Sync Sequence Diagram)

以下說明當觸發同步（登入就緒、視窗切換回前景、手動點擊同步）時的前後端通訊時序：

```mermaid
sequenceDiagram
    autonumber
    actor User as 使用者 / 前端 UI
    participant Hook as useCrossDeviceSync
    participant IDB as 本機 IndexedDB
    participant API as /api/sync 端點
    participant DAL as lib/dal/sync.ts
    participant Redis as Upstash Redis (東京節點)

    User->>Hook: 觸發同步 (登入 / 異動防抖 / 30s心跳 / 解鎖喚醒)
    Hook->>Hook: 標記狀態：syncing (同步中)
    
    par 平行讀取本機快照與雲端快照
        Hook->>IDB: 收集本機快照 (entries, metrics, config)
        IDB-->>Hook: 回傳 localSnapshot
    and
        Hook->>API: GET /api/sync (帶 Session Cookie)
        API->>DAL: getUserCloudSnapshot(userId)
        DAL->>Redis: redis.get("sync:snapshot:v2:" + userId)
        Redis-->>DAL: 回傳壓縮快照 (或 null)
        DAL-->>API: CloudSyncRecord
        API-->>Hook: 回傳 snapshot.compressedPayload
    end

    alt 雲端已有快照
        Hook->>Hook: lz-string 解壓縮 cloudPayload
        Hook->>Hook: 執行 mergeSnapshots(local, cloud) LWW 演算法
        
        opt 本機需要更新 (hasLocalChanges == true)
            Hook->>IDB: 回寫合併後的 entries, metrics, settings
            Hook->>User: 發送 calo_data_synced 事件，UI 即時重繪
        end

        opt 雲端需要更新 (hasCloudChanges == true)
            Hook->>Hook: lz-string 壓縮合併後資料
            Hook->>API: POST /api/sync (送出壓縮字串)
            API->>DAL: checkSyncRateLimit(userId)
            DAL->>API: 檢查通過 (30 req / 1 min)
            API->>DAL: saveUserCloudSnapshot(userId, payload, meta)
            DAL->>Redis: redis.set(key, record, ex: 365天)
            Redis-->>DAL: OK
            DAL-->>API: 回傳 meta
            API-->>Hook: HTTP 200 Success
        end
    else 雲端尚無快照 (全新登入)
        Hook->>Hook: 直接以本機 localSnapshot 為基準
        Hook->>Hook: lz-string 壓縮 localSnapshot
        Hook->>API: POST /api/sync (推播首份備份)
        API->>DAL: saveUserCloudSnapshot(...)
        DAL->>Redis: redis.set(key, record, ex: 365天)
        Redis-->>DAL: OK
        API-->>Hook: HTTP 200 Success
    end

    Hook->>Hook: 更新 lastSyncedAt 時間戳
    Hook->>User: 標記狀態：synced (已同步，綠燈)
```

---

## 4. 衝突解決規則 (Conflict Resolution: LWW)

合併演算法核心函式為 `mergeSnapshots(local, cloud)`：

| 資料類型 | 衝突識別鍵 (Key) | 仲裁依據 (Resolution) | 墓碑機制 (Tombstone) |
| :--- | :--- | :--- | :--- |
| **飲食紀錄 (`entries`)** | `entry.id` (UUID) | 比較 `Math.max(deletedAt, updatedAt, createdAt)`，時間戳大者勝出；合併後統一依 `createdAt` 降序排序，確保最新紀錄置頂。 | 支援 `deletedAt`。已刪除項目保留 30 天墓碑防跨裝置復活，滿 30 天自動清除。 |
| **身體指標 (`metrics`)** | `id` (格式 `metric_YYYY-MM-DD`) | 每日最多一筆，比較 `updatedAt` 取較新記錄。 | 支援 `deletedAt` 軟刪除同步。 |
| **個人參數與設定** | `targetCalories`, `userProfile`, `metricSettings` | 比較整包快照的 `exportedAt` 時間戳（來源為 `CONFIG_UPDATED_AT_KEY` 持久化修改時間戳，杜絕動態倒置）。 | 無。 |

---

## 5. 安全防護與資料規格

* **頻率限制 (Rate Limiting)**：每個用戶每分鐘上限 30 次同步請求，滑動窗口防刷機制。
* **資料體積防護**：單次壓縮封包超過 5MB 自動拒絕 (HTTP 413)。
* **傳輸壓縮**：採用 LZ-String UTF-16 格式，節省 70%~90% 傳輸頻寬與 Redis 儲存空間。
* **有效期 (TTL)**：雲端快照設定 365 天 (1 年) 滾動過期淘汰機制（使用者每次同步會自動刷新 365 天）。


---

## 6. 使用者介面與防呆確認規範 (UI Confirmation Dialog)

* **自研無依賴對話框 (`ConfirmDialog`)**：
  - 放棄瀏覽器原生 `window.confirm` / `alert`，採用基於 React 19 與 Tailwind 4 的客製化對話框組件。
  - 提供毛玻璃背景遮罩、ESC 鍵監聽、點擊外側退出。
  - 「清空雲端備份」為高風險操作，使用 `variant="danger"` 紅色警示風格，清楚提醒「僅抹除雲端伺服器備份，本機裝置紀錄完整保留」。
  - 支援非同步載入狀態（旋轉載入指示器）與平滑的結果通知卡片。

---

## 7. 手動暫停與恢復同步機制 (Pause & Resume Sync)

### 7.1 自主傳輸控制權
* **暫停同步 (Pause)**：
  - 允許使用者在不登出、不刪除雲端資料的前提下，手動暫停雲端同步（透過選單狀態列中的 `Pause` 按鈕）。
  - **暫停保護態**：寫入 `SYNC_PAUSED_KEY = true`，狀態燈號呈現琥珀色（黃燈），背景自動事件（30s 心跳輪詢、分頁切換、網路重連、視窗喚醒）全面停止推播與拉取，退回「純本機模式」，所有增刪改僅保留於本機 IndexedDB。
* **恢復同步 (Resume)**：
  - 點擊 `Play`（恢復同步）時，即刻銷毀暫停標記，喚醒背景事件，並立即執行一次強制雙向無損合併 (`syncNow(true)`)。
  - 暫停期間在本地做的所有更動（帶有最新 `updatedAt` / `deletedAt`）會被判定為較新並一次性推送至雲端 Redis，同時安全吸納其他設備的新資料，不覆蓋、不丟失。

### 7.2 暫停與恢復生命週期流程圖 (Lifecycle Flowchart)

```mermaid
flowchart TD
    subgraph ActiveGroup ["全自動同步態 (Active)"]
        ActiveRun["全自動事件驅動同步中"]
        EventRun["Focus / PageShow / 異動防抖推播"]
        ActiveRun --- EventRun
    end

    ActiveGroup -->|"使用者點擊『暫停同步』"| TriggerPause["呼叫 pauseSync()"]
    
    subgraph PausedGroup ["暫停保護態 (Paused)"]
        SetPause["寫入 SYNC_PAUSED_KEY = true"]
        SilenceTimers["喚醒事件與異動推播全面靜默"]
        LocalOnly["新增/修改/刪除僅存本機 IndexedDB<br/>(不向雲端發送請求)"]
        YellowLight["狀態燈號：琥珀黃燈 (暫停中)"]
        SetPause --> SilenceTimers --> LocalOnly --> YellowLight
    end
    TriggerPause --> PausedGroup

    PausedGroup -->|"使用者點擊『恢復同步』"| TriggerResume["呼叫 resumeSync()"]

    subgraph ResumeGroup ["恢復與雙向無損合併流程"]
        RemovePause["移除 SYNC_PAUSED_KEY"]
        WakeTimers["重啟多重事件喚醒與推播"]
        ForceSync["強制執行 syncNow(true)"]
        FetchBoth["拉取雲端最新快照 + 讀取本機快照"]
        LwwMerge["執行 mergeSnapshots() 雙向仲裁"]
        
        RemovePause --> WakeTimers --> ForceSync --> FetchBoth --> LwwMerge
    end
    TriggerResume --> ResumeGroup

    subgraph MergeDecision ["仲裁決策與更新"]
        LwwMerge --> CheckDiff{"仲裁比對結果"}
        CheckDiff -->|"暫停期間本機有更動"| PushCloud["本機較新資料打包上傳至 Redis"]
        CheckDiff -->|"其他設備有新紀錄"| UpdateLocal["雲端較新資料回寫至 IndexedDB"]
        CheckDiff -->|"雙端皆有更動"| MergeAll["雙向互相補齊無損寫入"]
        
        PushCloud --> SyncDone["更新最後同步時間<br/>狀態燈號切換為綠燈 (已同步)"]
        UpdateLocal --> SyncDone
        MergeAll --> SyncDone
    end

    SyncDone --> ActiveGroup
```


---

## 8. React 19 水合同步與 Header 零抖動微光機制 (Hydration-Safe Store & Zero-Jitter Pulse)

* **React 19 外部儲存訂閱 (`useSyncExternalStore`)**：
  - 嚴格落實 React 19 標準，所有讀取 `localStorage` 之非同步狀態（如 `isSyncPaused`、`lastSyncedAt`、`calo_auth_hint`）一律採用 `useSyncExternalStore`。
  - **SSR 階段**：透過 `getServerSnapshot` 穩定回傳預設值（`false` / `null` / `"guest"`）。
  - **客戶端水合**：水合掛載瞬間平滑銜接本機儲存快照，**徹底杜絕伺服器與客戶端屬性不匹配的 Hydration Mismatch 報錯**，並消除在 `useEffect` 中同步觸發 `setState` 的 Cascading Renders 警告。
* **伺服器端 Session 預填 (SSR Auth Injection)**：
  - 在全域根組件 `app/layout.tsx` 透過 `const session = await auth()` 於伺服器端預先解析 JWT，直接注入 `<SessionProvider session={session}>`。
  - 確保已登入用戶在首屏 HTML 生成的第 0 毫秒即完成身分確認，杜絕登入態在刷新時由長縮短的形狀跳動。
* **Header 加載態生命週期聯動 (`useIsMounted`)**：
  - 按鈕載入態與首頁刷新水合生命週期深度綁定：
    - **未登入狀態**：加載時呈現長橢圓 `animate-pulse` 閃動微光，水合完成後平滑切換為「☁️ 登入同步」按鈕，圖標與文字水平垂直絕對居中，加載前後幾何外框 1:1，**0 位移、0 抖動**。
    - **已登入狀態**：加載時呈現 36px 圓形 `animate-pulse` 閃動微光，水合完成後平滑切換為 36px 圓形頭像與指示燈，**尺寸自始至終維持正圓，絕無長短拉伸**。

---

## 9. 本地異動即時推播與時序對齊防護 (Debounced Mutation & Clock Protection)

* **飲食條目軟刪除墓碑 (Tombstones)**：
  - `deleteEntry(id)` 不進行物理刪除，而是標記 `deletedAt = Date.now()` 與 `updatedAt = Date.now()`。
  - `useCalo()` 自動透過 `useMemo` 過濾 `!entry.deletedAt`，保持前端畫面清爽無殘留。
  - 墓碑在雲端與本機保留 30 天，讓所有跨端設備皆能接收到刪除指示，杜絕舊資料死灰復燃。
* **偏好設定時間戳固化 (`CONFIG_UPDATED_AT_KEY`)**：
  - `targetCalories`、`userProfile`、`metricSettings` 修改時持久化儲存最後修改毫秒數。
  - `getLocalSnapshot()` 嚴禁使用動態 `Date.now()`，解決次級設備連線時時間戳倒置反向覆蓋最新設定之缺陷。
* **1.5 秒防抖背景自動上傳與離場 Flush**：
  - 本機任何資料異動（新增、刪除、指標更新）即刻廣播 `calo_local_mutated`。
  - 同步模組防抖 1.5 秒自動推播至雲端 Redis；當使用者切換分頁或關閉頁面 (`visibilitychange: hidden`) 時，立即 Flush 送出，確保操作 100% 抵達雲端。
* **全方位生命週期純事件驅動喚醒 (Event-Driven On-Demand Wake-Up)**：
  - **解鎖、聚焦與聯網即時拉取**：精準監聽 `window.focus`（視窗獲焦／點擊螢幕）、`pageshow`（行動端解鎖喚醒／分頁返回）與 `online`（網路重新連線），一拿開手機或點進分頁即刻完成雙向數據對齊。
  - **零閒置浪費的極致節能設計**：全面移除無意義的定時前景心跳輪詢（Heartbeat Polling），杜絕長時間掛機開啟分頁導致 Redis 配額枯竭；僅在真正發生操作或使用者切回視窗時按需（On-Demand）發送請求，達到兼具毫秒級無感同步與 99% 雲端配額節約。