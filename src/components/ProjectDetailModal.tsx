import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { Client, Language, Project } from '../types';
import { parseVideoEmbed } from './VideoModal';
import { getToolItems, ToolItem } from './ToolIcons';
import { LalbaghCaseStudy } from './LalbaghCaseStudy';
import { BijutsuTenCaseStudy } from './BijutsuTenCaseStudy';
import { WhatsInMyBagCaseStudy } from './WhatsInMyBagCaseStudy';
import { DeskBuddyCaseStudy } from './DeskBuddyCaseStudy';
import { LearnLineCaseStudy } from './LearnLineCaseStudy';
import { FureverCaseStudy } from './FureverCaseStudy';
import { MarqueeToken, ProjectMarquee } from './ProjectMarquee';

const MARQUEE_PRESETS: Record<
  string,
  { bg: string; label: string; borderClassName?: string; items: MarqueeToken[] }
> = {
  tidekin: {
    bg: '#021F25',
    label: 'Tidekin Marquee',
    items: [
      { text: 'TIDEKIN', color: '#FFFBF3' },
      { text: 'MAKE A LITTLE WAVE', color: '#FDC757' },
      { text: 'OBSERVE', color: '#BCE7D2' },
      { text: 'WONDER', color: '#FDC757' },
      { text: 'TRY', color: '#FF7A50' },
    ],
  },
  'desi-rebus': {
    bg: '#1C1A17',
    label: 'Desi Bazaar Slang Marquee',
    items: [
      { text: 'DESI BAZAAR SLANG', color: '#FACC15' },
      { text: 'देसी', color: '#E85D2A' },
      { text: 'DESI BAZAAR SLANG', color: '#A3E635' },
      { text: 'देसी', color: '#FFFFFF' },
      { text: 'DESI BAZAAR SLANG', color: '#E85D2A' },
      { text: 'देसी', color: '#FACC15' },
    ],
  },
};

export interface CardOriginRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface ProjectDetailModalProps {
  isOpen: boolean;
  project: Project | null;
  category: Client | null;
  allProjects: Project[];
  onClose: () => void;
  onSelectProject: (project: Project) => void;
  lang: Language;
  originRect?: CardOriginRect | null;
  accentColor?: string;
}

const DEFAULT_TOOLS_BY_CATEGORY: Record<string, string[]> = {
  'work-graphic-brand': ['ai', 'ps', 'id', 'figma'],
  'work-branding': ['ai', 'ps', 'id', 'figma'],
  'work-graphic': ['ai', 'ps', 'id'],
  'work-uiux': ['figma', 'framer'],
  'work-motion': ['ae', 'ai', 'ps'],
  'work-art-illustration': ['procreate', 'ai', 'ps'],
  'work-experiments': ['figma', 'ai', 'ps'],
  'work-more': ['figma', 'ai', 'ps'],
  'work-content-creation': ['ae', 'ps'],
  'work-internship': ['ai', 'ps', 'id', 'figma'],
};

function isLightColor(hexBg?: string): boolean {
  if (!hexBg) return false;
  let h = hexBg.replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  if (h.length !== 6) return false;
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

const BRIEF_LINKS: { regex: RegExp; url: string }[] = [
  { regex: /^ranga\s*shankara$/i, url: 'https://rangashankara.org/' },
  { regex: /^bangalore\s*international\s*centre$/i, url: 'https://bangaloreinternationalcentre.org/' },
  { regex: /^pes(?:\s+university)?$/i, url: 'https://pes.edu/' },
  { regex: /^dsgnr(?:\s+club)?$/i, url: 'https://www.instagram.com/dsgnr_pesu/' },
  { regex: /^lalbagh$/i, url: 'https://lalbaghbotanicalgarden.com/' },
];

function renderBriefWithLinks(text: string): React.ReactNode {
  const parts = text.split(/(ranga\s*shankara|bangalore\s*international\s*centre|pes(?:\s+university)?|dsgnr(?:\s+club)?|lalbagh)/gi);
  if (parts.length === 1) return text;
  return parts.map((part, idx) => {
    const match = BRIEF_LINKS.find((entry) => entry.regex.test(part));
    return match ? (
      <a
        key={`link-${idx}`}
        href={match.url}
        target="_blank"
        rel="noopener noreferrer"
        className="underline decoration-current/60 underline-offset-4 hover:decoration-current hover:opacity-90 font-semibold transition-opacity"
      >
        {part}
      </a>
    ) : (
      <React.Fragment key={`text-${idx}`}>{part}</React.Fragment>
    );
  });
}

// Projects with a live interactive website embedded in their case study.
// The Open Live Site button also sits in the description (hero) area.
const LIVE_SITES: Record<string, { url: string; accent: string; accentText: string }> = {
  furever: { url: 'https://furever-adoption.vercel.app/', accent: '#FCD359', accentText: '#0D5486' },
  'learn-line': { url: 'https://learn-line.vercel.app/', accent: '#0F172A', accentText: '#F7C600' },
};

const ToolIconButton: React.FC<{ tool: ToolItem }> = ({ tool }) => (
  <button
    type="button"
    className={`about-tool-btn ${tool.fullBleed ? 'is-fullbleed' : ''}`}
    aria-label={tool.name}
    style={{
      background: tool.bg,
      border: tool.border ? `1px solid ${tool.border}` : 'none',
    }}
  >
    <img
      src={tool.img}
      alt={tool.name}
      draggable={false}
      className={`about-tool-img ${tool.fullBleed ? 'is-fullbleed' : ''} ${tool.invert ? 'is-invert' : ''}`}
    />
    <span className="about-tool-tooltip" aria-hidden="true">
      {tool.name}
    </span>
  </button>
);

interface CaseStudySheetProps {
  project: Project;
  category: Client;
  onClose: () => void;
  lang: Language;
  initialFlip: { opacity: number; x: number; y: number; scale: number };
  accentColor?: string;
}

const CaseStudySheet: React.FC<CaseStudySheetProps> = ({
  project,
  category,
  onClose,
  lang,
  initialFlip,
  accentColor,
}) => {
  const prefersReduced = Boolean(useReducedMotion());
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showTopBtn, setShowTopBtn] = useState(false);

  const { scrollYProgress } = useScroll({ container: scrollRef });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    mass: 0.25,
  });

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: 0, behavior: 'auto' });
    const onScroll = () => setShowTopBtn(el.scrollTop > 560);
    el.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => el.removeEventListener('scroll', onScroll);
  }, [project.id]);

  const heroBg = accentColor || project.bg || category.bg || '#4B82B0';
  const heroLight = isLightColor(heroBg);
  const heroInk = heroLight ? '#14161f' : '#ffffff';
  const heroSubInk = heroLight ? 'rgba(20, 22, 31, 0.78)' : 'rgba(255, 255, 255, 0.84)';
  const progressBarColor =
    project.id === 'aata'
      ? '#F89E1C'
      : project.id === 'tidekin'
        ? '#FDC757'
        : project.id === 'lalbagh'
          ? '#A7E86E'
          : project.id === 'desk-buddy'
            ? '#7CD4F4'
            : project.id === 'learn-line'
              ? '#F7C600'
              : project.id === 'furever'
                ? '#FCD359'
                : project.id === 'bijutsu-ten'
            ? '#FFD200'
            : project.id === 'whats-in-my-bag'
              ? '#B39F7A'
              : heroLight
                ? '#171717'
                : '#ffffff';

  const title = (lang === 'fr' ? project.title : project.title_en || project.title) || category.name || '';
  const brief =
    (lang === 'fr' ? project.desc : project.desc_en || project.desc) ||
    (lang === 'fr' ? category.desc : category.desc_en || category.desc) ||
    '';

  const toolIds =
    project.tools && project.tools.length > 0
      ? project.tools
      : DEFAULT_TOOLS_BY_CATEGORY[category.id] || ['figma', 'ai', 'ps'];
  const tools = getToolItems(toolIds);

  const continuousImages =
    project.images && project.images.length > 0
      ? project.images
      : project.caseStudySections && project.caseStudySections.length > 0
        ? project.caseStudySections.flatMap((sec) => sec.images)
        : [];

  const photos = project.photos && project.photos.length > 0 ? project.photos : [];
  const rawEmbed = parseVideoEmbed(project.url);
  const calmEmbedUrl = rawEmbed.embedUrl
    .replace('autoplay=1', 'autoplay=0')
    .replace('?autoplay=0&', '?');

  const scrollToTop = () => {
    scrollRef.current?.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  return (
    <motion.div
      ref={scrollRef}
      initial={initialFlip}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94, y: 20 }}
      transition={{ duration: 0.46, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-10 w-full max-w-4xl h-[93svh] sm:h-auto sm:max-h-[92vh] overflow-y-auto overflow-x-hidden overscroll-contain bg-[#fafaf7] text-[#171717] rounded-t-2xl sm:rounded-2xl shadow-2xl border border-black/10"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Sleek Scroll Progress Bar + Minimal Close Button */}
      <div className="sticky top-0 z-40 h-0 pointer-events-none">
        {continuousImages.length > 1 && (
          <div className="w-full h-[3.5px] bg-black/10 overflow-hidden">
            <motion.div
              className="h-full origin-left will-change-transform"
              style={{
                scaleX: smoothProgress,
                backgroundColor: progressBarColor,
              }}
            />
          </div>
        )}
        <div className="flex justify-end px-4 sm:px-6 pt-3.5">
          <motion.button
            type="button"
            onClick={onClose}
            whileHover={prefersReduced ? undefined : { scale: 1.08, rotate: 90 }}
            whileTap={prefersReduced ? undefined : { scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
            className="pointer-events-auto w-9 h-9 rounded-full bg-[#171717]/85 hover:bg-[#c8231c] text-white flex items-center justify-center text-[14px] font-bold shadow-md transition-colors cursor-pointer border border-white/15"
            aria-label={lang === 'fr' ? 'Fermer' : 'Close project'}
          >
            ✕
          </motion.button>
        </div>
      </div>

      {/* Colored Editorial Hero Header (Tubik Card-to-Page Canvas) */}
      <header
        className="relative w-full"
        style={{
          backgroundColor: heroBg,
          color: heroInk,
        }}
      >
        <div className="px-6 sm:px-10 pt-10 sm:pt-11 pb-8 sm:pb-10">
          {/* Title, Brief Sub-heading & Tools */}
          <div className="space-y-3.5 max-w-[70ch]">
            <motion.h2
              initial={prefersReduced ? undefined : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="m-0 font-extrabold text-[clamp(24px,3.6vw,42px)] leading-[1.06] tracking-[-0.03em]"
            >
              {title}
            </motion.h2>

            {brief && (
              <motion.p
                initial={prefersReduced ? undefined : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="m-0 text-[14px] sm:text-[15.5px] font-medium leading-[1.55] max-w-[65ch] whitespace-pre-line"
                style={{ color: heroSubInk }}
              >
                {renderBriefWithLinks(brief)}
              </motion.p>
            )}

            {LIVE_SITES[project.id] && (
              <motion.div
                initial={prefersReduced ? undefined : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.29, ease: [0.22, 1, 0.36, 1] }}
                className="pt-1"
              >
                <a
                  href={LIVE_SITES[project.id].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold no-underline hover:opacity-90 transition-opacity shadow-sm"
                  style={{
                    backgroundColor: LIVE_SITES[project.id].accent,
                    color: LIVE_SITES[project.id].accentText,
                  }}
                >
                  Open Live Site ↗
                </a>
              </motion.div>
            )}

            {tools.length > 0 && (
              <motion.div
                initial={prefersReduced ? undefined : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-wrap items-center gap-3.5 pt-2"
                aria-label={lang === 'fr' ? 'Outils et apps utilisés' : 'Tools and apps used'}
              >
                <p
                  className="m-0 text-[10.5px] font-extrabold leading-none tracking-[0.14em] lowercase shrink-0"
                  style={{ color: heroSubInk }}
                >
                  {lang === 'fr' ? 'outils et apps utilisés' : 'tools and apps used'}
                </p>
                <div className="about-tools-row !justify-start">
                  {tools.map((tool) => (
                    <ToolIconButton key={tool.id} tool={tool} />
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </header>

      {/* Continuous Scrollable Work — exact unaltered Figma slides */}
      {project.id === 'lalbagh' ? (
        <LalbaghCaseStudy prefersReduced={prefersReduced} scrollRef={scrollRef} />
      ) : project.id === 'desk-buddy' ? (
        <DeskBuddyCaseStudy prefersReduced={prefersReduced} />
      ) : project.id === 'learn-line' ? (
        <LearnLineCaseStudy prefersReduced={prefersReduced} />
      ) : project.id === 'furever' ? (
        <FureverCaseStudy prefersReduced={prefersReduced} scrollRef={scrollRef} />
      ) : project.id === 'bijutsu-ten' ? (
        <BijutsuTenCaseStudy prefersReduced={prefersReduced} scrollRef={scrollRef} />
      ) : project.id === 'whats-in-my-bag' ? (
        <WhatsInMyBagCaseStudy prefersReduced={prefersReduced} />
      ) : project.id === 'tidekin' || project.id === 'desi-rebus' ? (
        <div
          className={`flex flex-col gap-0 w-full ${
            project.id === 'desi-rebus' ? 'bg-white' : 'bg-[#FFFBF3]'
          }`}
        >
          {MARQUEE_PRESETS[project.id] && (
            <ProjectMarquee
              bg={MARQUEE_PRESETS[project.id].bg}
              items={MARQUEE_PRESETS[project.id].items}
              prefersReduced={prefersReduced}
              ariaLabel={MARQUEE_PRESETS[project.id].label}
              borderClassName={MARQUEE_PRESETS[project.id].borderClassName}
            />
          )}
          {continuousImages.map((imgSrc, idx) => (
            <img
              key={`${imgSrc}-${idx}`}
              src={imgSrc}
              alt={`${title} — ${idx + 1}`}
              className="w-full h-auto block m-0 p-0"
              loading={idx < 3 ? 'eager' : 'lazy'}
              decoding="async"
            />
          ))}
          {MARQUEE_PRESETS[project.id] && (
            <ProjectMarquee
              bg={MARQUEE_PRESETS[project.id].bg}
              items={MARQUEE_PRESETS[project.id].items}
              prefersReduced={prefersReduced}
              reverse
              ariaLabel={MARQUEE_PRESETS[project.id].label}
              borderClassName={MARQUEE_PRESETS[project.id].borderClassName}
            />
          )}
        </div>
      ) : continuousImages.length > 0 ? (
        project.seamlessScroll ? (
          <div
            className={`flex flex-col w-full ${
              project.id === 'aata'
                ? 'gap-0 bg-white'
                : 'gap-0 bg-[#f5efe0]'
            }`}
          >
            {MARQUEE_PRESETS[project.id] && (
              <ProjectMarquee
                bg={MARQUEE_PRESETS[project.id].bg}
                items={MARQUEE_PRESETS[project.id].items}
                prefersReduced={prefersReduced}
                ariaLabel={MARQUEE_PRESETS[project.id].label}
                borderClassName={MARQUEE_PRESETS[project.id].borderClassName}
              />
            )}
            {continuousImages.map((imgSrc, idx) => (
              <React.Fragment key={`${imgSrc}-${idx}`}>
                {project.id === 'aata' && idx === 6 && (
                  <motion.div
                    className="w-full overflow-hidden bg-white"
                    initial={prefersReduced ? undefined : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 'some', root: scrollRef }}
                    transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <video
                      src="/assets/video/aata/logo-animation-2.mp4"
                      autoPlay
                      loop
                      muted
                      playsInline
                      controls
                      preload="metadata"
                      className="w-full h-auto block"
                      aria-label="Aata Logo Animation 2"
                    />
                  </motion.div>
                )}

                {prefersReduced || idx < 2 ? (
                  <img
                    src={imgSrc}
                    alt={`${title} — ${idx + 1}`}
                    className="w-full h-auto block"
                    loading="eager"
                    decoding="async"
                  />
                ) : (
                  <motion.div
                    className="w-full overflow-hidden"
                    initial={{ opacity: 0, y: 24, scale: 0.992 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 'some', root: scrollRef }}
                    transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <img
                      src={imgSrc}
                      alt={`${title} — ${idx + 1}`}
                      className="w-full h-auto block"
                      loading="lazy"
                      decoding="async"
                    />
                  </motion.div>
                )}

                {project.id === 'aata' && idx === 2 && (
                  <motion.div
                    className="w-full overflow-hidden bg-white"
                    initial={prefersReduced ? undefined : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 'some', root: scrollRef }}
                    transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <video
                      src="/assets/video/aata/logo-animation-1.mp4"
                      autoPlay
                      loop
                      muted
                      playsInline
                      controls
                      preload="metadata"
                      className="w-full h-auto block"
                      aria-label="Aata Logo Animation 1"
                    />
                  </motion.div>
                )}
              </React.Fragment>
            ))}
            {MARQUEE_PRESETS[project.id] && (
              <ProjectMarquee
                bg={MARQUEE_PRESETS[project.id].bg}
                items={MARQUEE_PRESETS[project.id].items}
                prefersReduced={prefersReduced}
                reverse
                ariaLabel={MARQUEE_PRESETS[project.id].label}
                borderClassName={MARQUEE_PRESETS[project.id].borderClassName}
              />
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3 sm:gap-4 px-4 sm:px-8 pt-6 pb-8 bg-[#f2f1ec]">
            {continuousImages.map((imgSrc, idx) => (
              <motion.div
                key={`${imgSrc}-${idx}`}
                initial={prefersReduced || idx < 2 ? undefined : { opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some', root: scrollRef }}
                transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-lg overflow-hidden shadow-sm border border-black/8 bg-white"
              >
                <img
                  src={imgSrc}
                  alt={`${title} — ${idx + 1}`}
                  className="w-full h-auto block"
                  loading={idx < 3 ? 'eager' : 'lazy'}
                  decoding="async"
                />
              </motion.div>
            ))}
          </div>
        )
      ) : photos.length > 0 ? (
        <div className="flex flex-col gap-3 sm:gap-4 px-4 sm:px-8 pt-6 pb-8 bg-[#f2f1ec]">
          {photos.map((photo, idx) => (
            <motion.div
              key={`${photo}-${idx}`}
              initial={prefersReduced || idx < 2 ? undefined : { opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some', root: scrollRef }}
              transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-lg overflow-hidden shadow-sm border border-black/8 bg-white"
            >
              <img
                src={photo}
                alt={`${title} — ${idx + 1}`}
                className="w-full h-auto block"
                loading={idx < 3 ? 'eager' : 'lazy'}
                decoding="async"
              />
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="px-5 sm:px-9 py-7 pb-9 space-y-4">
          {rawEmbed.type === 'youtube' || rawEmbed.type === 'vimeo' || rawEmbed.type === 'tiktok' ? (
            <div className="relative w-full aspect-video rounded-xl overflow-hidden shadow-lg bg-black border border-black/10">
              <iframe
                src={calmEmbedUrl}
                title={title}
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="absolute inset-0 w-full h-full border-0"
              />
            </div>
          ) : project.url ? (
            <div className="relative w-full aspect-video rounded-xl overflow-hidden shadow-lg bg-black border border-black/10">
              <video
                src={project.url}
                controls
                playsInline
                className="w-full h-full object-contain"
              />
            </div>
          ) : null}
        </div>
      )}

      {/* Subtle Floating Back-to-Top Button for Long Case Studies */}
      {continuousImages.length > 6 && (
        <div className="sticky bottom-5 z-30 flex justify-end px-5 pointer-events-none">
          <motion.button
            type="button"
            onClick={scrollToTop}
            initial={false}
            animate={
              showTopBtn
                ? { opacity: 1, y: 0, scale: 1 }
                : { opacity: 0, y: 12, scale: 0.85 }
            }
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            whileHover={prefersReduced ? undefined : { scale: 1.1, y: -2 }}
            whileTap={prefersReduced ? undefined : { scale: 0.94 }}
            className={`w-10 h-10 rounded-full bg-[#171717]/88 hover:bg-[#171717] text-white shadow-lg border border-white/15 flex items-center justify-center text-[16px] font-bold cursor-pointer ${
              showTopBtn ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
            aria-label={lang === 'fr' ? 'Retour en haut' : 'Back to top'}
            title={lang === 'fr' ? 'Retour en haut' : 'Back to top'}
          >
            ↑
          </motion.button>
        </div>
      )}
    </motion.div>
  );
};

export const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({
  isOpen,
  project,
  category,
  onClose,
  lang,
  originRect,
  accentColor,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (e.key === 'Escape' || e.key.toLowerCase() === 'x') {
        e.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, onClose]);

  // Compute smooth Card-to-Page FLIP entry transform from clicked card's screen box
  const initialFlip = useMemo(() => {
    if (typeof window === 'undefined' || !originRect) {
      return { opacity: 0, scale: 0.94, y: 28, x: 0 };
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const targetW = Math.min(896, vw >= 640 ? vw - 48 : vw);
    const targetH = vw >= 640 ? vh * 0.9 : vh * 0.93;
    const targetLeft = (vw - targetW) / 2;
    const targetTop = vw >= 640 ? (vh - targetH) / 2 : vh - targetH;

    const originCx = originRect.left + originRect.width / 2;
    const originCy = originRect.top + originRect.height / 2;
    const targetCx = targetLeft + targetW / 2;
    const targetCy = targetTop + targetH / 2;

    const scale = Math.max(0.24, Math.min(0.6, originRect.width / targetW));
    return {
      opacity: 0.35,
      x: originCx - targetCx,
      y: originCy - targetCy,
      scale,
    };
  }, [originRect]);

  const title =
    (project && (lang === 'fr' ? project.title : project.title_en || project.title)) ||
    category?.name ||
    '';

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && project && category && (
        <div
          className="fixed inset-0 z-[1200] flex items-end sm:items-center justify-center p-0 sm:p-5 md:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          style={{ fontFamily: "'Montserrat', system-ui, -apple-system, sans-serif" }}
        >
          {/* Dimmed Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="absolute inset-0 bg-black/72 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          <CaseStudySheet
            project={project}
            category={category}
            onClose={onClose}
            lang={lang}
            initialFlip={initialFlip}
            accentColor={accentColor}
          />
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
