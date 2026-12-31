# 第三方登入與身分驗證規格書 (OAuth 2.0 & NextAuth Spec)

> **Last updated**：2026-12-31

本文件定義 CaloLite 的第三方身分驗證（OAuth 2.0 / OIDC）規格與技術架構，涵蓋前後端檔案呼叫鏈、系統狀態流程、驗證時序圖以及安全性防線。

## 1. 核心設計原則與身分邊界

1. **完全選用 (Opt-in) 與離線優先**：
   - 登入並非使用 CaloLite 的前提。未登入狀態下，全站基於本機 IndexedDB 提供 100% 完整的飲食與體態速記功能。
   - 登入唯一的目的為「授權啟用雲端資料備份與跨裝置同步」。
2. **零密碼、零個資庫 (Zero-Password & Zero-PII DB)**：
   - 拒絕自建帳號密碼體系，杜絕維護雜湊密碼庫與忘記密碼發信鏈路的資安負擔。
   - 不儲存使用者真實姓名、信箱密碼或大頭照至後端資料庫，維持資料極小化。
3. **穩定唯一身分 (Stable Identity)**：
   - 將 OAuth 提供者名稱與其內部永久不變的唯一 ID 組合為固定識別碼：`${provider}_${providerAccountId}`（例如 `google_1029384756` 或 `line_U12345678`）。
   - 此 ID 同步寫入 JWT `sub` 欄位並作為 Upstash Redis 的資料隔離 Key，確保跨手機與電腦永遠指向同一份雲端備份。

## 2. 程式碼檔案架構與呼叫鏈 (Call Chain)

各模組與函式分工清晰，架構如下：

```text
[使用者介面操作]
  │
  ▼ 1. 點擊登入（支援取消等待與防卡死復原）
components/auth/login-dialog.tsx
  └── signIn("google" | "line", { redirectTo: "/", redirect: false }) + attemptIdRef 防競態
      └── 成功取得授權網址後呼叫 window.location.assign(result.url)
  │
  ▼ 2. 轉址請求與 OAuth 握手
app/api/auth/[...nextauth]/route.ts
  └── handlers.POST (/api/auth/signin/:provider)
      └── 產生 PKCE、CSRF State，回傳 Google / LINE 授權頁網址
  │
  ▼ 3. 使用者於第三方平台同意授權
Google / LINE OAuth Server
  └── 攜帶 authorization_code 回調至應用程式
  │
  ▼ 4. 交換 Token 與簽發 JWT
app/api/auth/[...nextauth]/route.ts
  └── handlers.GET (/api/auth/callback/:provider)
      └── 呼叫 auth.ts 中的 jwt() 回調
          ├── 提取 account.provider + account.providerAccountId 鎖定 token.sub
          └── 產生加密 Session JWT，寫入 HTTP-Only Cookie
  │
  ▼ 5. 全域狀態同步（Client 端非阻塞水合，確保公開頁維持 Static 預渲染）
app/layout.tsx
  └── <SessionProvider>（不於 RootLayout 呼叫阻塞式 await auth()）
      └── Client 端透過 GET /api/auth/session 與本機 calo_auth_hint 實現零閃爍狀態呈現
  │
  ▼ 6. 後端 API 權限檢驗
app/api/sync/route.ts
  └── const session = await auth()
      └── 檢驗 session?.user?.id 是否合法，作為 Upstash Redis 存取依據
```

## 3. 系統狀態流程圖 (System State Flowchart)

```mermaid
flowchart TD
    Start(["開啟 CaloLite"]) --> RenderUI["渲染首頁 (讀取 IndexedDB)"]
    RenderUI --> CheckStatus{"目前登入狀態？"}

    CheckStatus -->|"未登入"| ShowGuestHeader["Header 顯示訪客圖標"]
    ShowGuestHeader --> ClickLogin["點擊訪客圖標"]
    ClickLogin --> ShowDialog["彈出登入確認視窗 (LoginDialog)"]
    ShowDialog --> CheckConsent{"是否勾選同意服務條款？"}
    CheckConsent -->|"未勾選"| DisableButtons["登入按鈕維持禁用狀態"]
    CheckConsent -->|"已勾選"| EnableButtons["啟用 Google / LINE 登入按鈕"]

    EnableButtons --> TriggerOAuth["使用者點選 Provider 按鈕"]
    TriggerOAuth --> RedirectToOAuth["呼叫 signIn()，轉址至第三方授權頁"]

    RedirectToOAuth --> ThirdPartyAuth{"第三方授權結果"}
    ThirdPartyAuth -->|"取消 / 拒絕"| AbortLogin["重導向回首頁 (維持未登入)"]
    ThirdPartyAuth -->|"授權成功"| CallbackHandler["回調 /api/auth/callback/:provider"]

    CallbackHandler --> ExecJWT["觸發 auth.ts jwt() 回調，綁定 token.sub"]
    ExecJWT --> ExecSession["觸發 auth.ts session() 回調，掛載 session.user.id"]
    ExecSession --> SetSecureCookie["寫入 authjs.session-token 加密 Cookie"]

    SetSecureCookie --> UpdateClientSession["SessionProvider 同步更新為 Authenticated"]
    UpdateClientSession --> LoggedInState["Header 呈現社交大頭照與同步綠燈"]
    LoggedInState --> AutoSync["觸發第一次雲端資料雙向合併 (useCrossDeviceSync)"]
    AutoSync --> Done(["完成登入並進入自動同步週期"])

    CheckStatus -->|"已登入"| LoggedInState
```

## 4. OAuth 2.0 / OIDC 驗證時序圖 (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor User as 使用者
    participant Browser as 瀏覽器前端 (Client UI)
    participant Route as Next.js API (/api/auth)
    participant AuthConfig as auth.ts (NextAuth 配置)
    participant Provider as Google / LINE 授權伺服器
    participant SyncAPI as 後端 /api/sync

    User->>Browser: 勾選同意條款並點擊「以 Google 登入」
    Browser->>Route: POST /api/auth/signin/google
    Route-->>Browser: 302 Redirect 至 Google 授權網址 (附帶 state, code_challenge, client_id)
    Browser->>Provider: 轉址至 Google 登入與授權同意頁面
    User->>Provider: 輸入帳密並確認授權
    Provider-->>Browser: 302 Redirect 回 /api/auth/callback/google?code=AUTH_CODE&state=STATE
    
    Browser->>Route: GET /api/auth/callback/google?code=AUTH_CODE
    Route->>Provider: 後端以 AUTH_CODE 與 client_secret 交換 Tokens
    Provider-->>Route: 回傳 Access Token, ID Token 與 Profile (含 providerAccountId)
    
    Route->>AuthConfig: 執行 jwt({ token, user, account })
    Note over AuthConfig: 產生穩定錨點：token.sub = "google_" + providerAccountId
    AuthConfig-->>Route: 回傳包含自訂 sub 的 JWT Payload
    
    Route->>AuthConfig: 執行 session({ session, token })
    Note over AuthConfig: 映射至前端：session.user.id = token.sub
    AuthConfig-->>Route: 回傳安全 Client Session 物件
    
    Route-->>Browser: Set-Cookie: authjs.session-token (HTTP-Only, Secure) + 302 重導向回首頁
    Browser->>Browser: SessionProvider 偵測 Session 就緒，全域狀態變更為 Logged In
    
    Note over Browser, SyncAPI: 後續呼叫同步 API 之鑑權流程：
    Browser->>SyncAPI: POST /api/sync (自動附帶 Session Cookie)
    SyncAPI->>AuthConfig: const session = await auth()
    AuthConfig-->>SyncAPI: 解密 Cookie 並驗證有效性，回傳 session
    SyncAPI->>SyncAPI: 提取 session.user.id 作為 Upstash 唯一 Key，完成安全同步
```

## 5. 授權平台配置與環境變數規範

### Google Cloud Console 配置
- **應用程式類型**：Web Application (網頁應用程式)
- **已授權的 JavaScript 來源**：
  - 本地開發：`http://localhost:3000`
  - 生產環境：`https://你的正式網域.vercel.app`
- **已授權的重新導向 URI (Authorized redirect URIs)**：
  - 本地開發：`http://localhost:3000/api/auth/callback/google`
  - 生產環境：`https://你的正式網域.vercel.app/api/auth/callback/google`

### LINE Developers Console 配置
- **Channel 類型**：LINE Login
- **Callback URL**：
  - 本地開發：`http://localhost:3000/api/auth/callback/line`
  - 生產環境：`https://你的正式網域.vercel.app/api/auth/callback/line`

### 系統環境變數清單 (`.env.local`)
```ini
# NextAuth 核心密鑰 (由 npx auth secret 隨機產生)
AUTH_SECRET="your-32-character-random-secret"

# Google OAuth
AUTH_GOOGLE_ID="xxxxxxxx.apps.googleusercontent.com"
AUTH_GOOGLE_SECRET="GOCSPX-xxxxxxxx"

# LINE OAuth
AUTH_LINE_ID="1234567890"
AUTH_LINE_SECRET="xxxxxxxx"
```

## 6. 安全性防線與生命週期規範

1. **PKCE (Proof Key for Code Exchange) 與 CSRF 防護**：
   - NextAuth 預設自動產生 `code_verifier` 與 `state` 雜湊儲存於短期 Cookie，徹底防止授權碼被中間人攔截或發動 CSRF 攻擊。
2. **Cookie 安全旗標**：
   - 憑證 Cookie 採用 `HttpOnly`（JavaScript 無法直接讀取，防 XSS 竊取）、`SameSite=Lax`（防跨站請求偽造）與生產環境強制 `Secure`（僅限 HTTPS 傳輸）。
3. **長效無感更新 (Rolling Session)**：
   - 設定 `session.strategy = "jwt"`，Token 預設有效期限設定為 365 天。使用者日常開啟 App 時自動延長，免去頻繁重新登入的打擾。
4. **雲端與本機解耦抹除**：
   - 使用者在前端點擊「永久刪除雲端資料並登出」時，僅發送 API 銷毀 Upstash Redis 中的紀錄並清除 Session Cookie；本機 IndexedDB 的所有歷史紀錄安然保留，自動退回純離線單機模式。
5. **外部 App／另開分頁返回防卡死保護 (`LoginDialog`)**：
   - 當 LINE 登入觸發外部 App 或另開分頁而原頁面未卸載，或使用者透過瀏覽器上一頁 (`bfcache`) 返回時，`LoginDialog` 會透過 `window.focus`、`document.visibilitychange`、`pageshow`、彈窗開關、取消勾選條款、`Esc`／遮罩關閉、行內「取消等待，改用其他登入方式」按鈕與 8 秒超時保底立即重設載入狀態，確保使用者隨時可切換其他登入方式。
   - 搭配 `attemptIdRef` 請求序號保護，若使用者在 API 回應前取消等待，晚到的回應不會再強制跳轉覆蓋畫面。
