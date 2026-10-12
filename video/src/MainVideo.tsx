import React from 'react';
import {
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  Img,
  Easing
} from 'remotion';

export const MainVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps; // current time in seconds

  // Helper for Kinetic Typography transitions
  const getKineticTypography = (
    startFrame: number,
    endFrame: number,
    delayFrames: number = 0,
    punch: boolean = true
  ) => {
    const entranceStart = startFrame + delayFrames;
    const entranceDuration = 18; // 0.6s @ 30fps
    const exitStart = endFrame - 15; // 0.5s exit

    // Before entrance
    if (frame < entranceStart) {
      return { opacity: 0, transform: 'translateY(40px) scale(0.85)', filter: 'blur(12px)', display: 'none' };
    }

    // Entrance: Spring overshoot
    if (frame < entranceStart + entranceDuration) {
      const springVal = spring({
        frame: frame - entranceStart,
        fps,
        config: { damping: punch ? 12 : 16, stiffness: 120, mass: 0.9 }
      });
      const opacity = interpolate(frame - entranceStart, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
      const ty = interpolate(springVal, [0, 1], [40, 0]);
      const scale = interpolate(springVal, [0, 1], [0.85, 1]);
      const blur = interpolate(springVal, [0, 1], [10, 0]);

      return {
        opacity,
        transform: `translateY(${ty.toFixed(1)}px) scale(${scale.toFixed(3)})`,
        filter: blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : 'none',
        display: 'flex'
      };
    }

    // Active Phase: Steady & Fixed without drifting
    if (frame < exitStart) {
      return {
        opacity: 1,
        transform: 'translateY(0px) scale(1.0)',
        filter: 'none',
        display: 'flex'
      };
    }

    // Exit Phase: Scale up expansion + motion blur fade out
    if (frame < endFrame) {
      const exitProgress = (frame - exitStart) / (endFrame - exitStart);
      const eased = Math.pow(exitProgress, 2.5);
      const scale = 1.025 + 0.09 * eased;
      const ty = -5 - eased * 35;
      const opacity = Math.max(0, 1 - eased);
      const blur = eased * 12;

      return {
        opacity,
        transform: `translateY(${ty.toFixed(1)}px) scale(${scale.toFixed(3)})`,
        filter: blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : 'none',
        display: 'flex'
      };
    }

    // After exit
    return { opacity: 0, transform: 'translateY(-40px) scale(1.1)', filter: 'blur(12px)', display: 'none' };
  };

  // ----------------- 3D PHONE MOTION -----------------
  let phoneRotY = 0;
  let phoneRotX = 0;
  let phoneScale = 1.0;
  let phoneTy = 0;
  let activeScreen = 'home';
  let seqTapIndex = -1;
  let touchRippleScale = 0;
  let touchRippleOpacity = 0;
  let ringProgress = 0;
  let burstHaloScale = 0;
  let burstHaloOpacity = 0;
  let celebrationBadgeOpacity = 0;
  let celebrationBadgeScale = 0;
  let sheenTx = -150;

  // Scene 1: 0 - 126 frames (0.0s - 4.2s) - 3D Isometric Float
  if (frame < 114) {
    phoneRotY = -12 + Math.sin(t * 1.2) * 1.8;
    phoneRotX = 6 + Math.cos(t * 1.4) * 1.2;
    phoneScale = 0.94;
    phoneTy = Math.sin(t * 1.8) * 8;
    activeScreen = 'home';
  }
  // Transition 1 -> 2: 114 - 135 frames (3.8s - 4.5s)
  else if (frame < 135) {
    const p = interpolate(frame, [114, 135], [0, 1], {
      easing: Easing.bezier(0.25, 1, 0.5, 1),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp'
    });
    phoneRotY = -12 * (1 - p);
    phoneRotX = 6 * (1 - p);
    phoneScale = 0.94 + 0.06 * p;
    phoneTy = 0;
    activeScreen = p > 0.5 ? 'chips' : 'home';
  }
  // Scene 2: 135 - 246 frames (4.5s - 8.2s) - Dual Column Entry & Quick Chip Tap
  else if (frame < 246) {
    phoneRotY = 0;
    phoneRotX = 0;
    phoneScale = 1.0;
    phoneTy = 0;
    activeScreen = 'chips';

    // Tap sequence at 165 - 216 frames (5.5s - 7.2s)
    if (frame >= 165 && frame < 216) {
      const seqP = (frame - 165) / 51;
      seqTapIndex = Math.min(13, Math.floor(seqP * 14));
    }

    // Touch ripple at 171 - 195 frames (5.7s - 6.5s)
    if (frame >= 171 && frame < 195) {
      const ripP = (frame - 171) / 24;
      touchRippleScale = ripP * 3.2;
      touchRippleOpacity = (1 - ripP) * 0.9;
    }

    // Tactile micro-bounce at 174 frames
    if (frame >= 174 && frame < 183) {
      phoneTy = 4;
      phoneScale = 0.99;
    }
  }
  // Transition 2 -> 3: 246 - 276 frames (8.2s - 9.2s) - DOLLY ZOOM
  else if (frame < 276) {
    const p = interpolate(frame, [246, 276], [0, 1], {
      easing: Easing.bezier(0.25, 1, 0.5, 1),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp'
    });
    phoneRotY = 0;
    phoneRotX = 0;
    phoneScale = 1.0 + 0.38 * p;
    phoneTy = -p * 115;
    activeScreen = p > 0.5 ? 'ring' : 'chips';
  }
  // Scene 3: 276 - 390 frames (9.2s - 13.0s) - Activity Ring Draw & Celebration
  else if (frame < 390) {
    phoneRotY = 0;
    phoneRotX = 0;
    phoneScale = 1.38;
    phoneTy = -115;
    activeScreen = 'ring';

    // Ring draw between 282 and 336 frames (9.4s - 11.2s)
    if (frame < 282) {
      ringProgress = 0;
    } else if (frame < 336) {
      ringProgress = interpolate(frame, [282, 336], [0, 1], {
        easing: Easing.bezier(0.16, 1, 0.3, 1)
      });
    } else {
      ringProgress = 1;
    }

    // 100% Closure Burst at 336 - 378 frames (11.2s - 12.6s)
    if (frame >= 336 && frame < 378) {
      const burstP = (frame - 336) / 42;
      burstHaloScale = 0.6 + burstP * 1.8;
      burstHaloOpacity = (1 - Math.pow(burstP, 1.8)) * 0.95;

      const badgeSpring = spring({
        frame: frame - 336,
        fps,
        config: { damping: 12, stiffness: 140 }
      });
      celebrationBadgeScale = badgeSpring;
      celebrationBadgeOpacity = Math.min(1, (frame - 336) / 9);

      if (frame < 345) {
        phoneTy = -115 + Math.sin((frame - 336) * 1.5) * 3;
      }
    } else if (frame >= 378) {
      const fadeP = (frame - 378) / 12;
      celebrationBadgeOpacity = Math.max(0, 1 - fadeP);
    }
  }
  // Transition 3 -> 4: 390 - 414 frames (13.0s - 13.8s) - Pull Back
  else if (frame < 414) {
    const p = interpolate(frame, [390, 414], [0, 1], {
      easing: Easing.bezier(0.25, 1, 0.5, 1),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp'
    });
    phoneRotY = 0;
    phoneRotX = 0;
    phoneScale = 1.38 - 0.38 * p;
    phoneTy = -115 * (1 - p);
    activeScreen = p > 0.5 ? 'home' : 'ring';
  }
  // Scene 4: 414 - 540 frames (13.8s - 18.0s) - Specular Sheen Beam & Final CTA
  else {
    phoneRotY = Math.sin((t - 13.8) * 1.5) * 1.2;
    phoneRotX = 0;
    phoneScale = 1.0;
    phoneTy = Math.sin((t - 13.8) * 1.5) * 4;
    activeScreen = 'home';

    // Specular Sheen sweep across glass at 432 - 486 frames (14.4s - 16.2s)
    if (frame >= 432 && frame < 486) {
      const sheenP = (frame - 432) / 54;
      sheenTx = -150 + sheenP * 400; // -150% to +250%
    }
  }

  // Ring numbers & stroke
  const currentKcal = Math.round(ringProgress * 1650);
  const ringCircumference = 534;
  const strokeDashoffset = (ringCircumference * (1 - ringProgress)).toFixed(1);

  // Background Ambient Orbs
  const orbRedOpacity = frame < 126 ? 0.18 : 0;
  const orbBlueOpacity = interpolate(frame, [0, 126, 258, 402, 540], [0.08, 0.24, 0.15, 0.18, 0.18]);
  const orbGreenOpacity = interpolate(frame, [0, 126, 258, 350, 540], [0.05, 0.12, 0.35, 0.35, 0.18]);

  return (
    <div
      style={{
        width: 1920,
        height: 1080,
        background: '#f5f5f7',
        fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang TC", "Helvetica Neue", Arial, sans-serif',
        color: '#1d1d1f',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* 1. Ambient Background Lighting */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            top: -120,
            left: -100,
            width: 900,
            height: 900,
            borderRadius: '50%',
            filter: 'blur(140px)',
            opacity: orbBlueOpacity,
            background: 'radial-gradient(circle, #0071e3 0%, rgba(0, 113, 227, 0) 70%)'
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: -150,
            right: 80,
            width: 1000,
            height: 1000,
            borderRadius: '50%',
            filter: 'blur(140px)',
            opacity: orbGreenOpacity,
            background: 'radial-gradient(circle, #34c759 0%, rgba(52, 199, 89, 0) 70%)'
          }}
        />
        {orbRedOpacity > 0 && (
          <div
            style={{
              position: 'absolute',
              top: '10%',
              left: '20%',
              width: 600,
              height: 600,
              borderRadius: '50%',
              filter: 'blur(140px)',
              opacity: orbRedOpacity,
              background: 'radial-gradient(circle, #ff3b30 0%, rgba(255, 59, 48, 0) 70%)'
            }}
          />
        )}
        {/* Subtle grid pattern */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: 'radial-gradient(rgba(0, 0, 0, 0.04) 1.5px, transparent 1.5px)',
            backgroundSize: '32px 32px',
            opacity: 0.6
          }}
        />
      </div>

      {/* 2. Main 16:9 Stage */}
      <div style={{ display: 'flex', width: 1920, height: 1080, padding: '80px 120px', position: 'relative', zIndex: 2 }}>
        
        {/* Left Column (46%) */}
        <div style={{ width: '46%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', paddingRight: 40, position: 'relative', zIndex: 10 }}>
          
          {/* Brand Capsule */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 14,
              padding: '10px 22px 10px 14px',
              borderRadius: 9999,
              background: 'rgba(255, 255, 255, 0.9)',
              backdropFilter: 'blur(25px)',
              border: '1px solid rgba(0, 0, 0, 0.08)',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
              width: 'fit-content'
            }}
          >
            <div style={{ width: 40, height: 40, borderRadius: 10, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Img src={staticFile('logo.svg')} style={{ width: '100%', height: '100%' }} />
            </div>
            <span style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em', color: '#1d1d1f' }}>CaloLite 輕卡日記</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#34c759', background: 'rgba(52, 199, 89, 0.12)', padding: '3px 10px', borderRadius: 9999, marginLeft: 6 }}>
              v2.4 PRO
            </span>
          </div>

          {/* Kinetic Typography Stage */}
          <div style={{ position: 'relative', height: 560, display: 'flex', alignItems: 'center' }}>
            
            {/* SCENE 1: 0 - 126 frames */}
            {frame < 126 && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={{ ...getKineticTypography(0, 126, 0, false), display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 18px', borderRadius: 9999, fontSize: 14, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', width: 'fit-content', marginBottom: 22, background: 'rgba(255, 59, 48, 0.12)', color: '#ff3b30', border: '1px solid rgba(255, 59, 48, 0.25)' }}>
                  TRADITIONAL VS CALOLITE
                </div>
                <h1 style={{ ...getKineticTypography(0, 126, 4, true), fontSize: 66, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.12, marginBottom: 22, background: 'linear-gradient(135deg, #c70015 0%, #ff3b30 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  記熱量像在填報稅單？
                </h1>
                <p style={{ ...getKineticTypography(0, 126, 8, false), fontSize: 26, fontWeight: 400, lineHeight: 1.5, color: '#86868b', marginBottom: 32, letterSpacing: '-0.01em' }}>
                  滿螢幕繁雜選單、跳轉廣告、算不完的重量公克...<br />紀錄健康，不該成為生活負擔。
                </p>
                <div style={{ ...getKineticTypography(0, 126, 12, true), display: 'flex', flexDirection: 'column', gap: 14, background: 'rgba(255, 255, 255, 0.88)', border: '1px solid rgba(0, 0, 0, 0.08)', borderRadius: 20, padding: '20px 28px', boxShadow: '0 8px 30px rgba(0, 0, 0, 0.04)', backdropFilter: 'blur(20px)', width: 'fit-content' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 21, color: '#86868b', textDecoration: 'line-through' }}>
                    <span style={{ width: 28, height: 28, borderRadius: '50%', background: '#ff3b30', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700 }}>✕</span>
                    <span>傳統工具：強制登入、多層子頁面、廣告充斥</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 21, color: '#1d1d1f', fontWeight: 600 }}>
                    <span style={{ width: 28, height: 28, borderRadius: '50%', background: '#34c759', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700 }}>✓</span>
                    <span>CaloLite：極簡雙欄速記，3 秒即刻閉環</span>
                  </div>
                </div>
              </div>
            )}

            {/* SCENE 2: 126 - 258 frames */}
            {frame >= 126 && frame < 258 && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={{ ...getKineticTypography(126, 258, 0, false), display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 18px', borderRadius: 9999, fontSize: 14, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', width: 'fit-content', marginBottom: 22, background: 'rgba(0, 113, 227, 0.12)', color: '#0071e3', border: '1px solid rgba(0, 113, 227, 0.25)' }}>
                  3-SECOND FAST ENTRY
                </div>
                <h1 style={{ ...getKineticTypography(126, 258, 4, true), fontSize: 66, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.12, marginBottom: 22, background: 'linear-gradient(135deg, #005bb5 0%, #0071e3 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  極速雙欄輸入<br />3 秒即刻閉環
                </h1>
                <p style={{ ...getKineticTypography(126, 258, 8, false), fontSize: 26, fontWeight: 400, lineHeight: 1.5, color: '#86868b', marginBottom: 32, letterSpacing: '-0.01em' }}>
                  品名、熱量，單手打完收工。<br />智慧歷史記憶自動補全，零思維阻礙。
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ ...getKineticTypography(126, 258, 11, true), display: 'flex', alignItems: 'center', gap: 16, fontSize: 22, fontWeight: 500 }}>
                    <span style={{ width: 32, height: 32, borderRadius: '50%', background: '#0071e3', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 700 }}>⚡</span>
                    <span>智慧自動補全，常吃品項首字秒填</span>
                  </div>
                  <div style={{ ...getKineticTypography(126, 258, 15, true), display: 'flex', alignItems: 'center', gap: 16, fontSize: 22, fontWeight: 500 }}>
                    <span style={{ width: 32, height: 32, borderRadius: '50%', background: '#34c759', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 700 }}>🎯</span>
                    <span>蛋白質目標同步掌握，熱量赤字一目了然</span>
                  </div>
                  <div style={{ ...getKineticTypography(126, 258, 19, true), display: 'flex', alignItems: 'center', gap: 16, fontSize: 22, fontWeight: 500 }}>
                    <span style={{ width: 32, height: 32, borderRadius: '50%', background: '#1d1d1f', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 700 }}>📱</span>
                    <span>44px 原生手勢熱區，通勤單手輕鬆速記</span>
                  </div>
                </div>
              </div>
            )}

            {/* SCENE 3: 258 - 402 frames */}
            {frame >= 258 && frame < 402 && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={{ ...getKineticTypography(258, 402, 0, false), display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 18px', borderRadius: 9999, fontSize: 14, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', width: 'fit-content', marginBottom: 22, background: 'rgba(52, 199, 89, 0.14)', color: '#28a745', border: '1px solid rgba(52, 199, 89, 0.28)' }}>
                  APPLE ACTIVITY RING
                </div>
                <h1 style={{ ...getKineticTypography(258, 402, 4, true), fontSize: 66, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.12, marginBottom: 22, background: 'linear-gradient(135deg, #1d1d1f 30%, #28a745 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  Apple 經典能量環<br />圓滿閉環的自律成就
                </h1>
                <p style={{ ...getKineticTypography(258, 402, 8, false), fontSize: 26, fontWeight: 400, lineHeight: 1.5, color: '#86868b', marginBottom: 32, letterSpacing: '-0.01em' }}>
                  每一次輕觸快捷標籤，圓環即時滑順閉合。<br />視覺化的成就回饋，讓自律成為每天的享受。
                </p>
                <div style={{ ...getKineticTypography(258, 402, 12, true), display: 'flex', alignItems: 'center', gap: 24, background: 'rgba(255, 255, 255, 0.9)', border: '1px solid rgba(52, 199, 89, 0.25)', borderRadius: 22, padding: '20px 30px', boxShadow: '0 10px 35px rgba(52, 199, 89, 0.12)', width: 'fit-content' }}>
                  <div style={{ fontSize: 44, fontWeight: 800, color: '#34c759', letterSpacing: '-0.03em' }}>
                    {currentKcal.toLocaleString()}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', fontSize: 17, color: '#86868b' }}>
                    <b style={{ color: '#1d1d1f', fontSize: 19 }}>今日已攝取 (kcal)</b>
                    <span>剩餘額度 +350 kcal 完美赤字</span>
                  </div>
                </div>
              </div>
            )}

            {/* SCENE 4: 402 - 540 frames */}
            {frame >= 402 && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={{ ...getKineticTypography(402, 540, 0, false), display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 18px', borderRadius: 9999, fontSize: 14, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', width: 'fit-content', marginBottom: 22, background: 'rgba(29, 29, 31, 0.08)', color: '#1d1d1f', border: '1px solid rgba(29, 29, 31, 0.18)' }}>
                  LOCAL-FIRST & CLOUD SYNC
                </div>
                <h1 style={{ ...getKineticTypography(402, 540, 4, true), fontSize: 66, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.12, marginBottom: 22, color: '#1d1d1f' }}>
                  無廣告。無干擾。<br />回歸生活本質。
                </h1>
                <p style={{ ...getKineticTypography(402, 540, 8, false), fontSize: 26, fontWeight: 400, lineHeight: 1.5, color: '#86868b', marginBottom: 32, letterSpacing: '-0.01em' }}>
                  資料留在您的裝置本機，離線隨開即記。<br />需要時，一鍵無縫雲端跨裝置同步。
                </p>
                <div style={{ ...getKineticTypography(402, 540, 12, true), display: 'flex', alignItems: 'center', gap: 18, background: '#1d1d1f', color: '#fff', padding: '16px 34px', borderRadius: 9999, fontSize: 22, fontWeight: 600, width: 'fit-content', boxShadow: '0 8px 30px rgba(0, 0, 0, 0.18)' }}>
                  <span style={{ width: 30, height: 30, borderRadius: '50%', background: '#34c759', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 16 }}>✦</span>
                  <span>即刻體驗：next-calo-lite.vercel.app</span>
                </div>
              </div>
            )}

          </div>

          {/* Bottom Timeline Indicator */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 20, borderTop: '1px solid rgba(0, 0, 0, 0.08)' }}>
            <div style={{ width: 320, height: 5, background: 'rgba(0, 0, 0, 0.08)', borderRadius: 9999, overflow: 'hidden', position: 'relative' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: `${(frame / durationInFrames) * 100}%`, background: 'linear-gradient(90deg, #0071e3, #34c759)', borderRadius: 9999 }} />
            </div>
            <span style={{ fontSize: 14, fontWeight: 500, color: '#86868b' }}>
              FRAME {frame}/{durationInFrames} ｜ REMOTION 30FPS PURE CODE
            </span>
          </div>

        </div>

        {/* Right Column: 3D Phone Chassis (54%) */}
        <div style={{ width: '54%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', perspective: 2000 }}>
          
          <div
            style={{
              position: 'relative',
              width: 440,
              height: 900,
              transformStyle: 'preserve-3d',
              transform: `translateY(${phoneTy.toFixed(1)}px) rotateY(${phoneRotY.toFixed(1)}deg) rotateX(${phoneRotX.toFixed(1)}deg) scale(${phoneScale.toFixed(3)})`
            }}
          >
            {/* Diffused Floor Shadow */}
            <div
              style={{
                position: 'absolute',
                bottom: -40,
                left: '8%',
                width: '84%',
                height: 70,
                background: 'radial-gradient(ellipse at center, rgba(0, 0, 0, 0.28) 0%, rgba(0, 0, 0, 0) 70%)',
                filter: 'blur(24px)',
                transform: 'translateZ(-80px)',
                pointerEvents: 'none'
              }}
            />

            {/* iPhone 16 Pro Chassis Body */}
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                borderRadius: 56,
                background: '#1c1c1e',
                padding: 12,
                boxShadow: '0 0 0 1px rgba(255, 255, 255, 0.15) inset, 0 25px 65px rgba(0, 0, 0, 0.28), 0 10px 25px rgba(0, 0, 0, 0.15)',
                overflow: 'hidden'
              }}
            >
              {/* Metal perimeter bezel */}
              <div style={{ position: 'absolute', inset: 0, borderRadius: 56, border: '3.5px solid #3a3a3c', pointerEvents: 'none', zIndex: 50 }} />
              {/* Dynamic Island */}
              <div style={{ position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)', width: 108, height: 26, background: '#000', borderRadius: 16, zIndex: 40, boxShadow: '0 2px 6px rgba(0,0,0,0.4)' }} />

              {/* Screen Viewport */}
              <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 46, overflow: 'hidden', background: '#f5f5f7' }}>
                
                {/* Screen Layers - 100% intact and complete, shifted safely down without cropping */}
                {activeScreen === 'home' && (
                  <Img
                    src={staticFile('screen-home-mobile.png')}
                    style={{
                      position: 'absolute',
                      top: 48,
                      left: 0,
                      width: '100%',
                      height: 'auto'
                    }}
                  />
                )}
                {activeScreen === 'chips' && (
                  seqTapIndex >= 0 ? (
                    <Img
                      src={staticFile(`seq-quick-chip-tap/${String(seqTapIndex + 1).padStart(4, '0')}.jpg`)}
                      style={{
                        position: 'absolute',
                        top: 48,
                        left: 0,
                        width: '100%',
                        height: 'auto'
                      }}
                    />
                  ) : (
                    <Img
                      src={staticFile('screen-quick-chips.png')}
                      style={{
                        position: 'absolute',
                        top: 48,
                        left: 0,
                        width: '100%',
                        height: 'auto'
                      }}
                    />
                  )
                )}
                {activeScreen === 'ring' && (
                  <Img
                    src={staticFile('screen-activity-ring.png')}
                    style={{
                      position: 'absolute',
                      top: 48,
                      left: 0,
                      width: '100%',
                      height: 'auto'
                    }}
                  />
                )}

                {/* Touch Ripple Wave */}
                {touchRippleOpacity > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 660,
                      left: 100,
                      width: 50,
                      height: 50,
                      borderRadius: '50%',
                      background: 'radial-gradient(circle, rgba(0, 113, 227, 0.45) 0%, rgba(0, 113, 227, 0) 70%)',
                      border: '2px solid rgba(0, 113, 227, 0.8)',
                      transform: `translate(-50%, -50%) scale(${touchRippleScale.toFixed(2)})`,
                      opacity: touchRippleOpacity,
                      zIndex: 25,
                      pointerEvents: 'none'
                    }}
                  />
                )}

                {/* Specular Light Sheen Beam */}
                {frame >= 432 && frame < 486 && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: -100,
                      background: 'linear-gradient(115deg, transparent 35%, rgba(255, 255, 255, 0.6) 48%, rgba(255, 255, 255, 0.85) 50%, rgba(255, 255, 255, 0.6) 52%, transparent 65%)',
                      transform: `translateX(${sheenTx.toFixed(1)}%) rotate(15deg)`,
                      pointerEvents: 'none',
                      zIndex: 45
                    }}
                  />
                )}

              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
