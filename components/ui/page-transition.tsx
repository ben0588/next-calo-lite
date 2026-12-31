import { ViewTransition, ReactNode } from "react";

interface PageTransitionProps {
  children: ReactNode;
}

/**
 * 頁面層級原生 React 19 View Transition 包裝器
 *
 * - 必須直接置於頁面根節點最外層（DOM 節點之前）才能觸發 enter / exit。
 * - default="none" 確保頁內一般狀態更新不會誤觸跨頁轉場。
 * - 透過 Link 的 transitionTypes={["nav-forward"]} / ["nav-back"] 呈現精緻方向感；
 *   瀏覽器原生上一頁／下一頁則優雅降級為極簡淡入淡出。
 */
export function PageTransition({ children }: PageTransitionProps) {
  return (
    <ViewTransition
      enter={{
        "nav-forward": "vt-slide-from-right",
        "nav-back": "vt-slide-from-left",
        default: "vt-fade-in",
      }}
      exit={{
        "nav-forward": "vt-slide-to-left",
        "nav-back": "vt-slide-to-right",
        default: "vt-fade-out",
      }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
