"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Ruler, X, CheckCircle2 } from "lucide-react";

interface WaistGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const emptySubscribe = () => () => {};

export function WaistGuideModal({ isOpen, onClose }: WaistGuideModalProps) {
  const [imgError, setImgError] = useState(false);
  // React 19 標準：以 useSyncExternalStore 判定 Client-side 掛載狀態，杜絕 Cascading Render
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  // 監聽 ESC 鍵關閉
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) {
    return null;
  }

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-overlay-enter"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="waist-guide-title"
    >
      <div className="w-full max-w-md max-h-[90dvh] bg-card-solid border border-border rounded-2xl p-4 sm:p-5 shadow-2xl flex flex-col gap-3 animate-dialog-enter">
        {/* 頂部標題列 */}
        <div className="flex items-center justify-between border-b border-border pb-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-muted text-foreground">
              <Ruler className="w-4 h-4 stroke-2" />
            </div>
            <div>
              <h2 id="waist-guide-title" className="text-sm font-bold text-foreground">
                標準腰圍測量方式
              </h2>
              <p className="text-[11px] text-muted-foreground">
                以肋骨與骨盆中點為準（肚臍上方約 1–2 cm）
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground text-sm font-medium px-2 py-1 rounded-lg hover:bg-muted active:scale-95 transition"
            aria-label="關閉指引"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 滾動內容區 */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 flex flex-col gap-2.5 text-foreground">
          {/* 圖片展示區：優先載入 /images/waist-guide.svg，未提供時使用向量圖解 */}
          <div className="relative w-full rounded-xl overflow-hidden border border-border bg-surface">
            {!imgError ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/images/waist-guide.svg"
                alt="標準腰圍測量示意圖"
                className="w-full h-38 object-cover object-center"
                onError={() => setImgError(true)}
              />
            ) : (
              /* 精準醫學位置向量圖解 */
              <div className="w-full h-38 flex flex-col items-center justify-center p-2 select-none">
                <svg
                  viewBox="0 0 320 150"
                  className="w-full h-full max-w-67.5"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* 人體軀幹外輪廓 */}
                  <path
                    d="M 112 15 C 122 40, 128 58, 122 75 C 117 88, 110 102, 104 135 L 216 135 C 210 102, 203 88, 198 75 C 192 58, 198 40, 208 15"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    className="text-border"
                  />

                  {/* 肋骨最下緣水平參考 */}
                  <line
                    x1="90"
                    y1="46"
                    x2="230"
                    y2="46"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    className="text-muted-foreground/40"
                  />
                  <text
                    x="85"
                    y="49"
                    textAnchor="end"
                    fontSize="9"
                    fill="currentColor"
                    className="text-muted-foreground font-sans"
                  >
                    肋骨下緣
                  </text>

                  {/* 骨盆腸骨頂部水平參考 */}
                  <line
                    x1="90"
                    y1="104"
                    x2="230"
                    y2="104"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    className="text-muted-foreground/40"
                  />
                  <text
                    x="85"
                    y="107"
                    textAnchor="end"
                    fontSize="9"
                    fill="currentColor"
                    className="text-muted-foreground font-sans"
                  >
                    骨盆頂部
                  </text>

                  {/* 肚臍點 (位於測量皮尺下方 1-2cm) */}
                  <circle cx="160" cy="90" r="2.5" fill="currentColor" className="text-muted-foreground" />
                  <text
                    x="160"
                    y="101"
                    textAnchor="middle"
                    fontSize="8"
                    fill="currentColor"
                    className="text-muted-foreground font-sans"
                  >
                    肚臍
                  </text>

                  {/* 標準測量皮尺帶 (位於兩骨中點、肚臍上方約 1~2cm) */}
                  <rect
                    x="116"
                    y="70"
                    width="88"
                    height="10"
                    rx="3"
                    fill="currentColor"
                    className="text-foreground/90"
                  />

                  {/* 皮尺刻度紋路 */}
                  {[123, 131, 139, 147, 155, 165, 173, 181, 189, 197].map((x) => (
                    <line
                      key={x}
                      x1={x}
                      y1="72"
                      x2={x}
                      y2="78"
                      stroke="currentColor"
                      strokeWidth="1"
                      className="text-background"
                    />
                  ))}

                  {/* 右側標準標示 */}
                  <line
                    x1="204"
                    y1="75"
                    x2="232"
                    y2="75"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    className="text-foreground"
                  />
                  <circle cx="204" cy="75" r="2" fill="currentColor" className="text-foreground" />
                  <text
                    x="236"
                    y="78"
                    textAnchor="start"
                    fontSize="9.5"
                    fontWeight="bold"
                    fill="currentColor"
                    className="text-foreground font-sans"
                  >
                    標準測量點
                  </text>
                  <text
                    x="236"
                    y="89"
                    textAnchor="start"
                    fontSize="8"
                    fill="currentColor"
                    className="text-muted-foreground font-sans"
                  >
                    (肚臍上方 1~2 cm)
                  </text>
                </svg>
              </div>
            )}
          </div>

          {/* 測量步驟 */}
          <div className="flex flex-col gap-1.5 pt-0.5">
            <div className="flex items-start gap-2.5 text-xs bg-muted/40 p-2 rounded-xl border border-border/60">
              <span className="flex items-center justify-center w-4 h-4 rounded-full bg-foreground text-background text-[10px] font-bold shrink-0 mt-0.5">
                1
              </span>
              <div className="flex flex-col">
                <span className="font-semibold text-foreground">雙腳分開站立</span>
                <span className="text-muted-foreground text-[11px]">雙腳與肩同寬，身體自然放鬆。</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs bg-muted/40 p-2 rounded-xl border border-border/60">
              <span className="flex items-center justify-center w-4 h-4 rounded-full bg-foreground text-background text-[10px] font-bold shrink-0 mt-0.5">
                2
              </span>
              <div className="flex flex-col">
                <span className="font-semibold text-foreground">找準測量點（非直接量肚臍）</span>
                <span className="text-muted-foreground text-[11px]">
                  找出「肋骨下緣」與「骨盆最高點」的中間線，約<strong>肚臍上方 1~2 公分處</strong>。
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs bg-muted/40 p-2 rounded-xl border border-border/60">
              <span className="flex items-center justify-center w-4 h-4 rounded-full bg-foreground text-background text-[10px] font-bold shrink-0 mt-0.5">
                3
              </span>
              <div className="flex flex-col">
                <span className="font-semibold text-foreground">水平環繞，服貼不勒</span>
                <span className="text-muted-foreground text-[11px]">皮尺前後保持水平，輕貼肌膚即可，請勿壓迫勒肉。</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs bg-muted/40 p-2 rounded-xl border border-border/60">
              <span className="flex items-center justify-center w-4 h-4 rounded-full bg-foreground text-background text-[10px] font-bold shrink-0 mt-0.5">
                4
              </span>
              <div className="flex flex-col">
                <span className="font-semibold text-foreground">自然吐氣讀數</span>
                <span className="text-muted-foreground text-[11px]">正常呼吸，在<strong>吐氣結束瞬間</strong>讀取數值，切勿刻意吸氣縮腹。</span>
              </div>
            </div>
          </div>

          {/* 衛福部標準指標 */}
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-muted/40 border border-border/70 text-xs">
            <span className="font-semibold text-foreground text-[11px]">衛福部健康標準</span>
            <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
              <span>男：<strong className="text-foreground font-semibold">&lt; 90 cm</strong></span>
              <span>女：<strong className="text-foreground font-semibold">&lt; 80 cm</strong></span>
            </div>
          </div>
        </div>

        {/* 底部按鈕 */}
        <div className="pt-0.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 bg-primary text-primary-foreground text-xs font-semibold rounded-xl hover:opacity-95 active:scale-[0.98] transition shadow-xs flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.2]" />
            <span>我知道了</span>
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
