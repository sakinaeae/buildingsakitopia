import React, { useEffect, useLayoutEffect, useState, useRef } from 'react';
import { Client, Language, Project } from '../types';
import { ProjectDetailModal } from '../components/ProjectDetailModal';

interface YouTubeViewProps {
  clients: Client[];
  lang: Language;
  onOpenVideo: (url: string, title?: string, role?: string, desc?: string, photos?: string[]) => void;
}

// Explicit alternating tab placement so every heading sits cleanly on the opposite side of the next tab below it:
// 1 Branding (left title, right tab) -> 2 Graphic (right title, right tab) -> 3 UI/UX (left title, left tab)
// -> 4 Motion (right title, right tab) -> 5 Art (left title, left tab) -> 6 Experiments (right title, right tab)
// -> 7 Internship (left title, left tab, bottom of stack)
const TAB_SIDE: ('left' | 'right')[] = ['right', 'right', 'left', 'right', 'left', 'right', 'left'];
const HEADING_ALIGN: ('left' | 'right')[] = ['left', 'right', 'left', 'right', 'left', 'right', 'left'];
const TAB_OFFSET_PCT = [6, 7, 6, 7, 6, 7, 6];
const TILTS = [0.35, -0.6, 0.5, -0.45, 0.55, -0.5, 0.35];
const TEXTURES = [
  '/assets/img/carton-1.jpg',
  '/assets/img/carton-2.jpg',
  '/assets/img/carton-3.jpg',
  '/assets/img/carton-4.jpg',
];

const TAB_SHAPES = [
  { radius: '10px 10px 0 0', w: 120, h: 28 },
  { radius: '3px 20px 0 0', w: 136, h: 30 },
  { radius: '20px 3px 0 0', w: 112, h: 28 },
  { radius: '14px 14px 0 0', w: 142, h: 32 },
];

const BRICOLAGE = "'Bricolage Grotesque', system-ui, -apple-system, sans-serif";

const FONT_MAP: Record<string, string> = {
  Anton: "'Anton', sans-serif",
  Oswald: "'Oswald', sans-serif",
  'Space Grotesk': "'Space Grotesk', sans-serif",
  Syne: "'Syne', sans-serif",
  'DM Serif Display': "'DM Serif Display', serif",
  Archivo: "'Archivo', sans-serif",
  Righteous: "'Righteous', cursive, sans-serif",
  'Playfair Display': "'Playfair Display', serif",
  'Special Elite': "'Special Elite', cursive, monospace",
  'Bebas Neue': "'Bebas Neue', sans-serif",
  'IBM Plex Mono': "'IBM Plex Mono', monospace",
};

const DEFAULT_FONTS = [
  "'Anton', sans-serif",
  "'Oswald', sans-serif",
  "'Space Grotesk', sans-serif",
  "'Syne', sans-serif",
  "'DM Serif Display', serif",
  "'Archivo', sans-serif",
  "'Righteous', cursive, sans-serif",
  "'Playfair Display', serif",
  "'Special Elite', cursive, monospace",
];

function formatCategoryName(name: string): string {
  return (name || '').trim();
}

function getContrastText(hexBg: string | undefined, fallback?: string): string {
  if (!hexBg) return fallback || '#171717';
  let h = hexBg.replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  if (h.length !== 6) return fallback || '#171717';
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.56 ? '#14161f' : '#ffffff';
}

function darken(hex: string | undefined, ratio: number): string {
  let h = String(hex || '').replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  if (h.length < 6) return hex || '#1c2440';
  let out = '#';
  for (let i = 0; i < 3; i++) {
    const v = parseInt(h.substr(i * 2, 2), 16);
    const darkened = Math.max(0, Math.round(v * (1 - ratio)));
    out += ('0' + darkened.toString(16)).slice(-2);
  }
  return out;
}

export const YouTubeView: React.FC<YouTubeViewProps> = ({ clients, lang }) => {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [instantCloseIdx, setInstantCloseIdx] = useState<number | null>(null);
  const [activeProject, setActiveProject] = useState<{
    clientIdx: number;
    project: Project;
  } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const scrollToIdxRef = useRef<number | null>(null);

  // Smoothly bring a clicked open folder cleanly into full view at the top of the screen
  useLayoutEffect(() => {
    const scrollTargetIdx = scrollToIdxRef.current;
    if (scrollTargetIdx === null) return;
    scrollToIdxRef.current = null;
    let innerRaf: number | null = null;
    const outerRaf = window.requestAnimationFrame(() => {
      const el = slotRefs.current[scrollTargetIdx];
      if (el) {
        // Keep the site header visible for the very first folder; for others, clear the protruding tab
        const targetTop =
          scrollTargetIdx === 0
            ? 0
            : Math.max(0, window.scrollY + el.getBoundingClientRect().top - 40);
        const prefersReduced =
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({
          top: targetTop,
          behavior: prefersReduced ? 'auto' : 'smooth',
        });
      }
      innerRaf = window.requestAnimationFrame(() => setInstantCloseIdx(null));
    });
    return () => {
      window.cancelAnimationFrame(outerRaf);
      if (innerRaf !== null) window.cancelAnimationFrame(innerRaf);
    };
  }, [expandedIdx]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if ((e.key === 'Escape' || e.key.toLowerCase() === 'x') && expandedIdx !== null && !activeProject) {
        setExpandedIdx(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [expandedIdx, activeProject]);

  const toggleExpand = (idx: number) => {
    if (expandedIdx === idx) {
      setExpandedIdx(null);
    } else {
      if (expandedIdx !== null && expandedIdx < idx) {
        setInstantCloseIdx(expandedIdx);
      }
      scrollToIdxRef.current = idx;
      setExpandedIdx(idx);
    }
  };

  const closeAllFolders = () => {
    setExpandedIdx(null);
  };

  const handleFolderPointerEnter = (e: React.PointerEvent, idx: number) => {
    if (e.pointerType !== 'mouse') return;
    setHoveredIdx(idx);
  };

  const handleFolderPointerLeave = (e: React.PointerEvent, idx: number) => {
    if (e.pointerType !== 'mouse') return;
    setHoveredIdx((prev) => (prev === idx ? null : prev));
  };

  const handleStackPointerLeave = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    setHoveredIdx(null);
  };

  const n = clients.length;
  const isExpanded = expandedIdx !== null;
  const activeCategory = activeProject !== null ? clients[activeProject.clientIdx] || null : null;
  const activeCategoryProjects =
    activeCategory && activeCategory.projects && activeCategory.projects.length > 0
      ? activeCategory.projects
      : activeProject
      ? [activeProject.project]
      : [];

  return (
    <main className="divider-page" id="divider-page" style={{ overflow: 'clip' }}>
      {/* SVG Defs for Realistic Tactile Clips */}
      <svg className="sr-only" aria-hidden="true" width="0" height="0">
        <defs>
          <linearGradient id="yt-chrome-v" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1b1e23" />
            <stop offset="16%" stopColor="#697382" />
            <stop offset="30%" stopColor="#f8fafc" />
            <stop offset="46%" stopColor="#b8c2ce" />
            <stop offset="68%" stopColor="#525b68" />
            <stop offset="88%" stopColor="#dce2ea" />
            <stop offset="100%" stopColor="#23272e" />
          </linearGradient>
          <linearGradient id="yt-chrome-h" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#3c434f" />
            <stop offset="18%" stopColor="#cfd6df" />
            <stop offset="35%" stopColor="#ffffff" />
            <stop offset="56%" stopColor="#858f9d" />
            <stop offset="78%" stopColor="#dce2ea" />
            <stop offset="100%" stopColor="#2c313a" />
          </linearGradient>
          <linearGradient id="yt-wire" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="22%" stopColor="#a7b1be" />
            <stop offset="45%" stopColor="#4c5461" />
            <stop offset="72%" stopColor="#dce2e8" />
            <stop offset="100%" stopColor="#363c46" />
          </linearGradient>
          <linearGradient id="yt-black-clip" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3c4048" />
            <stop offset="12%" stopColor="#1e2026" />
            <stop offset="45%" stopColor="#2b2e36" />
            <stop offset="76%" stopColor="#15161b" />
            <stop offset="100%" stopColor="#272a30" />
          </linearGradient>
          <linearGradient id="yt-black-roll" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#090a0d" />
            <stop offset="18%" stopColor="#4e5360" />
            <stop offset="30%" stopColor="#8f97a8" />
            <stop offset="50%" stopColor="#282b33" />
            <stop offset="82%" stopColor="#121318" />
            <stop offset="100%" stopColor="#08090b" />
          </linearGradient>
          <linearGradient id="yt-black-handle" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4d525e" />
            <stop offset="30%" stopColor="#22252c" />
            <stop offset="54%" stopColor="#3c404a" />
            <stop offset="80%" stopColor="#17181e" />
            <stop offset="100%" stopColor="#292c34" />
          </linearGradient>
          <linearGradient id="yt-jaw-shadow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#000" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#000" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="yt-rivet" cx="35%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="46%" stopColor="#8c96a4" />
            <stop offset="100%" stopColor="#1b1e24" />
          </radialGradient>

          {/* Photorealistic Tubular Stainless-Steel Trombone Paperclip */}
          <symbol id="yt-paperclip" viewBox="0 0 32 80" overflow="visible">
            {/* Outer dark steel bevel */}
            <path
              d="M9.5 68 V18 C9.5 9.5 22.5 9.5 22.5 18 V62 C22.5 68.5 14.5 68.5 14.5 62 V26 C14.5 21 19.5 21 19.5 26 V55"
              fill="none"
              stroke="#2a3038"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            {/* Rounded brushed silver wire core */}
            <path
              d="M9.5 68 V18 C9.5 9.5 22.5 9.5 22.5 18 V62 C22.5 68.5 14.5 68.5 14.5 62 V26 C14.5 21 19.5 21 19.5 26 V55"
              fill="none"
              stroke="url(#yt-wire)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Crisp specular highlight ridge along upper wire curvature */}
            <path
              d="M8.8 66 V18 C8.8 10.6 21.8 10.6 21.8 18 V61 C21.8 66.8 15.2 66.8 15.2 61 V26"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.05"
              strokeLinecap="round"
              opacity="0.88"
            />
          </symbol>

          {/* Photorealistic Matte-Black Stamped Bulldog Clip */}
          <symbol id="yt-bulldog" viewBox="0 0 96 72" overflow="visible">
            <path d="M8 65 L88 65 L90 71 Q48 74 6 71 Z" fill="url(#yt-jaw-shadow)" />
            <g stroke="url(#yt-chrome-v)" strokeWidth="2.2" fill="none">
              <path d="M21 31 V42 M24.5 31 V42 M28 31 V42" />
              <path d="M68 31 V42 M71.5 31 V42 M75 31 V42" />
            </g>
            <path
              fillRule="evenodd"
              d="M31 40 C30 22 33 6 48 6 C63 6 66 22 65 40 Z M48 11.5 A4.6 5.2 0 1 0 48 21.9 A4.6 5.2 0 1 0 48 11.5 Z"
              fill="url(#yt-black-handle)"
              stroke="#0c0d10"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            <path d="M32.5 34 C32 20 35 7.5 48 7.5 C61 7.5 64 20 63.5 34" fill="none" stroke="#fff" strokeOpacity="0.26" strokeWidth="1" />
            <ellipse cx="48" cy="16.7" rx="4.9" ry="5.5" fill="none" stroke="#fff" strokeOpacity="0.2" strokeWidth="0.8" />
            <path d="M36 28 Q48 24 60 28" fill="none" stroke="#000" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M14 39 C13 28 16 24 21 24 L29 26 L30 39 Z" fill="url(#yt-chrome-h)" stroke="#181b21" strokeWidth="0.9" />
            <path d="M82 39 C83 28 80 24 75 24 L67 26 L66 39 Z" fill="url(#yt-chrome-h)" stroke="#181b21" strokeWidth="0.9" />
            <path d="M6 41 L90 41 L93 64 Q93 68 88 68 L8 68 Q3 68 3 64 Z" fill="url(#yt-black-clip)" stroke="#0b0c0f" strokeWidth="1.1" />
            <path d="M7 42 L56 42 L44 67 L5 67 Z" fill="#ffffff" fillOpacity="0.06" />
            <line x1="9" y1="57" x2="87" y2="57" stroke="#000" strokeOpacity="0.55" strokeWidth="1.3" />
            <line x1="9" y1="58.2" x2="87" y2="58.2" stroke="#fff" strokeOpacity="0.16" strokeWidth="0.7" />
            <line x1="9" y1="62" x2="87" y2="62" stroke="#000" strokeOpacity="0.6" strokeWidth="1.4" />
            <path d="M8 66.8 L88 66.8" stroke="#fff" strokeOpacity="0.24" strokeWidth="0.9" strokeLinecap="round" />
            <rect x="4" y="33" width="88" height="11.5" rx="5.5" fill="url(#yt-black-roll)" stroke="#0a0b0e" strokeWidth="1" />
            <rect x="8" y="35.6" width="80" height="1.8" rx="0.9" fill="#fff" fillOpacity="0.46" />
            <circle cx="9.5" cy="38.8" r="2.7" fill="url(#yt-rivet)" stroke="#0e1014" strokeWidth="0.7" />
            <circle cx="86.5" cy="38.8" r="2.7" fill="url(#yt-rivet)" stroke="#0e1014" strokeWidth="0.7" />
          </symbol>
        </defs>
      </svg>

      {/* Messy Stacked Folder Dividers */}
      <div
        ref={wrapRef}
        className="dividers-wrap"
        id="dividers"
        onPointerLeave={handleStackPointerLeave}
        style={{
          marginTop: '0px',
          marginBottom: '0px',
        }}
      >
        {clients.map((client, i) => {
          const isOpen = expandedIdx === i;
          const isAfterOpen = expandedIdx !== null && i === expandedIdx + 1;
          const isLast = i === n - 1;
          const isHovered = hoveredIdx === i;
          const shape = TAB_SHAPES[i % TAB_SHAPES.length];
          const tex = TEXTURES[i % TEXTURES.length];
          const tabSide = TAB_SIDE[i % TAB_SIDE.length];
          const tabOffsetPct = TAB_OFFSET_PCT[i % TAB_OFFSET_PCT.length];
          const tilt = TILTS[i % TILTS.length];
          const clientBg = client.bg || '#B4BCAC';
          const clientText = getContrastText(clientBg, client.text);
          const displayName = formatCategoryName(client.name);
          const indexLabel = String(i + 1).padStart(2, '0');

          // Alternate headings cleanly left & right so the next folder's protruding tab never overlaps
          const alignRight = HEADING_ALIGN[i % HEADING_ALIGN.length] === 'right';
          const nextTabSide = i + 1 < n ? TAB_SIDE[(i + 1) % TAB_SIDE.length] : null;

          // Projects inside this category folder
          const projects: Project[] =
            client.projects && client.projects.length > 0
              ? client.projects
              : [
                  {
                    id: `proj-${i}`,
                    title: displayName,
                    desc: client.desc,
                    desc_en: client.desc_en,
                    url: '',
                    role: '',
                  },
                ];

          // Build a seamless marquee group (minimum 4 cards per loop half so there are never gaps on wide screens)
          const minCardsPerHalf = 4;
          const repeatCount = Math.max(1, Math.ceil(minCardsPerHalf / projects.length));
          const loopProjects: { proj: Project; loopIdx: number; baseIdx: number }[] = [];
          for (let r = 0; r < repeatCount; r++) {
            projects.forEach((proj, pIdx) => {
              loopProjects.push({ proj, loopIdx: r * projects.length + pIdx, baseIdx: pIdx });
            });
          }
          const marqueeDuration = `${Math.max(34, loopProjects.length * 10)}s`;

          const panelBg = darken(clientBg, 0.14);
          const panelText = getContrastText(panelBg, clientText);

          // Gentle organic tilt & tactile hover bulge (straight when open so white paper sheet runs crisp edge-to-edge)
          const angle = tilt !== 0 && !isOpen ? tilt : 0;
          const isBulged = !isOpen && isHovered;

          const clientFont =
            (client.font && FONT_MAP[client.font]) ||
            client.font ||
            DEFAULT_FONTS[i % DEFAULT_FONTS.length];

          const isDarkText = clientText === '#14161f';
          const transformParts: string[] = [];
          if (angle !== 0) transformParts.push(`rotate(${angle}deg)`);
          if (isBulged) transformParts.push('translateY(-10px) scale(1.012)');
          const sheetTransform = transformParts.length > 0 ? transformParts.join(' ') : 'none';

          return (
            <div
              key={`${client.id || 'client'}-${i}`}
              ref={(el) => {
                slotRefs.current[i] = el;
              }}
              className={`divider-slot${isOpen ? ' is-open' : ''}${isAfterOpen ? ' after-open' : ''}`}
              style={{
                zIndex: i + 1,
              }}
            >
              {/* Colored Cardboard File Sheet — ends strictly at the bottom of the white paper sheet when open */}
              <div
                className={`divider-sheet${isOpen ? ' is-open' : ''}`}
                onClick={() => toggleExpand(i)}
                onPointerEnter={(e) => handleFolderPointerEnter(e, i)}
                onPointerLeave={(e) => handleFolderPointerLeave(e, i)}
                role="button"
                tabIndex={0}
                aria-expanded={isOpen}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleExpand(i);
                  }
                }}
                style={{
                  marginLeft: '-14px',
                  marginRight: '-14px',
                  transform: sheetTransform,
                  backgroundImage: `linear-gradient(${clientBg}, ${clientBg}), url(${tex})`,
                  backgroundSize: '100% 100%, 180px 180px',
                  backgroundRepeat: 'no-repeat, repeat',
                  backgroundBlendMode: 'color, normal',
                  boxShadow: isOpen
                    ? '0 -4px 18px rgba(0,0,0,0.14)'
                    : isHovered
                    ? '0 14px 28px rgba(0,0,0,0.24), inset 0 -5px 0 #ffffff'
                    : '0 6px 14px rgba(0,0,0,0.16), inset 0 -5px 0 #ffffff',
                }}
              >
                {/* Protruding File Tab Flap (clean index number) */}
                <div
                  className="divider-tab"
                  style={{
                    height: `${shape.h}px`,
                    top: `-${shape.h}px`,
                    ...(tabSide === 'right'
                      ? { right: `${tabOffsetPct}%` }
                      : { left: `${tabOffsetPct}%` }),
                    width: `${shape.w}px`,
                    maxWidth: '28vw',
                    borderRadius: shape.radius,
                    color: clientText,
                    fontFamily: BRICOLAGE,
                    fontSize: '11px',
                    fontWeight: 800,
                    letterSpacing: '0.12em',
                    backgroundImage: `linear-gradient(${clientBg}, ${clientBg}), url(${tex})`,
                    backgroundSize: '100% 100%, 180px 180px',
                    backgroundRepeat: 'no-repeat, repeat',
                    backgroundBlendMode: 'color, normal',
                    boxShadow: '0 -3px 8px rgba(0,0,0,0.14), inset 0 1px 0 rgba(255,255,255,0.45)',
                  }}
                >
                  <span className="select-none opacity-85">{indexLabel}</span>
                </div>

                {/* Realistic Jumbo Paperclip placed on the opposite end of the folder, away from the heading */}
                {i % 2 === 1 && !isOpen && (
                  <svg
                    className="real-paperclip"
                    viewBox="0 0 32 80"
                    style={{
                      width: '30px',
                      height: '76px',
                      top: '-24px',
                      zIndex: 6,
                      ...(alignRight
                        ? { left: 'clamp(34px, 5vw, 72px)' }
                        : { right: 'clamp(34px, 5vw, 72px)' }),
                      transform: `rotate(${i % 4 === 1 ? -5 : 5}deg)`,
                    }}
                    aria-hidden="true"
                  >
                    <use href="#yt-paperclip" />
                  </svg>
                )}

                {/* Always-visible Folder Heading Row (next folders stay seamlessly readable & ready to explore) */}
                <div
                  className="divider-header-row"
                  style={{
                    minHeight: isOpen ? 'auto' : 'clamp(96px, 12.5vh, 118px)',
                    paddingTop: isOpen ? '14px' : '22px',
                    paddingBottom: isOpen ? '6px' : '28px',
                    paddingLeft: isOpen
                      ? 'clamp(34px, 4.5vw, 60px)'
                      : nextTabSide === 'left'
                      ? 'clamp(124px, 32vw, 200px)'
                      : 'clamp(34px, 4.5vw, 60px)',
                    paddingRight: isOpen
                      ? 'clamp(28px, 4vw, 48px)'
                      : nextTabSide === 'right'
                      ? 'clamp(124px, 32vw, 200px)'
                      : 'clamp(34px, 4.5vw, 60px)',
                  }}
                >
                  <div
                    className="divider-toptitle"
                    style={{
                      fontFamily: clientFont,
                      color: clientText,
                      textAlign: alignRight ? 'right' : 'left',
                      fontSize: isOpen
                        ? 'clamp(24px, 3.2vw, 44px)'
                        : 'clamp(17px, 2.4vw, 36px)',
                      lineHeight: 1.08,
                      letterSpacing:
                        client.font === 'Oswald' || client.font === 'Anton' ? '0.03em' : '0em',
                      opacity: 1,
                      textShadow: isDarkText
                        ? '0 1px 0 rgba(255,255,255,0.35)'
                        : '0 2px 6px rgba(0,0,0,0.22)',
                    }}
                  >
                    {displayName}
                  </div>

                  {isOpen && (
                    <button
                      type="button"
                      className="divider-close"
                      onClick={(e) => {
                        e.stopPropagation();
                        closeAllFolders();
                      }}
                      style={{
                        backgroundColor: panelBg,
                        color: panelText,
                      }}
                      aria-label={lang === 'fr' ? 'Fermer' : 'Close'}
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Collapsible Folder Content — ends strictly at the bottom edge of the white paper sheet */}
                <div
                  className={`divider-drawer${isOpen ? ' is-open' : ''}${instantCloseIdx === i ? ' no-collapse-anim' : ''}`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="divider-drawer-inner">
                    {isOpen && (
                      <div className="work-paper-stack">
                        {/* Subtle second cream sheet peeking at the top edge only (flush with bottom) */}
                        <div className="work-paper-back" aria-hidden="true" />

                        {/* Main Full-Width Crisp White Paper Sheet holding the moving project cards */}
                        <div className={`work-paper-sheet${isLast ? ' is-last-sheet' : ''}`}>
                          {/* Frosted washi tape angled over top-right corner */}
                          <span className="tape work-paper-tape" aria-hidden="true" />

                          {/* Brief Category Intro */}
                          {(client.desc || client.desc_en) && (
                            <p
                              className="m-0 mb-2 px-6 sm:px-12 text-center text-[12.5px] sm:text-[13.5px] font-semibold leading-snug max-w-[62ch] mx-auto text-[#23201c]/80"
                              style={{
                                fontFamily: "'Montserrat', system-ui, -apple-system, sans-serif",
                              }}
                            >
                              {lang === 'fr' ? client.desc : client.desc_en || client.desc}
                            </p>
                          )}

                          {/* Slow-Moving Seamless Horizontal Project Marquee gliding across the white paper */}
                          <div
                            className="work-marquee-viewport"
                            aria-label={
                              lang === 'fr'
                                ? `Projets — ${displayName}`
                                : `${displayName} projects`
                            }
                          >
                            <div
                              className="work-marquee-track"
                              style={{ '--marquee-duration': marqueeDuration } as React.CSSProperties}
                            >
                              {[0, 1].map((half) => (
                                <div
                                  className="work-marquee-group"
                                  key={`half-${half}`}
                                  aria-hidden={half === 1 ? 'true' : undefined}
                                >
                                  {loopProjects.map(({ proj, loopIdx }) => {
                                    const projTitle =
                                      (lang === 'fr' ? proj.title : proj.title_en || proj.title) ||
                                      displayName;
                                    const projDesc =
                                      (lang === 'fr' ? proj.desc : proj.desc_en || proj.desc) ||
                                      (lang === 'fr' ? client.desc : client.desc_en || client.desc) ||
                                      '';
                                    const thumb = proj.cover || proj.photos?.[0];
                                    const cardAccent = proj.bg || clientBg;

                                    return (
                                      <button
                                        key={`${proj.id || 'proj'}-${half}-${loopIdx}`}
                                        type="button"
                                        tabIndex={half === 1 ? -1 : 0}
                                        className="work-project-card"
                                        onClick={() => {
                                          setActiveProject({ clientIdx: i, project: proj });
                                        }}
                                        style={{
                                          fontFamily: "'Montserrat', system-ui, -apple-system, sans-serif",
                                        }}
                                      >
                                        {/* Clean Image Space */}
                                        <div
                                          className="relative w-full aspect-[16/9] overflow-hidden"
                                          style={{
                                            backgroundColor: cardAccent,
                                            backgroundImage: thumb
                                              ? undefined
                                              : `linear-gradient(145deg, ${cardAccent}, ${darken(cardAccent, 0.16)})`,
                                          }}
                                        >
                                          {thumb && (
                                            <img
                                              src={thumb}
                                              alt={projTitle}
                                              className="absolute inset-0 w-full h-full object-cover"
                                              loading="lazy"
                                            />
                                          )}
                                        </div>

                                        {/* Heading, Brief Description Space & Open Project */}
                                        <div className="flex-1 flex flex-col justify-between gap-2 p-4">
                                          <div className="space-y-1.5">
                                            <h3 className="m-0 text-[13.5px] sm:text-[14.5px] font-extrabold leading-snug tracking-[-0.01em] text-[#171717] line-clamp-2">
                                              {projTitle}
                                            </h3>
                                            <p className="m-0 min-h-[2.75em] text-[12px] font-medium leading-relaxed text-[#171717]/70 line-clamp-2">
                                              {projDesc}
                                            </p>
                                          </div>

                                          <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#c8231c]">
                                            <span>{lang === 'fr' ? 'Voir le projet' : 'Open project'}</span>
                                            <span aria-hidden="true">↗</span>
                                          </span>
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              ))}
                            </div>
                          </div>

                          <p
                            className="m-0 px-4 text-center text-[11px] font-bold uppercase tracking-[0.1em] text-[#23201c]/60"
                            style={{
                              fontFamily: "'Montserrat', system-ui, -apple-system, sans-serif",
                            }}
                          >
                            {lang === 'fr'
                              ? 'Cliquez un projet pour ouvrir'
                              : 'Click any project to explore'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Persistent Sticky Close Hint — shown only when a folder is open */}
      {isExpanded && (
        <div className="work-sticky-hint">
          <p className="work-sticky-hint-pill">
            {lang === 'fr' ? 'CLIQUEZ SUR ÉCHAP OU X POUR FERMER' : 'CLICK ESC OR X TO CLOSE'}
          </p>
        </div>
      )}

      {/* Scrollable Case-Study Screen for Any Clicked Project */}
      <ProjectDetailModal
        isOpen={Boolean(activeProject)}
        project={activeProject?.project || null}
        category={activeCategory}
        allProjects={activeCategoryProjects}
        onClose={() => setActiveProject(null)}
        onSelectProject={(nextProj) => {
          if (activeProject) {
            setActiveProject({ clientIdx: activeProject.clientIdx, project: nextProj });
          }
        }}
        lang={lang}
      />
    </main>
  );
};
