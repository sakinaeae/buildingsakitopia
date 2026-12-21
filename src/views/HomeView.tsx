import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Language, PageRoute } from '../types';
import { SakitopiaLogo } from '../components/SakitopiaLogo';
import { FOLDER_CYCLE_FRAMES } from '../data/folderPalette';

interface HomeViewProps {
  onNavigate: (route: PageRoute) => void;
  lang: Language;
  autoRedirect?: boolean;
  onIntroComplete?: () => void;
}

const FOLDER_COLORS = FOLDER_CYCLE_FRAMES.map((f) => f.color);
const RIPPLE_COLORS = FOLDER_COLORS.slice(0, 5);
const RIPPLE_START_MS = 760;
const RIPPLE_STEP_MS = 260;

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  lang,
  onIntroComplete,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const [exiting, setExiting] = useState(false);
  const [showScrollHint, setShowScrollHint] = useState(false);
  const [rippleOrigin, setRippleOrigin] = useState<{ x: number; y: number } | null>(null);
  // Lock dot color index directly to each expanding ripple wave so they match 100%
  const [dotFrameIdx, setDotFrameIdx] = useState<number | undefined>(0);
  const enteringRef = useRef(false);
  const touchStartYRef = useRef<number | null>(null);

  const handleEnter = useCallback(() => {
    if (enteringRef.current) return;
    enteringRef.current = true;
    setExiting(true);

    // Match the exact duration of the silky CSS exit fade before mounting Work
    window.setTimeout(() => {
      if (onIntroComplete) {
        onIntroComplete();
      } else {
        onNavigate('youtube');
      }
    }, 460);
  }, [onIntroComplete, onNavigate]);

  // Measure the exact center of the "i" dot so concentric ripples radiate directly from it
  useLayoutEffect(() => {
    const measureDot = () => {
      const root = rootRef.current;
      const dot = dotRef.current;
      if (!root || !dot) return;
      const rootRect = root.getBoundingClientRect();
      const dotRect = dot.getBoundingClientRect();
      setRippleOrigin({
        x: dotRect.left - rootRect.left + dotRect.width * 0.5,
        y: dotRect.top - rootRect.top + dotRect.height * 0.16,
      });
    };

    measureDot();
    const raf = requestAnimationFrame(measureDot);
    window.addEventListener('resize', measureDot);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measureDot);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.add('intro');

    const startPlay = requestAnimationFrame(() => {
      document.documentElement.classList.add('playing');
    });

    const timer = setTimeout(() => {
      document.documentElement.classList.remove('intro', 'playing');
      document.documentElement.classList.add('loaded');
    }, 2200);

    // Sync the dot's color to the exact millisecond each solid ripple bursts out from it
    const syncTimers: number[] = [];
    FOLDER_COLORS.forEach((_, idx) => {
      const t = window.setTimeout(() => {
        setDotFrameIdx(idx);
      }, RIPPLE_START_MS + idx * RIPPLE_STEP_MS);
      syncTimers.push(t);
    });

    // After the final cream wipe finishes, let the dot gently keep cycling on its own
    const releaseTimer = window.setTimeout(() => {
      setDotFrameIdx(undefined);
    }, RIPPLE_START_MS + RIPPLE_COLORS.length * RIPPLE_STEP_MS + 450);
    syncTimers.push(releaseTimer);

    // Subtly reveal the "scroll ↓" cue right after the welcome ripples settle
    const hintTimer = window.setTimeout(() => {
      setShowScrollHint(true);
    }, 1250);

    return () => {
      cancelAnimationFrame(startPlay);
      clearTimeout(timer);
      clearTimeout(hintTimer);
      syncTimers.forEach((id) => window.clearTimeout(id));
      document.documentElement.classList.remove('intro', 'playing', 'loaded');
    };
  }, []);

  // Scroll down (wheel, touch swipe up, or ArrowDown/PageDown/Space) to transition one-way into Work
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 14) {
        e.preventDefault();
        handleEnter();
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (touchStartYRef.current === null) return;
      const currentY = e.touches[0]?.clientY ?? touchStartYRef.current;
      if (touchStartYRef.current - currentY > 28) {
        touchStartYRef.current = null;
        handleEnter();
      }
    };

    const onTouchEnd = () => {
      touchStartYRef.current = null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleEnter();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleEnter]);

  return (
    <main
      className={`home-root relative overflow-hidden ${exiting ? 'saki-home-exiting' : ''}`}
      ref={rootRef}
      id="home-root"
    >
      {/* Original concentric outline pond ripples (crisp vector SVG so they never pixelate) */}
      {rippleOrigin && (
        <svg
          className="saki-ripple-svg"
          width="2200"
          height="2200"
          viewBox="-1100 -1100 2200 2200"
          style={{
            left: `${rippleOrigin.x}px`,
            top: `${rippleOrigin.y}px`,
          }}
          aria-hidden="true"
        >
          {RIPPLE_COLORS.map((color, idx) => {
            const begin = `${((RIPPLE_START_MS + idx * RIPPLE_STEP_MS) / 1000).toFixed(2)}s`;
            return (
              <circle
                key={`ripple-${color}-${idx}`}
                cx="0"
                cy="0"
                r="14"
                fill="none"
                stroke={color}
                strokeWidth="6"
                opacity="0"
              >
                <animate
                  attributeName="r"
                  from="14"
                  to="860"
                  dur="1.95s"
                  begin={begin}
                  fill="freeze"
                  calcMode="spline"
                  keySplines="0.16 0.84 0.34 1"
                  keyTimes="0;1"
                />
                <animate
                  attributeName="stroke-width"
                  values="8;4;1.2"
                  dur="1.95s"
                  begin={begin}
                  fill="freeze"
                />
                <animate
                  attributeName="opacity"
                  values="0;0.92;0.55;0"
                  keyTimes="0;0.06;0.45;1"
                  dur="1.95s"
                  begin={begin}
                  fill="freeze"
                />
              </circle>
            );
          })}
        </svg>
      )}

      {/* Lightweight GPU opacity wash for a silky-smooth transition into Work */}
      <div
        className={`saki-exit-wash ${exiting ? 'is-active' : ''}`}
        aria-hidden="true"
      />

      <div className="home-center relative z-10 flex flex-col items-center justify-center">
        {/* Line 1: "welcome to" headline */}
        <h1
          className="home-title m-0"
          aria-label="welcome to sakitopia"
          style={{ fontSize: 'clamp(36px, 6.2vw, 88px)', lineHeight: 0.92 }}
        >
          <span className="line">
            <span className="word">
              <span className="letter" style={{ animationDelay: '0s' }}>w</span>
              <span className="letter" style={{ animationDelay: '0.045s' }}>e</span>
              <span className="letter" style={{ animationDelay: '0.09s' }}>l</span>
              <span className="letter" style={{ animationDelay: '0.135s' }}>c</span>
              <span className="letter" style={{ animationDelay: '0.18s' }}>o</span>
              <span className="letter" style={{ animationDelay: '0.225s' }}>m</span>
              <span className="letter" style={{ animationDelay: '0.27s' }}>e</span>
            </span>
            <span className="letter space">&nbsp;</span>
            <span className="word">
              <span className="letter" style={{ animationDelay: '0.33s' }}>t</span>
              <span className="letter" style={{ animationDelay: '0.375s' }}>o</span>
            </span>
          </span>
        </h1>

        {/* Line 2: Lowercase "sakitopia" logo with wave/bump letters + falling, ripple-synced dot */}
        <div
          className="leading-none"
          style={{
            fontSize: 'clamp(60px, 15.2vw, 206px)',
            marginTop: '0.02em',
          }}
        >
          <SakitopiaLogo
            className="text-[#171717]"
            animateDot
            frameIdxOverride={dotFrameIdx}
            animateLetters
            letterDelayStart={0.44}
            dropDot
            followHover={!exiting}
            dotRef={dotRef}
          />
        </div>
      </div>

      {/* Minimal subtle scroll indicator anchored gently near bottom center */}
      <button
        type="button"
        onClick={handleEnter}
        className={`absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 text-[11.5px] font-bold lowercase tracking-[0.1em] text-[#171717]/60 hover:text-[#171717] transition-all duration-500 ease-out ${
          showScrollHint && !exiting
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
        style={{ fontFamily: "'Montserrat', system-ui, -apple-system, sans-serif" }}
        aria-label={lang === 'fr' ? 'Défiler vers les projets' : 'Scroll to view work'}
      >
        <span>scroll</span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-bounce"
          aria-hidden="true"
        >
          <path d="M12 5v14" />
          <path d="m19 12-7 7-7-7" />
        </svg>
      </button>
    </main>
  );
};
