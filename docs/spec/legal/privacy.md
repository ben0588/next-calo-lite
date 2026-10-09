# 隱私權政策規格書 (Privacy Policy Specification)

本文件記錄 CaloLite 隱私權保護規範、個資最小化架構與第三方合規審核標準。
線上頁面路由：`/privacy`

---

## 1. 核心合規承諾

1. **本機優先 (Local-First)**：預設所有食物、熱量與身體數據僅儲存於瀏覽器 IndexedDB，無遠端伺服器介入。
2. **Vercel Web Analytics 匿名統計**：無第三方 Cookie、不記錄 IP 或身份雜湊，工作階段 24 小時銷毀。
3. **完整的資料掌控權 (GDPR / 個資法)**：支援隨時 JSON 匯出備份，以及雲端資料單鍵永久銷毀。
4. **雲端跨裝置同步 (選用 Opt-in)**：
   * Google 登入：僅取得顯示名稱與 `sub`，**不索取大頭照**，不存取 Gmail/Drive。
   * LINE 登入：僅取得顯示名稱與 `userId`，**不索取大頭照**，不存取聊天通訊。
   * Google Limited Use 官方政策遵循聲明（Google Cloud Console 審核必備）。
5. **資料庫安全規格**：Upstash Redis 東京節點 (AWS ap-northeast-1)，全程 TLS 傳輸加密，符合 SOC 2 Type II。
6. **專屬聯絡信箱**：提供 `energy9527z@gmail.com` 供使用者行使個資權利。