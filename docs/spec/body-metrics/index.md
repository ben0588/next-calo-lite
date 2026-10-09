# 身體指標追蹤規格書 (Body Metrics Specification)

本文件定義 CaloLite 的「身體指標 (Body Metrics)」追蹤模組，支援每日體重 (kg) 與腰圍 (cm) 的極簡速記、目標管理與趨勢折線圖聯動。

---

## 1. 核心設計規範

* **預設關閉零干擾**：預設不開啟體態追蹤功能，確保純飲食記帳使用者的介面極度清爽。
* **每日一筆唯一性**：體態數值以「日」為單位（主鍵為 `metric_YYYY-MM-DD`），同一天重複輸入會直接更新當日數值，不產生重複髒數據。
* **小數點精度標準**：體重與腰圍數值一律儲存並呈現至小數點後 1 位（例如 `70.5 kg`、`78.2 cm`）。
* **支援軟刪除 (Soft Delete)**：記錄包含 `deletedAt` 毫秒時間戳，防止跨裝置同步時被刪除的體重數據死灰復燃。

---

## 2. 身體指標資料流轉圖 (Data Flowchart)

```mermaid
flowchart TD
    Start(["使用者開啟 CaloLite"]) --> CheckSettings{"是否啟用體重或腰圍追蹤？\n(metricSettings.trackWeight / trackWaist)"}
    
    CheckSettings -->|"否 (皆未啟用)"| HideInput["首頁不渲染身體指標輸入框 (零干擾)"]
    
    CheckSettings -->|"是 (任一啟用)"| RenderInput["首頁渲染 MetricQuickInput 快速記錄列"]
    RenderInput --> CheckExisting{"當日是否已記錄體態數值？"}
    
    CheckExisting -->|"已記錄"| ShowBadge["展示已記錄徽章 (例如：『70.2 kg』)\n點擊可切換為修改模式"]
    CheckExisting -->|"尚未記錄"| ShowEmptyInput["呈現輸入框與『儲存』按鈕"]
    
    ShowEmptyInput --> UserInput["使用者輸入數值 (例如體重 70.2) 並點擊儲存"]
    ShowBadge --> UserInput
    
    UserInput --> Validate{"數值檢驗：\n體重 20-300 kg / 腰圍 30-200 cm"}
    Validate -->|"不合法"| Reject["阻擋儲存並提示錯誤"]
    Validate -->|"合法"| SaveData["呼叫 saveDailyMetric(date, weight, waist)"]
    
    SaveData --> Persist["寫入 IndexedDB (Key: calo_lite_body_metrics)"]
    Persist --> UpdateCharts["同步刷新趨勢分析折線圖與卡片"]
```

---

## 3. 資料模型與常數定義

```ts
export interface BodyMetricEntry {
  /** 格式固定為 'metric_YYYY-MM-DD'（每日唯一鍵） */
  id: string;
  /** 日期字串 (YYYY-MM-DD) */
  date: string;
  /** 體重數值 (kg，合法範圍 20 ~ 300) */
  weightKg?: number;
  /** 腰圍數值 (cm，合法範圍 30 ~ 200) */
  waistCm?: number;
  /** 備註說明 (選填，如：晨起空腹) */
  note?: string;
  /** 最後更新時間戳記 (毫秒數，用於 LWW 合併) */
  updatedAt: number;
  /** 軟刪除時間戳記 (毫秒數，30天後清理) */
  deletedAt?: number;
}

export interface BodyMetricsSettings {
  /** 是否啟用體重追蹤 (預設 false) */
  trackWeight: boolean;
  /** 是否啟用腰圍追蹤 (預設 false) */
  trackWaist: boolean;
  /** 初始起始體重 (kg) */
  initialWeightKg?: number;
  /** 目標理想體重 (kg) */
  targetWeightKg?: number;
}
```

---

## 4. 腰圍測量指引模組 (Waist Guide Modal)

為了確保使用者在每日速記時採取一致的測量方式，提供獨立指引彈窗 `WaistGuideModal`：

* **雙入口引導**：
  1. **輸入列入口**：`MetricQuickInput` 腰圍輸入框右側配置 `Info` 提示按鈕，隨手即可查閱。
  2. **設定項入口**：`SettingsModal` 腰圍開關標題旁配置「如何測量？」微型連結。
* **醫學黃金測量基準**：
  1. **雙腳分開站立**：雙腳分開與肩同寬，身體自然放鬆。
  2. **找準測量點（非直接量肚臍）**：觸摸找出「肋骨下緣」與「骨盆最高點（腸骨）」之中間線（約在肚臍上方 1 到 2 公分處）。
  3. **水平環繞服貼**：皮尺橫向前後保持水平，平貼肌膚不壓迫勒肉。
  4. **自然吐氣讀數**：維持自然正常呼吸，於「吐氣結束瞬間」讀取數值，切勿刻意吸氣縮腹。
* **視覺示意圖支援**：
  - 預設優先嘗試載入 `public/images/waist-guide.png`（支援使用者自定義 AI 產生圖片）。
  - 當圖檔不存在時，自動平滑回退為內建之自適應向量解剖 SVG 示意圖。