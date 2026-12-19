import React, { useEffect, useRef } from 'react';
import { Client, Language, Project } from '../types';
import { parseVideoEmbed } from './VideoModal';
import { getToolItems, ToolItem } from './ToolIcons';

interface ProjectDetailModalProps {
  isOpen: boolean;
  project: Project | null;
  category: Client | null;
  allProjects: Project[];
  onClose: () => void;
  onSelectProject: (project: Project) => void;
  lang: Language;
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

const ToolBadge: React.FC<{ tool: ToolItem }> = ({ tool }) => (
  <div className="inline-flex items-center gap-2">
    <span
      className="w-7 h-7 rounded-[7px] flex items-center justify-center shrink-0 overflow-hidden shadow-xs"
      style={{
        backgroundColor: tool.bg,
        border: tool.border ? `1px solid ${tool.border}` : '1px solid rgba(0, 0, 0, 0.08)',
      }}
    >
      <img
        src={tool.img}
        alt={tool.name}
        className={tool.fullBleed ? 'w-full h-full object-cover block' : 'w-[17px] h-[17px] object-contain block'}
        style={tool.invert ? { filter: 'invert(1)' } : undefined}
      />
    </span>
    <span className="text-[12.5px] font-semibold text-[#171717]/80">{tool.name}</span>
  </div>
);

export const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({
  isOpen,
  project,
  category,
  onClose,
  lang,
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

  if (!isOpen || !project || !category) return null;

  const title = (lang === 'fr' ? project.title : project.title_en || project.title) || category.name;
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

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-end sm:items-center justify-center p-0 sm:p-5 md:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{ fontFamily: "'Montserrat', system-ui, -apple-system, sans-serif" }}
    >
      {/* Dimmed Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Continuous Scrollable Sheet */}
      <div
        ref={scrollRef}
        className="relative z-10 w-full max-w-4xl h-[93svh] sm:h-auto sm:max-h-[92vh] overflow-y-auto overscroll-contain bg-[#fafaf7] text-[#171717] rounded-t-2xl sm:rounded-2xl shadow-2xl border border-black/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Minimal Sticky Close Control */}
        <div className="sticky top-0 z-30 flex justify-end px-4 sm:px-6 pt-3.5 pointer-events-none">
          <button
            type="button"
            onClick={onClose}
            className="pointer-events-auto w-9 h-9 rounded-full bg-[#171717]/90 hover:bg-[#c8231c] text-white flex items-center justify-center text-[14px] font-bold shadow-md transition-colors cursor-pointer border-0"
            aria-label={lang === 'fr' ? 'Fermer' : 'Close project'}
          >
            ✕
          </button>
        </div>

        {/* Project Title, Brief Sub-heading & Tools */}
        <header className="px-5 sm:px-9 -mt-4 pb-6 pr-14 sm:pr-16 space-y-3 border-b border-black/10">
          <h2 className="m-0 font-extrabold text-[clamp(22px,3.4vw,36px)] leading-[1.1] tracking-[-0.025em] text-[#171717]">
            {title}
          </h2>

          {brief && (
            <p className="m-0 text-[14px] sm:text-[15.5px] font-medium leading-[1.55] text-[#171717]/75 max-w-[68ch]">
              {brief}
            </p>
          )}

          {tools.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 pt-2">
              {tools.map((tool) => (
                <ToolBadge key={tool.id} tool={tool} />
              ))}
            </div>
          )}
        </header>

        {/* Continuous Scrollable Work */}
        {continuousImages.length > 0 ? (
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
          <div className="px-5 sm:px-9 py-6 pb-8 space-y-4">
            {project.cover && (
              <div className="rounded-xl overflow-hidden shadow-md border border-black/10 bg-white">
                <img
                  src={project.cover}
                  alt={title}
                  className="w-full h-auto block object-contain"
                />
              </div>
            )}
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
      </div>
    </div>
  );
};
