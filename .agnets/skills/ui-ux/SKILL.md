---
name: ui-ux-design-authority
description: 當需要建立、審查或修改前端 UI/UX 元件、版面配置或互動流程時載入此規範。
---

# UI/UX 權威設計與可用性規範

## 1. 核心設計原則
- 遵循 Jakob's Law：採用業界標準的操作慣例，非必要不發明全新的互動模式。
- 漸進式揭露：次要設定與進階操作預設折疊，減少初次認知的認知負載。
- 狀態完整性：所有互動元件必須明確定義 6 種狀態（Default, Hover, Active, Focus-visible, Disabled, Loading）。

## 2. 視覺層級與色彩規範（依據 M3 & Refactoring UI）
- 嚴禁硬編碼 Hex 色值，一律使用語意化 Token（如 text-muted-foreground, bg-surface-elevated）。
- 建立明確的視覺階層：優先以字重（Font Weight）與色彩對比度區分主次，避免隨意混用超過 3 種字級。
- 留白系統：間距必須嚴格對齊 4px/8px 比例尺網格。

## 3. 無障礙底線（WCAG 2.2 AA）
- 互動目標尺寸在行動裝置上不得小於 44x44px。
- 純文字與背景對比度不得低於 4.5:1。
- 不得單純使用顏色傳達狀態（如紅色錯誤提示必須同時附帶文字訊息或警告圖標）。

## 4. 自我審查清單（Agent 產出前必須自主核對）
1. [ ] 是否支援鍵盤完整操作（Tab, Enter, Escape）？
2. [ ] 是否具備合適的加載骨架屏或即時操作回饋？
3. [ ] 響應式佈局是否在狹窄視窗（Mobile 360px）下仍無破版或水平溢出？