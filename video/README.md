# CaloLite Remotion 影片專案 (CaloLite Showcase Video)

本目錄為獨立隔離的 Remotion 影片專案，專為 **CaloLite 輕卡日記** 打造 16:9 官方產品展示影片。

---

## 常用指令

在 `video` 目錄下執行：

1. **啟動 Remotion Studio 網頁視覺化時間軸編輯器**：
   ```bash
   npm run preview
   ```
   啟動後開啟終端機顯示的本地網址（預設 `http://localhost:3000` 或 `http://localhost:3001`），即可在瀏覽器中：
   - 逐影格（Frame-by-frame）拖曳時間軸檢視每一格文字縮放與 3D 鏡頭物理軌跡。
   - 調整播放速度與解析度縮放。

2. **導出 WebM 格式影片**：
   ```bash
   npm run render-webm
   ```
   影片將自動輸出至 `out/video.webm`（VP9 無損高壓縮編碼，約 4.0 MB）。

3. **導出 MP4 格式影片**：
   ```bash
   npm run build
   ```
   影片將自動輸出至 `out/video.mp4`（H.264 通用高相容格式，約 5.5 MB）。

4. **單一畫面影格截圖（Still Capture）**：
   ```bash
   npx remotion still src/index.ts CaloLiteShowcase out/preview.png --frame=180
   ```

---

## 專案結構

- `src/index.ts`：Remotion 註冊入口
- `src/Root.tsx`：Composition 規格設定（1920×1080，30fps，時長 540 格 / 18 秒）
- `src/MainVideo.tsx`：核心影片時間軸，使用 Remotion 原生 `spring()` 與 `interpolate()` 驅動文字縮放、淡入淡出、3D 手機運鏡與能量環閉合動畫
- `public/`：靜態素材（1170×2532 原生無裁切螢幕截圖、向量 Logo、UI 序列影格）
- `out/`：影片輸出目錄（包含匯出之 `video.mp4`，納入版本控制便於跨電腦存取）

詳細標準化 SOP、調研提示詞與排版避坑指南請參閱：[`../docs/REMOTION_VIDEO_WORKFLOW.md`](../docs/REMOTION_VIDEO_WORKFLOW.md)。
