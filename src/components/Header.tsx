import React, { useEffect, useState } from 'react';
import { Language, PageRoute } from '../types';
import { SakitopiaLogo } from './SakitopiaLogo';

interface HeaderProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  onOpenContact: () => void;
  isContactOpen?: boolean;
  hiddenUntilReady?: boolean;
  lang: Language;
}

export const NAV_ITEMS = [
  { key: 'nav.youtube', route: 'youtube' as PageRoute, href: '/youtube', labelEn: 'work', labelFr: 'projets', vb: '0 0 169.38 70.6', sw: 7.5, d: 'M25.01,47.31c35.51,12.13,73.93,15.65,111.05,10.15,7.48-1.11,15.1-2.65,21.52-6.65s11.48-10.95,11.29-18.51c-.17-6.62-4.31-12.66-9.65-16.58s-11.76-6.04-18.15-7.78C101.82-2.82,59.44-1.88,20.7,10.6,12.25,13.32,2.84,17.82.86,26.47c-1.57,6.86,2.28,13.78,6.79,19.17,11.44,13.67,28.34,22.64,46.07,24.46' },
  { key: 'nav.about', route: 'about' as PageRoute, href: '/about', labelEn: 'about', labelFr: 'à propos', vb: '0 0 213.38 93.44', sw: 10, d: 'M183.13,11.74C134.71-3.89,81.19-3.2,33.2,13.67c-8.99,3.16-18.05,7.04-24.66,13.91S-1.69,44.94,1.93,53.76c3.93,9.58,14.62,14.23,24.42,17.56,43.2,14.69,88.88,22.03,134.51,21.61,13.58-.13,28.09-1.26,38.83-9.57,8.48-6.56,13.54-17.33,13.18-28.05-.36-10.72-6.14-21.12-15.05-27.09' },
];

export const NAV_CONTACT = {
  key: 'nav.contact',
  labelEn: 'contact',
  labelFr: 'contact',
  vb: NAV_ITEMS[1].vb,
  sw: NAV_ITEMS[1].sw,
  d: NAV_ITEMS[1].d
};

export const Header: React.FC<HeaderProps> = ({
  currentRoute,
  onNavigate,
  onOpenContact,
  isContactOpen = false,
  hiddenUntilReady = false,
  lang,
}) => {
  const isHome = currentRoute === 'home';
  const [scrolled, setScrolled] = useState(false);
  const [isWorkInView, setIsWorkInView] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const threshold = isHome ? Math.max(260, window.innerHeight * 0.42) : 24;
      setScrolled(window.scrollY > threshold);
      if (isHome) {
        setIsWorkInView(window.scrollY > window.innerHeight * 0.4);
      } else {
        setIsWorkInView(false);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHome]);

  const handleNavClick = (e: React.MouseEvent, route: PageRoute) => {
    e.preventDefault();
    if (route === 'youtube' && isHome) {
      const target =
        document.getElementById('intro-statement-section') ||
        document.getElementById('work-folders-section');
      if (target) {
        const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top - 96);
        window.scrollTo({ top, behavior: 'smooth' });
        return;
      }
    }
    onNavigate(route);
  };

  return (
    <header
      className={`site-header ${isHome ? 'site-header--home' : ''} ${scrolled ? 'is-scrolled' : ''}`}
      id="site-header"
      aria-hidden={hiddenUntilReady || undefined}
      style={
        hiddenUntilReady
          ? {
              opacity: 0,
              transform: 'translateY(-14px)',
              pointerEvents: 'none',
              transition: 'opacity 0.4s cubic-bezier(0.22, 1, 0.36, 1), transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
              animation: 'none',
            }
          : isHome
          ? {
              opacity: 1,
              transform: 'translateY(0)',
              transition: 'opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1), transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
              animation: 'none',
            }
          : undefined
      }
    >
      <a
        href="/"
        onClick={(e) => {
          e.preventDefault();
          onNavigate('home');
        }}
        className="home-btn"
        title={lang === 'fr' ? 'Accueil' : 'Home'}
        aria-label={lang === 'fr' ? 'Accueil' : 'Home'}
        id="sakitopia-home-logo-btn"
      >
        <SakitopiaLogo className="text-[28px]" animateDot followHover />
      </a>

      <nav className="site-nav">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.route === 'youtube'
              ? (isHome ? isWorkInView : currentRoute === 'youtube')
              : currentRoute === item.route;
          const label = lang === 'fr' ? item.labelFr : item.labelEn;
          return (
            <a
              key={item.key}
              href={item.href}
              onClick={(e) => handleNavClick(e, item.route)}
              className={`nav-item ${isActive ? 'active' : ''}`}
              id={`nav-link-${item.route}`}
            >
              <span>{label}</span>
              <svg
                className="nav-underline"
                viewBox={item.vb}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  pathLength="1000"
                  d={item.d}
                  fill="none"
                  stroke="#ff0000"
                  strokeWidth={item.sw}
                  strokeLinecap="butt"
                />
              </svg>
            </a>
          );
        })}

        <button
          type="button"
          className={`nav-item nav-contact ${isContactOpen ? 'active' : ''}`}
          onClick={onOpenContact}
          id="nav-contact-btn"
        >
          <span>{lang === 'fr' ? NAV_CONTACT.labelFr : NAV_CONTACT.labelEn}</span>
          <svg
            className="nav-underline"
            viewBox={NAV_CONTACT.vb}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              pathLength="1000"
              d={NAV_CONTACT.d}
              fill="none"
              stroke="#ff0000"
              strokeWidth={NAV_CONTACT.sw}
              strokeLinecap="butt"
            />
          </svg>
        </button>
      </nav>
    </header>
  );
};
