# 🔒 CaloLite 專案資安全面檢測報告

> **檢測日期**：2026-09-28  
> **檢測範圍**：next-calo-lite 全專案程式碼、組態檔、API 路由、前端輸入處理  
> **對照標準**：OWASP Top 10:2025 / Next.js 安全最佳實踐

---

## 📊 總體評估

| 風險等級 | 數量 | 說明 |
|---------|------|------|
| 🔴 **嚴重 (Critical)** | ~~1~~ | ~~需立即處理~~ → 使用者評估後判定無需修復 |
| 🟠 **高風險 (High)** | ~~3~~ → 0 | ✅ 全部已修復 (2026-09-28) |
| 🟡 **中風險 (Medium)** | ~~4~~ → 0 | ✅ 全部已修復 (2026-09-28) |
| 🟢 **低風險 (Low)** | 3 | 進階強化建議（暫不處理） |
| ✅ **已做好的防護** | 6 | 專案中已正確實作的安全措施 |

---

## ✅ 專案已做好的安全措施（值得肯定）

在開始列出問題之前，先表揚專案中已正確實作的防護：

| # | 已實作項目 | 對應位置 | 說明 |
|---|-----------|---------|------|
| 1 | **OAuth 2.0 認證** | [auth.ts](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/auth.ts) | 使用 NextAuth v5 搭配 Google / LINE 第三方 OAuth，不自行管理密碼 |
| 2 | **JWT Session** | [auth.ts:49-51](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/auth.ts#L49-L51) | `strategy: "jwt"` 搭配 `AUTH_SECRET` 加密簽章 |
| 3 | **API 認證檢查** | [route.ts:13-17](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/app/api/sync/route.ts#L13-L17) | 所有 API endpoints (GET/POST/DELETE) 皆於首行驗證 `session?.user?.id` |
| 4 | **請求頻率限制** | [dal/sync.ts:14-20](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/lib/dal/sync.ts#L14-L20) | 滑動窗口限流器 30次/1分鐘，有效防禦暴力攻擊 |
| 5 | **Payload 大小限制** | [route.ts:62-66](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/app/api/sync/route.ts#L62-L66) | POST 限制 5MB 上限，防止記憶體耗盡攻擊 |
| 6 | **`.gitignore` 排除 `.env*`** | [.gitignore:34](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/.gitignore#L34) | `.env*` 已列入排除，且歷史中未曾 commit 過 |

---

## 🔴 嚴重風險 (Critical) — 需立即處理

### C-1：OAuth 與 Redis 密鑰可能外洩 — 密鑰輪換必要性

> [!CAUTION]
> 這是本次檢測中最嚴重的風險項目

**位置**：[.env.local](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/.env.local)

**問題描述**：  
`.env.local` 中存放了所有真實密鑰（`AUTH_SECRET`、Google/LINE OAuth Secrets、Upstash Redis Token）。雖然 `.gitignore` 已正確排除此檔，但：

1. **AI 工具上下文洩漏**：在使用 AI 編碼助手（如本次對話）時，`.env.local` 的完整內容已被讀取並進入對話上下文。若對話被日誌記錄或轉發，密鑰即外洩
2. **開發環境共享風險**：若有協作者 clone 專案，可能透過螢幕分享、截圖等管道外洩
3. **備份軟體**：Windows 的 OneDrive / 雲端備份可能自動同步此檔到雲端

**影響範圍**：
- 攻擊者可使用外洩的 OAuth Secret 偽造登入回調
- 攻擊者可直接存取 Upstash Redis，讀取 / 竄改 / 刪除所有使用者的雲端同步資料
- 攻擊者可使用 `AUTH_SECRET` 偽造 JWT Token，冒充任意使用者

**建議修復**：

```diff
  修復步驟（密鑰輪換）：
+ 1. 立即至 Google Cloud Console 重新產生新的 OAuth Client Secret
+ 2. 立即至 LINE Developers Console 重新產生新的 Channel Secret
+ 3. 至 Upstash Dashboard 重新產生新的 Redis REST Token
+ 4. 執行 npx auth secret 重新產生 AUTH_SECRET
+ 5. 將新密鑰更新至 Vercel 環境變數與本地 .env.local
+ 6. 建立 .env.example 檔案（僅含變數名稱，不含值）
```

---

## 🟠 高風險 (High)

### H-1：缺少全域安全 HTTP Headers ✅ 已修復

**對應 OWASP**：A02:2025 – Security Misconfiguration

**問題描述**：  
[next.config.ts](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/next.config.ts) 中**未設定任何安全相關的 HTTP Response Headers**。這意味著瀏覽器無法獲得額外的安全指令。

**缺少的關鍵 Headers**：

| Header | 用途 | 被缺少的風險 |
|--------|------|------------|
| `Content-Security-Policy` | 限制可載入的資源來源 | XSS 攻擊、Script 注入 |
| `Strict-Transport-Security` | 強制 HTTPS | 中間人攻擊、Session 劫持 |
| `X-Content-Type-Options` | 防止 MIME 嗅探 | 檔案類型偽造攻擊 |
| `X-Frame-Options` | 防止點擊劫持 | Clickjacking 攻擊 |
| `Referrer-Policy` | 控制 Referrer 洩漏 | 敏感 URL 參數外洩 |
| `Permissions-Policy` | 限制瀏覽器 API 存取 | 未經授權的攝影鏡頭/麥克風存取 |

**建議修復**：
在 `next.config.ts` 的 `headers()` 方法中加入安全 headers：

```typescript
async headers() {
  return [
    {
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-DNS-Prefetch-Control", value: "on" },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
  ];
},
```

---

### H-2：API Route 缺少 CSRF 防護 ✅ 已修復

**對應 OWASP**：A01:2025 – Broken Access Control

**問題描述**：  
[app/api/sync/route.ts](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/app/api/sync/route.ts) 的 POST 與 DELETE 端點僅依賴 Cookie-based JWT Session 進行認證，但**未驗證請求的 `Origin` / `Referer` Header**。

**攻擊場景**：
攻擊者可在惡意網站上放置以下程式碼，當已登入的使用者訪問該惡意網站時：

```html
<!-- 惡意網站上的 CSRF 攻擊 -->
<script>
  // 刪除受害者的雲端備份
  fetch('https://next-calo-lite.vercel.app/api/sync', {
    method: 'DELETE',
    credentials: 'include'  // 自動帶上受害者的 Session Cookie
  });
</script>
```

**建議修復**：
在 API Route 中加入 Origin 驗證：

```typescript
function validateOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  const allowedOrigins = [
    process.env.NEXTAUTH_URL?.replace(/\/$/, ""),
    "https://next-calo-lite.vercel.app"
  ].filter(Boolean);
  return !origin || allowedOrigins.includes(origin);
}
```

> [!NOTE]
> Next.js Server Actions 內建 CSRF 防護（自動驗證 Origin），但傳統的 API Routes **不具備**此防護。考慮將同步邏輯改為 Server Action。

---

### H-3：Rate Limiting Fail-Open 降級策略風險 ✅ 已修復

**位置**：[dal/sync.ts:72-76](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/lib/dal/sync.ts#L72-L76)

**問題描述**：
```typescript
} catch (error) {
  console.error("[DAL] Ratelimit error, failing open:", error);
  // 降級容錯 (Fail-Open)：若限流連線逾時，為避免影響合法用戶體驗暫時放行
  return { success: true, remaining: 10, reset: Date.now() + 60000 };
}
```

當 Redis 連線異常時，Rate Limiter 自動「放行」所有請求。攻擊者可故意觸發 Redis 連線問題（如透過大量併發請求導致連線池耗盡），繞過頻率限制後發動 DoS 或暴力攻擊。

**建議修復**：
改為 **Fail-Closed** 策略，或搭配本地記憶體計數器作為兜底：

```typescript
} catch (error) {
  console.error("[DAL] Ratelimit error, failing closed:", error);
  // 改為拒絕請求，保護系統安全
  return { success: false, remaining: 0, reset: Date.now() + 60000 };
}
```

---

## 🟡 中風險 (Medium)

### M-1：使用者文字輸入缺少消毒 (Sanitization) ✅ 已修復

**對應 OWASP**：A05:2025 – Injection (XSS)

**問題描述**：  
食物名稱輸入欄位（[page.tsx:255-271](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/app/page.tsx#L255-L271)）接受使用者任意文字，雖然 React 預設會 escape 渲染內容防止 XSS，但**資料本身並未經過消毒處理**就直接存入 IndexedDB 和雲端 Redis。

**潛在風險**：
1. **Stored XSS**：若未來有任何渲染路徑繞過 React 的自動 escape（如用到 `dangerouslySetInnerHTML`），惡意腳本將被執行
2. **備份檔案污染**：匯出的 JSON 備份包含未消毒的原始字串，若其他系統匯入可能觸發注入
3. **跨裝置傳播**：惡意字串會透過雲端同步擴散到使用者的所有裝置

**目前保護層**：
- ✅ React 自動 escape（主要防護層，目前有效）
- ❌ 無輸入層消毒
- ❌ 無字串長度限制（食物名稱可為任意長度）

**建議修復**：
```typescript
// 在 addEntry 之前加入消毒與長度限制
const MAX_FOOD_NAME_LENGTH = 50;

function sanitizeFoodName(name: string): string {
  return name
    .trim()
    .slice(0, MAX_FOOD_NAME_LENGTH)     // 限制長度
    .replace(/[<>"'&]/g, "");            // 移除 HTML 特殊字元
}
```

---

### M-2：備份還原缺少深層驗證 (Schema Validation) ✅ 已修復

**對應 OWASP**：A08:2025 – Software or Data Integrity Failures

**位置**：[settings-modal.tsx:91-197](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/components/settings-modal.tsx#L91-L197)

**問題描述**：  
備份還原功能雖然有基本的型別檢查（`typeof item.id === "string"`），但缺少以下關鍵驗證：

1. **無檔案大小限制**：使用者可匯入任意大小的 JSON 檔案，可能導致瀏覽器記憶體耗盡 (OOM)
2. **無條目數量限制**：一個惡意構造的 JSON 可包含數十萬筆 entries，耗盡 IndexedDB 配額
3. **無字串內容消毒**：`item.name` 僅檢查是否為 string，但可包含任意惡意內容
4. **無數值合理性檢查**：`calories` 只檢查是否為 number，但 `Infinity`、`NaN` 或極端負數都能通過

**建議修復**：
```typescript
// 加入檔案大小守衛
const MAX_BACKUP_SIZE = 10 * 1024 * 1024; // 10 MB
if (file.size > MAX_BACKUP_SIZE) {
  setFeedbackMessage("備份檔案過大（上限 10 MB）");
  return;
}

// 加入條目數量上限
const MAX_ENTRIES = 50000;
if (rawEntries.length > MAX_ENTRIES) {
  rawEntries = rawEntries.slice(0, MAX_ENTRIES);
}

// 強化數值驗證
if (typeof item.calories !== "number" || !Number.isFinite(item.calories) 
    || item.calories < 0 || item.calories > 99999) {
  continue; // 跳過不合理的條目
}
```

---

### M-3：JSON-LD 注入風險 ✅ 已修復

**對應 OWASP**：A05:2025 – Injection

**位置**：[layout.tsx:130-133](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/app/layout.tsx#L130-L133)

```tsx
<script
  type="application/ld+json"
  dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
/>
```

**問題描述**：  
目前 `jsonLd` 物件的所有值都是硬編碼的靜態字串，**目前安全**。但此處使用了 `dangerouslySetInnerHTML`，若未來有任何動態內容（如使用者名稱、搜尋詞）被加入 JSON-LD 中，攻擊者可注入 `</script><script>alert(1)</script>` 繞過 JSON.stringify 執行腳本。

**建議修復**：  
保持警覺。若未來需要動態內容注入 JSON-LD，使用專用的 escape 函式：

```typescript
function safeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
```

---

### M-4：雲端同步 Payload 缺少完整性驗證 ✅ 已修復

**對應 OWASP**：A08:2025 – Software or Data Integrity Failures

**位置**：[useCrossDeviceSync.ts:209-214](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/hooks/useCrossDeviceSync.ts#L209-L214)

**問題描述**：  
從雲端下載的 `compressedPayload` 經解壓後直接作為 `CloudSyncPayload` 使用，**無 Schema 驗證**。若攻擊者取得 Redis 存取權限，可注入惡意結構：

```json
{
  "entries": [
    {
      "id": "xss-1",
      "name": "<img src=x onerror=alert(document.cookie)>",
      "calories": 0,
      "createdAt": 9999999999999
    }
  ]
}
```

**建議修復**：  
在解壓後加入 Schema 驗證（可使用 Zod）：

```typescript
const cloudData = decompressData<CloudSyncPayload>(snapshot.compressedPayload);
if (!cloudData || !validatePayloadSchema(cloudData)) {
  throw new Error("雲端資料格式異常");
}
```

---

## 🟢 低風險 (Low)

### L-1：`dangerouslyAllowSVG` 已啟用

**位置**：[next.config.ts:7](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/next.config.ts#L7)

**問題描述**：  
`dangerouslyAllowSVG: true` 允許 Next.js Image 元件直接載入 SVG 檔案。SVG 可包含嵌入式 JavaScript，但您已設定 `contentSecurityPolicy` 與 `contentDispositionType: "attachment"`，降低了實際風險。

**建議**：確認是否確實需要 SVG 支援。若僅用於 Logo 等靜態 SVG，考慮改為直接 inline SVG 元件。

---

### L-2：開發用組態殘留

**位置**：[next.config.ts:4](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/next.config.ts#L4)

```typescript
allowedDevOrigins: ['192.168.68.54'],   // 測試用接受來源 (從手機連)
```

**問題描述**：  
此設定僅影響開發模式，不影響生產環境。但建議使用環境變數條件判斷，避免硬編碼內網 IP。

---

### L-3：第三方依賴供應鏈安全

**對應 OWASP**：A03:2025 – Software Supply Chain Failures

**問題描述**：  
[package.json](file:///c:/Users/user/Desktop/開發程式/next-calo-lite/package.json) 中使用了多個第三方套件，部分使用 `^` 語意版本號，可能自動引入含有安全漏洞的新版本。

**建議**：
```bash
# 定期執行依賴安全稽核
npm audit

# 考慮使用 lockfile-lint 確保 lockfile 完整性
npx lockfile-lint --type npm --path package-lock.json --allowed-hosts npm
```

---

## 📋 常見網路攻擊與本專案適用性分析

以下整理 2025 年常見的 Web 攻擊手法，並分析對本專案的影響程度：

### 攻擊向量一覽表

| 攻擊類型 | 風險等級 | 本專案是否適用 | 現有防護 | 需加強 |
|---------|---------|--------------|---------|--------|
| **XSS (跨站腳本攻擊)** | 🟡 中 | ✅ 適用 | React 自動 escape | 輸入消毒、CSP |
| **CSRF (跨站請求偽造)** | 🟠 高 | ✅ 適用 | 無 | Origin 驗證 |
| **SQL Injection** | ⚪ 不適用 | ❌ | 使用 Redis KV，非 SQL | — |
| **NoSQL Injection** | 🟢 低 | ⚠️ 部分適用 | Redis Key 由伺服器端組合 | — |
| **Clickjacking** | 🟡 中 | ✅ 適用 | 無 | X-Frame-Options |
| **暴力攻擊 (Brute Force)** | 🟢 低 | ⚠️ 部分 | Rate Limiting 已實作 | Fail-closed |
| **中間人攻擊 (MITM)** | 🟡 中 | ✅ 適用 | Vercel 自帶 HTTPS | HSTS Header |
| **Session 劫持** | 🟢 低 | ⚠️ 部分 | JWT + AUTH_SECRET 加密 | Cookie 屬性強化 |
| **拒絕服務 (DoS)** | 🟡 中 | ✅ 適用 | Rate Limiting、Payload 大小限制 | Fail-closed 改善 |
| **供應鏈攻擊** | 🟡 中 | ✅ 適用 | 無自動稽核 | npm audit |
| **點擊劫持 (UI Redressing)** | 🟡 中 | ✅ 適用 | 無 | X-Frame-Options |
| **資料外洩 (Data Breach)** | 🟠 高 | ✅ 適用 | Local-First 架構降低集中風險 | Redis Token 輪換 |
| **Prototype Pollution** | 🟢 低 | ⚠️ 部分 | JSON.parse 不受影響 | — |

### 關於「文字區塊注入攻擊」的具體回答

你問到「輸入飲食的文字區塊是否需要做防注入攻擊」—— 答案是**需要加強但目前風險可控**：

1. **React 自動 Escape**：食物名稱在渲染時會被 React 自動轉義（如 `<script>` → `&lt;script&gt;`），**不會執行腳本**
2. **但資料未消毒**：惡意字串會原封不動地存入 IndexedDB → 雲端 Redis → 同步到其他裝置
3. **無 SQL 風險**：本專案使用 Redis KV 和 IndexedDB，**沒有 SQL 注入風險**
4. **建議**：在 `addEntry` 函式中加入字元過濾和長度限制，作為**縱深防禦**的第一道關卡

---

## 🛡️ 修復優先順序建議

```mermaid
gantt
    title 資安修復路線圖
    dateFormat  YYYY-MM-DD
    section 🔴 Critical
    C-1 密鑰輪換 (立即)         :crit, c1, 2026-09-29, 1d
    section 🟠 High
    H-1 安全 Headers            :h1, after c1, 2d
    H-2 CSRF 防護               :h2, after c1, 2d
    H-3 Rate Limit Fail-Closed  :h3, after c1, 1d
    section 🟡 Medium
    M-1 輸入消毒                :m1, after h1, 2d
    M-2 備份驗證強化            :m2, after h1, 2d
    M-3 JSON-LD 安全            :m3, after m1, 1d
    M-4 Payload Schema 驗證     :m4, after m2, 2d
    section 🟢 Low
    L-1 SVG 評估                :l1, after m4, 1d
    L-2 開發組態清理            :l2, after l1, 1d
    L-3 npm audit               :l3, after l1, 1d
```

---

## 📎 附錄：OWASP Top 10:2025 與本專案對應

| OWASP 2025 | 分類 | 本專案相關問題 |
|------------|------|-------------|
| A01 Broken Access Control | 存取控制失效 | H-2 CSRF、API Route Origin 驗證 |
| A02 Security Misconfiguration | 安全組態錯誤 | H-1 缺少安全 Headers、L-2 開發殘留 |
| A03 Supply Chain Failures | 供應鏈失效 | L-3 依賴安全稽核 |
| A04 Cryptographic Failures | 加密失效 | C-1 密鑰管理 |
| A05 Injection | 注入攻擊 | M-1 XSS、M-3 JSON-LD |
| A06 Insecure Design | 不安全設計 | ✅ 整體架構良好 (Local-First + OAuth) |
| A07 Authentication Failures | 認證失效 | ✅ 使用 NextAuth OAuth (良好) |
| A08 Data Integrity Failures | 資料完整性失效 | M-2 備份驗證、M-4 Payload 驗證 |
| A09 Logging & Alerting Failures | 日誌與告警失效 | ⚠️ Discord Webhook 已預留但未啟用 |
| A10 Mishandling Exceptions | 例外處理不當 | H-3 Fail-Open 策略 |
