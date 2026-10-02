import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Line from "next-auth/providers/line";
import { checkAndClaimSyncSlot } from "@/lib/dal/quota";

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
    async signIn({ account }) {
      if (account?.provider && account?.providerAccountId) {
        const userId = `${account.provider}_${account.providerAccountId}`;
        const { allowed, reason } = await checkAndClaimSyncSlot(
          userId,
          account.provider
        );
        if (!allowed) {
          return `/?authError=${reason || "QUOTA_FULL"}`;
        }
      }
      return true;
    },
    jwt({ token, account }) {
      if (account?.provider && account?.providerAccountId) {
        // console.log("🎉 [OAuth 授權回調握手成功 - 僅初次登入觸發]", {
        //   provider: account.provider,
        //   providerAccountId: account.providerAccountId,
        //   userName: user?.name,
        // });
        // 使用 Provider 加上唯一帳號識別碼作為永久固定 sub，確保跨裝置、跨 Session 永遠指向同一帳號
        token.sub = `${account.provider}_${account.providerAccountId}`;
        // 持久化 provider 標記至加密 Token (例如 "google" 或 "line")
        token.provider = account.provider;
      } else {
        // 後續請求解密現有 Token，此時 user 與 account 必定為 undefined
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
  trustHost: true,
});