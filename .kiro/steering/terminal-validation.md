---
inclusion: always
---

# 終端機驗證規則 (Terminal Validation)

- 完成任務後，**不得主動**執行任何驗證指令。
- 除非使用者在**當前請求**中明確要求，否則不得執行任何終端機驗證，包括：
  - 測試（`next lint`、任何 test runner）
  - Lint / Formatter（`eslint`、`prettier`）
  - Type check（`tsc`）
  - Build（`next build`）
  - 套件管理器指令（`npm install`、`npm run *`）
- 未獲明確要求時，**只能以文字列出**建議由使用者自行執行的驗證步驟與指令，不得代為執行。
- 例外：純讀取類指令（如查詢檔案、`git status`）不受此限。
