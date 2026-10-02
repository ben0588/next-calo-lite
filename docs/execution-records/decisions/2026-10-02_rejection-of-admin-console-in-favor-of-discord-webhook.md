# ADR: 捨棄自建 /admin 管理後台，改採 Zero-UI 搭配 Discord Webhook 運營

> Last updated：2026-10-02 ｜ Status: accepted  
> Participants：開發者、Antigravity  
> Author：Antigravity  

## Context

在先前的雲端同步規劃中，曾設計了一套包含伺服端分頁、搜尋列、會員個資明細（Google/LINE 名稱、Email、頭像）與 Cal.com SaaS 風格的 `/admin` 管理後台。

然而在深入評估後發現以下問題：
1. **個資與隱私負擔（PII Exposure）**：CaloLite 本質為 Local-First 個人飲食與體態記錄工具，雲端備份均為去識別化的加密資料。開發者無須也不應在自建後台直接檢視會員的真實 Email 與頭像。
2. **維護與研發成本過重（Over-engineering）**：為了監控僅 50~300 人的名額上限，需額外構建路由守衛、OAuth 白名單判定、分頁快取與 UI 元件，偏離核心飲食記錄功能的開發重心。
3. **無痛替代方案已存在**：Upstash Console 官方內建「Data Browser」，已具備 O(1) 即時查詢成員清單與手動踢除幽靈成員的功能。

## Decision

**決定完全不開發 `/admin` 前端介面與管理路由，改採「Zero-UI + Discord Webhook 智能運營 + Redis 異常告警」架構**：

1. **底層名額強制卡控**：由 Redis Lua Script 在伺服端原子性驗證 `SCARD < MAX_SYNC_USERS`，超額自動阻斷，無須人工介面干預。
2. **Discord Webhook 即時推播**：
   - 🟢 **新用戶加入 (INFO)**：新名額被佔用時，背景非同步推播附帶容量進度條（如 `[████░░░░░░] 23/50 (46%)`）至 Discord 私人頻道。
   - 🟡 **名額額滿告警 (WARN)**：當有新用戶因滿額被拒絕時，即時發出警報，提醒評估是否手動擴容。
   - 🔴 **Redis 系統異常告警 (CRITICAL)**：當 Upstash 發生連線失敗、配額耗盡或被拒時，在 Local-First Fail-Open 降級之餘，立即發送帶有防暴衝冷卻節流（Cool-down Throttle，5 分鐘最多 1 次）的緊急通知。
3. **極限運維 fallback**：若遇長期未活躍用戶需要手動釋出名額，管理者直接登入 Upstash 官方 Web Console 之 Data Browser 操作，零代碼負擔。

## Impact

1. **研發效益**：省去 `/admin` 頁面、Server Action 與分頁元件的開發與測試工時，程式庫維持極度輕量。
2. **使用者隱私**：資料庫無須儲存或呈現非必要之會員個資（PII），符合極致隱私保護原則。
3. **運維即時性**：管理者透過手機 Discord 即可隨時掌握名額消耗動態與 Redis 系統健康狀態，省去主動登入後台巡檢的麻煩。
