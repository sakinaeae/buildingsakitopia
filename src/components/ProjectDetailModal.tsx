import React, { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Client, Language, Project } from '../types';
import { parseVideoEmbed } from './VideoModal';
import { getToolItems, ToolItem } from './ToolIcons';
import { AataCaseStudy } from './AataCaseStudy';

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
  'work-branding': ['ai', 'ps', 'id', 'figma'],
  'work-graphic': ['ai', 'ps', 'id'],
  'work-uiux': ['figma', 'framer'],
  'work-motion': ['ae', 'ai', 'ps'],
  'work-art-illustration': ['procreate', 'ai', 'ps'],
  'work-more': ['figma', 'ai', 'ps'],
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

const ToolBadge: React.FC<{ tool: ToolItem; lightSurface: boolean }> = ({ tool, lightSurface }) => (
  <div className="inline-flex items-center gap-2">
    <span
      className="w-7 h-7 rounded-[7px] flex items-center justify-center shrink-0 overflow-hidden shadow-xs"
      style={{
        backgroundColor: tool.bg,
        border: lightSurface
          ? '1px solid rgba(0, 0, 0, 0.12)'
          : '1px solid rgba(255, 255, 255, 0.24)',
      }}
    >
      <img
        src={tool.img}
        alt={tool.name}
        className={
          tool.fullBleed
            ? 'w-full h-full object-cover block'
            : 'w-[17px] h-[17px] object-contain block'
        }
        style={tool.invert ? { filter: 'invert(1)' } : undefined}
      />
    </span>
    <span
      className="text-[12.5px] font-semibold"
      style={{ color: lightSurface ? 'rgba(20, 22, 31, 0.85)' : 'rgba(255, 255, 255, 0.9)' }}
    >
      {tool.name}
    </span>
  </div>
);

export const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({
  isOpen,
  project,
  category,
  onClose,
  lang,
  originRect,
  accentColor,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [isOpen, project?.id]);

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

  const heroBg = accentColor || project?.bg || category?.bg || '#4B82B0';
  const heroLight = isLightColor(heroBg);
  const heroInk = heroLight ? '#14161f' : '#ffffff';
  const heroSubInk = heroLight ? 'rgba(20, 22, 31, 0.78)' : 'rgba(255, 255, 255, 0.84)';

  const title =
    (project && (lang === 'fr' ? project.title : project.title_en || project.title)) ||
    category?.name ||
    '';
  const brief =
    (project && (lang === 'fr' ? project.desc : project.desc_en || project.desc)) ||
    (category && (lang === 'fr' ? category.desc : category.desc_en || category.desc)) ||
    '';

  const toolIds =
    project?.tools && project.tools.length > 0
      ? project.tools
      : (category && DEFAULT_TOOLS_BY_CATEGORY[category.id]) || ['figma', 'ai', 'ps'];
  const tools = getToolItems(toolIds);

  const continuousImages =
    project?.images && project.images.length > 0
      ? project.images
      : project?.caseStudySections && project.caseStudySections.length > 0
        ? project.caseStudySections.flatMap((sec) => sec.images)
        : [];

  const photos = project?.photos && project.photos.length > 0 ? project.photos : [];
  const heroThumb = project?.cover || photos[0] || continuousImages[0];
  const rawEmbed = parseVideoEmbed(project?.url);
  const calmEmbedUrl = rawEmbed.embedUrl
    .replace('autoplay=1', 'autoplay=0')
    .replace('?autoplay=0&', '?');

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

          {/* Expanding Card-to-Page Sheet */}
          <motion.div
            ref={scrollRef}
            initial={initialFlip}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94, y: 20 }}
            transition={{ duration: 0.46, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-4xl h-[93svh] sm:h-auto sm:max-h-[92vh] overflow-y-auto overscroll-contain bg-[#fafaf7] text-[#171717] rounded-t-2xl sm:rounded-2xl shadow-2xl border border-black/10"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Colored Editorial Hero Header (Tubik Card-to-Page Canvas) */}
            <header
              className="relative w-full"
              style={{
                backgroundColor: heroBg,
                color: heroInk,
              }}
            >
              {/* Sticky Minimal Close Button */}
              <div className="sticky top-0 z-30 flex justify-end px-4 sm:px-6 pt-3.5 pointer-events-none">
                <button
                  type="button"
                  onClick={onClose}
                  className="pointer-events-auto w-9 h-9 rounded-full bg-[#171717]/85 hover:bg-[#c8231c] text-white flex items-center justify-center text-[14px] font-bold shadow-md transition-colors cursor-pointer border border-white/15"
                  aria-label={lang === 'fr' ? 'Fermer' : 'Close project'}
                >
                  ✕
                </button>
              </div>

              <div className="px-6 sm:px-10 -mt-3 pb-8 sm:pb-10 grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-center">
                {/* Centered Hero Visual */}
                {heroThumb && (
                  <div className="md:col-span-5 flex items-center justify-center">
                    <div className="w-full max-w-[300px] md:max-w-none rounded-md overflow-hidden shadow-xl bg-black/10 border border-white/15">
                      <img
                        src={heroThumb}
                        alt={title}
                        className="w-full h-auto block object-cover"
                      />
                    </div>
                  </div>
                )}

                {/* Title, Brief Sub-heading & Tools */}
                <div className={`${heroThumb ? 'md:col-span-7' : 'md:col-span-12'} space-y-3.5`}>
                  <h2 className="m-0 font-extrabold text-[clamp(24px,3.6vw,42px)] leading-[1.06] tracking-[-0.03em]">
                    {title}
                  </h2>

                  {brief && (
                    <p
                      className="m-0 text-[14px] sm:text-[15.5px] font-medium leading-[1.55] max-w-[62ch]"
                      style={{ color: heroSubInk }}
                    >
                      {brief}
                    </p>
                  )}

                  {tools.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 pt-2">
                      {tools.map((tool) => (
                        <ToolBadge key={tool.id} tool={tool} lightSurface={heroLight} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </header>

            {/* AATA editorial case study uses real text and individually exported visual assets */}
            {project.id === 'aata-ranga-shankara' ? (
              <AataCaseStudy />
            ) : continuousImages.length > 0 ? (
              project.seamlessScroll ? (
                <div className="flex flex-col gap-0 w-full bg-[#f5efe0]">
                  {continuousImages.map((imgSrc, idx) => (
                    <img
                      key={`${imgSrc}-${idx}`}
                      src={imgSrc}
                      alt={`${title} — ${idx + 1}`}
                      className="w-full h-auto block"
                      loading={idx < 2 ? 'eager' : 'lazy'}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col gap-3 sm:gap-4 px-4 sm:px-8 pt-6 pb-8 bg-[#f2f1ec]">
                  {continuousImages.map((imgSrc, idx) => (
                    <div
                      key={`${imgSrc}-${idx}`}
                      className="rounded-lg overflow-hidden shadow-sm border border-black/8 bg-white"
                    >
                      <img
                        src={imgSrc}
                        alt={`${title} — ${idx + 1}`}
                        className="w-full h-auto block"
                        loading={idx < 3 ? 'eager' : 'lazy'}
                      />
                    </div>
                  ))}
                </div>
              )
            ) : photos.length > 0 ? (
              <div className="flex flex-col gap-3 sm:gap-4 px-4 sm:px-8 pt-6 pb-8 bg-[#f2f1ec]">
                {photos.map((photo, idx) => (
                  <div
                    key={`${photo}-${idx}`}
                    className="rounded-lg overflow-hidden shadow-sm border border-black/8 bg-white"
                  >
                    <img
                      src={photo}
                      alt={`${title} — ${idx + 1}`}
                      className="w-full h-auto block"
                      loading={idx < 3 ? 'eager' : 'lazy'}
                    />
                  </div>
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
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
