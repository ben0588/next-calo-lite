"use client";

import { useEffect, useState } from "react";
import { get, set } from "idb-keyval";
import { CalorieProgress } from "@/components/calorie-progress";

interface CaloEntry {
  id: string;
  name: string;
  calories: number;
  createdAt: number;
}

interface CaloFormData {
  name: string;
  calories: string;
}

const STORAGE_KEY = "calo_lite_today_entries";
const TARGET_STORAGE_KEY = "calo_lite_target_calories";
const DEFAULT_TARGET_CALORIES = 2000;
const INITIAL_FORM_DATA: CaloFormData = { name: "", calories: "" };

export default function Home() {
  const [entries, setEntries] = useState<CaloEntry[]>([]);
  const [targetCalories, setTargetCalories] = useState<number>(DEFAULT_TARGET_CALORIES);
  const [formData, setFormData] = useState<CaloFormData>(INITIAL_FORM_DATA);
  const [hasMounted, setHasMounted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    // 讀取瀏覽器 IndexedDB 紀錄與還原每日目標設定
    async function loadInitialData() {
      try {
        const [savedEntries, savedTarget] = await Promise.all([
          get<CaloEntry[]>(STORAGE_KEY),
          get<number>(TARGET_STORAGE_KEY),
        ]);

        if (isCurrent) {
          // 檢驗並載入今日飲食清單
          if (savedEntries && Array.isArray(savedEntries)) {
            setEntries(savedEntries);
          }
          // 檢驗並載入目標熱量設定
          if (typeof savedTarget === "number" && savedTarget >= 500 && savedTarget <= 10000) {
            setTargetCalories(savedTarget);
          }
        }
      } catch (error) {
        console.error("載入 IndexedDB 失敗", error);
      } finally {
        // 解除 Mount Guard，呈現正式畫面
        if (isCurrent) {
          setHasMounted(true);
        }
      }
    }

    loadInitialData();

    return function cleanup() {
      isCurrent = false;
    };
  }, []);

  // 累加計算今日總攝取熱量
  function calculateTotalCalories(items: CaloEntry[]): number {
    return items.reduce(function sum(total, item) {
      return total + item.calories;
    }, 0);
  }
  const totalCalories = calculateTotalCalories(entries);

  // 通用輸入框處理：依據 input name 與 value 動態更新表單狀態
  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setFormData(function update(prev) {
      return { ...prev, [name]: value };
    });
  }

  // 新增飲食紀錄：執行表單檢驗、樂觀更新與非同步持久化 (使用 React 19 SubmitEvent)
  async function handleAddEntry(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault(); // 阻止原生表單跳頁刷新

    // 去除首尾空白字符，防止純空格輸入
    const trimmedName = formData.name.trim();
    // 十進位數值轉換
    const parsedCalories = parseInt(formData.calories, 10);

    // 輸入防線校驗：名稱非空、數值非 NaN 且必須為正整數 (> 0)
    if (!trimmedName || isNaN(parsedCalories) || parsedCalories <= 0) {
      return;
    }

    // 鎖定送出狀態，防範連點重送
    setIsSubmitting(true);

    // 生成不可變紀錄實體（含毫秒時間戳與唯一序號）
    const newEntry: CaloEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmedName,
      calories: parsedCalories,
      createdAt: Date.now(),
    };

    // 將新紀錄插入清單頂部（最新在前）並重置輸入狀態
    const nextEntries = [newEntry, ...entries];
    setEntries(nextEntries);
    setFormData(INITIAL_FORM_DATA);
    setIsSubmitting(false);

    // 非同步同步最新清單至 IndexedDB 本地資料庫
    try {
      await set(STORAGE_KEY, nextEntries);
    } catch (error) {
      console.error("儲存至 IndexedDB 失敗", error);
    }
  }

  // 刪除單筆紀錄：以 ID 過濾目標項目並同步至資料庫
  async function handleDeleteEntry(id: string) {
    const nextEntries = entries.filter(function isNotTarget(entry) {
      return entry.id !== id;
    });

    setEntries(nextEntries);

    // 同步刪除結果至 IndexedDB
    try {
      await set(STORAGE_KEY, nextEntries);
    } catch (error) {
      console.error("自 IndexedDB 刪除失敗", error);
    }
  }

  // 更新每日目標熱量：樂觀更新狀態並寫入 IndexedDB
  async function handleUpdateTarget(newTarget: number) {
    setTargetCalories(newTarget);
    try {
      await set(TARGET_STORAGE_KEY, newTarget);
    } catch (error) {
      console.error("儲存目標熱量至 IndexedDB 失敗", error);
    }
  }

  // 將時間戳轉換為 24 小時制時間字串 (HH:mm)
  function formatTime(timestamp: number): string {
    const date = new Date(timestamp);
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    return `${hours}:${minutes}`;
  }

  // Mount Guard 水合保護：未掛載前呈現骨架屏，防止 SSR 水合不一致
  if (!hasMounted) {
    return (
      <main className="min-h-screen bg-background text-foreground flex flex-col items-center px-4 py-8">
        <div className="w-full max-w-md flex flex-col gap-6 animate-pulse">
          <header className="flex flex-col gap-2">
            <div className="h-8 w-40 bg-muted rounded-lg" />
            <div className="h-4 w-56 bg-muted rounded-md" />
          </header>

          {/* 進度條骨架 */}
          <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex justify-between items-end">
              <div className="h-8 w-28 bg-muted rounded-lg" />
              <div className="h-5 w-20 bg-muted rounded-md" />
            </div>
            <div className="h-3 w-full bg-muted rounded-full" />
            <div className="flex justify-between">
              <div className="h-4 w-16 bg-muted rounded-md" />
              <div className="h-4 w-24 bg-muted rounded-md" />
            </div>
          </section>

          {/* 輸入表單骨架 */}
          <section className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3">
            <div className="h-10 bg-muted rounded-xl" />
            <div className="h-10 bg-muted rounded-xl" />
            <div className="h-10 bg-muted rounded-xl" />
          </section>

          {/* 紀錄清單骨架 */}
          <section className="flex flex-col gap-3">
            <div className="h-5 w-28 bg-muted rounded-md" />
            <div className="h-16 bg-card border border-border rounded-xl" />
            <div className="h-16 bg-card border border-border rounded-xl" />
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col items-center px-4 py-8">
      <div className="w-full max-w-md flex flex-col gap-6">
        {/* 標題與簡介 */}
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            CaloLite 輕卡日記
          </h1>
          <p className="text-sm text-muted-foreground">
            極簡每日熱量速記，無負擔管理飲食
          </p>
        </header>

        {/* 目標熱量可視化進度條 */}
        <CalorieProgress
          currentCalories={totalCalories}
          targetCalories={targetCalories}
          onUpdateTarget={handleUpdateTarget}
        />

        {/* 食物與熱量輸入表單 */}
        <section className="bg-card border border-border rounded-2xl p-4 shadow-xs">
          <form onSubmit={handleAddEntry} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="food-name" className="text-xs font-medium text-muted-foreground">
                食物名稱
              </label>
              <input
                id="food-name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="例如：茶葉蛋、拿鐵"
                required
                className="bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="food-calories" className="text-xs font-medium text-muted-foreground">
                熱量 (kcal)
              </label>
              <input
                id="food-calories"
                name="calories"
                type="number"
                value={formData.calories}
                onChange={handleInputChange}
                placeholder="例如：150"
                min="1"
                step="1"
                required
                className="bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 w-full bg-primary text-primary-foreground font-medium rounded-xl px-4 py-2.5 text-sm transition hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
            >
              記錄
            </button>
          </form>
        </section>

        {/* 今日飲食清單流水帳 */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-semibold text-foreground">
              今日紀錄
            </h2>
            <span className="text-xs text-muted-foreground">
              共 {entries.length} 筆
            </span>
          </div>

          {entries.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-8 text-center flex flex-col items-center justify-center gap-1.5">
              <p className="text-sm font-medium text-card-foreground">
                尚無飲食紀錄
              </p>
              <p className="text-xs text-muted-foreground">
                在上方輸入食物與熱量，開始今天的第一筆記錄吧！
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {entries.map(function renderEntry(entry) {
                return (
                  <li
                    key={entry.id}
                    className="bg-card border border-border rounded-xl p-3.5 flex items-center justify-between gap-3 shadow-xs"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="font-medium text-card-foreground text-sm truncate">
                        {entry.name}
                      </span>
                      <time className="text-xs text-muted-foreground">
                        {formatTime(entry.createdAt)}
                      </time>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-semibold text-foreground text-sm">
                        {entry.calories} <span className="text-xs font-normal text-muted-foreground">kcal</span>
                      </span>

                      <button
                        type="button"
                        onClick={function onDeleteClick() {
                          handleDeleteEntry(entry.id);
                        }}
                        className="text-danger hover:bg-muted px-2 py-1 rounded-lg text-xs font-medium transition active:scale-95"
                      >
                        刪除
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
