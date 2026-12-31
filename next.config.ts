import type { NextConfig } from "next";
import os from "node:os";

// 開發環境自動收集本機區域網路 IPv4，避免 DHCP 變更 IP 後被 Next.js 16 allowedDevOrigins 擋住資源載入
function getLocalDevOrigins(): string[] {
  const origins = new Set<string>(["192.168.68.54", "192.168.68.60"]);
  if (process.env.NODE_ENV !== "production") {
    const interfaces = os.networkInterfaces();
    for (const group of Object.values(interfaces)) {
      if (!group) continue;
      for (const addr of group) {
        if (addr.family === "IPv4" && !addr.internal) {
          origins.add(addr.address);
        }
      }
    }
  }
  return Array.from(origins);
}

const nextConfig: NextConfig = {
  allowedDevOrigins: getLocalDevOrigins(), // 開發環境允許同區網手機/瀏覽器存取 dev 資源
  images: {
    // formats: ["image/avif", "image/webp"], // 原本自動轉換 webp 如果要其他格式打開
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        hostname: "localhost",
      },
    ],
  },
  trailingSlash: true, // 強制所有網址結尾都要有斜線
  compiler: {
    removeConsole:
      // 只針對正式環境 (打包後)  移除除了 console.error 以外的所有排錯: log, info, warn
      process.env.NODE_ENV === "production" ? { exclude: ["error"] } : false,
  },

  // ==========================================
  // 全域安全 HTTP Response Headers (資安強化)
  // ==========================================
  // 透過 Next.js headers() 集中管理安全相關的 HTTP Response Headers，
  // 所有路由在回應時自動附加以下 Headers，提供瀏覽器端的縱深防禦。
  // 參考標準：OWASP Secure Headers Project / MDN Web Security
  async headers() {
    return [
      {
        source: "/(.*)", // 套用至所有路由
        headers: [
          // [防 MIME 嗅探] 禁止瀏覽器猜測回應的 Content-Type，
          // 防止攻擊者將惡意檔案偽裝為合法類型執行（例如將 .txt 當 .js 執行）
          { key: "X-Content-Type-Options", value: "nosniff" },

          // [防點擊劫持 Clickjacking] 禁止任何網站透過 <iframe> 嵌入本站頁面，
          // 防止攻擊者透過透明 iframe 覆蓋誘騙使用者點擊（UI Redressing 攻擊）
          { key: "X-Frame-Options", value: "DENY" },

          // [強制 HTTPS (HSTS)] 告知瀏覽器在未來 2 年內（63072000 秒）一律使用 HTTPS 連線，
          // 防止中間人攻擊 (MITM) 與 SSL Stripping 降級攻擊；
          // includeSubDomains 確保子網域同樣受 HSTS 保護；preload 允許提交至 HSTS Preload List
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },

          // [控制 Referrer 資訊洩漏] 同源請求送完整 URL；跨域請求僅送 origin（不含路徑與查詢參數），
          // 降級為 HTTP 時完全不送 Referrer，防止敏感網址參數（如 token、userId）外洩給第三方
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },

          // [限制瀏覽器功能 API] 明確禁用本站不需要的敏感硬體與感測器存取權限，
          // 即使頁面被 XSS 注入惡意腳本，也無法呼叫攝影鏡頭、麥克風或取得地理位置
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },

          // [DNS 預解析] 允許瀏覽器在使用者點擊前預先解析外部網域 DNS（如 OAuth 登入頁面），
          // 搭配 layout.tsx 中的 <link rel="dns-prefetch"> 可縮減首次跳轉延遲
          { key: "X-DNS-Prefetch-Control", value: "on" },
        ],
      },
    ];
  },
};

export default nextConfig;
