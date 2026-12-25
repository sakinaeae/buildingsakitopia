import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import type { Client, Language, PageRoute } from '../types';
import { SakitopiaLogo } from '../components/SakitopiaLogo';
import { IntroStatement } from '../components/IntroStatement';
import { WorkFoldersView } from './WorkFoldersView';

interface HomeViewProps {
  onNavigate: (route: PageRoute) => void;
  lang: Language;
  clients: Client[];
  onOpenVideo: (url: string, title?: string, role?: string, desc?: string, photos?: string[]) => void;
  onRippleComplete?: () => void;
  onPourCompleteChange?: (complete: boolean) => void;
  initialSection?: 'hero' | 'work';
}

interface LayoutMetrics {
  gap: number;
  pullUp: number;
  trackHeight: number;
  pourEndProgress: number;
}

const PAGE_BEIGE = '#fafaf7';
/**
 * One connected sequence: the "welcome to sakitopia" hero IS a notebook
 * page from the moment the site loads (yellow page, spiral binding holes
 * down the spine, faint ruled lines), and scrolling turns that same page:
 * a curl fold sweeps right-to-left, the paper back (bright, ruled) shows
 * as the folded flap, revealing the PAGE_BEIGE folders ground underneath.
 * No intro circles/flood. Same scroll length, spring, header threshold.
 */
const PAGE_FRONT = '#E9F072';
const PAPER_BACK = '#fffdf6';
// Spiral binding holes down the spine edge, drawn as a repeating
// radial-gradient strip so no extra DOM nodes are needed.
const BINDING_HOLES =
  'radial-gradient(circle at 16px 50%, rgba(23,23,23,0.30) 0 4.5px, rgba(255,255,255,0.55) 5.5px, transparent 7px)';
const RULED_LINES_FRONT =
  'repeating-linear-gradient(to bottom, transparent 0 35px, rgba(23,23,23,0.055) 35px 36px)';
const RULED_LINES_BACK =
  'repeating-linear-gradient(to bottom, transparent 0 35px, rgba(70,90,140,0.16) 35px 36px)';

export const HomeView: React.FC<HomeViewProps> = ({
  lang,
  clients,
  onOpenVideo,
  onRippleComplete,
  onPourCompleteChange,
  initialSection = 'hero',
}) => {
  const isDirectWork = initialSection === 'work';
  const prefersReduced = Boolean(useReducedMotion());
  const trackRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const followWrapRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLHeadingElement>(null);
  const line2Ref = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const frontShadeRef = useRef<HTMLDivElement>(null);
  const pageShadowRef = useRef<HTMLDivElement>(null);
  const foldEdgeRef = useRef<HTMLDivElement>(null);

  const [layoutMetrics, setLayoutMetrics] = useState<LayoutMetrics | null>(null);
  const [hasScrolled, setHasScrolled] = useState(isDirectWork);

  const pointerTargetRef = useRef({ x: 0, y: 0, active: false });
  const pointerStateRef = useRef({ rx: 0, ry: 0, lift: 0 });
  const hasFollowedRef = useRef(false);
  const pourEndProgressRef = useRef(0.62);
  const pourCompleteRef = useRef(prefersReduced || isDirectWork);
  const onPourCompleteChangeRef = useRef(onPourCompleteChange);
  onPourCompleteChangeRef.current = onPourCompleteChange;
  const onRippleCompleteRef = useRef(onRippleComplete);
  onRippleCompleteRef.current = onRippleComplete;

  // No intro animation to wait for: hero page is simply there on load,
  // so the header/footer readiness signal fires immediately.
  useEffect(() => {
    document.documentElement.classList.remove('intro', 'playing');
    document.documentElement.classList.add('loaded');
    onRippleCompleteRef.current?.();
    if (prefersReduced || isDirectWork) {
      pourCompleteRef.current = true;
      onPourCompleteChangeRef.current?.(true);
    }
  }, [prefersReduced, isDirectWork]);

  // When initialSection is 'work', scroll straight to the work section once layout is ready
  useLayoutEffect(() => {
    if (isDirectWork) {
      const raf = requestAnimationFrame(() => {
        const el = introRef.current || document.getElementById('work-folders-section');
        if (el) {
          const top = Math.max(0, window.scrollY + el.getBoundingClientRect().top - 96);
          window.scrollTo({ top, behavior: 'auto' });
        }
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [isDirectWork]);

  // Measure exact tight symmetric gap between "welcome to sakitopia", intro, and folder 1
  useLayoutEffect(() => {
    let active = true;

    const measureLayout = () => {
      if (!active) return;
      const hero = heroRef.current;
      const wordmark = followWrapRef.current;
      if (!hero) return;

      const heroRect = hero.getBoundingClientRect();
      const vh = heroRect.height || window.innerHeight;

      if (wordmark && vh > 0) {
        const wordmarkH = wordmark.offsetHeight || wordmark.getBoundingClientRect().height;
        // Tight symmetric distance above and below the intro paragraph (~44-48px)
        const gap = Math.round(Math.max(36, Math.min(48, vh * 0.05)));
        const heroBottomEmpty = Math.max(0, vh * 0.5 - wordmarkH * 0.5);
        const pullUp = Math.max(0, Math.round(heroBottomEmpty - gap));
        const pourScrollPx = Math.round(vh * 0.44);
        const trackHeight = Math.round(vh + pullUp + pourScrollPx);
        const stickyTravel = Math.max(1, trackHeight - vh);
        const pourEndProgress = Math.max(0.35, Math.min(0.88, pourScrollPx / stickyTravel));

        pourEndProgressRef.current = pourEndProgress;
        setLayoutMetrics({ gap, pullUp, trackHeight, pourEndProgress });
      }
    };

    measureLayout();
    const raf = requestAnimationFrame(measureLayout);
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(measureLayout).catch(() => {});
    }
    window.addEventListener('resize', measureLayout);
    return () => {
      active = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measureLayout);
    };
  }, []);

  // Fade away scroll cue immediately on scroll
  useEffect(() => {
    const onScroll = () => {
      setHasScrolled(window.scrollY > 18);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const { scrollYProgress: rawPourProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });
  // Slightly softer, heavier spring: the page turn glides and settles
  // instead of snapping to the scroll position. Scroll length and the
  // header-appears threshold are unchanged.
  const smoothPour = useSpring(rawPourProgress, {
    stiffness: 205,
    damping: 33,
    mass: 0.34,
  });

  // 60fps follow-text 3D tracking + scroll-driven notebook page turn
  useEffect(() => {
    if (prefersReduced) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const p = Math.max(0, Math.min(1, smoothPour.get()));
      const pourRatio = Math.max(0, Math.min(1, p / pourEndProgressRef.current));

      // --- 1. Follow-text 3D gaze + lingering soft lifted shadow ---
      // Only while the page is still flat at rest.
      const active = pourRatio < 0.02;
      const pointer = pointerTargetRef.current;
      const textLerp = 1 - Math.exp(-dt * 8.5);

      const targetRy = active && pointer.active ? pointer.x * 16 : 0;
      const targetRx = active && pointer.active ? -pointer.y * 13 : 0;
      const targetLift = hasFollowedRef.current ? 1 : 0;

      const state = pointerStateRef.current;
      state.rx += (targetRx - state.rx) * textLerp;
      state.ry += (targetRy - state.ry) * textLerp;
      state.lift += (targetLift - state.lift) * (1 - Math.exp(-dt * 4.2));

      if (followWrapRef.current) {
        followWrapRef.current.style.transform = `perspective(920px) rotateX(${state.rx.toFixed(2)}deg) rotateY(${state.ry.toFixed(2)}deg)`;
      }

      if (line1Ref.current) {
        const tx = state.ry * 0.72;
        const ty = -state.rx * 0.52;
        const sx = -state.ry * 0.85;
        const sy = 10 + state.rx * 0.65;
        const a1 = (0.19 * state.lift).toFixed(3);
        const a2 = (0.11 * state.lift).toFixed(3);
        line1Ref.current.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 24px)`;
        line1Ref.current.style.textShadow =
          state.lift > 0.02
            ? `${sx.toFixed(1)}px ${sy.toFixed(1)}px 22px rgba(23,23,23,${a1}), ${(sx * 0.45).toFixed(1)}px ${(sy * 0.45).toFixed(1)}px 8px rgba(23,23,23,${a2})`
            : 'none';
      }

      if (line2Ref.current) {
        const tx = state.ry * 1.15;
        const ty = -state.rx * 0.8;
        const sx = -state.ry * 1.05;
        const sy = 14 + state.rx * 0.75;
        const a1 = (0.22 * state.lift).toFixed(3);
        const a2 = (0.12 * state.lift).toFixed(3);
        line2Ref.current.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 44px)`;
        line2Ref.current.style.filter =
          state.lift > 0.02
            ? `drop-shadow(${sx.toFixed(1)}px ${sy.toFixed(1)}px 20px rgba(23,23,23,${a1})) drop-shadow(${(sx * 0.4).toFixed(1)}px ${(sy * 0.4).toFixed(1)}px 6px rgba(23,23,23,${a2}))`
            : 'none';
      }

      // --- 2. Notebook page turn (curl fold sweeping right-to-left) ---
      // Smoothstep easing so the page lifts gently, swings through the
      // middle, and settles. The fold line travels across the hero; the
      // front is clipped behind it and the paper back shows as the flap.
      const eased = pourRatio * pourRatio * (3 - 2 * pourRatio);
      const swing = Math.sin(eased * Math.PI); // 0 at rest, 1 mid-turn
      const W = heroRef.current?.clientWidth || window.innerWidth;
      const foldX = (1 - eased) * W;
      const slant = 34 * swing;
      const foldTop = foldX + slant;
      const foldBottom = foldX - slant;
      const flapW = Math.max(0, Math.min(W - foldX, foldX));
      const flapRight = Math.min(W, foldX + flapW);
      const flapInsetY = swing * 44;

      if (frontRef.current) {
        frontRef.current.style.clipPath =
          eased <= 0.001
            ? 'none'
            : `polygon(0 0, ${foldTop.toFixed(1)}px 0, ${foldBottom.toFixed(1)}px 100%, 0 100%)`;
      }
      if (backRef.current) {
        const back = backRef.current;
        back.style.clipPath =
          flapW <= 0.5
            ? 'polygon(0 0, 0 0, 0 0, 0 0)'
            : `polygon(${foldTop.toFixed(1)}px 0, ${flapRight.toFixed(1)}px ${flapInsetY.toFixed(1)}px, ${flapRight.toFixed(1)}px calc(100% - ${flapInsetY.toFixed(1)}px), ${foldBottom.toFixed(1)}px 100%)`;
        // Shading + binding holes travel with the flap.
        back.style.backgroundSize = `${Math.max(1, flapW).toFixed(1)}px 100%, 34px 56px, 100% 100%`;
        back.style.backgroundPosition = `${foldX.toFixed(1)}px 0, ${(foldX + 4).toFixed(1)}px 18px, 0 0`;
      }
      if (frontShadeRef.current) {
        const shade = frontShadeRef.current;
        shade.style.opacity = (swing * 0.9).toFixed(3);
        shade.style.backgroundSize = `${Math.max(1, W * 0.34).toFixed(1)}px 100%`;
        shade.style.backgroundPosition = `${(foldX - W * 0.34).toFixed(1)}px 0`;
      }
      // Shadow the flap casts on the revealed ground to its right.
      if (pageShadowRef.current) {
        pageShadowRef.current.style.opacity = (swing * 0.55).toFixed(3);
        pageShadowRef.current.style.transform = `translateX(${flapRight.toFixed(1)}px)`;
      }
      // Bright page edge along the fold line.
      if (foldEdgeRef.current) {
        foldEdgeRef.current.style.opacity = (swing * 0.85).toFixed(3);
        foldEdgeRef.current.style.transform =
          `translateX(${foldX.toFixed(1)}px) rotate(${(-slant / Math.max(1, W) * 14).toFixed(2)}deg)`;
      }

      // Notify header visibility only once the page has completely turned (with hysteresis)
      const shouldShowHeader = pourCompleteRef.current
        ? pourRatio >= 0.92
        : pourRatio >= 0.985;
      if (shouldShowHeader !== pourCompleteRef.current) {
        pourCompleteRef.current = shouldShowHeader;
        onPourCompleteChangeRef.current?.(shouldShowHeader);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [prefersReduced, smoothPour]);

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = heroRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    pointerTargetRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
      active: true,
    };
    hasFollowedRef.current = true;
  };

  const handleHeroPointerLeave = () => {
    pointerTargetRef.current.active = false;
  };

  const scrollToIntro = () => {
    const introEl = introRef.current;
    if (!introEl) return;
    const rect = introEl.getBoundingClientRect();
    const targetY = window.scrollY + rect.top - window.innerHeight * 0.25;
    window.scrollTo({ top: Math.max(0, targetY), behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  const scrollToFolders = () => {
    const el = document.getElementById('work-folders-section');
    if (!el) return;
    const top = Math.max(0, window.scrollY + el.getBoundingClientRect().top - 108);
    window.scrollTo({ top, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  const { scrollYProgress: introScroll } = useScroll({
    target: introRef,
    offset: ['start end', 'end start'],
  });
  const introOpacity = useTransform(introScroll, [0, 0.18, 0.92, 1], [0.4, 1, 1, 0.9]);

  const heroContent = (
    <>
      {/* "welcome to sakitopia" — crisp and selectable at rest */}
      <div
        className="home-center flex flex-col items-center justify-center"
        style={{ zIndex: 4 }}
      >
        <div
          ref={followWrapRef}
          className="flex flex-col items-center justify-center will-change-transform"
          style={{ transformStyle: 'preserve-3d' }}
        >
          <h1
            ref={line1Ref}
            className="home-title m-0 will-change-transform"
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

          <div
            ref={line2Ref}
            className="leading-none will-change-transform"
            style={{
              fontSize: 'clamp(60px, 15.2vw, 206px)',
              marginTop: '0.02em',
            }}
          >
            <SakitopiaLogo
              className="text-[#171717]"
              animateDot
              animateLetters
              letterDelayStart={0.44}
              dropDot={!prefersReduced}
              followHover
            />
          </div>
        </div>
      </div>

      {/* Scroll cue — fades out immediately on scroll */}
      <button
        type="button"
        onClick={scrollToIntro}
        className={`absolute bottom-8 left-1/2 -translate-x-1/2 z-[5] flex flex-col items-center gap-1.5 text-[11.5px] font-bold lowercase tracking-[0.1em] text-[#171717]/65 hover:text-[#171717] transition-all duration-500 ease-out cursor-pointer ${
          !hasScrolled
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
        style={{ fontFamily: "'Montserrat', system-ui, -apple-system, sans-serif" }}
        aria-label={lang === 'fr' ? 'Défiler vers les projets' : 'Scroll down'}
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
          className={prefersReduced ? '' : 'animate-bounce'}
          aria-hidden="true"
        >
          <path d="M12 5v14" />
          <path d="m19 12-7 7-7-7" />
        </svg>
      </button>
    </>
  );

  return (
    <main className="relative w-full" id="home-main" style={{ backgroundColor: PAGE_BEIGE }}>
      {/* 1. Pinned Hero Track: welcome notebook page -> scroll turns the
          same page around its spine -> beige ground -> tight handoff to intro */}
      <div
        ref={trackRef}
        className="relative w-full"
        style={{
          backgroundColor: PAGE_BEIGE,
          height: prefersReduced
            ? undefined
            : layoutMetrics
            ? `${layoutMetrics.trackHeight}px`
            : '175svh',
        }}
      >
        <section
          className="home-root"
          ref={heroRef}
          id="home-root"
          onPointerMove={handleHeroPointerMove}
          onPointerLeave={handleHeroPointerLeave}
          style={{
            position: prefersReduced ? 'relative' : 'sticky',
            top: prefersReduced ? undefined : 0,
            overflow: 'hidden',
            backgroundColor: PAGE_BEIGE,
          }}
        >
          {prefersReduced ? (
            <div className="absolute inset-0 overflow-hidden" style={{ backgroundColor: PAGE_FRONT }}>
              <div
                className="pointer-events-none absolute inset-0"
                style={{ backgroundImage: RULED_LINES_FRONT }}
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-y-0 left-0"
                style={{
                  width: '34px',
                  backgroundImage: BINDING_HOLES,
                  backgroundSize: '34px 56px',
                  backgroundRepeat: 'repeat-y',
                  backgroundPosition: '0 18px',
                }}
                aria-hidden="true"
              />
              {heroContent}
            </div>
          ) : (
            <>
              {/* Shadow the flap casts on the revealed ground */}
              <div
                ref={pageShadowRef}
                className="pointer-events-none absolute inset-y-0 left-0 will-change-transform"
                style={{
                  zIndex: 1,
                  width: '150px',
                  opacity: 0,
                  background:
                    'linear-gradient(to right, rgba(23,23,23,0.34) 0%, rgba(23,23,23,0.12) 45%, rgba(23,23,23,0) 100%)',
                }}
                aria-hidden="true"
              />

              {/* Back of page as the folded flap: bright paper, ruled
                  lines, binding holes + curl shading travel with fold */}
              <div
                ref={backRef}
                className="pointer-events-none absolute inset-0"
                style={{
                  zIndex: 3,
                  backgroundColor: PAPER_BACK,
                  backgroundImage: `linear-gradient(to right, rgba(23,23,23,0.30) 0%, rgba(23,23,23,0.06) 26%, rgba(255,255,255,0.25) 72%, rgba(23,23,23,0.14) 100%), ${BINDING_HOLES}, ${RULED_LINES_BACK}`,
                  backgroundRepeat: 'no-repeat, repeat-y, repeat',
                  clipPath: 'polygon(0 0, 0 0, 0 0, 0 0)',
                }}
                aria-hidden="true"
              />

              {/* Front of page: yellow, binding holes, faint ruled lines,
                  welcome content — clipped behind the travelling fold */}
              <div
                ref={frontRef}
                className="absolute inset-0 overflow-hidden"
                style={{ zIndex: 2, backgroundColor: PAGE_FRONT }}
              >
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{ backgroundImage: RULED_LINES_FRONT }}
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute inset-y-0 left-0"
                  style={{
                    width: '34px',
                    backgroundImage: BINDING_HOLES,
                    backgroundSize: '34px 56px',
                    backgroundRepeat: 'repeat-y',
                    backgroundPosition: '0 18px',
                  }}
                  aria-hidden="true"
                />
                {/* Spine crease */}
                <div
                  className="pointer-events-none absolute inset-y-0 left-0"
                  style={{
                    width: '46px',
                    background:
                      'linear-gradient(to right, rgba(23,23,23,0.14), rgba(23,23,23,0) 100%)',
                  }}
                  aria-hidden="true"
                />
                {heroContent}
                {/* Curl shading travelling with the fold */}
                <div
                  ref={frontShadeRef}
                  className="pointer-events-none absolute inset-0"
                  style={{
                    zIndex: 6,
                    opacity: 0,
                    backgroundImage:
                      'linear-gradient(to right, rgba(23,23,23,0) 0%, rgba(23,23,23,0.05) 55%, rgba(255,255,255,0.20) 86%, rgba(23,23,23,0.22) 100%)',
                    backgroundRepeat: 'no-repeat',
                  }}
                  aria-hidden="true"
                />
              </div>

              {/* Bright page edge along the fold line */}
              <div
                ref={foldEdgeRef}
                className="pointer-events-none absolute inset-y-0 left-0 will-change-transform"
                style={{
                  zIndex: 4,
                  width: '3px',
                  opacity: 0,
                  background:
                    'linear-gradient(to bottom, rgba(255,255,255,0.0), rgba(255,255,255,0.85) 18%, rgba(255,255,255,0.85) 82%, rgba(255,255,255,0))',
                  boxShadow: '0 0 14px rgba(23,23,23,0.25)',
                }}
                aria-hidden="true"
              />
            </>
          )}
        </section>
      </div>

      {/* 2. Intro paragraph tightly placed right after "welcome to sakitopia" (equidistant to folder 1 below) */}
      <motion.section
        ref={introRef}
        id="intro-statement-section"
        aria-label={lang === 'fr' ? 'À propos de sakitopia' : 'About sakitopia'}
        className="relative z-[6] w-full px-6 sm:px-10 md:px-14 flex justify-center"
        style={{
          backgroundColor: PAGE_BEIGE,
          marginTop:
            !prefersReduced && layoutMetrics
              ? `-${layoutMetrics.pullUp}px`
              : prefersReduced
              ? '0px'
              : '-26svh',
          paddingTop: '0px',
          // WorkFoldersView embedded wrapper has pt-8 (32px) with a 28px protruding tab => 4px clear above tab
          paddingBottom: layoutMetrics ? `${Math.max(30, layoutMetrics.gap - 4)}px` : '44px',
          ...(prefersReduced ? {} : { opacity: introOpacity }),
        }}
      >
        <IntroStatement prefersReduced={prefersReduced} onScrollToFolders={scrollToFolders} />
      </motion.section>

      {/* 3. Stacked Work Folders sitting directly underneath */}
      <WorkFoldersView
        clients={clients}
        lang={lang}
        onOpenVideo={onOpenVideo}
        embedded
      />
    </main>
  );
};
