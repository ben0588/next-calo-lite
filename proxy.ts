import createMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";
import { NextRequest, NextResponse } from "next/server";

const intlMiddleware = createMiddleware(routing);

/**
 * 判斷路徑中是否有任一段以 `.` 開頭（例如 /.well-known/...、/.env）。
 *
 * 這類路徑為瀏覽器或系統的背景請求，必須在 middleware 直接回傳 404，
 * 而非使用 NextResponse.next()。
 *
 * 原因：middleware 與 App Router 是兩個獨立系統。
 * NextResponse.next() 只是「放行」，App Router 仍會將 .well-known
 * 匹配到 [locale] 動態路由段，觸發 layout.tsx 不必要的 notFound()。
 * 直接從 middleware 回傳 Response 才能讓 App Router 完全不介入。
 */
function hasDotSegmentPath(pathname: string): boolean {
  return pathname.split("/").some((seg) => seg.startsWith("."));
}

/**
 * 判斷路徑最後一段是否帶有副檔名（例如 /favicon.ico、/robots.txt）。
 *
 * 這類路徑通常對應 public/ 靜態資源，Next.js 靜態伺服器在 middleware
 * 之前已處理，這裡直接 pass-through 作為兜底，不影響靜態服務。
 */
function hasStaticExtension(pathname: string): boolean {
  return /\.[^/]+$/.test(pathname);
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. 點開頭路徑（如 /.well-known/...）直接回傳 404，阻止 App Router 介入
  if (hasDotSegmentPath(pathname)) {
    return new NextResponse(null, { status: 404 });
  }

  // 2. 帶副檔名的靜態資源直接放行（兜底，public/ 資源在此之前已由靜態伺服器處理）
  if (hasStaticExtension(pathname)) {
    return NextResponse.next();
  }

  // 3. 交給 next-intl 處理語系路由（例如 / → /zh/ 的重導向）
  return intlMiddleware(request);
}

export const config = {
  matcher: [
    /*
     * 匹配所有路徑，但排除：
     * - api, _next, _vercel 等系統路徑
     * - 以 . 開頭的點號路徑（例如 /.well-known/...）
     * - 帶有副檔名的靜態資源（例如 .ico, .png, .json 等）
     *
     * 注意：matcher 為 OR 語意，應用層的 hasDotSegmentPath() 作為兜底防護，
     * 確保即使有邊界案例漏過 matcher，仍能在函式內正確攔截。
     */
    "/((?!api|_next|_vercel|\\..*|.*\\..*).*)",

    "/", // 確保根路徑能觸發 next-intl 的語系偵測與重導向
    "/(zh|cn|en)/:path*", // 確保所有語系路徑都能走 middleware
  ],
};
