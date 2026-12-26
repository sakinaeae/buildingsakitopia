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
  const steps = 40;
  const pts: { x: number; y: number }[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Slight parabolic wall-adhesion curl (meniscus) at left/right edges when rising
    const edgeDist = Math.abs(t - 0.5) * 2;
    const meniscus = -Math.pow(edgeDist, 4) * 19 * envelope * (0.6 + energy * 0.6);
    // Scroll-velocity slosh across the vessel width
    const tilt = (t - 0.5) * sloshTilt * 13 * envelope;
    // Layered harmonics for asymmetric, fluid crests & troughs
    const w1 = Math.sin(t * Math.PI * 1.65 + phase + phaseShift) * 40 * envelope * boost * ampScale;
    const w2 = Math.sin(t * Math.PI * 3.1 - phase * 1.15 + phaseShift * 1.4 + 0.8) * 17 * envelope * boost * ampScale;
    const w3 = Math.sin(t * Math.PI * 5.2 + phase * 1.85 - phaseShift + 2.1) * 7 * envelope * Math.min(1, 0.35 + energy) * ampScale;
    const w4 = Math.sin(t * Math.PI * 8.6 - phase * 2.6 + phaseShift * 2.2 + 4.0) * 2.6 * envelope * Math.min(1, 0.25 + energy * 1.2) * ampScale;
    // A single swell packet travels across the surface (direction follows
    // the slosh), so a scroll flick sends one visible wave rolling through
    // the liquid instead of the whole surface bobbing in unison.
    const packetCentre = 0.5 + Math.sin(phase * 0.42 + phaseShift) * 0.38;
    const packetDist = (t - packetCentre) / 0.21;
    const packet = -Math.exp(-packetDist * packetDist) * 13 * envelope * (0.35 + Math.min(1, energy * 1.4)) * ampScale;
    // Slight crest sharpening: lift crests a touch more than troughs drop,
    // the way a real free surface behaves.
    const wave = w1 + w2 + w3 + w4 + packet;
    const shaped = wave < 0 ? wave * 1.12 : wave * 0.94;
    pts.push({
      x: t * 1000,
      y: baseTop + meniscus + tilt + shaped,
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

/**
 * Deterministic bubble field for the creamy pour. Deliberately barely-there:
 * a few tiny, translucent bubbles deep in the liquid, rising slowly and
 * fading out well before the surface. Seeded so layout is stable.
 */
interface PourBubble {
  x: number;        // base x in 0..1000 viewBox units
  r: number;        // radius at surface
  seed: number;     // cycle offset 0..1
  speed: number;    // cycles per second (idle rise)
  wobbleAmp: number;
  wobbleFreq: number;
  phase: number;
  depth: number;    // how deep below the surface it spawns (viewBox units)
  tint: number;     // 0..1 warm tint variation
}

function makeBubbles(count: number): PourBubble[] {
  let s = 20261226;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  return Array.from({ length: count }, () => {
    const big = rand() < 0.08;
    return {
      x: 24 + rand() * 952,
      r: big ? 6.5 + rand() * 2.5 : 2.6 + rand() * 2.9,
      seed: rand(),
      speed: 0.012 + rand() * 0.02,
      wobbleAmp: 2 + rand() * 4,
      wobbleFreq: 0.45 + rand() * 0.7,
      phase: rand() * Math.PI * 2,
      depth: 170 + rand() * 260,
      tint: rand(),
    };
  });
}

const POUR_BUBBLES = makeBubbles(22);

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
  const pourShadeRef = useRef<SVGPathElement>(null);
  const pourHighlightRef = useRef<SVGPathElement>(null);
  const pourClipPathRef = useRef<SVGPathElement>(null);
  const pourDepthGradientRef = useRef<SVGLinearGradientElement>(null);
  const pourEdgeShadeRef = useRef<SVGPathElement>(null);
  const pourSurfaceShadowRef = useRef<SVGPathElement>(null);
  const bubbleRefs = useRef<(SVGGElement | null)[]>([]);
  const bubblesVisibleRef = useRef(false);
  // Fewer bubbles on small screens; decided once at mount
  const [bubbleCount] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 12 : POUR_BUBBLES.length
  );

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

  // Resting scroll position for the finished pour: the exact end of the
  // sticky hero's travel (track bottom aligned with the hero bottom).
  // There "welcome to sakitopia" is still locked in its centred position
  // and the intro sits below it at the designed gap. Scrolling any
  // further pushes the welcome heading up and off the top of the screen,
  // which is what the old intro-based target (intro top - 25vh) did.
  const welcomeRestY = useCallback((): number | null => {
    const track = trackRef.current;
    const hero = heroRef.current;
    if (!track || !hero) return null;
    const trackTop = window.scrollY + track.getBoundingClientRect().top;
    return Math.max(0, Math.round(trackTop + track.offsetHeight - hero.offsetHeight));
  }, []);

  // --- Pour auto-complete -------------------------------------------------
  // A little scroll from the hero is enough: once the gesture passes a
  // small threshold the pour finishes on its own at a slow, smooth speed and
  // lands the user on the intro/home section, even if they stop
  // scrolling. The window itself is animated, so the existing
  // scroll-driven liquid physics and header timing run unchanged.
  // A strong scroll back up mid-animation cancels and returns to the
  // hero; after completion, scrolling back to the top re-arms it.
  const autoPourTriggerRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (isDirectWork) return;

    const TRIGGER_SCROLL_PX = 40; // native scroll distance that counts as "a lil scroll"
    const TRIGGER_WHEEL_PX = 24; // accumulated wheel delta (trackpads send many small ones)
    const TRIGGER_TOUCH_PX = 24; // upward swipe distance
    const CANCEL_WHEEL_PX = 90; // strong scroll-up that cancels mid-animation
    const CANCEL_TOUCH_PX = 70;
    const ARM_ZONE_PX = 120; // only hijack gestures that start at the hero

    type Phase = 'armed' | 'animating' | 'returning' | 'done' | 'idle';
    let phase: Phase = window.scrollY <= ARM_ZONE_PX ? 'armed' : 'idle';
    let rafId = 0;
    let wheelAccum = 0;
    let wheelResetTimer = 0;
    let cancelAccum = 0;
    let touchStartY: number | null = null;
    let touchTriggered = false;


    const animateScrollTo = (targetY: number, durationMs: number, onDone: () => void) => {
      window.cancelAnimationFrame(rafId);
      const startY = window.scrollY;
      const distance = targetY - startY;
      if (Math.abs(distance) < 2 || durationMs <= 0) {
        window.scrollTo({ top: targetY, behavior: 'auto' });
        onDone();
        return;
      }
      const startTime = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        // easeInOutCubic: gentle lift-off, steady middle, soft landing
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        window.scrollTo({ top: startY + distance * eased, behavior: 'auto' });
        if (t < 1) {
          rafId = window.requestAnimationFrame(step);
        } else {
          onDone();
        }
      };
      rafId = window.requestAnimationFrame(step);
    };

    const startAutoComplete = () => {
      if (phase === 'animating' || phase === 'returning') return;
      const targetY = welcomeRestY();
      if (targetY === null) return;
      if (!rippleDoneRef.current) finishRipple();
      if (prefersReduced) {
        phase = 'done';
        window.scrollTo({ top: targetY, behavior: 'auto' });
        return;
      }
      phase = 'animating';
      cancelAccum = 0;
      // Slow, smooth speed regardless of viewport: ~2s for the full
      // travel, even when the user only touched/scrolled a little
      const distance = Math.abs(targetY - window.scrollY);
      const durationMs = Math.max(1800, Math.min(2200, distance * 1.9));
      animateScrollTo(targetY, durationMs, () => {
        phase = 'done';
      });
    };
    autoPourTriggerRef.current = startAutoComplete;

    const cancelAndReturn = () => {
      if (phase !== 'animating') return;
      phase = 'returning';
      animateScrollTo(0, 650, () => {
        phase = 'armed';
      });
    };

    const isEditableTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      return Boolean(
        el &&
          (el.tagName === 'INPUT' ||
            el.tagName === 'TEXTAREA' ||
            el.tagName === 'SELECT' ||
            el.isContentEditable)
      );
    };

    const onWheel = (e: WheelEvent) => {
      const deltaY = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      if (phase === 'animating') {
        // Don't fight the animation; only a strong scroll-up cancels it
        e.preventDefault();
        if (deltaY < 0) {
          cancelAccum += -deltaY;
          if (cancelAccum >= CANCEL_WHEEL_PX) cancelAndReturn();
        } else {
          cancelAccum = 0;
        }
        return;
      }
      if (phase === 'returning') {
        e.preventDefault();
        return;
      }
      if (phase !== 'armed' || deltaY <= 0) return;
      if (window.scrollY > ARM_ZONE_PX) return;
      e.preventDefault();
      wheelAccum += deltaY;
      window.clearTimeout(wheelResetTimer);
      wheelResetTimer = window.setTimeout(() => {
        wheelAccum = 0;
      }, 350);
      if (wheelAccum >= TRIGGER_WHEEL_PX) {
        wheelAccum = 0;
        startAutoComplete();
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY ?? null;
      touchTriggered = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (touchStartY === null) return;
      const currentY = e.touches[0]?.clientY;
      if (currentY === undefined) return;
      const swipeUp = touchStartY - currentY; // positive = scrolling down the page
      if (phase === 'animating') {
        e.preventDefault();
        if (swipeUp <= -CANCEL_TOUCH_PX) cancelAndReturn();
        return;
      }
      if (phase === 'returning') {
        e.preventDefault();
        return;
      }
      if (phase !== 'armed' || touchTriggered) return;
      if (window.scrollY > ARM_ZONE_PX) return;
      if (swipeUp >= TRIGGER_TOUCH_PX) {
        touchTriggered = true;
        e.preventDefault();
        startAutoComplete();
      }
    };

    const onTouchEnd = () => {
      touchStartY = null;
      touchTriggered = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isEditableTarget(e.target)) return;
      const downKeys = ['ArrowDown', 'PageDown', ' '];
      const upKeys = ['ArrowUp', 'PageUp', 'Home'];
      if (phase === 'animating' && upKeys.includes(e.key)) {
        e.preventDefault();
        cancelAndReturn();
        return;
      }
      if (phase !== 'armed' || !downKeys.includes(e.key)) return;
      if (window.scrollY > ARM_ZONE_PX) return;
      e.preventDefault();
      startAutoComplete();
    };

    const onScroll = () => {
      const y = window.scrollY;
      if (phase === 'done' || phase === 'idle') {
        // Back at the hero: re-arm so the pour can trigger again
        if (y <= TRIGGER_SCROLL_PX) phase = 'armed';
        return;
      }
      // Scrollbar drag / native keyboard scroll that bypassed the
      // gesture listeners above
      if (phase === 'armed' && y >= TRIGGER_SCROLL_PX && y <= ARM_ZONE_PX + TRIGGER_SCROLL_PX) {
        startAutoComplete();
      } else if (phase === 'armed' && y > ARM_ZONE_PX + TRIGGER_SCROLL_PX) {
        // Jumped/dragged straight past the transition: don't hijack later
        phase = 'idle';
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(wheelResetTimer);
      autoPourTriggerRef.current = null;
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll);
    };
  }, [isDirectWork, prefersReduced, finishRipple, welcomeRestY]);

  const { scrollYProgress: rawPourProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });
  // Slightly softer, heavier spring: the pour glides and settles like a
  // viscous liquid instead of snapping to the scroll position. Scroll length
  // and the header-appears threshold are unchanged.
  const smoothPour = useSpring(rawPourProgress, {
    stiffness: 205,
    damping: 33,
    mass: 0.34,
  });

  // 60fps follow-text 3D tracking + clean silky single-surface beige pour wave
  useEffect(() => {
    if (prefersReduced) return;
    let rafId = 0;
    let phase = 0;
    let prevP = smoothPour.get();
    let smoothedTilt = 0;
    let tiltVelocity = 0;
    let smoothedEnergy = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // --- 1. Follow-text 3D gaze + lingering soft lifted shadow ---
      const active = rippleDoneRef.current;
      const pointer = pointerTargetRef.current;
      const textLerp = 1 - Math.exp(-dt * 8.5);

      const targetRy = active && pointer.active ? pointer.x * 5.5 : 0;
      const targetRx = active && pointer.active ? -pointer.y * 4.5 : 0;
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
      // Damped-spring slosh: the surface overshoots slightly and rocks back
      // a couple of times after a scroll flick, like liquid in a vessel,
      // instead of easing monotonically to rest. Sub-stepped for stability
      // at low frame rates; stiffness/damping tuned for a viscous settle.
      const subSteps = 3;
      const h = dt / subSteps;
      for (let i = 0; i < subSteps; i++) {
        const accel = (targetTilt - smoothedTilt) * 26 - tiltVelocity * 6.4;
        tiltVelocity += accel * h;
        smoothedTilt += tiltVelocity * h;
      }
      smoothedTilt = Math.max(-9, Math.min(9, smoothedTilt));
      const energyRate = targetEnergy > smoothedEnergy ? 5.5 : 1.55;
      smoothedEnergy += (targetEnergy - smoothedEnergy) * (1 - Math.exp(-dt * energyRate));

      phase += dt * (0.92 + smoothedEnergy * 1.75);
      const elapsed = now / 1000;

      if (pourWaveBackRef.current) {
        const backPts = buildWavePoints(pourRatio, phase * 0.85, -smoothedTilt * 0.65, smoothedEnergy * 0.85, -18, 1.35, 1.12);
        pourWaveBackRef.current.setAttribute('d', pointsToAreaPath(backPts));
      }

      const mainPts = buildWavePoints(pourRatio, phase, smoothedTilt, smoothedEnergy, 0, 0, 1.0);
      const mainD = pointsToAreaPath(mainPts);
      if (pourWavePathRef.current) pourWavePathRef.current.setAttribute('d', mainD);
      if (pourClipPathRef.current) pourClipPathRef.current.setAttribute('d', mainD);

      // Depth shading + highlight fade out as the pour settles flat, so
      // the finished hero is exactly PAGE_BEIGE with no seam into the intro.
      const envelope = Math.pow(Math.sin(Math.max(0, Math.min(1, pourRatio)) * Math.PI), 0.8);
      if (pourShadeRef.current) {
        pourShadeRef.current.setAttribute('d', mainD);
        pourShadeRef.current.setAttribute('opacity', (0.85 * envelope).toFixed(3));
      }
      if (pourHighlightRef.current) {
        pourHighlightRef.current.setAttribute('d', pointsToCrestPath(mainPts, 68));
        pourHighlightRef.current.setAttribute('opacity', (0.9 * envelope).toFixed(3));
      }
      if (pourWaveCrestRef.current) {
        pourWaveCrestRef.current.setAttribute('d', pointsToCrestPath(mainPts, 6));
        pourWaveCrestRef.current.setAttribute('opacity', (0.35 * envelope).toFixed(3));
      }
      // Anchor the depth gradient to the moving surface so the liquid is
      // always palest at the top and deepest a fixed distance below it,
      // wherever the fill level currently sits.
      const meanSurfaceY = mainPts.reduce((sum, pt) => sum + pt.y, 0) / mainPts.length;
      if (pourDepthGradientRef.current) {
        pourDepthGradientRef.current.setAttribute('y1', meanSurfaceY.toFixed(1));
        pourDepthGradientRef.current.setAttribute('y2', (meanSurfaceY + 620).toFixed(1));
      }
      if (pourEdgeShadeRef.current) {
        pourEdgeShadeRef.current.setAttribute('d', mainD);
        pourEdgeShadeRef.current.setAttribute('opacity', (0.55 * envelope).toFixed(3));
      }
      // Soft shadow the rising liquid casts on the yellow just above the
      // surface line — sells the overlap without a blur filter.
      if (pourSurfaceShadowRef.current) {
        const shadowPts = mainPts.map((pt) => ({ x: pt.x, y: pt.y - 16 }));
        pourSurfaceShadowRef.current.setAttribute('d', pointsToCrestPath(shadowPts, 18));
        pourSurfaceShadowRef.current.setAttribute('opacity', (0.16 * envelope).toFixed(3));
      }

      // Bubbles: only while the pour is actually on screen. They are
      // clipped to the liquid body, so they never cross above the surface.
      const pourActive = pourRatio > 0.004 && pourRatio < 0.996;
      if (pourActive || bubblesVisibleRef.current) {
        bubblesVisibleRef.current = pourActive;
        const surfaceY = meanSurfaceY;
        // The SVG stretches (preserveAspectRatio="none"), so counter-scale x
        // to keep bubbles round on both wide desktop and tall phone screens.
        const heroEl = heroRef.current;
        const aspect = heroEl && heroEl.clientWidth > 0
          ? heroEl.clientHeight / heroEl.clientWidth
          : 1;
        // Fade the whole field in as liquid enters and out before completion
        const fieldFade =
          Math.min(1, pourRatio / 0.07) * Math.min(1, Math.max(0, (1 - pourRatio) / 0.09));
        for (let i = 0; i < bubbleCount; i++) {
          const el = bubbleRefs.current[i];
          if (!el) continue;
          const b = POUR_BUBBLES[i];
          // Cycle: idle rise + scroll-driven rise, so scrolling stirs them up
          const u = (b.seed + elapsed * b.speed * (1 + smoothedEnergy * 0.7) + pourRatio * 0.35) % 1;
          // Spends most of the cycle deep; never gets near the surface
          const below = Math.pow(1 - u, 0.65) * b.depth;
          const x = b.x + Math.sin(elapsed * b.wobbleFreq + b.phase) * b.wobbleAmp
            + smoothedTilt * (below / 140);
          const y = surfaceY + 42 + below;
          const grow = 0.8 + u * 0.25;
          const fadeIn = Math.min(1, u / 0.22);
          const fadeOut = u > 0.7 ? Math.max(0, 1 - (u - 0.7) / 0.22) : 1;
          const opacity = pourActive ? fieldFade * fadeIn * fadeOut * (0.26 + b.tint * 0.20) : 0;
          el.setAttribute(
            'transform',
            `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(grow * aspect).toFixed(3)} ${grow.toFixed(3)})`
          );
          el.setAttribute('opacity', opacity.toFixed(3));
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
  }, [prefersReduced, smoothPour, bubbleCount]);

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
    // Same auto-complete ride as a little scroll, so the cue and the
    // gesture land in exactly the same place at the same speed
    if (autoPourTriggerRef.current) {
      autoPourTriggerRef.current();
      return;
    }
    const targetY = welcomeRestY();
    if (targetY === null) return;
    window.scrollTo({ top: targetY, behavior: prefersReduced ? 'auto' : 'smooth' });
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
              <defs>
                {/* Warm depth: transparent at the surface, creamy shadow below */}
                <linearGradient ref={pourDepthGradientRef} id="pourDepth" x1="0" y1="0" x2="0" y2="620" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="rgba(255,252,240,0.20)" />
                  <stop offset="0.18" stopColor="rgba(216,198,160,0)" />
                  <stop offset="0.55" stopColor="rgba(210,188,146,0.13)" />
                  <stop offset="1" stopColor="rgba(190,164,114,0.38)" />
                </linearGradient>
                {/* Inner shadow where the liquid meets the left/right walls */}
                <linearGradient id="pourEdgeShade" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="rgba(168,140,92,0.30)" />
                  <stop offset="0.07" stopColor="rgba(168,140,92,0)" />
                  <stop offset="0.93" stopColor="rgba(168,140,92,0)" />
                  <stop offset="1" stopColor="rgba(168,140,92,0.30)" />
                </linearGradient>
                {/* Soft light band just under the surface */}
                <linearGradient id="pourSurfaceLight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="rgba(255,255,255,0.55)" />
                  <stop offset="1" stopColor="rgba(255,255,255,0)" />
                </linearGradient>
                <clipPath id="pourLiquidClip">
                  <path ref={pourClipPathRef} d="M 0 1080 L 1000 1080 Z" />
                </clipPath>
              </defs>
              {/* Soft shadow cast above the surface line */}
              <path ref={pourSurfaceShadowRef} d="" fill="rgba(146,118,64,0.55)" opacity="0" />
              {/* Soft trailing back swell for liquid depth */}
              <path
                ref={pourWaveBackRef}
                d="M 0 1080 L 1000 1080 Z"
                fill="#E6DFCE"
                opacity="0.72"
              />
              {/* Main opaque beige liquid body */}
              <path ref={pourWavePathRef} d="M 0 1080 L 1000 1080 Z" fill={PAGE_BEIGE} />
              {/* Depth gradient inside the liquid (fades out when settled) */}
              <path ref={pourShadeRef} d="" fill="url(#pourDepth)" opacity="0" />
              {/* Wall inner-shadow inside the liquid */}
              <path ref={pourEdgeShadeRef} d="" fill="url(#pourEdgeShade)" opacity="0" />
              {/* Highlight band under the surface */}
              <path ref={pourHighlightRef} d="" fill="url(#pourSurfaceLight)" opacity="0" />
              {/* Subtle deep bubbles, clipped inside the liquid */}
              <g clipPath="url(#pourLiquidClip)">
                {POUR_BUBBLES.slice(0, bubbleCount).map((b, i) => (
                  <g
                    key={`pour-bubble-${i}`}
                    ref={(el) => { bubbleRefs.current[i] = el; }}
                    opacity="0"
                  >
                    <circle
                      r={b.r}
                      fill="rgba(255,253,246,0.20)"
                      stroke="rgba(196,172,124,0.28)"
                      strokeWidth="0.8"
                    />
                    <circle
                      cx={-b.r * 0.34}
                      cy={-b.r * 0.36}
                      r={Math.max(0.6, b.r * 0.22)}
                      fill="rgba(255,255,255,0.38)"
                    />
                    {/* Faint refracted crescent along the lower rim */}
                    <path
                      d={`M ${(-b.r * 0.62).toFixed(2)} ${(b.r * 0.42).toFixed(2)} A ${b.r.toFixed(2)} ${b.r.toFixed(2)} 0 0 0 ${(b.r * 0.62).toFixed(2)} ${(b.r * 0.42).toFixed(2)}`}
                      fill="none"
                      stroke="rgba(255,255,255,0.30)"
                      strokeWidth="0.7"
                      strokeLinecap="round"
                    />
                  </g>
                ))}
              </g>
              {/* Soft light line hugging the wave surface */}
              <path
                ref={pourWaveCrestRef}
                d=""
                fill="rgba(255, 254, 246, 0.38)"
                opacity="0"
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
