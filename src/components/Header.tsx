import React from 'react';
import { Language, PageRoute } from '../types';

interface HeaderProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  onOpenContact: () => void;
  isContactOpen?: boolean;
  lang: Language;
}

export const NAV_ITEMS = [
  { key: 'nav.about', route: 'about' as PageRoute, href: '/about', labelEn: 'About me', labelFr: 'À propos', vb: '0 0 213.38 93.44', sw: 10, d: 'M183.13,11.74C134.71-3.89,81.19-3.2,33.2,13.67c-8.99,3.16-18.05,7.04-24.66,13.91S-1.69,44.94,1.93,53.76c3.93,9.58,14.62,14.23,24.42,17.56,43.2,14.69,88.88,22.03,134.51,21.61,13.58-.13,28.09-1.26,38.83-9.57,8.48-6.56,13.54-17.33,13.18-28.05-.36-10.72-6.14-21.12-15.05-27.09' },
  { key: 'nav.youtube', route: 'youtube' as PageRoute, href: '/youtube', labelEn: 'Works', labelFr: 'Works', vb: '0 0 169.38 70.6', sw: 7.5, d: 'M25.01,47.31c35.51,12.13,73.93,15.65,111.05,10.15,7.48-1.11,15.1-2.65,21.52-6.65s11.48-10.95,11.29-18.51c-.17-6.62-4.31-12.66-9.65-16.58s-11.76-6.04-18.15-7.78C101.82-2.82,59.44-1.88,20.7,10.6,12.25,13.32,2.84,17.82.86,26.47c-1.57,6.86,2.28,13.78,6.79,19.17,11.44,13.67,28.34,22.64,46.07,24.46' },
  { key: 'nav.shorts', route: 'shorts' as PageRoute, href: '/shorts', labelEn: 'Shorts', labelFr: 'Shorts', vb: '0 0 138.36 60.64', sw: 7.5, d: 'M99.55,4.18C75.02-1.92,48.64-.4,24.96,8.49c-7.15,2.68-14.28,6.19-19.18,12.05s-7.07,14.54-3.53,21.31c3.48,6.65,11.2,9.74,18.42,11.78,26.99,7.63,55.68,8,83.44,3.99,7.13-1.03,14.36-2.39,20.68-5.84,6.32-3.45,11.69-9.32,12.87-16.43s-2.85-15.19-9.78-17.14' },
  { key: 'nav.brand', route: 'brand' as PageRoute, href: '/brand', labelEn: 'Brand content', labelFr: 'Brand content', vb: '0 0 97.16 70.7', sw: 5, d: 'M71.22,19.24c-13.49-5.96-28.93-7.43-43.3-4.12C15.64,17.95,2.96,25.83.8,38.24c-2.07,11.92,6.84,23.68,17.97,28.44s23.82,3.94,35.75,1.94c9.46-1.58,19.02-3.95,27.07-9.17s14.45-13.75,15.02-23.32c.62-10.36-5.72-20.26-14.27-26.14C73.79,4.1,63.33,1.67,53.01.5' },
];

export const NAV_CONTACT = {
  key: 'nav.contact',
  labelEn: 'Contact me',
  labelFr: 'Contact',
  vb: NAV_ITEMS[0].vb,
  sw: NAV_ITEMS[0].sw,
  d: NAV_ITEMS[0].d
};

export const Header: React.FC<HeaderProps> = ({
  currentRoute,
  onNavigate,
  onOpenContact,
  isContactOpen = false,
  lang,
}) => {
  return (
    <>
      {currentRoute !== 'home' && (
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
          <img src="/assets/img/logo-black.png" alt="sakitopia home" />
        </a>
      )}

      <header className="site-header" id="site-header">
        <nav className="site-nav">
          {NAV_ITEMS.map((item) => {
            const isActive = currentRoute === item.route;
            const label = lang === 'fr' ? item.labelFr : item.labelEn;
            return (
              <a
                key={item.key}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.route);
                }}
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
            className="nav-item nav-contact"
            aria-haspopup="dialog"
            aria-expanded={isContactOpen ? 'true' : 'false'}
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
    </>
  );
};
