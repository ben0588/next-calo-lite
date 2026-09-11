# 行動端瀏覽器 (iOS / Android) 視窗、鍵盤與表單相容性踩坑實戰筆記
> **Last updated**：2026-09-04

本文件旨在完整記錄行動端（尤其是 iOS Safari 與 iOS Chrome / WKWebView）在視窗鎖定（App-Shell）、虛擬鍵盤彈出收合、表單聚焦等場景下的核心陷阱、技術成因與業界標準防禦方案。供個人知識庫備忘與日後專案速查。

---

## 一、核心原理與視窗模型 (Core Concepts)

在開發行動端 Web App 或 PWA 時，必須先理解行動瀏覽器的兩層視窗架構：

1. **Layout Viewport（排版視窗）**：
   - CSS 進行排版定位時認知的視窗尺寸（例如 `width=device-width`）。
   - 當虛擬鍵盤彈出時，在 iOS WebKit 底層，Layout Viewport 通常**不會**被動態縮小，而是維持原高度。
2. **Visual Viewport（視覺視窗）**：
   - 使用者實際透過螢幕看得到的區域。當鍵盤彈起時，Visual Viewport 高度會急遽收縮為「頂部網址列至鍵盤頂部」的空間。
3. **動態視窗單位 (`dvh` / `svh` / `lvh`) 的限制**：
   - CSS 的 `100dvh`（Dynamic Viewport Height）主要設計用來應對**瀏覽器原生導航欄（Address Bar）**的展開與收攏，**不會**將虛擬鍵盤的彈出視為視窗高度的永久縮減。因此純靠 `h-dvh` 無法完全解決鍵盤推擠問題。

---

## 二、四大踩坑問題與終極解法

### 問題 1：聚焦輸入框時畫面強制自動放大 (Auto-Zoom)

#### 症狀說明
在 iPhone（iOS Safari 或 iOS Chrome）點擊表單輸入框時，整頁畫面瞬間被自動放大（約 110%~125%），造成橫向溢出、文字破版，且收合鍵盤後**畫面無法自動還原**。

#### 核心成因
- iOS WebKit 的無障礙保護機制：只要 `<input>`、`<textarea>`、`<select>` 的計算字體大小（Computed font-size）**嚴格小於 16px**（例如 Tailwind 的 `text-sm` 14px、`text-xs` 12px），瀏覽器便判定字體過小，強制放大 Viewport。
- 自 iOS 10 起，Apple 故意忽略 `<meta name="viewport" content="user-scalable=no, maximum-scale=1">`，因此純靠 Viewport Meta Tag 無法阻擋。

#### 最佳實作範例
在全域樣式（如 `globals.css`）中的 `@layer base` 針對小螢幕直接保底 16px，桌面端維持精緻尺寸：

```css
/* app/globals.css */
@layer base {
  /* 解決 iOS Safari / Chrome 聚焦小於 16px 輸入框時強制自動放大 (Auto-Zoom) 的破版問題 */
  @media screen and (max-width: 768px) {
    input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),
    select,
    textarea {
      font-size: 16px !important;
    }
  }
}
```

---

### 問題 2：iOS Safari 點擊「縮小鍵盤」後畫面殘留懸空偏移

#### 症狀說明
在單頁應用（SPA / 100dvh App-Shell）中，在輸入框打完字後點擊虛擬鍵盤右下角的「縮小鍵盤」按鈕（或完成/收起鍵），鍵盤收下去了，但整個網頁畫面依然往上懸空 150~250px，底部留下一大塊空白/黑底，且因為 `overflow: hidden`，使用者手指無法把畫面拉回來。

#### 核心成因
- 當鍵盤彈起時，iOS Safari 為了不讓鍵盤擋住輸入框，底層會自動將 `window`（或 `document`）往上捲動，產生 `window.scrollY > 0`。
- **WebKit 缺陷**：當鍵盤關閉時，Safari **不會**自動將先前捲上去的 `window.scrollY` 重置回 `0`。

#### 解法：全域失焦重置
監聽表單失焦（`focusout` / `blur`），延遲等待鍵盤收合動畫完成後強制 `scrollTo(0, 0)`。

---

### 問題 3：iOS Chrome (152+) 縮小鍵盤依然嚴重偏移（進階惡疾）

#### 症狀說明
Safari 已正常，但在 iOS Chrome（版本 152+）點擊鍵盤右下角縮小按鈕時，畫面依然卡在上方發生嚴重偏移。

#### 核心成因（三層連鎖陷阱）
1. **點擊縮小按鈕時 Chrome「根本沒有觸發 blur」**：
   在 iOS Chrome 152 中，按下縮小鍵盤 icon 僅最小化虛擬鍵盤，輸入框在瀏覽器眼裡**依然處於 Focus 狀態**（游標可能仍在閃爍），導致純 `blur` / `focusout` 監聽完全沒有被觸發！
2. **Chrome 底部導航欄動畫過長（250~350ms）**：
   Chrome 擁有自己的底部原生工具列，鍵盤收回時工具列會重新顯現，100ms 的單次重置在 Chrome 尚未完成重繪時就被瀏覽器排版抹除。
3. **`body` 缺少 DOM 物理錨定**：
   靜態定位（`static`）的 `body` 依然會被 WKWebView 內部的原生 `UIScrollView` 上頂。

#### 終極防禦方案（雙管齊下：物理鎖定 + 智慧主動失焦）

#### 步驟 1：Layout 物理錨定（業界標準 App-Shell Lock）
在根佈局中將 `body` 設定為 `fixed inset-0 w-full h-full`，從 DOM 物理層面剝奪 WKWebView 向上捲動整個畫面的能力：

```tsx
// app/layout.tsx
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-TW" className="h-full w-full overflow-hidden antialiased">
      {/* fixed inset-0：將 App-Shell 錨定於螢幕四角，徹底封鎖 WKWebView 視窗捲動 */}
      <body className="fixed inset-0 w-full h-full max-h-dvh overflow-hidden bg-background text-foreground flex flex-col justify-between items-center">
        {children}
      </body>
    </html>
  );
}
```

#### 步驟 2：Provider 智慧高度暴增偵測 + 主動 `blur()`
在全域 Provider 中監聽 `visualViewport.resize`，當偵測到高度大幅暴增（代表鍵盤已退下）時，主動調用 `activeElement.blur()` 強制解除 Chrome 的聚焦狀態，並搭配四階強制歸零：

```typescript
// components/providers/calo-provider.tsx
useEffect(() => {
  // 硬歸零：同步重置 window、documentElement 與 body，不依賴易被中斷的 smooth
  function forceResetScroll() {
    if (
      window.scrollY !== 0 ||
      document.documentElement.scrollTop !== 0 ||
      document.body.scrollTop !== 0
    ) {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }

  // 階梯式排程：涵蓋 Safari 快速收合 (50ms) 與 Chrome 工具列長動畫 (150ms, 300ms, 500ms)
  function scheduleReset() {
    setTimeout(forceResetScroll, 50);
    setTimeout(forceResetScroll, 150);
    setTimeout(forceResetScroll, 300);
    setTimeout(forceResetScroll, 500);
  }

  function handleFocusOut(e: Event) {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")
    ) {
      scheduleReset();
    }
  }

  const viewport = window.visualViewport;
  let lastViewportHeight = viewport ? viewport.height : window.innerHeight;

  function handleViewportResize() {
    if (!viewport) return;
    const currentHeight = viewport.height;
    
    // 關鍵突破：當可視高度顯著增加超過 100px（代表虛擬鍵盤已退下收回）
    if (currentHeight > lastViewportHeight + 100) {
      // 突破 Chrome 縮小鍵盤不失焦限制：主動調用 blur 強迫解除輸入狀態
      const active = document.activeElement;
      if (
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        active instanceof HTMLSelectElement
      ) {
        active.blur();
      }
      scheduleReset();
    }
    lastViewportHeight = currentHeight;
  }

  window.addEventListener("focusout", handleFocusOut);
  window.addEventListener("blur", handleFocusOut, true); // Capture 階段

  if (viewport) {
    viewport.addEventListener("resize", handleViewportResize);
    viewport.addEventListener("scroll", forceResetScroll);
  }

  return function cleanup() {
    window.removeEventListener("focusout", handleFocusOut);
    window.removeEventListener("blur", handleFocusOut, true);
    if (viewport) {
      viewport.removeEventListener("resize", handleViewportResize);
      viewport.removeEventListener("scroll", forceResetScroll);
    }
  };
}, []);
```

---

### 問題 4：行動端橫向滑動條外露破壞現代極簡質感

#### 症狀說明
微型膠囊、日曆快捷鍵或趨勢圖橫向滑動時，瀏覽器原生捲軸突兀露出來，破壞 Cal.com 式極簡設計。

#### 最佳實作範例（Tailwind 4 原生原子類）
在 `globals.css` 註冊 `@utility no-scrollbar`，全方位涵蓋 WebKit、Firefox 與舊版 Edge/IE：

```css
/* app/globals.css */
@utility no-scrollbar {
  scrollbar-width: none;        /* Firefox */
  -ms-overflow-style: none;     /* IE / Edge */
  &::-webkit-scrollbar {
    display: none;              /* Chrome / Safari / iOS */
  }
}
```
在 JSX 中直接套用：
```tsx
<div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
  {/* 滑動項目 */}
</div>
```

---

## 三、跨瀏覽器測試與驗收清單 (QA Checklist)

在任何行動端 Web 專案上線前，建議依序執行以下實機檢測：

| 檢查項目 | 測試步驟 | 預期正常表現 |
| :--- | :--- | :--- |
| **iOS Safari 聚焦放大測試** | 在 iPhone Safari 點擊任一輸入框 | 鍵盤彈出，但頁面字體與 Viewport 完全不放大、不歪斜 |
| **iOS Safari 鍵盤收合測試** | 點擊鍵盤右下角「完成」或空白處收合鍵盤 | 畫面平滑恢復原位，Footer 緊貼底部，無任何黑白空隙 |
| **iOS Chrome 縮小鍵盤測試** | 在 iPhone Chrome 點擊輸入框 ➜ 點擊鍵盤右下角「縮小鍵盤」icon | 鍵盤退下後，畫面立刻穩定在 `(0, 0)`，完全不懸空 |
| **Android Chrome 鍵盤推擠測試** | 在 Android 手機點擊輸入框 | 視窗縮放自然，鍵盤收合後無殘留位移 |
| **橫向滾動外觀測試** | 滑動快捷膠囊列或橫向標籤 | 內容滑順滾動，但完全不可見任何灰色或黑色捲軸線條 |
