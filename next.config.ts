import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['192.168.68.54'],   // 測試用接受來源 (從手機連)
  images: {
    // formats: ["image/avif", "image/webp"], // 原本自動轉換 webp 如果要其他格式打開
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        hostname: "localhost:3000",
      },
    ],
  },
  trailingSlash: true, // 強制所有網址結尾都要有斜線
  compiler: {
    removeConsole:
      // 只針對正式環境 (打包後)  移除除了 console.error 以外的所有排錯: log, info, warn
      process.env.NODE_ENV === "production" ? { exclude: ["error"] } : false,
  },
};

export default nextConfig;
