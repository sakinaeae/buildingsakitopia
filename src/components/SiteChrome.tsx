import React, { useEffect, useRef, useState } from 'react';
import { SakitopiaLogo } from './SakitopiaLogo';

/**
 * Site chrome: a brief branded loader.
 * Styles live in src/index.css (.saki-loader-*).
 */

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
