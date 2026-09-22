"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 滑鼠拖曳橫向滾動 Hook 設定選項
 */
export interface UseDragScrollOptions {
  /** 判定為拖曳之位移像素門檻，避免原地輕點被誤判為拖曳，預設 5px */
  threshold?: number;
  /** 是否啟用垂直滑鼠滾輪轉水平滾動，預設為 true */
  enableWheelScroll?: boolean;
}

/**
 * 滑鼠拖曳橫向滾動 Hook (Drag-to-Scroll)
 * 
 * @remarks
 * 為橫向滾動容器提供桌面網頁版「按住滑鼠左鍵拖曳滑動」與「滑鼠滾輪水平轉換」體驗。
 * 具備拖曳與點擊分離保護：位移超過門檻時將判定為拖曳並在放開時攔截 click 事件，
 * 杜絕誤觸子元素（如常用標籤按鈕）的點擊行為；未超過門檻則正常允許點擊。
 */
export function useDragScroll<T extends HTMLElement = HTMLDivElement>(
  options: UseDragScrollOptions = {}
) {
  const { threshold = 5, enableWheelScroll = true } = options;
  const containerRef = useRef<T | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isDown = false;
    let startX = 0;
    let scrollLeft = 0;
    let hasMoved = false;

    // 滑鼠左鍵按壓開始
    const onMouseDown = (e: MouseEvent) => {
      // 僅響應滑鼠主鍵（通常為左鍵 0）
      if (e.button !== 0) return;

      isDown = true;
      startX = e.pageX - container.offsetLeft;
      scrollLeft = container.scrollLeft;
      hasMoved = false;

      // 監聽全域事件，即使滑鼠短暫移出容器邊界也能平滑持續拖曳
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    };

    // 滑鼠按住移動
    const onMouseMove = (e: MouseEvent) => {
      if (!isDown) return;

      const x = e.pageX - container.offsetLeft;
      const walk = x - startX;

      // 超過微小位移門檻才正式標記為拖曳
      if (!hasMoved && Math.abs(walk) > threshold) {
        hasMoved = true;
        setIsDragging(true);
      }

      if (hasMoved) {
        // 阻止反白選取文字等預設原生事件
        e.preventDefault();
        container.scrollLeft = scrollLeft - walk;
      }
    };

    // 滑鼠放開結束
    const onMouseUp = () => {
      if (!isDown) return;
      isDown = false;

      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);

      if (hasMoved) {
        // 拖曳過後在捕獲階段攔截下一次 click，避免誤觸子元件按鈕
        const captureClick = (e: MouseEvent) => {
          e.stopPropagation();
          e.preventDefault();
          cleanupClickCapture();
        };

        const cleanupClickCapture = () => {
          window.removeEventListener("click", captureClick, true);
        };

        window.addEventListener("click", captureClick, true);
        // 保障性計時器：50ms 內未觸發或已處理即卸載監聽
        setTimeout(cleanupClickCapture, 50);

        requestAnimationFrame(() => {
          setIsDragging(false);
          hasMoved = false;
        });
      } else {
        setIsDragging(false);
      }
    };

    // 垂直滾輪轉水平滾動支援
    const onWheel = (e: WheelEvent) => {
      if (!enableWheelScroll) return;
      // 僅在內容超出容器寬度且為垂直滾動時轉換，不阻擋非橫向滾動或無溢位狀態
      if (container.scrollWidth <= container.clientWidth) return;

      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        container.scrollLeft += e.deltaY;
      }
    };

    container.addEventListener("mousedown", onMouseDown);
    container.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      container.removeEventListener("mousedown", onMouseDown);
      container.removeEventListener("wheel", onWheel);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [threshold, enableWheelScroll]);

  return {
    ref: containerRef,
    isDragging,
  };
}
