import React, { useEffect, useRef, useState } from 'react';
import type { Language, PageRoute } from '../types';
import { SakitopiaLogo } from '../components/SakitopiaLogo';

interface HomeViewProps {
  onNavigate: (route: PageRoute) => void;
  lang: Language;
  autoRedirect?: boolean;
  onIntroComplete?: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  lang,
  autoRedirect = false,
  onIntroComplete,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [hoveredStar, setHoveredStar] = useState<string | null>(null);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    // Add intro and playing classes for orchestrated entrance sequence
    document.documentElement.classList.add('intro');
    
    const startPlay = requestAnimationFrame(() => {
      document.documentElement.classList.add('playing');
    });

    // After entry animations conclude, transition to infinite loop bump state
    const timer = setTimeout(() => {
      document.documentElement.classList.remove('intro', 'playing');
      document.documentElement.classList.add('loaded');
    }, 2800);

    let fadeTimer: number | undefined;
    let redirectTimer: number | undefined;
    if (autoRedirect && onIntroComplete) {
      fadeTimer = window.setTimeout(() => {
        setFadingOut(true);
      }, 2800);
      redirectTimer = window.setTimeout(() => {
        onIntroComplete();
      }, 3300);
    }

    return () => {
      cancelAnimationFrame(startPlay);
      clearTimeout(timer);
      if (fadeTimer) clearTimeout(fadeTimer);
      if (redirectTimer) clearTimeout(redirectTimer);
      document.documentElement.classList.remove('intro', 'playing', 'loaded');
    };
  }, [autoRedirect, onIntroComplete]);

  const starLinks: { route: PageRoute; href: string; labelEn: string; labelFr: string }[] = [
    { route: 'about', href: '/about', labelEn: 'about', labelFr: 'à propos' },
    { route: 'youtube', href: '/youtube', labelEn: 'work', labelFr: 'projets' },
    { route: 'shorts', href: '/shorts', labelEn: 'instagram', labelFr: 'instagram' },
    { route: 'brand', href: '/brand', labelEn: 'services', labelFr: 'services' },
  ];

  return (
    <main
      className={`home-root transition-opacity duration-500 ease-out ${fadingOut ? 'opacity-0' : 'opacity-100'}`}
      ref={rootRef}
      id="home-root"
    >
      <div className="home-center flex flex-col items-center justify-center gap-1 md:gap-2">
        {/* Line 1: "welcome to" headline */}
        <h1
          className="home-title"
          aria-label="welcome to sakitopia"
          style={{ fontSize: 'clamp(40px, 7.5vw, 108px)', lineHeight: 0.95 }}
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

        {/* Line 2: Lowercase "sakitopia" logo with red dot on first "i" */}
        <div
          className="leading-none"
          style={{
            fontSize: 'clamp(62px, 16vw, 224px)',
            animationDelay: '0.65s',
          }}
        >
          <SakitopiaLogo className="text-[#171717]" />
        </div>
      </div>

      {/* 4 interactive navigation stars (shown when revisiting Home manually) */}
      {!autoRedirect && (
        <div className="home-stars" id="home-stars" role="navigation" aria-label="Portfolio sections">
          {starLinks.map((star, idx) => {
            const label = lang === 'fr' ? star.labelFr : star.labelEn;
            const isHovered = hoveredStar === star.route;

            return (
              <div key={star.route} className="relative flex flex-col items-center">
                <a
                  className="home-star"
                  href={star.href}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(star.route);
                  }}
                  onMouseEnter={() => setHoveredStar(star.route)}
                  onMouseLeave={() => setHoveredStar(null)}
                  aria-label={label}
                  title={label}
                  style={{ animationDelay: `${1.4 + idx * 0.1}s` }}
                  id={`home-star-${star.route}`}
                >
                  <svg width="42" height="42" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M12 1.5l2.9 6.6 7.1.7-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7L1.9 8.8l7.1-.7z"
                      fill="currentColor"
                    />
                  </svg>
                </a>

                {/* Subtle hover tooltip showing target section */}
                {isHovered && (
                  <div
                    className="absolute -top-7 whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-bold tracking-wider lowercase bg-[#171717] text-white dark:bg-[#f2f2ef] dark:text-[#171717] pointer-events-none shadow-sm transition-all duration-150"
                    style={{ transform: 'translateY(-2px)' }}
                  >
                    {label}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
};
