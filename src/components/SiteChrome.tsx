import React, { useEffect, useRef, useState } from 'react';
import { SakitopiaLogo } from './SakitopiaLogo';

/**
 * Site chrome Sakina asked for after the Instagram integration:
 * a funky sticker-star custom cursor and a brief branded loader.
 * Styles live in src/index.css (.saki-cursor-*, .saki-loader-*).
 */

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input, select, textarea, label, summary, [data-cursor="hover"]';
const TEXT_FIELD_SELECTOR =
  'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), textarea, select, [contenteditable="true"]';

type CursorState = 'default' | 'hover' | 'down' | 'scroll' | 'text';

/**
 * Funky sticker cursor: a chunky orange 4-point sparkle with a dark
 * outline and offset shadow, tilted like her charms. States:
 *  - default: sparkle, tilts a little with pointer velocity
 *  - hover (clickable things): pops bigger, turns pink, "click!"
 *    sticker label + burst ticks appear
 *  - down (mousedown): squash-and-burst press
 *  - scroll (page actively scrolling, incl. the pour auto-scroll):
 *    swaps to a round cream badge with up/down chevrons; returns to
 *    default/hover ~200ms after scrolling stops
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
      root.style.transform =
        `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%) ` +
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
        targetTilt = Math.max(-18, Math.min(18, (e.clientX - pointerX) * 0.9));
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
        {/* Burst ticks — hover + press states */}
        <svg className="saki-cursor-burst" viewBox="0 0 64 64" aria-hidden="true">
          <g stroke="#171717" strokeWidth="3.4" strokeLinecap="round">
            <line x1="32" y1="2" x2="32" y2="9" />
            <line x1="32" y1="55" x2="32" y2="62" />
            <line x1="2" y1="32" x2="9" y2="32" />
            <line x1="55" y1="32" x2="62" y2="32" />
            <line x1="11" y1="11" x2="16" y2="16" />
            <line x1="48" y1="48" x2="53" y2="53" />
            <line x1="53" y1="11" x2="48" y2="16" />
            <line x1="16" y1="48" x2="11" y2="53" />
          </g>
        </svg>
        {/* Chunky 4-point sparkle sticker */}
        <svg className="saki-cursor-star" viewBox="0 0 32 32" aria-hidden="true">
          <path
            d="M16 1.5 C18.2 9.4 22.6 13.8 30.5 16 C22.6 18.2 18.2 22.6 16 30.5 C13.8 22.6 9.4 18.2 1.5 16 C9.4 13.8 13.8 9.4 16 1.5 Z"
            stroke="#171717"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="16" r="2.6" fill="#f7f0e4" stroke="#171717" strokeWidth="1.4" />
        </svg>
        {/* Scroll badge — round sticker with up/down chevrons */}
        <svg className="saki-cursor-scrollbadge" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="15.5" fill="#f7f0e4" stroke="#171717" strokeWidth="2.2" />
          <path d="M11 14.5 L18 8 L25 14.5" fill="none" stroke="#EC7448" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M11 21.5 L18 28 L25 21.5" fill="none" stroke="#171717" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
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
