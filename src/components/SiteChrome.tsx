import React, { useEffect, useRef, useState } from 'react';
import { SakitopiaLogo } from './SakitopiaLogo';

/**
 * Site chrome Sakina asked for after the Instagram integration:
 * an orange dot + trailing ring custom cursor, and a brief
 * branded loader. Styles live in src/index.css (.saki-cursor-*,
 * .saki-loader-*).
 */

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input, select, textarea, label, summary, [data-cursor="hover"]';
const TEXT_FIELD_SELECTOR =
  'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), textarea, select, [contenteditable="true"]';

/**
 * Orange dot that tracks the pointer exactly, with a ring that
 * trails behind it (lerp). Fine-pointer devices only — touch
 * devices keep their native behaviour and never see this.
 * The ring grows over interactive elements and shrinks on
 * mousedown. Over text fields the custom cursor hides and the
 * native text cursor returns. prefers-reduced-motion removes
 * the trailing lag (ring snaps to the pointer).
 */
export const CustomCursor: React.FC = () => {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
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
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.classList.add('has-custom-cursor');

    let pointerX = -100;
    let pointerY = -100;
    let ringX = -100;
    let ringY = -100;
    let visible = false;
    let rafId: number | null = null;

    const render = () => {
      rafId = null;
      const lerp = reducedMotion ? 1 : 0.18;
      ringX += (pointerX - ringX) * lerp;
      ringY += (pointerY - ringY) * lerp;
      dot.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%)`;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      if (Math.abs(pointerX - ringX) > 0.1 || Math.abs(pointerY - ringY) > 0.1) {
        rafId = window.requestAnimationFrame(render);
      }
    };
    const schedule = () => {
      if (rafId === null) rafId = window.requestAnimationFrame(render);
    };

    const setState = (state: 'default' | 'hover' | 'text') => {
      dot.dataset.state = state;
      ring.dataset.state = state;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      pointerX = e.clientX;
      pointerY = e.clientY;
      if (!visible) {
        visible = true;
        ringX = pointerX;
        ringY = pointerY;
        dot.classList.add('is-visible');
        ring.classList.add('is-visible');
      }
      schedule();
    };

    const handlePointerOver = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target || typeof target.closest !== 'function') return;
      if (target.closest(TEXT_FIELD_SELECTOR)) {
        setState('text');
      } else if (target.closest(INTERACTIVE_SELECTOR)) {
        setState('hover');
      } else {
        setState('default');
      }
    };

    const handlePointerDown = () => {
      dot.classList.add('is-down');
      ring.classList.add('is-down');
    };
    const handlePointerUp = () => {
      dot.classList.remove('is-down');
      ring.classList.remove('is-down');
    };
    const handleLeave = () => {
      visible = false;
      dot.classList.remove('is-visible', 'is-down');
      ring.classList.remove('is-visible', 'is-down');
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerover', handlePointerOver, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    document.documentElement.addEventListener('pointerleave', handleLeave);
    window.addEventListener('blur', handleLeave);

    return () => {
      document.documentElement.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerover', handlePointerOver);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      document.documentElement.removeEventListener('pointerleave', handleLeave);
      window.removeEventListener('blur', handleLeave);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <div ref={ringRef} className="saki-cursor-ring" data-state="default" aria-hidden="true">
        <span className="saki-cursor-ring-inner" />
      </div>
      <div ref={dotRef} className="saki-cursor-dot" data-state="default" aria-hidden="true">
        <span className="saki-cursor-dot-inner" />
      </div>
    </>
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
