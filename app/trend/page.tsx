"use client";

import { useState, useMemo } from "react";
import { useCalo, CaloEntry } from "@/components/providers/calo-provider";
import { MicroTrend } from "@/components/micro-trend";
import { PageHeader } from "@/components/page-header";

// 將時間戳轉換為 YYYY-MM-DD
function formatTimestampToDate(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// 取得今日 YYYY-MM-DD
function getTodayDateString(): string {
  return formatTimestampToDate(Date.now());
}

export default function TrendPage() {
  const { entries, targetCalories, hasMounted } = useCalo();
  const todayDate = useMemo(getTodayDateString, []);
  const [selectedDate, setSelectedDate] = useState<string>(todayDate);

  // 計算近 7 日綜合統計數據
  const stats = useMemo(
    function calculateStats() {
      const now = new Date();
      const caloriesByDate = new Map<string, number>();

      for (const entry of entries) {
        const dateKey = formatTimestampToDate(entry.createdAt);
        caloriesByDate.set(dateKey, (caloriesByDate.get(dateKey) || 0) + entry.calories);
      }

      let totalActiveCalories = 0;
      let activeDaysCount = 0;
      let onTrackDaysCount = 0;

      for (let i = 0; i < 7; i++) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const year = d.getFullYear();
        const month = (d.getMonth() + 1).toString().padStart(2, "0");
        const day = d.getDate().toString().padStart(2, "0");
        const dateStr = `${year}-${month}-${day}`;

        const cals = caloriesByDate.get(dateStr) || 0;

        // 僅統計有實際進食記錄的天數
        if (cals > 0) {
          activeDaysCount++;
          totalActiveCalories += cals;
          if (cals <= targetCalories) {
            onTrackDaysCount++;
          }
        }
      }

      // 紀錄日平均攝取熱量
      const avgCalories = activeDaysCount > 0
        ? Math.round(totalActiveCalories / activeDaysCount)
        : 0;

      // 實際記錄日總攝取與該日數對應目標總額之差距
      const targetActiveTotal = targetCalories * activeDaysCount;
      const totalDiff = activeDaysCount > 0
        ? totalActiveCalories - targetActiveTotal
        : 0;

      return {
        avgCalories,
        activeDaysCount,
        onTrackDaysCount,
        totalDiff,
      };
    },
    [entries, targetCalories]
  );

  // 篩選選取日期的餐點紀錄
  const selectedDayEntries = useMemo(
    function filterSelectedDayEntries(): CaloEntry[] {
      return entries
        .filter(function isSameDate(item) {
          return formatTimestampToDate(item.createdAt) === selectedDate;
        })
        .sort(function sortByTime(a, b) {
          return b.createdAt - a.createdAt;
        });
    },
    [entries, selectedDate]
  );

  // 選取日期的總熱量
  const selectedDayTotalCalories = useMemo(
    function calculateDayTotal() {
      return selectedDayEntries.reduce(function sum(total, item) {
        return total + item.calories;
      }, 0);
    },
    [selectedDayEntries]
  );

  // 選擇趨勢圖特定日期
  function handleSelectDate(dateStr: string) {
    setSelectedDate(dateStr);
  }

  // 水合保護：未掛載前呈現骨架屏
  if (!hasMounted) {
    return (
      <div className="h-full flex flex-col gap-3 min-h-0 animate-pulse">
        <div className="h-10 bg-card border border-border rounded-xl shrink-0" />
        <div className="h-20 bg-card border border-border rounded-xl shrink-0" />
        <div className="h-44 bg-card border border-border rounded-xl shrink-0" />
        <div className="flex-1 bg-card/60 border border-border rounded-xl min-h-0" />
      </div>
    );
  }

  const isSelectedDateOver = selectedDayTotalCalories > targetCalories;

  return (
    <div className="h-full flex flex-col gap-3 min-h-0 overflow-y-auto no-scrollbar">
      {/* 頂部通用返回導覽列：移除右側重複目標文字，保持純粹俐落 */}
      <PageHeader
        backHref="/"
        backLabel="返回紀錄"
      />

      {/* 3 欄極簡週統計指標：嚴格遵循 DESIGN.md 資訊減法，大數字 + 充足呼吸感 */}
      <section className="grid grid-cols-3 gap-2.5 shrink-0">
        {/* 指標 1：紀錄日平均 */}
        <div className="bg-card border border-border rounded-xl p-3.5 flex flex-col gap-1 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <span className="text-2xs text-muted-foreground font-medium">日均攝取</span>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-semibold text-foreground font-mono tracking-tight">
              {stats.activeDaysCount > 0 ? stats.avgCalories : "-"}
            </span>
            {stats.activeDaysCount > 0 && (
              <span className="text-3xs text-muted-foreground font-mono">kcal</span>
            )}
          </div>
        </div>

        {/* 指標 2：達標表現 */}
        <div className="bg-card border border-border rounded-xl p-3.5 flex flex-col gap-1 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <span className="text-2xs text-muted-foreground font-medium">達標天數</span>
          <div className="flex items-baseline gap-0.5">
            <span className="text-xl font-semibold text-success font-mono tracking-tight">
              {stats.activeDaysCount > 0 ? stats.onTrackDaysCount : "-"}
            </span>
            <span className="text-xs text-muted-foreground font-mono">
              {stats.activeDaysCount > 0 ? `/${stats.activeDaysCount}` : ""}
            </span>
            {stats.activeDaysCount > 0 && (
              <span className="text-3xs text-muted-foreground font-mono ml-0.5">天</span>
            )}
          </div>
        </div>

        {/* 指標 3：有效日差額 */}
        <div className="bg-card border border-border rounded-xl p-3.5 flex flex-col gap-1 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <span className="text-2xs text-muted-foreground font-medium">累積差額</span>
          <div className="flex items-baseline gap-1">
            <span
              className={`text-xl font-semibold font-mono tracking-tight ${
                stats.activeDaysCount === 0
                  ? "text-muted-foreground"
                  : stats.totalDiff > 0
                  ? "text-danger"
                  : "text-success"
              }`}
            >
              {stats.activeDaysCount === 0
                ? "-"
                : stats.totalDiff > 0
                ? `+${stats.totalDiff}`
                : stats.totalDiff}
            </span>
            {stats.activeDaysCount > 0 && (
              <span className="text-3xs text-muted-foreground font-mono">kcal</span>
            )}
          </div>
        </div>
      </section>

      {/* 核心趨勢長條圖卡片：純原生 SVG 幾何繪製 */}
      <section className="shrink-0">
        <MicroTrend
          entries={entries}
          targetCalories={targetCalories}
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
        />
      </section>

      {/* 當日飲食紀錄明細：彈性填充 flex-1，支援滾動 */}
      <section className="flex-1 bg-card border border-border rounded-xl p-3.5 flex flex-col min-h-0 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        {/* 明細標題與選取日總結 */}
        <div className="flex items-center justify-between pb-2 border-b border-border/70 mb-2">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-card-foreground">
              {selectedDate === todayDate ? "今日明細" : `${selectedDate} 明細`}
            </span>
            {selectedDate === todayDate && (
              <span className="text-3xs bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-medium">
                今日
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-xs font-mono">
            <span className="text-muted-foreground">合計:</span>
            <span
              className={`font-semibold ${
                isSelectedDateOver ? "text-danger" : "text-foreground"
              }`}
            >
              {selectedDayTotalCalories} kcal
            </span>
          </div>
        </div>

        {/* 明細列表內容 */}
        <div className="flex-1 overflow-y-auto no-scrollbar min-h-0">
          {selectedDayEntries.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4 text-muted-foreground">
              <span className="text-sm">該日尚無飲食紀錄</span>
              <span className="text-xs text-muted-foreground/70 mt-1">
                點擊趨勢圖的其他日期可檢視該日紀錄
              </span>
            </div>
          ) : (
            <ul className="divide-y divide-border/40">
              {selectedDayEntries.map(function renderItem(item) {
                const itemTime = new Date(item.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: false,
                });
                return (
                  <li
                    key={item.id}
                    className="py-2 flex items-center justify-between text-xs"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium text-foreground">{item.name}</span>
                      <span className="text-3xs text-muted-foreground font-mono">
                        {itemTime}
                      </span>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="font-semibold text-foreground font-mono">
                        {item.calories} kcal
                      </span>
                      {typeof item.protein === "number" && item.protein > 0 ? (
                        <span className="text-[11px] font-medium text-muted-foreground font-mono">
                          P: {item.protein}g
                        </span>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
