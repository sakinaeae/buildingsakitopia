import React, { useEffect, useRef, useState } from 'react';
import { SakitopiaLogo } from './SakitopiaLogo';

/**
 * Site chrome Sakina asked for after the Instagram integration:
 * a funky sticker-arrow custom cursor and a brief branded loader.
 * Styles live in src/index.css (.saki-cursor-*, .saki-loader-*).
 */

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input, select, textarea, label, summary, [data-cursor="hover"]';
const TEXT_FIELD_SELECTOR =
  'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), textarea, select, [contenteditable="true"]';

type CursorState = 'default' | 'hover' | 'down' | 'scroll' | 'text';

/**
 * Funky sticker cursor: a chunky pointer arrow — unmistakably a
 * cursor, hotspot exactly at the tip — with a thick dark outline
 * and offset hard shadow, tilting a little as it moves. States:
 *  - default: orange arrow
 *  - hover (clickable things): pops bigger, turns pink, "click!"
 *    sticker label + ticks at the tip
 *  - down (mousedown): presses toward the tip, turns yellow,
 *    burst ticks radiate from the tip
 *  - scroll (page actively scrolling, incl. the pour auto-scroll):
 *    arrow stays an arrow and gains an up/down chevron badge at
 *    its tail; returns to default/hover ~200ms after scrolling stops
 *  - text fields: hidden, native text cursor returns
 * Fine-pointer only — touch never sees it. Reduced motion: no
 * velocity tilt/spring, state swaps are instant.
 */
export const CustomCursor: React.FC = () => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)');
    const update = () => setEnabled(finePointer.matches);
    update();
    finePointer.addEventListener?.('change', update);
    return () => finePointer.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const root = rootRef.current;
    if (!root) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.classList.add('has-custom-cursor');

    let pointerX = -100;
    let pointerY = -100;
    let tilt = 0;
    let targetTilt = 0;
    let visible = false;
    let rafId: number | null = null;
    let hovering = false;
    let isDown = false;
    let scrolling = false;
    let inText = false;
    let scrollTimer: number | null = null;

    const applyState = () => {
      const state: CursorState = inText
        ? 'text'
        : isDown
          ? 'down'
          : scrolling
            ? 'scroll'
            : hovering
              ? 'hover'
              : 'default';
      if (root.dataset.state !== state) root.dataset.state = state;
    };

    const render = () => {
      rafId = null;
      tilt += (targetTilt - tilt) * (reducedMotion ? 1 : 0.22);
      // Offset by the tip position inside the arrow box (4px, 2px)
      // so the tip — the hotspot — sits exactly on the pointer.
      root.style.transform =
        `translate3d(${pointerX - 4}px, ${pointerY - 2}px, 0) ` +
        `rotate(${reducedMotion ? 0 : tilt.toFixed(2)}deg)`;
      if (Math.abs(targetTilt - tilt) > 0.05) {
        rafId = window.requestAnimationFrame(render);
      }
    };
    const schedule = () => {
      if (rafId === null) rafId = window.requestAnimationFrame(render);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (!reducedMotion && visible) {
        // Playful lean into horizontal movement, easing back to rest.
        targetTilt = Math.max(-10, Math.min(10, (e.clientX - pointerX) * 0.5));
      }
      pointerX = e.clientX;
      pointerY = e.clientY;
      if (!visible) {
        visible = true;
        root.classList.add('is-visible');
      }
      schedule();
      if (!reducedMotion) {
        window.setTimeout(() => {
          targetTilt = 0;
          schedule();
        }, 90);
      }
    };

    const handlePointerOver = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target || typeof target.closest !== 'function') return;
      inText = Boolean(target.closest(TEXT_FIELD_SELECTOR));
      hovering = !inText && Boolean(target.closest(INTERACTIVE_SELECTOR));
      applyState();
    };

    const handlePointerDown = () => {
      isDown = true;
      applyState();
    };
    const handlePointerUp = () => {
      isDown = false;
      applyState();
    };
    const handleScroll = () => {
      if (!scrolling) {
        scrolling = true;
        applyState();
      }
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        scrolling = false;
        scrollTimer = null;
        applyState();
      }, 200);
    };
    const handleLeave = () => {
      visible = false;
      isDown = false;
      root.classList.remove('is-visible');
      applyState();
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerover', handlePointerOver, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('wheel', handleScroll, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true, capture: true });
    document.documentElement.addEventListener('pointerleave', handleLeave);
    window.addEventListener('blur', handleLeave);

    return () => {
      document.documentElement.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerover', handlePointerOver);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('wheel', handleScroll);
      window.removeEventListener('scroll', handleScroll, { capture: true });
      document.documentElement.removeEventListener('pointerleave', handleLeave);
      window.removeEventListener('blur', handleLeave);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div ref={rootRef} className="saki-cursor" data-state="default" aria-hidden="true">
      <span className="saki-cursor-inner">
        {/* Burst ticks radiating from the tip — hover + press */}
        <svg className="saki-cursor-burst" viewBox="0 0 40 40" aria-hidden="true">
          <g stroke="#171717" strokeWidth="3.2" strokeLinecap="round">
            <line x1="20" y1="3" x2="20" y2="9" />
            <line x1="5" y1="8" x2="9.5" y2="12.5" />
            <line x1="35" y1="8" x2="30.5" y2="12.5" />
            <line x1="3" y1="20" x2="9" y2="20" />
            <line x1="37" y1="20" x2="31" y2="20" />
          </g>
        </svg>
        {/* Chunky pointer arrow, tip at (4, 2) — the hotspot */}
        <svg className="saki-cursor-arrow" viewBox="0 0 32 36" aria-hidden="true">
          <path
            d="M4 2.5 V27.5 L10.8 21.2 L15 31.5 L19.6 29.6 L15.4 20.2 L24.5 20.2 Z"
            stroke="#171717"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M7.2 7.5 V19.5"
            fill="none"
            stroke="#f7f0e4"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.85"
          />
        </svg>
        {/* Scroll chevrons — small badge attached at the tail */}
        <svg className="saki-cursor-scrollbadge" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#f7f0e4" stroke="#171717" strokeWidth="2" />
          <path d="M7.5 10 L12 5.8 L16.5 10" fill="none" stroke="#EC7448" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M7.5 14 L12 18.2 L16.5 14" fill="none" stroke="#171717" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="saki-cursor-clicklabel">click!</span>
      </span>
    </div>
  );
};

/**
 * Brief branded loader: "sakitopia" wordmark with the orange
 * dot, ripple rings in the intro colours, on the site's beige.
 * Shows once per page load, dismisses as soon as the page is
 * ready (short minimum so it doesn't flash), never stays past
 * ~1.1s, and has JS + CSS failsafes so it can never trap the
 * page. Wheel/touch scroll is held while it is fully visible
 * so the pour scroll can't start underneath it.
 */
export const SiteLoader: React.FC = () => {
  const [phase, setPhase] = useState<'show' | 'fade' | 'gone'>('show');
  const overlayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const minShowMs = reducedMotion ? 350 : 700;
    const fadeMs = reducedMotion ? 150 : 320;
    const startedAt = performance.now();
    let fadeTimer: number | null = null;
    let goneTimer: number | null = null;
    let cancelled = false;

    const beginFade = () => {
      if (cancelled) return;
      setPhase((prev) => (prev === 'show' ? 'fade' : prev));
      goneTimer = window.setTimeout(() => {
        if (!cancelled) setPhase('gone');
      }, fadeMs + 60);
    };

    const scheduleFade = () => {
      const elapsed = performance.now() - startedAt;
      fadeTimer = window.setTimeout(beginFade, Math.max(0, minShowMs - elapsed));
    };

    if (document.readyState === 'complete') {
      scheduleFade();
    } else {
      // Dismiss on window load, but never wait on slow assets:
      // whichever comes first, load or the 1s cap.
      const capTimer = window.setTimeout(scheduleFade, 1000);
      const handleLoad = () => {
        window.clearTimeout(capTimer);
        scheduleFade();
      };
      window.addEventListener('load', handleLoad, { once: true });
      // Cleanup for this branch is folded into the return below
      // via the shared timers; the load listener is once-only.
      fadeTimer = capTimer;
    }

    // Failsafe: whatever happens above, the loader is gone.
    const failsafeTimer = window.setTimeout(() => {
      if (!cancelled) setPhase('gone');
    }, 1800);

    return () => {
      cancelled = true;
      if (fadeTimer !== null) window.clearTimeout(fadeTimer);
      if (goneTimer !== null) window.clearTimeout(goneTimer);
      window.clearTimeout(failsafeTimer);
    };
  }, []);

  // Hold scroll while fully visible so the pour can't trigger
  // underneath the loader; released as soon as it starts fading.
  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay || phase !== 'show') return;
    const block = (e: Event) => e.preventDefault();
    overlay.addEventListener('wheel', block, { passive: false });
    overlay.addEventListener('touchmove', block, { passive: false });
    return () => {
      overlay.removeEventListener('wheel', block);
      overlay.removeEventListener('touchmove', block);
    };
  }, [phase]);

  if (phase === 'gone') return null;

  return (
    <div
      ref={overlayRef}
      className={`saki-loader${phase === 'fade' ? ' is-fading' : ''}`}
      role="status"
      aria-label="Loading sakitopia"
    >
      <div className="saki-loader-ripples" aria-hidden="true">
        <span className="saki-loader-ripple saki-loader-ripple--orange" />
        <span className="saki-loader-ripple saki-loader-ripple--blue" />
        <span className="saki-loader-ripple saki-loader-ripple--pink" />
      </div>
      <div className="saki-loader-word">
        <SakitopiaLogo className="text-[44px] sm:text-[54px] text-[#171717]" dotColor="#EC7448" />
      </div>
    </div>
  );
};
