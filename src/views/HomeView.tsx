import React, { useEffect, useRef, useState } from 'react';
import type { Language, PageRoute } from '../types';

interface HomeViewProps {
  onNavigate: (route: PageRoute) => void;
  lang: Language;
}

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate, lang }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [hoveredStar, setHoveredStar] = useState<string | null>(null);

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

    return () => {
      cancelAnimationFrame(startPlay);
      clearTimeout(timer);
      document.documentElement.classList.remove('intro', 'playing', 'loaded');
    };
  }, []);

  const starLinks: { route: PageRoute; href: string; labelEn: string; labelFr: string }[] = [
    { route: 'about', href: '/about', labelEn: 'About me', labelFr: 'À propos' },
    { route: 'youtube', href: '/youtube', labelEn: 'Works', labelFr: 'Works' },
    { route: 'shorts', href: '/shorts', labelEn: 'Shorts', labelFr: 'Shorts' },
    { route: 'brand', href: '/brand', labelEn: 'Brand content', labelFr: 'Brand content' },
  ];

  return (
    <main className="home-root" ref={rootRef} id="home-root">
      <div className="home-center">
        {/* Main "WELCOME TO" headline with individual animated glyphs */}
        <h1 className="home-title" aria-label="WELCOME TO SAKITOPIA">
          <span className="line">
            <span className="word">
              <span className="letter" style={{ animationDelay: '0s' }}>W</span>
              <span className="letter" style={{ animationDelay: '0.045s' }}>E</span>
              <span className="letter" style={{ animationDelay: '0.09s' }}>L</span>
              <span className="letter" style={{ animationDelay: '0.135s' }}>C</span>
              <span className="letter" style={{ animationDelay: '0.18s' }}>O</span>
              <span className="letter" style={{ animationDelay: '0.225s' }}>M</span>
              <span className="letter" style={{ animationDelay: '0.27s' }}>E</span>
            </span>
            <span className="letter space">&nbsp;</span>
            <span className="word">
              <span className="letter" style={{ animationDelay: '0.33s' }}>T</span>
              <span className="letter" style={{ animationDelay: '0.375s' }}>O</span>
              <img
                className="excla"
                src="/assets/img/excla.png"
                alt="!"
                style={{ animationDelay: '0.75s' }}
              />
            </span>
          </span>
        </h1>

        {/* Signature handwritten "sakitopia" script centered over the title */}
        <img
          className="home-script"
          src="/assets/img/textesakitopia.svg"
          alt="sakitopia"
          style={{ animationDelay: '1.05s' }}
        />
      </div>

      {/* 4 interactive navigation stars */}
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
                  className="absolute -top-7 whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-mono tracking-wider uppercase bg-[#171717] text-white dark:bg-[#f2f2ef] dark:text-[#171717] pointer-events-none shadow-sm transition-all duration-150"
                  style={{ transform: 'translateY(-2px)' }}
                >
                  {label}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
};
