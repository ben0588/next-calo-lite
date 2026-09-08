# ADR: 本地優先儲存 (IndexedDB) 架構決策與永久儲存 (Persistent Storage) 強化

> Last updated：2026-09-07 ｜ Status: accepted
> Participants：user, Antigravity
> Author：Antigravity

## Context

在評估 `next-calo-lite` 資料儲存層時，曾探討是否將現有的客戶端 IndexedDB 升級為 SQLite 資料庫，並考慮了以下背景條件與技術限制：

1. **Vercel Serverless 無狀態特性 (Ephemeral Container)**：
   - 本專案部署於 Vercel。在 Serverless / Lambda 架構中，伺服器執行環境是隨需求喚醒與銷毀的暫時性容器，容器內的檔案系統僅 `/tmp` 可寫且生命週期極短。
   - 每次重新部署（Redeploy）、冷啟動或節點調度時，伺服器皆會以全新映像檔啟動。若直接在伺服器本機寫入 `database.sqlite` 檔案，容器一旦重啟或部署，所有資料將 100% 遺失。
   - 若要維持 SQLite，必須改採雲端託管架構（如 Turso / libSQL 或 Cloudflare D1），這將引入額外的雲端設定、外部網路依賴、驗證機制與潛在服務費用。

2. **熱量日記資料量評估 (Capacity Calculation)**：
   - 專案資料模型（`CaloEntry`）包含 `id` (UUID)、`name` (食物名稱字串)、`calories` (數字)、`createdAt` (時間戳)，單筆大小約 150～200 Bytes。
   - 假設使用者每日記錄 5 筆資料：
     - **1 個月 (30天)**：約 150 筆 ≈ 30 KB
     - **1 年 (365天)**：約 1,825 筆 ≈ 360 KB
     - **10 年**：約 18,250 筆 ≈ 3.6 MB
   - 現代瀏覽器（Chrome / Safari / Edge）分配給單一 Origin 的 IndexedDB 配額通常為可用磁碟空間的數百 MB 至數十 GB。即使以最嚴苛的行動端 50 MB 配額計算，亦可儲存超過 25 萬筆紀錄（相當於連續記錄超過 130 年）。
   - 因此，儲存容量在純文字/數字的紀錄模式下絕對充裕，並非架構瓶頸。

3. **行動端瀏覽器暫存清理風險 (Storage Eviction)**：
   - 行動端（特別是 iOS Safari / WebKit）在裝置儲存空間極度吃緊（如剩餘磁碟過低）或依循 ITP 智慧追蹤防護原則時，預設會將一般網站的 IndexedDB 視為「最佳努力儲存 (Best-Effort Storage)」，在背景自動予以清理。

## Decision

1. **維持客戶端「本地優先 (Local-First)」架構，不採用伺服器 SQLite**：
   - 繼續以瀏覽器端 IndexedDB (`idb-keyval`) 作為核心資料儲存庫。
   - 保留零伺服器維護成本、零外部網路依賴、離線即用、資料隱私零外洩的核心優勢。
2. **引入 `navigator.storage.persist()` 主動宣告永久儲存 (Persistent Storage)**：
   - 在全域資料初始化階段 (`CaloProvider`) 靜默請求提升儲存保護等級為 Persistent。
   - 一旦瀏覽器核准，除非使用者在瀏覽器設定中主動手動清除該站資料，否則在任何系統磁碟吃緊壓力下，瀏覽器底層均不得自動清除該站的 IndexedDB。
3. **保留雙軌保護：手動 JSON 匯出/還原**：
   - 輔以既有的「備份匯出 / 還原」機制，讓使用者能自主將紀錄跨裝置移轉或留存於個人雲端硬碟。

## Impact

1. **架構影響**：
   - 無需架設伺服器資料庫或串接外部 API，維持極簡純前端與 Edge 部署特性。
   - `components/providers/calo-provider.tsx` 需在掛載載入時安全呼叫 `navigator.storage.persist()`，確保防範瀏覽器 Storage Eviction 機制。
2. **後續注意事項**：
   - `navigator.storage.persist()` 在不同瀏覽器的自動核准條件不同（例如 Chrome 依據互動度或 PWA 安裝狀態，Safari 依據加入主畫面或頻繁造訪）。此方法屬於第一道防禦性優化，仍應在設定介面提醒使用者定期匯出 JSON 備份。
