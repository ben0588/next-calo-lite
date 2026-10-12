# Remotion 產品宣傳片自研管線與代碼調研指南 (Showcase Pipeline)

本文件記載從「代碼庫深度調研（提取關鍵字、文案、品牌 Token）」到「純本機 Remotion 程式化 3D 產品宣傳片（Product Showcase）」的極簡高質感標準作業流程。


---

## 目錄

1. [極簡 3 步作業流程圖](#1-極簡-3-步作業流程圖)
2. [Step 1：代碼庫與品牌資產調研 (Research & Copy Extraction)](#step-1代碼庫與品牌資產調研-research--copy-extraction)
3. [Step 2：乾淨截圖與直通存放 (Safe Capture to video/public)](#step-2乾淨截圖與直通存放-safe-capture-to-videopublic)
4. [Step 3：Remotion 3D 鏡頭與視覺動態調校 (Remotion Motion Tuning)](#step-3remotion-3d-鏡頭與視覺動態調校-remotion-motion-tuning)
5. [Step 4：雙格式影音匯出與版本控制 (Export & Git Hygiene)](#step-4雙格式影音匯出與版本控制-export--git-hygiene)
6. [附錄：新一代《代碼調研與 Remotion 直通提示詞》(Prompt v2)](#附錄新一代代碼調研與-remotion-直通提示詞-prompt-v2)

---

## 1. 極簡 3 步作業流程圖

```mermaid
flowchart TD
    A[Step 1: 深度調研代碼庫<br>提取品牌色 Token、痛點、渴望、3 大賣點文案] --> B[Step 2: Headless 自動截圖與微互動影格<br>直接產出至 video/public/，並即刻清空 /scratch]
    B --> C[Step 3: 注入 /video Remotion 模板<br>文字放大固定、3D 機身傾角、無裁切貼合]
    C --> D[Step 4: 一鍵匯出 Full HD MP4 / WebM<br>零平台費用，完全本機掌控]
```

---

## Step 1：代碼庫與品牌資產調研 (Research & Copy Extraction)

在不啟動伺服器的情況下，進行靜態代碼與設計資產調研，提取產品宣傳片的核心靈魂：

### 1. 品牌與設計 Token
- **畫布底色與墨黑字**：如 Apple Canvas 羊皮淺灰底色（`#f5f5f7`）、曜石墨黑文字（`#1d1d1f`）。
- **品牌識別色**：翡翠健康綠（`#34c759` / `#10b981`）、Action Blue（`#0071e3`）。
- **圓角與形狀語言**：Apple HIG 經典膠囊（Pill, 9999px）、卡片圓角（20px~24px）、機身邊框（56px）。
- **Logo 向量資料**：直接提取 `public/logo.svg` 的 viewBox 與 SVG `<path>`。

### 2. 真實用戶文案提煉（關鍵字提取精華）
- **痛點（Pain Point）**：提煉用戶真實抱怨，直擊痛處。
  - *範例*：「記熱量像在填報稅單？滿螢幕繁雜選單、跳轉廣告、算不完的重量公克...」
- **渴望（Desire）**：給出產品帶來的解脫與核心承諾。
  - *範例*：「雙欄速記，3 秒即刻閉環；無廣告、資料留在本機。」
- **3 大核心賣點（Features）**：
  - 中文主標題一律 $\le$ 14 字（英文 $\le$ 28 字），短促有力。
  - 1. **極速雙欄輸入，3 秒即刻閉環**（品名、熱量單手打完收工，智慧記憶自動補全）。
  - 2. **Apple 經典能量環，圓滿閉環的自律成就**（即時閉合回饋，蛋白質與赤字一眼掌握）。
  - 3. **無廣告、零干擾，回歸生活本質**（Local-first 本機優先，離線隨開即記）。

---

## Step 2：乾淨截圖與直通存放 (Safe Capture to video/public)

不再經過第三方 `pack.json` 轉換，截圖直接進入 `video/public/`：

### 1. 規格標準
- **行動版尺寸**：`390×844` CSS px @ 3x $\rightarrow$ `1170×2532` PNG。
- **動態微互動影格**：10–15 fps JPEG 影格序列（如常用食物點擊帶入）。

### 2. 嚴格防切邊規範（Anti-Cropping Standard）
- **嚴禁 `object-fit: cover` 與 scale 放大**：截圖必須保持原生 1170×2532 長寬比，以 `width: 100%, height: auto` 自然置放。
- **動態島（Dynamic Island）安全間隔**：螢幕起始點設定在 `top: 48px`，動態島設定在 `top: 10px, height: 26px`，確保上方保留至少 20px 以上安全距離，不遮擋任何 Header 卡片、Logo 與按鈕。

### 3. 快取清理
- 截圖時使用 `/scratch/` 做為 Headless Chrome profile 與暫存緩衝。
- 截圖完畢後**立刻清空 `/scratch/`**，維持工作區零碎檔殘留。

---

## Step 3：Remotion 3D 鏡頭與視覺動態調校 (Remotion Motion Tuning)

在專屬的 `/video` 獨立子專案中維護宣傳片代碼（隔離主專案 Next.js / React 19 依賴）：

### 1. Kinetic Typography 排版文字調校
- **進入動畫**：Spring overshoot（彈簧阻尼 12~16，快速展開）。
- **活躍期（Active Phase）完全固定**：
  - 進入後文字**完全固定停駐，移除漂移浮動效果**，避免視覺干擾。
  - 主標題顯著放大至 `66px`，字重 `800`，副標題 `26px`。
- **退出動畫**：向上微浮並帶有運動模糊（Motion Blur）淡出。

### 2. 3D 手機機身動態
- 結合三維等角傾角（Isometric Angle）：`rotateY(-12deg)`、`rotateX(6deg)`。
- 底層使用漫射柔和投影（`filter: blur(24px)`）。
- 特效轉場時搭配 Specular Glare（15 度斜向掃光玻璃質感）。
- 關鍵互動節點觸發觸控光波漣漪（Touch Ripple）與完成光環（Burst Halo）。

---

## Step 4：雙格式影音匯出與版本控制 (Export & Git Hygiene)

### 1. 本機一鍵匯出
- **MP4 (H.264)**：`cd video && npm run build`（檔案約 5.5 MB，高相容性，適合分享與社群推廣）。
- **WebM (VP9)**：`cd video && npm run render-webm`（檔案約 4.0 MB，無損高壓縮，適合網站直接嵌入）。

### 2. Git 與 TypeScript 隔離最佳實踐
在根目錄 `.gitignore` 排除所有本地生成物，保持代碼庫純淨：
```gitignore
# 暫存與快取
/scratch/

# Remotion 影片專案產物
/video/node_modules/
/video/.remotion/
```

並於根目錄 `tsconfig.json` 的 `exclude` 中排除 `video`，避免 Vercel / CI 在建置 Next.js 時掃描並引發型別檢查缺少模組錯誤：
```json
"exclude": ["node_modules", "video"]
```

---

## 附錄：新一代《代碼調研與 Remotion 直通提示詞》(Prompt v2)

未來在任何新專案中製作旗艦級產品宣傳片時，直接複製以下提示詞給 AI：

```markdown
Analyze this codebase and build a high-fidelity 3D product showcase video using an isolated Remotion subproject (`video/`). Follow this clean, 3-step zero-pollution pipeline:

1. Research & Copy Extraction (Do not run app yet):
   - Single Source of Truth: Find latest commit, design tokens (colors, CSS variables, Apple radius, borders), vector logo paths (`logo.svg`), and authentic user copy.
   - Extract Authentic Story:
     • Pain: The exact complaint users have about legacy apps in this domain.
     • Desire: The immediate relief and promise of this product.
     • 3 Core Features: The 3 most visually impactful features (headline ≤ 14 CJK chars / ~28 Latin chars).
   - STOP and show me the extracted tokens, copy, and proposed storyboard scenes.

2. Headless Safe Screen Capture:
   - Run the app in a headless browser with seeded demo data (use `/scratch/` only as temporary buffer).
   - Mobile Viewport: 390×844 CSS px @ 3× (1170×2532 PNG).
   - Anti-Cropping Rule: NEVER crop or zoom in on mobile UI (`object-fit: cover` with scale is strictly forbidden). Maintain native 1170×2532 aspect ratio. Reserve safe padding (e.g. top: 48px) below the Dynamic Island / notch so headers, logos, and cards are 100% visible and intact.
   - Save screenshots directly into `video/public/`.
   - Purge `/scratch/` immediately after capture to keep the repository spotless.

3. Programmatic Remotion Showcase (`video/`):
   - Build an isolated Remotion subproject in `/video/` (1920×1080 @ 30fps).
   - Left Column: Bold Kinetic Typography (Spring-in entry, strictly FIXED and steady during active phase with headline ≥ 60px, motion-blur exit).
   - Right Column: 3D phone chassis with natural diffused floor shadow, specular glass sheen sweep, and smooth scene transitions.
   - Add `/video/node_modules/` and `/video/.remotion/` to `.gitignore` (keep `/video/out/video.mp4` tracked for easy cross-machine access).
   - Render and export the final Full HD video (`out/video.mp4`).
```
