# AI 協作開發規範 (AI_RULES)

> 💡 **單一真相來源 (Single Source of Truth, SSOT) 聲明**：  
> 本專案的 AI 協作、前端樣式與架構規範已全面由 **[.kiro/steering/](../.kiro/steering/)** 自動化引擎與根目錄 **[AGENTS.md](../AGENTS.md)** 接管。  
> 具體規範請參閱下列唯一檔案，避免在此維護重複規則造成版本分歧：
> 
> - **全域 AI 協作與決策流程**：參見根目錄 [AGENTS.md](../AGENTS.md)
> - **前端元件、Design Tokens、觸控手感與 React 19 約定**：參見 [.kiro/steering/frontend.md](../.kiro/steering/frontend.md)
> - **功能優先級與版本演進藍圖**：參見 [docs/PRIORITY.md](./PRIORITY.md)
> - **行動端 (iOS / Android) 視窗與鍵盤踩坑實戰筆記**：參見 [docs/MOBILE_BROWSER_QUIRKS.md](./MOBILE_BROWSER_QUIRKS.md)

---

## 專案定位與核心原則備忘 (Product Principles)

本文件僅保留為人類開發者與專案需求之核心備忘：

### 1. 專案定位
- 本專案為「極簡單頁個人熱量速記工具」(CaloLite)，核心價值在於「低操作負擔、打開 1~3 秒內完成速記」。
- 客戶端本地優先（Local-First），資料完全存於 IndexedDB (`idb-keyval`)。

### 2. 嚴格禁止的過度設計 (P3 禁區)
任何 AI 與協同開發者均嚴禁主動引入或建議以下模組：
- ❌ **i18n 多國語言**（保持純繁體中文）
- ❌ **使用者帳號登入與鑑權 (Auth)**
- ❌ **Supabase / 外部雲端資料庫串接**
- ❌ **三大營養素 (蛋白質/脂肪/碳水) 計算**
- ❌ **Redux、Zustand、Pinia 等集中狀態管理**
- ❌ **React Hook Form 或 Zod 等繁重表單套件**