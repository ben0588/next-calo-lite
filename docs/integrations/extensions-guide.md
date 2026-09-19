# 擴充功能使用指南

> **Last updated**：2026-09-01

本文件說明 `kinglyproject2.0` 專案推薦的擴充功能及其用途。擴充清單維護於 `.vscode/extensions.json`，本文件依「本專案適用」與「其他語言 / 框架通用」兩大類整理。標題連結指向 VS Code Marketplace（`itemName` 已含發布者，可避免同名套件混淆）。

## 本專案適用

技術棧：Laravel 9 / PHP 8 / Blade / Livewire 2 / Vite / Tailwind 3 / Sass / Docker + ECS。以下擴充直接對應此專案的開發、除錯與部署流程。

### PHP / Laravel 開發核心

#### [PHP Intelephense](https://marketplace.visualstudio.com/items?itemName=bmewburn.vscode-intelephense-client)

PHP 智能提示、自動完成、程式碼導航。建議停用內建 PHP Language Features 避免衝突。

#### [Laravel Blade Snippets](https://marketplace.visualstudio.com/items?itemName=onecentlin.laravel-blade)

Blade 模板語法高亮與 Snippets，快速撰寫 `@if`、`@foreach`、`@section` 等指令。

#### [Laravel Blade Formatter](https://marketplace.visualstudio.com/items?itemName=shufo.vscode-blade-formatter)

自動格式化 Blade 檔案，支援 Tailwind CSS 類別排序。

#### [Laravel Goto View](https://marketplace.visualstudio.com/items?itemName=codingyu.laravel-goto-view)

在 Controller 中 `Ctrl+Click` 跳轉到 View 檔案，快速導航 `return view('admin.sport.index')`。

#### [PHP Debug](https://marketplace.visualstudio.com/items?itemName=xdebug.php-debug)

使用 Xdebug 進行斷點除錯。設定需求：需配置 `php.ini` 啟用 Xdebug。

#### [PHP Pack](https://marketplace.visualstudio.com/items?itemName=xdebug.php-pack)

PHP 開發擴充套件包（包含 PHP Debug、IntelliSense）。

#### [PHP IntelliSense](https://marketplace.visualstudio.com/items?itemName=zobo.php-intellisense)

PHP 智能提示備用方案。

### 前端開發（Tailwind / Sass / PostCSS）

#### [Tailwind CSS IntelliSense](https://marketplace.visualstudio.com/items?itemName=bradlc.vscode-tailwindcss)

Tailwind CSS 類別自動完成、預覽、語法檢查。本專案使用 Tailwind CSS 3，必裝。

#### [Sass](https://marketplace.visualstudio.com/items?itemName=syler.sass-indented)

Sass/SCSS 語法高亮，本專案使用 Sass 預處理器。

#### [PostCSS Language Support](https://marketplace.visualstudio.com/items?itemName=csstools.postcss)

PostCSS 語法支援，Vite + Tailwind CSS 依賴 PostCSS。

#### [CSS Peek](https://marketplace.visualstudio.com/items?itemName=pranaygp.vscode-css-peek)

在 Blade 中 `Ctrl+Click` 跳轉到 CSS 定義。

#### [Autoprefixer](https://marketplace.visualstudio.com/items?itemName=mrmlnc.vscode-autoprefixer)

自動添加 CSS 瀏覽器前綴。

#### [IntelliSense for CSS class names in HTML](https://marketplace.visualstudio.com/items?itemName=Zignd.html-css-class-completion)

CSS 類別名稱自動完成。

### API 測試與國際化

#### [REST Client](https://marketplace.visualstudio.com/items?itemName=humao.rest-client)

在編輯器內測試 API（建立 `.http` 檔案），測試 Laravel API 端點（`/api/{locale}/{platform}/*`）。

#### [i18n Ally](https://marketplace.visualstudio.com/items?itemName=lokalise.i18n-ally)

多語系管理工具，對應本專案 `{locale}` 路由參數的多語系支援。

### 部署與 CI/CD

#### [Docker](https://marketplace.visualstudio.com/items?itemName=ms-azuretools.vscode-docker)

Docker 容器管理、Dockerfile 語法支援，本專案部署使用 Docker + ECS。

#### [Dev Containers](https://marketplace.visualstudio.com/items?itemName=ms-azuretools.vscode-containers)

在容器內開發。

#### [Docker DX（官方）](https://marketplace.visualstudio.com/items?itemName=docker.docker)

Docker 官方擴充（與上述 `ms-azuretools.vscode-docker` 擇一使用）。

#### [GitHub Actions](https://marketplace.visualstudio.com/items?itemName=github.vscode-github-actions)

管理 GitHub Actions 工作流程，本專案應用於部署到 AWS ECS。

#### [YAML](https://marketplace.visualstudio.com/items?itemName=redhat.vscode-yaml)

YAML 語法高亮與驗證，對應 `.github/workflows/deploy.yml`。

### 文件撰寫

#### [Markdown Preview Enhanced](https://marketplace.visualstudio.com/items?itemName=shd101wyy.markdown-preview-enhanced)

強化版 Markdown 預覽，用於編輯 `docs/` 資料夾文件。

#### [Draw.io Integration](https://marketplace.visualstudio.com/items?itemName=hediet.vscode-drawio)

在編輯器內編輯 Draw.io 圖表，繪製 Controller-Service-Model 分層架構圖。

## 其他語言 / 框架通用

以下擴充與本專案技術棧無直接綁定，屬跨語言、跨框架的通用工具。在 React / Vue / TypeScript 或其他專案中同樣適用。

### 程式碼品質與格式化

#### [Prettier - Code formatter](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)

程式碼自動格式化，適用 JS / TS / JSON / CSS / Markdown 等。本專案設定於 `.prettierrc.json`，存檔時自動格式化。

#### [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint)

JavaScript / TypeScript 語法檢查，React / Vue 等前端框架通用。

#### [Error Lens](https://marketplace.visualstudio.com/items?itemName=usernamehw.errorlens)

在程式碼行內顯示錯誤訊息。

#### [Code Spell Checker](https://marketplace.visualstudio.com/items?itemName=streetsidesoftware.code-spell-checker)

拼字檢查（註解、字串、變數名稱）。

### 程式碼導航與提示

#### [Path Intellisense](https://marketplace.visualstudio.com/items?itemName=christian-kohler.path-intellisense)

檔案路徑自動完成。

#### [Auto Rename Tag](https://marketplace.visualstudio.com/items?itemName=formulahendry.auto-rename-tag)

自動重新命名配對的 HTML / JSX 標籤，React 開發常用。

#### [HTML Snippets](https://marketplace.visualstudio.com/items?itemName=wscats.html-snippets)

HTML 程式碼片段。

### 文件與註解

#### [JSDoc Generator](https://marketplace.visualstudio.com/items?itemName=crystal-spider.jsdoc-generator)

自動產生 JSDoc 註解，適用 JavaScript / TypeScript。

### Git 版本控制

#### [GitLens](https://marketplace.visualstudio.com/items?itemName=eamodio.gitlens)

Git 增強工具，顯示程式碼作者、提交歷史。

#### [Git Graph](https://marketplace.visualstudio.com/items?itemName=mhutchie.git-graph)

視覺化 Git 提交歷史。

### 任務管理

#### [Todo Tree](https://marketplace.visualstudio.com/items?itemName=Gruntfuggly.todo-tree)

掃描程式碼中的 TODO、FIXME 標籤。

#### [TODO Highlight](https://marketplace.visualstudio.com/items?itemName=wayou.vscode-todo-highlight)

高亮顯示 TODO、FIXME 關鍵字。

### 靜態預覽

#### [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer)

快速預覽靜態 HTML 頁面。注意：Laravel 應使用 `php artisan serve` 或 Vite。

#### [HTML Preview](https://marketplace.visualstudio.com/items?itemName=george-alisson.html-preview-vscode)

在編輯器內預覽 HTML 檔案。

### 介面與其他

#### [Chinese (Traditional) Language Pack](https://marketplace.visualstudio.com/items?itemName=MS-CEINTL.vscode-language-pack-zh-hant)

編輯器介面繁體中文化。

#### [Material Icon Theme](https://marketplace.visualstudio.com/items?itemName=PKief.material-icon-theme)

檔案圖示主題，支援 Blade 檔案，圖示清晰美觀。

#### [CodeSnap](https://marketplace.visualstudio.com/items?itemName=adpyke.codesnap)

產生美觀的程式碼截圖。

#### [Code Time](https://marketplace.visualstudio.com/items?itemName=softwaredotcom.swdc-vscode)

程式碼時間追蹤、生產力分析。

#### [AntiGravity Cockpit](https://marketplace.visualstudio.com/items?itemName=jlcodes.antigravity-cockpit)

程式碼導航與管理工具。

## 建議設定

在 `.vscode/settings.json` 中新增：

```json
{
  "[blade]": {
    "editor.defaultFormatter": "shufo.vscode-blade-formatter",
    "editor.formatOnSave": true
  },
  "php.suggest.basic": false,
  "php.validate.enable": false,
  "[javascript]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode",
    "editor.formatOnSave": true
  },
  "tailwindCSS.includeLanguages": {
    "blade": "html"
  },
  "todo-tree.general.tags": ["TODO", "FIXME", "NOTE", "BUG", "HACK"],
  "errorLens.enabledDiagnosticLevels": ["error", "warning"]
}
```
