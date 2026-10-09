# NextAuth (Auth.js v5) 實戰開發與操作指南 (Playbook)

> **Last updated**：2026-09-20

本指南是專為初次在 **Next.js (App Router / React 19 / Serverless)** 架構下整合 **NextAuth (Auth.js v5)** 的新操作員與開發者所撰寫的標準作業手冊（SOP）。未來在新專案中使用此技術棧時，可直接依循此流程在 15 分鐘內完成第三方社交登入 (Google / LINE) 的架設與落地。

## 1. 什麼是 Auth.js v5？與舊版 v4 的差異

NextAuth 從 v5 開始正式更名為 **Auth.js**，專為 Next.js App Router 與 Server Components 進行了全面現代化重構：

| 比較項目 | NextAuth v4 (舊版) | Auth.js v5 (現行版本) |
| :--- | :--- | :--- |
| **套件名稱** | `next-auth` | `next-auth@beta` (Auth.js) |
| **設定檔位置** | `pages/api/auth/[...nextauth].ts` | 根目錄 `auth.ts` 單一導出 |
| **Server 取得 Session** | `getServerSession(authOptions)` | `await auth()`（極簡、原生支援 Edge/Serverless） |
| **路由處理器** | 龐大封裝 | `export const { GET, POST } = handlers;`（僅需 2 行） |
| **環境變數前綴** | `NEXTAUTH_SECRET`, `NEXTAUTH_URL` | `AUTH_SECRET`（自動推導 Host，免設 URL） |

## 2. 核心架構：純 JWT 模式 vs 資料庫模式

Auth.js 提供兩種 Session 管理架構：

1. **資料庫適配器模式 (Database Sessions / Prisma / Drizzle)**：
   - 伺服器必須建一張 `sessions` 表，每次頁面渲染都去資料庫查一筆紀錄。
   - 適合傳統權限後台，但對 Serverless 架構會帶來不必要的資料庫連線壓力。
2. **純 JWT 模式 (JSON Web Token Strategy) —— 推薦首選**：
   - 所有的使用者狀態、Provider 與唯一識別碼都被加密簽章在一顆 HTTP-Only Cookie 中。
   - **完全不需要建立 Users / Sessions 資料庫**，後端 API 在記憶體中解密 Cookie 即可驗證身分，具備極致效能、零維護成本與無狀態 (Stateless) 優勢。

## 3. 外部準備：OAuth 第三方平台建立應用程式

在新專案啟用第三方登入前，必須先至各官方開發者後台取得 Client 憑證：

### 3.1 Google Cloud Console 設定步驟
1. 登入 [Google Cloud Console](https://console.cloud.google.com/) 並建立新專案。
2. 進入 **API 和服務** $\rightarrow$ **OAuth 同意畫面**：
   - 使用者類型選擇 **外部**。
   - 填寫應用程式名稱與支援電子郵件。
3. 進入 **憑證 (Credentials)** $\rightarrow$ 點擊 **建立憑證** $\rightarrow$ **OAuth 用戶端 ID**：
   - 應用程式類型選擇：**網頁應用程式 (Web application)**。
   - **已授權的 JavaScript 來源**：
     - 開發：`http://localhost:3000`
     - 正式：`https://你的正式網域.vercel.app`
   - **已授權的重新導向 URI (Authorized redirect URIs)**（嚴格比對，不可多斜線）：
     - 開發：`http://localhost:3000/api/auth/callback/google`
     - 正式：`https://你的正式網域.vercel.app/api/auth/callback/google`
4. 點擊建立，複製取得：
   - `Client ID`
   - `Client Secret`

### 3.2 LINE Developers Console 設定步驟
1. 登入 [LINE Developers Console](https://developers.line.biz/)。
2. 建立 Provider $\rightarrow$ 點擊 **Create a new channel** $\rightarrow$ 選擇 **LINE Login**。
3. 進入 **LINE Login** 設定頁面：
   - 將 **Web app** 設定切換為 **Enabled**。
   - 在 **Callback URL** 填入（嚴格比對）：
     - 開發：`http://localhost:3000/api/auth/callback/line`
     - 正式：`https://你的正式網域.vercel.app/api/auth/callback/line`
4. 在 **Basic settings** 頁面複製取得：
   - `Channel ID`
   - `Channel Secret`

## 4. 安裝依賴與產生安全密鑰

在 Next.js 專案根目錄執行：

```bash
# 1. 安裝 Auth.js 核心套件
npm install next-auth@beta

# 2. 自動產生 32 字元的隨機 AUTH_SECRET
npx auth secret
```

在專案根目錄 `.env.local` 填入憑證清單：

```ini
# 由 npx auth secret 自動產生之加密私鑰
AUTH_SECRET="your-32-character-secret-here"

# Google OAuth
AUTH_GOOGLE_ID="xxxxxxxx.apps.googleusercontent.com"
AUTH_GOOGLE_SECRET="GOCSPX-xxxxxxxx"

# LINE OAuth
AUTH_LINE_ID="1234567890"
AUTH_LINE_SECRET="xxxxxxxx"
```

## 5. Next.js 專案架構建立（新操作員落地清單）

要在 Next.js App Router 跑起 Auth.js，依序建立以下 **4 個核心檔案**：

### 檔案一：根目錄核心配置 (`auth.ts`)

```typescript
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Line from "next-auth/providers/line";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
    Line({
      clientId: process.env.AUTH_LINE_ID,
      clientSecret: process.env.AUTH_LINE_SECRET,
    }),
  ],
  callbacks: {
    jwt({ token, user, account }) {
      if (account?.provider && account?.providerAccountId) {
        // [排查除錯] 只有在初次 OAuth 授權回調握手成功時才會進入此分支 (需要時可解除註解)
        // console.log("🎉 [OAuth 授權回調握手成功 - 僅初次登入觸發]", {
        //   provider: account.provider,
        //   providerAccountId: account.providerAccountId,
        //   userName: user?.name,
        // });

        // 使用 Provider 加上唯一帳號識別碼作為永久固定 sub，確保跨裝置永遠指向同一帳號
        token.sub = `${account.provider}_${account.providerAccountId}`;
        // 持久化 provider 標記至加密 Token (例如 "google" 或 "line")
        token.provider = account.provider;
      } else {
        // [排查除錯] 後續所有請求解密現有 Token，此時 user 與 account 必定為 undefined (需要時可解除註解)
        // console.log("ℹ️ [讀取現有 Session Token - 隨後每次請求觸發]", {
        //   sub: token.sub,
        //   provider: token.provider,
        // });
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub) {
        // 將 token.sub 傳入 session.user.id，讓前端 UI 與 API 都能拿到這個唯一識別碼
        session.user.id = token.sub;
      }
      if (session.user && token.provider) {
        // 將 token.provider 透傳至前端 Session 物件
        session.user.provider = token.provider as string;
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
  },
  trustHost: true, // 必開：自動信任 Vercel 反向代理網域
});
```

### 檔案二：API 路由處理器 (`app/api/auth/[...nextauth]/route.ts`)

只需 2 行，自動代理所有 OAuth 登入、登出、回調與 Session 端點：

```typescript
import { handlers } from "@/auth";

export const { GET, POST } = handlers;
```

### 檔案三：TypeScript 型別擴展 (`types/next-auth.d.ts`)

擴充 Session 與 JWT 型別定義，確保程式碼具備嚴格型別自動補全：

```typescript
import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id?: string;
      provider?: string;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    sub?: string;
    provider?: string;
  }
}
```

### 檔案四：Layout 水合防抖注入 (`app/layout.tsx`)

在 Server 端預先讀取 Session 注入 Provider，徹底根除前端載入時的骨架屏閃爍：

```tsx
import { auth } from "@/auth";
import { SessionProvider } from "next-auth/react";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth(); // Server 端直接讀取 Cookie 解密

  return (
    <html lang="zh-TW">
      <body>
        <SessionProvider session={session}>
          {children}
        </SessionProvider>
      </body>
    </html>
  );
}
```

## 6. 核心生命週期回調 (Callbacks) 深度拆解

理解 `jwt` 與 `session` 的職責邊界是掌握 Auth.js 的靈魂：

### 6.1 `jwt({ token, user, account })`
- **執行時機**：
  1. 初次登入 OAuth 握手當下（`account` 有值）。
  2. 隨後每一次發出請求時解密 Cookie（此時 `user` 與 `account` **必定為 undefined**）。
- **關鍵任務**：**把想要永久保留的資料存入加密 Token**（如 `token.provider = account.provider`）。

### 6.2 `session({ session, token })`
- **執行時機**：後端呼叫 `await auth()` 或前端呼叫 `useSession()` 時，在資料拋出前被觸發。
- **關鍵任務**：**將 `jwt()` 裡面的資料倒出來，暴露至前端的 `session.user` 物件中**。

> 💡 **心智模型記憶法**：
> `第三方登入` $\rightarrow$ `jwt() 把資料鎖進加密 Cookie` $\rightarrow$ `session() 把資料倒出來給前端看`。

## 7. 程式碼中的調用方式 (Server vs Client)

### 7.1 Server Component (伺服器端直取，效能最高)
```typescript
import { auth } from "@/auth";

export default async function ProfileHeader() {
  const session = await auth();
  if (!session?.user) return <div>未登入</div>;
  return <div>歡迎，{session.user.name}（來源：{session.user.provider}）</div>;
}
```

### 7.2 Route Handler (API 端點安全鑑權)
```typescript
import { NextResponse } from "next/server";
import { auth } from "@/auth";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  const userId = session.user.id; // 安全可靠的唯一識別碼
  // 執行資料庫業務邏輯...
}
```

### 7.3 Client Component (用戶端操作互動)
```typescript
"use client";

import { useSession, signIn, signOut } from "next-auth/react";

export function LoginButton() {
  const { data: session, status } = useSession();

  if (status === "loading") return <span>檢查中...</span>;

  if (session?.user) {
    return <button onClick={() => signOut()}>登出 ({session.user.name})</button>;
  }

  return (
    <div className="flex gap-2">
      <button onClick={() => signIn("google")}>使用 Google 登入</button>
      <button onClick={() => signIn("line")}>使用 LINE 登入</button>
    </div>
  );
}
```

## 8. 初學者常見踩坑與避雷指南 (Gotchas)

### 1. 忘記開啟 `trustHost: true` 導致 `UntrustedHost` 錯誤
- **原因**：NextAuth v5 預設會嚴格校驗 Host。部署到 Vercel 或透過反向代理時，Host header 常與預期不符。
- **解法**：在 `auth.ts` 中一律配置 `trustHost: true`。

### 2. 環境變數命名錯誤
- **舊版習慣**：舊版習慣填寫 `NEXTAUTH_SECRET` 與 `NEXTAUTH_URL`。
- **v5 規範**：請務必改用 `AUTH_SECRET`。在 Vercel 上會自動推導 `VERCEL_URL`，**完全不需填寫 `AUTH_URL`**。

### 3. Google / LINE 後台的 Redirect URI 嚴格比對
- **常見錯誤**：少了結尾斜線、協定寫錯（如 `http` 誤寫成 `https`）或少寫了 `/callback/`。
- **正確規則**：必須填入完整的固定路徑：
  `https://你的網域/api/auth/callback/google`
  （本地開發：`http://localhost:3000/api/auth/callback/google`）。

### 4. LINE Login 的 Email 限制
- **注意點**：LINE Login 預設**不提供**使用者的 Email。
- **解法**：資料庫主鍵請務必使用 `account.providerAccountId`，絕對不要依賴 `user.email` 作為主鍵，否則 LINE 登入將會查無使用者。

## 9. 實戰除錯與終端機 Log 排查經驗 (Real-world Debugging)

### 9.1 終端機兩段式呼叫 Log 解析
在開發與排查 OAuth 登入時，終端機通常會在登入成功瞬間印出如下連續日誌：

```text
POST /api/auth/signin/google/ 200 in 53ms
🎉 [OAuth 授權回調握手成功 - 僅初次登入觸發] {
  provider: 'google',
  providerAccountId: 'xxxxxxxxxxxx',
  userName: '班Ben'
}
GET /api/auth/callback/google/?code=... 302 in 105ms
ℹ️ [讀取現有 Session Token - 隨後每次請求觸發] { sub: 'google_xxxxxxxxxxxx', provider: 'google' }
GET / 200 in 70ms
ℹ️ [讀取現有 Session Token - 隨後每次請求觸發] { sub: 'google_xxxxxxxxxxxx', provider: 'google' }
GET /api/auth/session/ 200 in 15ms
```

### 9.2 關鍵排查觀念：
1. **為什麼只有第 1 次拿得到 `account` 與 `user`？**
   - 僅在 `GET /api/auth/callback/:provider` 請求中，NextAuth 會向 OAuth 提供者換回 Token，此時 `account` 與 `user` 才有值。
   - 一旦導回首頁（`GET /`），隨後所有請求（如 `layout.tsx` 執行 `auth()` 或前端呼叫 `/api/auth/session`）都只是在**伺服器本地解密 Cookie**，因此此時 `user` 與 `account` 為 `undefined` 是完全正確且符合預期的行為。
2. **頻繁讀取 Session 是否會消耗 Upstash Redis 流量？**
   - **完全不會 (0 次呼叫、0 流量)**。
   - 純 JWT 模式下，Cookie 解密是在 Next.js 伺服器本地記憶體內完成的純演算法運算，完全沒有發送網路請求給 Upstash。
   - 只有在觸發 `/api/sync` 端點真正進行資料上傳、下載快照或清空時，才會訪問 Redis。
