import { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { VideoModal } from './components/VideoModal';
import { HomeView } from './views/HomeView';
import { AboutView, AboutCardKey } from './views/AboutView';
import { YouTubeView } from './views/YouTubeView';
import { ShortsView } from './views/ShortsView';
import { BrandView } from './views/BrandView';
import { fetchPortfolioData, fallbackPortfolioData } from './data/portfolioData';
import { Language, PageRoute, PortfolioData, Theme } from './types';

function getInitialRoute(): PageRoute {
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (path === 'about' || path === 'contact') return 'about';
  if (path === 'youtube' || path === 'work' || path === 'works') return 'youtube';
  if (path === 'shorts' || path === 'instagram') return 'shorts';
  if (path === 'brand' || path === 'services') return 'brand';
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
  const [isIntroSplash, setIsIntroSplash] = useState<boolean>(() => getInitialRoute() === 'home');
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
      youtube: 'Works — sakitopia',
      shorts: 'Instagram — sakitopia',
      brand: 'Services — sakitopia',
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
    setIsIntroSplash(false);
    setCurrentRoute(route);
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIsIntroSplash(false);
    setCurrentRoute('youtube');
    setAboutTab(null);
    if (window.location.pathname !== '/youtube') {
      window.history.replaceState(null, '', '/youtube');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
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
    if (currentRoute === 'home') {
      setIsIntroSplash(false);
      setCurrentRoute('youtube');
      setAboutTab(null);
      if (window.location.pathname !== '/youtube') {
        window.history.pushState(null, '', '/youtube');
      }
      window.setTimeout(scrollFooter, 120);
    } else {
      scrollFooter();
    }
  }, [currentRoute]);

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
      {/* Global Navigation Header (subtly fades in on home after welcome to sakitopia loads) */}
      <Header
        currentRoute={currentRoute}
        onNavigate={navigateTo}
        onOpenContact={openContactInAbout}
        isContactOpen={currentRoute === 'about' && aboutTab === 'contact'}
        lang={lang}
      />

      {/* Main Routed Content View */}
      <div className="flex-1 w-full">
        {currentRoute === 'home' && (
          <HomeView
            onNavigate={navigateTo}
            lang={lang}
            autoRedirect={isIntroSplash}
            onIntroComplete={handleIntroComplete}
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

        {currentRoute === 'youtube' && (
          <div className="saki-page-enter">
            <YouTubeView
              clients={data.youtube?.clients || []}
              lang={lang}
              onOpenVideo={openVideo}
            />
          </div>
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
      </div>

      {/* Global Footer (never shown on the welcome to sakitopia home screen) */}
      {currentRoute !== 'home' && (
        <Footer
          currentRoute={currentRoute}
          onNavigate={navigateTo}
          onOpenContact={openContactInAbout}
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
