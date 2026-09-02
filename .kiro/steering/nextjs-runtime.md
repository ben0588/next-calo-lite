---
inclusion: fileMatch
fileMatchPattern: "app/**/*.tsx|app/**/*.ts|components/**/*.tsx|lib/**/*.ts|proxy.ts"
---

# Next.js 16 執行前須知 (Runtime Notice)

- 這不是你訓練資料裡的 Next.js。v16 有 breaking changes——API、慣例、檔案結構都可能不同。
- 寫任何程式碼前，先讀 `node_modules/next/dist/docs/` 對應指南（從專案根解析；monorepo 中 next 套件可能不在 repo 根可見）。
- 留意 deprecation 通知。
- 深化 breaking changes 細則見 `.agents/skills/nextjs-modern/SKILL.md`。
