import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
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

interface RippleOrigin {
  x: number;
  y: number;
  maxRadius: number;
}

interface LayoutMetrics {
  gap: number;
  pullUp: number;
  trackHeight: number;
  pourEndProgress: number;
}

const RIPPLE_WAVE_COLORS = ['#EC7448', '#3B82F6', '#FF4D80', '#E9F072'];
const FLOOD_COLOR = '#E9F072';
const PAGE_BEIGE = '#fafaf7';

// Outward wave band timing: thin line leading edge, followed by vibrant expanding color band
const RIPPLE_FIRST_DELAY = 0.54;
const RIPPLE_STEP = 0.34;
const RING_DURATION = 1.02;
const FILL_LAG = 0.14;
const FILL_DURATION = 1.06;
const FINAL_WAVE_IDX = RIPPLE_WAVE_COLORS.length - 1;
const FLOOD_DELAY = RIPPLE_FIRST_DELAY + FINAL_WAVE_IDX * RIPPLE_STEP + FILL_LAG;
const FLOOD_DURATION = FILL_DURATION;
const FLOOD_EASE: [number, number, number, number] = [0.22, 0.88, 0.3, 1];

/**
 * Realistic multi-layer liquid wave builder — uses organic composite harmonics
 * driven by scroll velocity, inertia, and slosh tilt so the surface swells,
 * lags, curls, and settles completely flat at the top and bottom.
 */
function buildWavePoints(
  fillRatio: number,
  phase: number,
  sloshTilt: number,
  energy: number,
  heightOffset: number,
  phaseShift: number,
  ampScale: number
): { x: number; y: number }[] {
  const clamped = Math.max(0, Math.min(1, fillRatio));
  const eased = clamped < 0.5
    ? 2 * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 2) / 2;

  const baseTop = 1055 - eased * 1190 + heightOffset;
  // Envelope fades smoothly to 0 at start & end so the liquid settles completely flat
  const envelope = Math.pow(Math.sin(clamped * Math.PI), 0.85);
  const boost = 1 + Math.min(0.65, energy * 0.65);
  const steps = 26;
  const pts: { x: number; y: number }[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Slight parabolic wall-adhesion curl (meniscus) at left/right edges when rising
    const edgeDist = Math.abs(t - 0.5) * 2;
    const meniscus = -Math.pow(edgeDist, 4) * 16 * envelope * (0.6 + energy * 0.6);
    // Scroll-velocity slosh across the vessel width
    const tilt = (t - 0.5) * sloshTilt * 13 * envelope;
    // Layered harmonics for asymmetric, fluid crests & troughs
    const w1 = Math.sin(t * Math.PI * 1.65 + phase + phaseShift) * 44 * envelope * boost * ampScale;
    const w2 = Math.sin(t * Math.PI * 3.1 - phase * 1.15 + phaseShift * 1.4 + 0.8) * 17 * envelope * boost * ampScale;
    const w3 = Math.sin(t * Math.PI * 5.2 + phase * 1.85 - phaseShift + 2.1) * 7 * envelope * Math.min(1, 0.35 + energy) * ampScale;
    pts.push({
      x: t * 1000,
      y: baseTop + meniscus + tilt + w1 + w2 + w3,
    });
  }
  return pts;
}

function pointsToAreaPath(pts: { x: number; y: number }[], bottomY = 1080): string {
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = ((pts[i].x + pts[i + 1].x) * 0.5).toFixed(1);
    const midY = ((pts[i].y + pts[i + 1].y) * 0.5).toFixed(1);
    d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${midX} ${midY}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)} L 1000 ${bottomY} L 0 ${bottomY} Z`;
  return d;
}

function pointsToCrestPath(pts: { x: number; y: number }[], thickness = 11): string {
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = ((pts[i].x + pts[i + 1].x) * 0.5).toFixed(1);
    const midY = ((pts[i].y + pts[i + 1].y) * 0.5).toFixed(1);
    d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${midX} ${midY}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)} ${(last.y + thickness).toFixed(1)}`;
  for (let i = pts.length - 2; i >= 1; i--) {
    const midX = ((pts[i].x + pts[i - 1].x) * 0.5).toFixed(1);
    const midY = ((pts[i].y + pts[i - 1].y) * 0.5 + thickness).toFixed(1);
    d += ` Q ${pts[i].x.toFixed(1)} ${(pts[i].y + thickness).toFixed(1)} ${midX} ${midY}`;
  }
  d += ` L ${pts[0].x.toFixed(1)} ${(pts[0].y + thickness).toFixed(1)} Z`;
  return d;
}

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
  const dotRef = useRef<HTMLSpanElement>(null);
  const followWrapRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLHeadingElement>(null);
  const line2Ref = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLElement>(null);
  const pourWaveBackRef = useRef<SVGPathElement>(null);
  const pourWavePathRef = useRef<SVGPathElement>(null);
  const pourWaveCrestRef = useRef<SVGPathElement>(null);

  const [rippleOrigin, setRippleOrigin] = useState<RippleOrigin | null>(null);
  const [layoutMetrics, setLayoutMetrics] = useState<LayoutMetrics | null>(null);
  const [dotFrameIdx, setDotFrameIdx] = useState<number | undefined>(isDirectWork ? undefined : 0);
  const [rippleDone, setRippleDone] = useState(prefersReduced || isDirectWork);
  const [hasScrolled, setHasScrolled] = useState(isDirectWork);

  const pointerTargetRef = useRef({ x: 0, y: 0, active: false });
  const pointerStateRef = useRef({ rx: 0, ry: 0, lift: 0 });
  const hasFollowedRef = useRef(false);
  const rippleDoneRef = useRef(prefersReduced || isDirectWork);
  const completedOnceRef = useRef(prefersReduced || isDirectWork);
  const pourEndProgressRef = useRef(0.62);
  const pourCompleteRef = useRef(prefersReduced || isDirectWork);
  const onPourCompleteChangeRef = useRef(onPourCompleteChange);
  onPourCompleteChangeRef.current = onPourCompleteChange;

  const finishRipple = useCallback(() => {
    if (completedOnceRef.current) return;
    completedOnceRef.current = true;
    rippleDoneRef.current = true;
    document.documentElement.classList.remove('intro', 'playing');
    document.documentElement.classList.add('loaded');
    setDotFrameIdx(undefined);
    setRippleDone(true);
    onRippleComplete?.();
  }, [onRippleComplete]);

  // When initialSection is 'work', scroll straight to the work section once layout is ready
  useLayoutEffect(() => {
    if (isDirectWork) {
      document.documentElement.classList.remove('intro', 'playing');
      document.documentElement.classList.add('loaded');
      onRippleComplete?.();
      pourCompleteRef.current = true;
      onPourCompleteChangeRef.current?.(true);
      const raf = requestAnimationFrame(() => {
        const el = introRef.current || document.getElementById('work-folders-section');
        if (el) {
          const top = Math.max(0, window.scrollY + el.getBoundingClientRect().top - 96);
          window.scrollTo({ top, behavior: 'auto' });
        }
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [isDirectWork, onRippleComplete]);

  // Measure resting "i" dot origin + exact tight symmetric gap between "welcome to sakitopia", intro, and folder 1
  useLayoutEffect(() => {
    let active = true;

    const measureLayout = () => {
      if (!active) return;
      const hero = heroRef.current;
      const wordmark = followWrapRef.current;
      const dot = dotRef.current;
      if (!hero) return;

      const heroRect = hero.getBoundingClientRect();
      const vh = heroRect.height || window.innerHeight;

      if (dot && !completedOnceRef.current) {
        const dotRect = dot.getBoundingClientRect();
        const x = dotRect.left - heroRect.left + dotRect.width * 0.5;
        const y = dotRect.top - heroRect.top + dotRect.height * 0.16;
        const maxX = Math.max(x, heroRect.width - x);
        const maxY = Math.max(y, heroRect.height - y);
        const maxRadius = Math.ceil(Math.hypot(maxX, maxY) * 1.08);
        setRippleOrigin({ x, y, maxRadius });
      }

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

  // Coordinate intro letter wave & dot colors with GPU ripple timeline
  useEffect(() => {
    if (prefersReduced) {
      finishRipple();
      pourCompleteRef.current = true;
      onPourCompleteChangeRef.current?.(true);
      return;
    }

    document.documentElement.classList.add('intro');
    const startPlay = requestAnimationFrame(() => {
      document.documentElement.classList.add('playing');
    });

    const syncTimers: number[] = [];
    // Sync "i" dot color with each unique ripple wave (coral=0, blue=2, pink=4, yellow=1)
    const dotColorIndices = [0, 2, 4, 1];
    RIPPLE_WAVE_COLORS.forEach((_, idx) => {
      const t = window.setTimeout(() => {
        if (!completedOnceRef.current) setDotFrameIdx(dotColorIndices[idx]);
      }, Math.round((RIPPLE_FIRST_DELAY + idx * RIPPLE_STEP) * 1000));
      syncTimers.push(t);
    });

    const fallbackTimer = window.setTimeout(
      finishRipple,
      Math.round((FLOOD_DELAY + FLOOD_DURATION + 0.35) * 1000)
    );
    syncTimers.push(fallbackTimer);

    return () => {
      cancelAnimationFrame(startPlay);
      syncTimers.forEach((id) => window.clearTimeout(id));
      document.documentElement.classList.remove('intro', 'playing', 'loaded');
    };
  }, [finishRipple, prefersReduced]);

  // Fade away scroll cue immediately on scroll
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setHasScrolled(y > 18);
      if (y > 24 && !rippleDoneRef.current) {
        finishRipple();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [finishRipple]);

  const { scrollYProgress: rawPourProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });
  const smoothPour = useSpring(rawPourProgress, {
    stiffness: 260,
    damping: 32,
    mass: 0.28,
  });

  // 60fps follow-text 3D tracking + clean silky single-surface beige pour wave
  useEffect(() => {
    if (prefersReduced) return;
    let rafId = 0;
    let phase = 0;
    let prevP = smoothPour.get();
    let smoothedTilt = 0;
    let smoothedEnergy = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // --- 1. Follow-text 3D gaze + lingering soft lifted shadow ---
      const active = rippleDoneRef.current;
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

      // --- 2. Realistic multi-layer liquid pour sweeping over the yellow hero ---
      const p = Math.max(0, Math.min(1, smoothPour.get()));
      const pourRatio = Math.max(0, Math.min(1, p / pourEndProgressRef.current));
      const velocity = (p - prevP) / dt;
      prevP = p;

      const targetTilt = Math.max(-7.5, Math.min(7.5, velocity * 12));
      const targetEnergy = Math.min(1, Math.abs(velocity) * 2.1);
      const waveLerp = 1 - Math.exp(-dt * 4.2);
      smoothedTilt += (targetTilt - smoothedTilt) * waveLerp;
      smoothedEnergy += (targetEnergy - smoothedEnergy) * (1 - Math.exp(-dt * 2.8));

      phase += dt * (1.25 + smoothedEnergy * 1.9);

      if (pourWaveBackRef.current) {
        const backPts = buildWavePoints(pourRatio, phase * 0.85, -smoothedTilt * 0.65, smoothedEnergy * 0.85, -18, 1.35, 1.12);
        pourWaveBackRef.current.setAttribute('d', pointsToAreaPath(backPts));
      }

      if (pourWavePathRef.current) {
        const mainPts = buildWavePoints(pourRatio, phase, smoothedTilt, smoothedEnergy, 0, 0, 1.0);
        pourWavePathRef.current.setAttribute('d', pointsToAreaPath(mainPts));
        if (pourWaveCrestRef.current) {
          pourWaveCrestRef.current.setAttribute('d', pointsToCrestPath(mainPts, 10));
        }
      }

      // Notify header visibility only once the beige pour scroll has completely finished (with hysteresis)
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
    if (rippleDoneRef.current) {
      hasFollowedRef.current = true;
    }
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

  const floodDiameter = rippleOrigin ? rippleOrigin.maxRadius * 2 : 0;

  return (
    <main className="relative w-full" id="home-main" style={{ backgroundColor: PAGE_BEIGE }}>
      {/* 1. Pinned Hero Track: seamless ripples fill yellow (then stop) -> clean silky beige pour behind "welcome to sakitopia" -> tight handoff to intro */}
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
            backgroundColor: rippleDone && !prefersReduced ? FLOOD_COLOR : PAGE_BEIGE,
            transition: 'none',
          }}
        >
          {/* Layer 1: Outward ripple wave bands: each starts as a thin line at the dot and fills vibrant color outwards (transparent center so it's never heavy solid color throughout) */}
          {rippleOrigin && !prefersReduced && !rippleDone && (
            <div
              className="pointer-events-none absolute inset-0 overflow-hidden"
              style={{ zIndex: 1 }}
              aria-hidden="true"
            >
              {RIPPLE_WAVE_COLORS.map((color, idx) => {
                const waveDelay = RIPPLE_FIRST_DELAY + idx * RIPPLE_STEP;
                const isFinal = idx === FINAL_WAVE_IDX;
                return (
                  <React.Fragment key={`ripple-wave-${color}-${idx}`}>
                    {/* Expanding wave band: starts with a prominent thick line and throws rich color outwards */}
                    <motion.div
                      className="absolute rounded-full will-change-transform"
                      style={{
                        left: rippleOrigin.x,
                        top: rippleOrigin.y,
                        width: floodDiameter,
                        height: floodDiameter,
                        marginLeft: -floodDiameter / 2,
                        marginTop: -floodDiameter / 2,
                        border: `clamp(16px, 2.4vw, 24px) solid ${color}`,
                        background: `radial-gradient(circle, transparent 0%, transparent 64%, ${color}45 76%, ${color}d0 90%, ${color} 100%)`,
                        transformOrigin: 'center center',
                      }}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: [0, 0.95, 0.9, 0] }}
                      transition={{
                        duration: RING_DURATION,
                        delay: waveDelay,
                        ease: FLOOD_EASE,
                        opacity: {
                          duration: RING_DURATION,
                          delay: waveDelay,
                          times: [0, 0.08, 0.72, 1],
                          ease: 'easeOut',
                        },
                      }}
                    />

                    {/* Final wave smoothly washes outward into the sunny yellow backdrop */}
                    {isFinal && (
                      <motion.div
                        className="absolute rounded-full will-change-transform"
                        style={{
                          left: rippleOrigin.x,
                          top: rippleOrigin.y,
                          width: floodDiameter,
                          height: floodDiameter,
                          marginLeft: -floodDiameter / 2,
                          marginTop: -floodDiameter / 2,
                          backgroundColor: color,
                          transformOrigin: 'center center',
                        }}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{
                          duration: FLOOD_DURATION,
                          delay: waveDelay + FILL_LAG,
                          ease: FLOOD_EASE,
                        }}
                        onAnimationComplete={finishRipple}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          )}

          {/* Layer 2: Multi-layer realistic organic beige pour wave rising behind "welcome to sakitopia" */}
          {!prefersReduced && (
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full"
              style={{ zIndex: 2 }}
              viewBox="0 0 1000 1000"
              preserveAspectRatio="none"
            >
              {/* Soft trailing back swell for liquid depth */}
              <path
                ref={pourWaveBackRef}
                d="M 0 1080 L 1000 1080 Z"
                fill="#E6DFCE"
                opacity="0.72"
              />
              {/* Main opaque beige liquid body */}
              <path ref={pourWavePathRef} d="M 0 1080 L 1000 1080 Z" fill={PAGE_BEIGE} />
              {/* Glossy surface-tension meniscus highlight hugging the wave crest */}
              <path
                ref={pourWaveCrestRef}
                d=""
                fill="rgba(255, 255, 255, 0.42)"
              />
            </svg>
          )}

          {/* Layer 3: "welcome to sakitopia" stays crisp & locked in place throughout and after the pour */}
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
                  frameIdxOverride={dotFrameIdx}
                  animateLetters
                  letterDelayStart={0.44}
                  dropDot={!prefersReduced}
                  followHover={rippleDone}
                  dotRef={dotRef}
                />
              </div>
            </div>
          </div>

          {/* Layer 4: Scroll cue — fades out immediately on scroll */}
          <button
            type="button"
            onClick={scrollToIntro}
            className={`absolute bottom-8 left-1/2 -translate-x-1/2 z-[5] flex flex-col items-center gap-1.5 text-[11.5px] font-bold lowercase tracking-[0.1em] text-[#171717]/65 hover:text-[#171717] transition-all duration-500 ease-out cursor-pointer ${
              rippleDone && !hasScrolled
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
