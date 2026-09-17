import { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { Controls } from './components/Controls';
import { ContactBadge } from './components/ContactBadge';
import { VideoModal } from './components/VideoModal';
import { HomeView } from './views/HomeView';
import { AboutView } from './views/AboutView';
import { YouTubeView } from './views/YouTubeView';
import { ShortsView } from './views/ShortsView';
import { BrandView } from './views/BrandView';
import { fetchPortfolioData, fallbackPortfolioData } from './data/portfolioData';
import { Language, PageRoute, PortfolioData, Theme } from './types';

function getInitialRoute(): PageRoute {
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (path === 'about') return 'about';
  if (path === 'youtube') return 'youtube';
  if (path === 'shorts') return 'shorts';
  if (path === 'brand') return 'brand';
  return 'home';
}

export default function App() {
  const [data, setData] = useState<PortfolioData>(fallbackPortfolioData);
  const [currentRoute, setCurrentRoute] = useState<PageRoute>(getInitialRoute);
  const [lang, setLang] = useState<Language>(() => {
    try {
      const ql = new URLSearchParams(window.location.search).get('lang');
      if (ql === 'fr' || ql === 'en') return ql;
      return localStorage.getItem('cc_lang') === 'fr' ? 'fr' : 'en';
    } catch {
      return 'en';
    }
  });
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const qt = new URLSearchParams(window.location.search).get('theme');
      if (qt === 'dark' || qt === 'light') return qt;
      return localStorage.getItem('cc_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [isContactOpen, setIsContactOpen] = useState(false);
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
      about: lang === 'fr' ? 'À propos — sakitopia' : 'About me — sakitopia',
      youtube: 'Works — sakitopia',
      shorts: 'Shorts — sakitopia',
      brand: lang === 'fr' ? 'Brand content — sakitopia' : 'Brand content — sakitopia',
    };
    document.title = titles[currentRoute] || 'sakitopia — Portfolio';
  }, [currentRoute, lang]);

  // Handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      setCurrentRoute(getInitialRoute());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = useCallback((route: PageRoute) => {
    setCurrentRoute(route);
    const targetPath = route === 'home' ? '/' : `/${route}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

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
    <div className="sakitopia-app-container min-h-screen relative" id="sakitopia-app">
      {/* Global Navigation Header */}
      <Header
        currentRoute={currentRoute}
        onNavigate={navigateTo}
        onOpenContact={() => setIsContactOpen(true)}
        isContactOpen={isContactOpen}
        lang={lang}
      />

      {/* Language and Theme Controls */}
      <Controls
        lang={lang}
        onSetLang={setLang}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* Main Routed Content View */}
      {currentRoute === 'home' && (
        <HomeView onNavigate={navigateTo} lang={lang} />
      )}

      {currentRoute === 'about' && (
        <AboutView
          about={data.about}
          lang={lang}
          onOpenVideo={(url, title) => openVideo(url, title)}
        />
      )}

      {currentRoute === 'youtube' && (
        <YouTubeView
          clients={data.youtube?.clients || []}
          lang={lang}
          onOpenVideo={openVideo}
        />
      )}

      {currentRoute === 'shorts' && (
        <ShortsView
          items={data.shorts?.items || []}
          lang={lang}
        />
      )}

      {currentRoute === 'brand' && (
        <BrandView
          clients={data.brand?.clients || []}
          lang={lang}
          onOpenVideo={openVideo}
        />
      )}

      {/* Contact Badge Swinging Modal */}
      <ContactBadge
        isOpen={isContactOpen}
        onClose={() => setIsContactOpen(false)}
        contact={data.contact}
        lang={lang}
      />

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
