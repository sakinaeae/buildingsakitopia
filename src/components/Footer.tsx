import React, { useEffect, useState } from 'react';
import { PageRoute } from '../types';
import { SakitopiaLogo } from './SakitopiaLogo';
import { FOLDER_CYCLE_FRAMES } from '../data/folderPalette';

interface FooterProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  onOpenContact: () => void;
  lang?: string;
}

export const SOCIAL_LINKS = {
  instagram: 'https://www.instagram.com/sakitopia/',
  behance: 'https://www.behance.net/sakitopia/projects',
  linkedin: 'https://www.linkedin.com/in/sakitopia',
  linktree: 'https://linktr.ee/sakitopia',
  portfolio: 'https://sakinaali-portfolio.vercel.app',
  email: 'sakitopia.co@gmail.com',
  cv: '/assets/sakitopia-cv.pdf',
};

const PILL_CLASS =
  'inline-flex items-center justify-center sm:justify-start gap-0 sm:gap-2 rounded-full bg-white text-[#171717] border border-[#171717] w-9 h-9 p-0 sm:w-auto sm:h-auto sm:px-5 sm:py-2.5 sm:text-[13px] md:px-6 md:py-3.5 md:text-[14px] font-bold tracking-[0.005em] whitespace-nowrap shadow-[0_4px_14px_-8px_rgba(0,0,0,0.22)] transition-all duration-300 ease-out hover:bg-[#c8231c] hover:text-white hover:border-[#c8231c] hover:-translate-y-0.5 hover:scale-[1.03] active:scale-[0.98] no-underline';

const ICON_CLASS = 'w-4 h-4 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4 flex-shrink-0';
const LABEL_CLASS = 'hidden sm:inline';

export const Footer: React.FC<FooterProps> = ({ lang }) => {
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % FOLDER_CYCLE_FRAMES.length);
    }, 360);

    return () => window.clearInterval(timer);
  }, []);

  const talkFrame = FOLDER_CYCLE_FRAMES[frameIdx];

  return (
    <footer
      className="relative z-20 w-full bg-[#fafaf7] text-[#171717] overflow-hidden"
      id="site-footer"
      style={{ fontFamily: "'Montserrat', system-ui, -apple-system, sans-serif" }}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-10 pt-14 sm:pt-16 md:pt-24 pb-8 md:pb-10">
        <div className="text-center flex flex-col items-center">
          {/* Giant Two-Tone Display Headline — 'talk' snaps through Work folder colors & carton paper textures like a GIF */}
          <h2 className="m-0 font-extrabold tracking-[-0.048em] leading-[0.88] text-[clamp(62px,13vw,168px)] select-none">
            <span className="text-[#171717]">let&apos;s </span>
            <span
              className="inline-block origin-center pr-[0.06em] pb-[0.04em]"
              style={{
                backgroundImage: `linear-gradient(${talkFrame.color}, ${talkFrame.color}), url(${talkFrame.texture})`,
                backgroundSize: '100% 100%, 160px 160px',
                backgroundRepeat: 'no-repeat, repeat',
                backgroundPosition: `0 0, ${talkFrame.pos}`,
                backgroundBlendMode: 'color, normal',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                color: 'transparent',
                WebkitTextFillColor: 'transparent',
                transform: `rotate(${talkFrame.rotate}deg) scale(${talkFrame.scale})`,
                WebkitTextStroke: talkFrame.stroke ? '1.5px rgba(23, 23, 23, 0.24)' : '0px transparent',
                paintOrder: 'stroke fill',
                filter: talkFrame.stroke
                  ? 'drop-shadow(0 2px 0 rgba(23, 23, 23, 0.14))'
                  : 'drop-shadow(0 2px 2px rgba(0, 0, 0, 0.10))',
              }}
            >
              talk
            </span>
          </h2>

          {/* Subtitle inviting work and collaborations */}
          <p
            className="mt-4 sm:mt-5 mb-0 text-[14px] sm:text-[15.5px] font-medium text-[#171717]/70 max-w-[52ch] mx-auto leading-relaxed lowercase"
            style={{ fontFamily: "'Montserrat', system-ui, -apple-system, sans-serif" }}
          >
            {lang === 'fr' ? (
              <>
                disponible pour des projets freelance, collaborations créatives ou juste pour échanger —
                <span className="block mt-1">au plaisir de connecter !</span>
              </>
            ) : (
              <>
                got an idea, a project, a collaboration in mind or just want to say hi?
                <span className="block mt-1">feel free to connect!</span>
              </>
            )}
          </p>

          {/* Single-row icon circles on mobile; full labeled pills on sm+ */}
          <div className="mt-6 sm:mt-8 md:mt-10 flex flex-nowrap sm:flex-wrap items-center justify-center gap-2 sm:gap-2.5 md:gap-3">
            <a
              href={`mailto:${SOCIAL_LINKS.email}`}
              aria-label={SOCIAL_LINKS.email}
              title={SOCIAL_LINKS.email}
              className={PILL_CLASS}
            >
              <svg
                className={ICON_CLASS}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
              <span className={LABEL_CLASS}>{SOCIAL_LINKS.email}</span>
            </a>

            <a
              href={SOCIAL_LINKS.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              title="LinkedIn"
              className={PILL_CLASS}
            >
              <svg className={ICON_CLASS} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
              <span className={LABEL_CLASS}>LinkedIn</span>
            </a>

            <a
              href={SOCIAL_LINKS.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              title="Instagram"
              className={PILL_CLASS}
            >
              <svg className={ICON_CLASS} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="currentColor" strokeWidth="2" />
                <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2" />
                <circle cx="17.6" cy="6.4" r="1.4" />
              </svg>
              <span className={LABEL_CLASS}>Instagram</span>
            </a>

            <a
              href={SOCIAL_LINKS.behance}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Behance"
              title="Behance"
              className={PILL_CLASS}
            >
              <svg className={ICON_CLASS} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M22 7h-7v-2h7v2zm1.726 10c-.442 1.297-2.029 3-5.101 3-3.074 0-5.564-1.729-5.564-5.675 0-3.91 2.325-5.92 5.466-5.92 3.082 0 4.964 1.782 5.375 4.426.078.506.109 1.188.095 2.14H15.97c.13 3.211 3.483 3.312 4.588 2.029h3.168zm-7.686-4h4.965c-.105-1.547-1.136-2.219-2.477-2.219-1.466 0-2.277.768-2.488 2.219zm-9.574 6.988H0V5.021h6.953c5.476.081 5.58 5.444 2.72 6.906 3.461 1.26 3.577 8.061-3.207 8.061zM3 11h3.584c2.508 0 2.906-3-.312-3H3v3zm3.391 3H3v3.016h3.341c3.055 0 2.868-3.016.05-3.016z" />
              </svg>
              <span className={LABEL_CLASS}>Behance</span>
            </a>

            <a
              href={SOCIAL_LINKS.linktree}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Linktree"
              title="Linktree"
              className={PILL_CLASS}
            >
              <svg className={ICON_CLASS} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M13.736 5.853l4.005-4.117 2.325 2.38-4.2 4.005h5.908v3.305h-5.937l4.229 4.108-2.325 2.334-5.741-5.769-5.741 5.769-2.325-2.334 4.229-4.108H2.226V8.121h5.908l-4.2-4.005 2.324-2.38 4.005 4.117V0h3.473v5.853zM10.263 16.25h3.473V24h-3.473v-7.75z" />
              </svg>
              <span className={LABEL_CLASS}>Linktree</span>
            </a>
          </div>
        </div>

        {/* Bottom Quiet Copyright Bar */}
        <div className="mt-20 md:mt-28 pt-5 border-t border-black/10 flex items-center justify-center text-[12px] font-medium text-black/55">
          <p className="m-0 inline-flex items-baseline gap-1">
            <span>&copy; 2026</span>
            <SakitopiaLogo className="text-[13.5px] text-[#171717]" />
          </p>
        </div>
      </div>
    </footer>
  );
};
