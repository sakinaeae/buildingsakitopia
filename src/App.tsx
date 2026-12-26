import { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CustomCursor, SiteLoader } from './components/SiteChrome';
import { VideoModal } from './components/VideoModal';
import { HomeView } from './views/HomeView';
import { AboutView, AboutCardKey } from './views/AboutView';
import { GalleryView } from './views/GalleryView';
import { fetchPortfolioData, fallbackPortfolioData } from './data/portfolioData';
import { Language, PageRoute, PortfolioData, Theme } from './types';

function getInitialRoute(): PageRoute {
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (path === 'about' || path === 'contact') return 'about';
  if (path === 'youtube' || path === 'work' || path === 'works') return 'youtube';
  if (path === 'shorts' || path === 'instagram') return 'shorts';
  return 'home';
}

function getInitialAboutTab(): AboutCardKey | null {
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (path === 'contact') return 'contact';
  try {
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab === 'desc' || tab === 'cv' || tab === 'contact') {
      return tab;
    }
  } catch {
    // ignore
  }
  return null;
}

export default function App() {
  const [data, setData] = useState<PortfolioData>(fallbackPortfolioData);
  const [currentRoute, setCurrentRoute] = useState<PageRoute>(getInitialRoute);
  const [homeHeaderReady, setHomeHeaderReady] = useState<boolean>(() => getInitialRoute() !== 'home');
  const [homePourComplete, setHomePourComplete] = useState<boolean>(() => getInitialRoute() !== 'home');
  const [homeResetKey, setHomeResetKey] = useState(0);
  const [aboutTab, setAboutTab] = useState<AboutCardKey | null>(getInitialAboutTab);
  const [tabRequestKey, setTabRequestKey] = useState(0);

  const [lang] = useState<Language>(() => {
    try {
      const ql = new URLSearchParams(window.location.search).get('lang');
      if (ql === 'fr' || ql === 'en') return ql;
      return localStorage.getItem('cc_lang') === 'fr' ? 'fr' : 'en';
    } catch {
      return 'en';
    }
  });
  const [theme] = useState<Theme>(() => {
    try {
      const qt = new URLSearchParams(window.location.search).get('theme');
      if (qt === 'dark' || qt === 'light') return qt;
      return localStorage.getItem('cc_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [videoModal, setVideoModal] = useState<{
    isOpen: boolean;
    url?: string;
    title?: string;
    role?: string;
    desc?: string;
    photos?: string[];
  }>({ isOpen: false });

  // Load portfolio data
  useEffect(() => {
    fetchPortfolioData().then((res) => {
      if (res) setData(res);
    });
  }, []);

  // Update theme on html root
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem('cc_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Update lang on html root and storage
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('cc_lang', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  // Update document title dynamically based on route and language
  useEffect(() => {
    const titles: Record<PageRoute, string> = {
      home: 'sakitopia — Portfolio',
      about: lang === 'fr' ? 'À propos — sakitopia' : 'About — sakitopia',
      youtube: 'Work — sakitopia',
      shorts: 'Instagram — sakitopia',
      brand: 'sakitopia — Portfolio',
    };
    document.title = titles[currentRoute] || 'sakitopia — Portfolio';
  }, [currentRoute, aboutTab, lang]);

  // Handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      setCurrentRoute(getInitialRoute());
      setAboutTab(getInitialAboutTab());
      setTabRequestKey((k) => k + 1);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = useCallback((route: PageRoute) => {
    if (route === 'youtube') {
      // Work is integrated directly into the welcome to sakitopia page layout so users can scroll back up to the hero
      setCurrentRoute('home');
      setHomeHeaderReady(true);
      setHomePourComplete(true);
      setAboutTab(null);
      if (window.location.pathname !== '/work' && window.location.pathname !== '/youtube') {
        window.history.pushState(null, '', '/work');
      }
      requestAnimationFrame(() => {
        const target =
          document.getElementById('intro-statement-section') ||
          document.getElementById('work-folders-section');
        if (target) {
          const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top - 96);
          window.scrollTo({ top, behavior: 'smooth' });
        }
      });
      return;
    }

    setCurrentRoute(route);
    if (route === 'home') {
      setHomeHeaderReady(false);
      setHomePourComplete(false);
      setHomeResetKey((k) => k + 1);
    } else {
      setHomeHeaderReady(true);
      setHomePourComplete(true);
    }
    if (route === 'about') {
      setAboutTab('desc');
      setTabRequestKey((k) => k + 1);
    } else {
      setAboutTab(null);
    }
    const targetPath = route === 'home' ? '/' : `/${route}`;
    if (window.location.pathname + window.location.search !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: route === 'home' ? 'auto' : 'smooth' });
  }, []);

  const handleHomeRippleComplete = useCallback(() => {
    setHomeHeaderReady(true);
  }, []);

  const handleHomePourCompleteChange = useCallback((complete: boolean) => {
    setHomePourComplete(complete);
  }, []);

  const openContactInAbout = useCallback(() => {
    const scrollFooter = () => {
      const footer = document.getElementById('site-footer');
      if (footer) {
        footer.scrollIntoView({ behavior: 'smooth', block: 'end' });
      } else {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
      }
    };
    if (currentRoute === 'home' && (!homeHeaderReady || !homePourComplete)) {
      setHomeHeaderReady(true);
      setHomePourComplete(true);
      window.setTimeout(scrollFooter, 120);
    } else {
      scrollFooter();
    }
  }, [currentRoute, homeHeaderReady, homePourComplete]);

  const openVideo = useCallback((url: string, title?: string, role?: string, desc?: string, photos?: string[]) => {
    setVideoModal({
      isOpen: true,
      url,
      title,
      role,
      desc,
      photos,
    });
  }, []);

  const closeVideo = useCallback(() => {
    setVideoModal((prev) => ({ ...prev, isOpen: false }));
  }, []);

  return (
    <div className="sakitopia-app-container min-h-screen flex flex-col relative" id="sakitopia-app">
      {/* Brief branded loader, once per page load */}
      <SiteLoader />
      {/* Orange dot + trailing ring cursor (fine-pointer only) */}
      <CustomCursor />
      {/* Global Navigation Header (hidden during welcome & pour scroll, appears once pour is over) */}
      <Header
        currentRoute={currentRoute}
        onNavigate={navigateTo}
        onOpenContact={openContactInAbout}
        isContactOpen={currentRoute === 'about' && aboutTab === 'contact'}
        hiddenUntilReady={currentRoute === 'home' && !homePourComplete}
        lang={lang}
      />

      {/* Main Routed Content View */}
      <div className="flex-1 w-full">
        {(currentRoute === 'home' || currentRoute === 'youtube') && (
          <HomeView
            key={homeResetKey}
            onNavigate={navigateTo}
            lang={lang}
            clients={data.youtube?.clients || []}
            onOpenVideo={openVideo}
            onRippleComplete={handleHomeRippleComplete}
            onPourCompleteChange={handleHomePourCompleteChange}
            initialSection={currentRoute === 'youtube' ? 'work' : 'hero'}
          />
        )}

        {currentRoute === 'about' && (
          <AboutView
            about={data.about}
            lang={lang}
            requestedTab={aboutTab}
            tabRequestKey={tabRequestKey}
          />
        )}

        {currentRoute === 'shorts' && (
          <GalleryView
            items={data.shorts?.items || []}
            lang={lang}
          />
        )}
      </div>

      {/* Global Footer (shown after home ripple finishes and on all subpages) */}
      {(currentRoute !== 'home' || homeHeaderReady) && (
        <Footer
          currentRoute={currentRoute}
          onNavigate={navigateTo}
          onOpenContact={openContactInAbout}
          lang={lang}
        />
      )}

      {/* Video / Media Player Modal */}
      <VideoModal
        isOpen={videoModal.isOpen}
        onClose={closeVideo}
        url={videoModal.url}
        title={videoModal.title}
        role={videoModal.role}
        desc={videoModal.desc}
        photos={videoModal.photos}
        lang={lang}
      />
    </div>
  );
}
