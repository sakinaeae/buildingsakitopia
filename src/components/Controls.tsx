import React from 'react';
import { Language, Theme } from '../types';

interface ControlsProps {
  lang: Language;
  onSetLang: (lang: Language) => void;
  theme: Theme;
  onToggleTheme: () => void;
}

export const Controls: React.FC<ControlsProps> = ({
  lang,
  onSetLang,
  theme,
  onToggleTheme,
}) => {
  return (
    <div className="site-controls" id="site-controls">
      <div className="ctrl-group">
        <button
          className={`flag-btn ${lang === 'en' ? 'active' : ''}`}
          data-lang="en"
          type="button"
          onClick={() => onSetLang('en')}
          title="English"
          aria-label="English language"
          id="lang-btn-en"
        >
          <img src="/assets/img/flag-en.png" alt="English" />
        </button>
        <button
          className={`flag-btn ${lang === 'fr' ? 'active' : ''}`}
          data-lang="fr"
          type="button"
          onClick={() => onSetLang('fr')}
          title="Français"
          aria-label="Langue Française"
          id="lang-btn-fr"
        >
          <img src="/assets/img/flag-fr.png" alt="Français" />
        </button>
      </div>

      <div className="ctrl-group">
        <button
          className="theme-btn"
          type="button"
          onClick={onToggleTheme}
          title={lang === 'fr' ? 'Mode sombre / clair' : 'Dark / light mode'}
          aria-label="Toggle dark and light theme"
          id="theme-toggle-btn"
        >
          <svg
            className="icon-sun"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <circle cx="12" cy="12" r="4.4" />
            <path d="M12 2v2.6M12 19.4V22M2 12h2.6M19.4 12H22M4.9 4.9l1.9 1.9M17.2 17.2l1.9 1.9M4.9 19.1l1.9-1.9M17.2 6.8l1.9-1.9" />
          </svg>
          <svg
            className="icon-moon"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M20.6 14.6A8.6 8.6 0 0 1 9.4 3.4a8.6 8.6 0 1 0 11.2 11.2z" />
          </svg>
        </button>
      </div>
    </div>
  );
};
