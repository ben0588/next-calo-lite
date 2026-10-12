# Git 跨裝置同步與非關聯歷史 (Unrelated Histories) 踩坑避雷與防禦指南

> **Last updated**：2026-10-12  
> **適用情境**：跨電腦/多裝置協作開發、遇見 `fatal: refusing to merge unrelated histories`、分支歷史分叉（Diverged）以及遠端儲存庫重整後修復。

---

## 1. 問題脈絡與事故復盤 (Incident Postmortem)

### 1.1 觸發場景
在本地 `dev` 分支執行 `git pull --tags origin dev` 嘗試同步遠端更新時，終端機與 VS Code 拋出阻斷性錯誤：

```text
From https://github.com/ben0588/next-calo-lite
 * branch            dev        -> FETCH_HEAD
fatal: refusing to merge unrelated histories
```

同時，VS Code 原始檔控制 (Source Control) 介面顯示異常龐大的分叉計數：
* **待拉取變更 (Behind)**：68 個 commits
* **待推送上傳 (Ahead)**：53 個 commits

---

### 1.2 底層根因分析 (Root Cause)

透過底層指令排查兩端歷史樹（Git Graph）：
```bash
git rev-list --max-parents=0 dev         # 本地根 Commit：aaac6e91...
git rev-list --max-parents=0 origin/dev  # 遠端根 Commit：94f4e34c...
git merge-base dev origin/dev            # 回傳空值 (無任何共同祖先)
```

| 檢查項目 | 實際狀況 | 影響結論 |
| :--- | :--- | :--- |
| **Commit Root Hash** | 本地 `aaac6e9` $\neq$ 遠端 `94f4e34` | 兩者被 Git 判定為**完全無關的兩套獨立歷史**。 |
| **歷史內容實質比對** | 本地 53 個 Commit 訊息與程式碼早已完整合併於遠端 GitHub | 本地的 53 個 Commit 只是「具有舊 Hash 的重複提交」，並非新功能遺失。 |
| **拉取失敗原因** | Git 2.9+ 預設保護機制，禁止直接合併無共同祖先的分支 | 防止開發者意外將兩個截然不同的專案歷史揉合在一起。 |

---

## 2. 解決方案落地紀錄 (Solution Implemented)

經評估後採用**【方案 A：建立安全備份分支，並將本地指針重置對齊遠端】**。此方法最乾淨、無衝突，且不會在遠端留下污染的重複歷史。

### 2.1 完整執行指令與逐步解說

```bash
# 步驟 1：建立快照備份分支（極重要！確保零資料遺失風險）
git branch dev-backup-20261012

# 步驟 2：將當前 dev 分支硬重置 (Hard Reset) 至遠端 dev 最新節點
git reset --hard origin/dev

# 步驟 3：重新校正本地 dev 與遠端 origin/dev 的追蹤關係
git branch --set-upstream-to=origin/dev dev
```

### 2.2 驗證落地結果
執行後狀態立即回歸健康：
* `HEAD is now at a9e68a2 doc(readme): 調整展示影片方式`
* `git status` 顯示 `working tree clean`。
* 幽靈「上傳 53 / 下載 68」完全消除，分支與遠端完美對齊。

---

## 3. 跨電腦與多裝置協作防範指南 (Cross-Device Playbook)

當您更換至另一台電腦（例如筆電、辦公室主機或家用電腦）開發時，請依據該裝置目前的狀態遵循以下 SOP：

### 情況 A：另一台電腦「已存在舊的專案資料夾」
如果另一台電腦之前就 clone 過，它的本地歷史依然停留在舊的 Root Hash 軌道上。

> [!WARNING]
> 直接在舊目錄輸入 `git pull origin dev` **依然會報錯** `fatal: refusing to merge unrelated histories`！

#### 推薦處置方式（二選一）：
1. **方式一（最乾淨省心，強烈推薦）**：
   將舊專案資料夾重新命名或備份後刪除，直接從 GitHub 重新 clone：
   ```bash
   git clone -b dev https://github.com/ben0588/next-calo-lite.git
   ```
2. **方式二（就地校正）**：
   進入專案目錄，執行同方案 A 的對齊 SOP：
   ```bash
   git fetch origin
   git branch dev-backup-local   # 備份舊狀態
   git reset --hard origin/dev   # 強制對齊遠端
   git branch --set-upstream-to=origin/dev dev
   ```

---

### 情況 B：全新電腦拉取專案
全新裝置尚未下載過專案時，直接 clone 即會獲取 GitHub 最新重整後的歷史樹：
```bash
git clone -b dev https://github.com/ben0588/next-calo-lite.git
cd next-calo-lite
npm install
```

---

### 情況 C：兩台電腦「均已對齊最新歷史」後的日常工作流程 (Daily SOP)

當所有裝置的 Git 根歷史一致後，跨裝置協作便**完全不需要**做 reset，請嚴格遵守「開工前 Pull、收工前 Push」原則：

```mermaid
graph LR
    A[開工前：電腦 A] -->|1. git pull origin dev| B[開發與測試]
    B -->|2. git commit| C[收工前：電腦 A]
    C -->|3. git push origin dev| D((GitHub 遠端 dev))
    D -->|4. git pull origin dev| E[開工前：電腦 B]
```

#### 1. 換裝置前的交接動作（電腦 A 離開前）
```bash
git status                     # 確保沒有忘記加入的檔案
git add .
git commit -m "feat(module): 描述變更內容"
git push origin dev            # 確保遠端已同步
```

#### 2. 開始開發前的第一動作（電腦 B 坐下後）
```bash
git pull origin dev            # 確保取得電腦 A 剛剛推上去的最新進度
```

---

## 4. 本地 AI 規則與個人工作流防護說明

在本次同步後，`.gitignore` 已納入以下本機設定防護：
```gitignore
# AI Agent & local workflow rules
.agents/
.agnets/
.kiro/
AGENTS*.md
CLAUDE*.md
Skills*.md
*SCAFFOLD*.md
```

### 關鍵要點：
* 這些規則只在您本機輔助 IDE 與 AI Agent 使用，不會被上傳至 GitHub，避免污染公共開源儲存庫。
* 若重置後發現本機缺少 `.kiro` 或自訂 AI 規範，可直接從先前建立的備份分支取出：
  ```bash
  # 從備份分支快速撈回指定資料夾
  git checkout dev-backup-20261012 -- .kiro/ .agents/
  ```
