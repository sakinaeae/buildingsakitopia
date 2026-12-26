import React, { useEffect, useLayoutEffect, useState, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { Client, Language, Project } from '../types';
import { CardOriginRect, ProjectDetailModal } from '../components/ProjectDetailModal';
import { IntroStatement } from '../components/IntroStatement';
import { DrawPlaceholder } from '../components/DrawPlaceholder';

// Folders Sakina is still working on: no projects, no brief line —
// a "please draw something" placeholder instead.
const DRAW_PLACEHOLDER_FOLDERS = new Set([
  'work-motion',
  'work-art-illustration',
  'work-experiments',
  'work-internship',
]);
import { SOCIAL_LINKS } from '../components/Footer';
import { formatFollowers, useBeholdFeed } from '../data/behold';
import {
  InstagramBadge,
  InstagramPostGrid,
  InstagramPostGridSkeleton,
  instagramBioLine,
  instagramProfileUrl,
  instagramUsername,
} from '../components/InstagramPosts';

const INSTA_REELS = [
  { offset: '0%', label: 'Yellow architectural sketch reel (22.3M views)' },
  { offset: '-100%', label: 'Blue glass building sketch reel (3M views)' },
  { offset: '-200%', label: 'Big Ben perspective sketch reel (209K views)' },
];

const INSTA_HIGHLIGHTS = [
  { label: 'days', img: '/assets/img/insta/highlight-days.png' },
  { label: 'postcarded', img: '/assets/img/insta/highlight-postcarded.png' },
  { label: 'starred', img: '/assets/img/insta/highlight-starred.png' },
];

interface WorkFoldersViewProps {
  clients: Client[];
  lang: Language;
  onOpenVideo: (url: string, title?: string, role?: string, desc?: string, photos?: string[]) => void;
  embedded?: boolean;
}

// Explicit alternating tab placement so every heading sits cleanly on the opposite side of the next tab below it:
// 1 Graphic & Brand -> 2 UI/UX -> 3 Motion -> 4 Art -> 5 Experiments -> 6 Content Creation -> 7 Internship
const TAB_SIDE: ('left' | 'right')[] = ['right', 'left', 'right', 'left', 'right', 'left', 'right'];
const HEADING_ALIGN: ('left' | 'right')[] = ['left', 'right', 'left', 'right', 'left', 'right', 'left'];
const TAB_OFFSET_PCT = [6, 7, 6, 7, 6, 7, 6];
const TILTS = [0.35, -0.6, 0.5, -0.45, 0.55, -0.4, 0.35];

// Scattered organic paperclip placements along closed folders — varied off-center spots
// on the opposite side of each heading so they never overlap titles or tabs.
const PAPERCLIP_SPOTS: (
  | { side: 'left' | 'right'; offset: string; top: string; rotate: number }
  | null
)[] = [
  { side: 'right', offset: '21%', top: '-19px', rotate: -11 },
  { side: 'left', offset: '25%', top: '-14px', rotate: 14 },
  { side: 'right', offset: '29%', top: '-22px', rotate: 8 },
  { side: 'left', offset: '20%', top: '-17px', rotate: -13 },
  { side: 'right', offset: '24%', top: '-15px', rotate: 12 },
  { side: 'left', offset: '28%', top: '-20px', rotate: -7 },
  { side: 'right', offset: '26%', top: '-16px', rotate: 10 },
];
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

const CARD_PALETTE = ['#4B82B0', '#C9A200', '#0E8ED4', '#E07A3A', '#DA4C8E', '#0D9488'];

const CARD_TILTS = [7.5, 6.5, 8.2, 6.8, 7.8, 7.0];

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
  return (name || '').trim().toLowerCase();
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

export const WorkFoldersView: React.FC<WorkFoldersViewProps> = ({ clients, lang, embedded = false }) => {
  const prefersReduced = Boolean(useReducedMotion());
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [instantCloseIdx, setInstantCloseIdx] = useState<number | null>(null);
  const [activeProject, setActiveProject] = useState<{
    clientIdx: number;
    project: Project;
    originRect: CardOriginRect | null;
    accentColor: string;
  } | null>(null);
  // Behold Instagram feed — fetched only once the Content Creation
  // folder is opened (each feed request counts as a view on the free
  // plan); shared/cached with the About strip via useBeholdFeed.
  const { feed: beholdFeed, status: beholdStatus } = useBeholdFeed(
    expandedIdx !== null && clients[expandedIdx]?.id === 'work-content-creation'
  );
  const beholdFollowers = formatFollowers(beholdFeed?.followersCount);
  // Live Instagram profile values from the feed; static fallback only if fetch fails.
  const igUrl = beholdFeed ? instagramProfileUrl(beholdFeed) : SOCIAL_LINKS.instagram;
  const igHandle = `@${instagramUsername(beholdFeed)}`;
  const wrapRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const marqueeViewportRef = useRef<HTMLDivElement | null>(null);
  const scrollToIdxRef = useRef<number | null>(null);

  const stepMarquee = (direction: -1 | 1) => {
    const vp = marqueeViewportRef.current;
    if (!vp) return;
    const firstGroup = vp.querySelector('.work-marquee-group') as HTMLElement | null;
    const halfWidth = firstGroup ? firstGroup.offsetWidth : vp.scrollWidth / 2;
    const step = Math.round(Math.min(340, Math.max(250, vp.clientWidth * 0.42)));

    if (direction === -1 && vp.scrollLeft <= 12 && halfWidth > 0) {
      vp.scrollTo({ left: halfWidth, behavior: 'auto' });
    } else if (direction === 1 && halfWidth > 0 && vp.scrollLeft >= halfWidth - 12) {
      vp.scrollTo({ left: vp.scrollLeft - halfWidth, behavior: 'auto' });
    }

    vp.scrollBy({
      left: direction * step,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  // Smoothly bring a clicked open folder cleanly into full view at the top of the screen
  useLayoutEffect(() => {
    const scrollTargetIdx = scrollToIdxRef.current;
    if (scrollTargetIdx === null) return;
    scrollToIdxRef.current = null;
    let innerRaf: number | null = null;
    const outerRaf = window.requestAnimationFrame(() => {
      const el = slotRefs.current[scrollTargetIdx];
      if (el) {
        // Clear the site header and protruding folder tab cleanly for every folder (including folder 0 below the intro)
        const targetTop = Math.max(0, window.scrollY + el.getBoundingClientRect().top - 96);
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

  const WrapperTag = embedded ? 'section' : 'main';

  return (
    <WrapperTag
      className={embedded ? 'w-full relative pt-8 pb-8' : 'divider-page'}
      id={embedded ? 'work-folders-section' : 'divider-page'}
      aria-label={embedded ? (lang === 'fr' ? 'Projets' : 'Work folders') : undefined}
      style={{ overflow: 'clip', ...(embedded ? {} : { paddingTop: '124px' }) }}
    >
      {!embedded && (
        <section
          aria-label={lang === 'fr' ? 'À propos de sakitopia' : 'About sakitopia'}
          className="w-full px-6 sm:px-10 md:px-14 flex justify-center"
          style={{ paddingTop: '16px', paddingBottom: '48px' }}
        >
          <IntroStatement prefersReduced={prefersReduced} />
        </section>
      )}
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

          // Build a seamless marquee group. Each loop half must be wider than
          // the viewport or the track runs out of cards before the -50% reset
          // and the loop shows a blank gap / appears to die. Cards are at most
          // 276px wide with a 38px gap (314px per card incl. trailing padding),
          // so 10 cards per half = ~3140px — comfortably past wide/ultrawide
          // viewports. Duration below scales with the card count, so the
          // scroll speed stays the same however many repeats are added.
          const minCardsPerHalf = 10;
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

          const transformParts: string[] = [];
          if (angle !== 0) transformParts.push(`rotate(${angle}deg)`);
          if (isBulged) {
            transformParts.push(isLast ? 'scale(1.012)' : 'translateY(-10px) scale(1.012)');
          }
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
                data-folder-id={client.id || ''}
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
                  transformOrigin: isLast && isBulged ? 'bottom center' : 'center center',
                  transform: sheetTransform,
                  backgroundImage: `linear-gradient(${clientBg}, ${clientBg}), url(${tex})`,
                  backgroundSize: '100% 100%, 180px 180px',
                  backgroundRepeat: 'no-repeat, repeat',
                  backgroundBlendMode: 'color, normal',
                  boxShadow: isOpen
                    ? '0 -14px 30px -2px rgba(0,0,0,0.22), 0 -3px 8px rgba(0,0,0,0.12), 0 18px 34px -6px rgba(0,0,0,0.24)'
                    : isHovered
                    ? '0 -18px 34px -2px rgba(0,0,0,0.28), 0 -4px 10px rgba(0,0,0,0.16), 0 22px 40px -6px rgba(0,0,0,0.30)'
                    : '0 -12px 26px -2px rgba(0,0,0,0.22), 0 -2px 6px rgba(0,0,0,0.12), 0 14px 28px -6px rgba(0,0,0,0.24)',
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
                    color: '#000000',
                    fontFamily: BRICOLAGE,
                    fontSize: '11px',
                    fontWeight: 800,
                    letterSpacing: '0.12em',
                    backgroundImage: `linear-gradient(${clientBg}, ${clientBg}), url(${tex})`,
                    backgroundSize: '100% 100%, 180px 180px',
                    backgroundRepeat: 'no-repeat, repeat',
                    backgroundBlendMode: 'color, normal',
                    boxShadow: '0 -8px 18px -2px rgba(0,0,0,0.22), 0 -2px 5px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.45)',
                  }}
                >
                  <span className="select-none">{indexLabel}</span>
                </div>

                {/* Realistic Jumbo Paperclip scattered organically along closed folders */}
                {(() => {
                  const clipSpot = PAPERCLIP_SPOTS[i % PAPERCLIP_SPOTS.length];
                  if (!clipSpot || isOpen) return null;
                  return (
                    <img
                      className="real-paperclip"
                      data-side={clipSpot.side}
                      src="/assets/img/hardware/paperclip.png"
                      alt=""
                      style={{
                        width: '20px',
                        height: '76px',
                        top: clipSpot.top,
                        zIndex: 6,
                        objectFit: 'contain',
                        [clipSpot.side]: clipSpot.offset,
                        transform: `rotate(${clipSpot.rotate}deg)`,
                      }}
                      aria-hidden="true"
                      draggable={false}
                    />
                  );
                })()}

                {/* Always-visible Folder Heading Row (balanced height so headings stay clear without feeling broad) */}
                <div
                  className="divider-header-row"
                  style={{
                    minHeight: isOpen ? 'auto' : 'clamp(144px, 18vh, 174px)',
                    height: 'auto',
                    paddingTop: isOpen ? '14px' : '14px',
                    paddingBottom: isOpen ? '6px' : isLast ? '26px' : '40px',
                    paddingLeft: isOpen
                      ? 'clamp(28px, 3.8vw, 52px)'
                      : nextTabSide === 'left'
                      ? 'clamp(124px, 18vw, 200px)'
                      : 'clamp(28px, 3.8vw, 52px)',
                    paddingRight: isOpen
                      ? 'clamp(24px, 3.2vw, 44px)'
                      : nextTabSide === 'right'
                      ? 'clamp(124px, 18vw, 200px)'
                      : 'clamp(28px, 3.8vw, 52px)',
                  }}
                >
                  <div
                    className="divider-toptitle"
                    style={{
                      fontFamily: clientFont,
                      color: '#000000',
                      textAlign: alignRight ? 'right' : 'left',
                      fontSize: isOpen
                        ? 'clamp(28px, 4.4vw, 62px)'
                        : 'clamp(22px, 3.8vw, 54px)',
                      fontWeight:
                        client.id === 'work-graphic-brand'
                          ? 400
                          : client.id === 'work-uiux'
                          ? 700
                          : 900,
                      lineHeight: 1.04,
                      letterSpacing:
                        client.id === 'work-graphic-brand'
                          ? '0.01em'
                          : client.font === 'Oswald' || client.font === 'Anton'
                          ? '0.02em'
                          : client.id === 'work-uiux'
                          ? '0em'
                          : '-0.02em',
                      opacity: 1,
                      textShadow: 'none',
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

                          {/* Brief Category Intro — single line */}
                          {(client.desc || client.desc_en) && (
                            <p
                              className="m-0 mb-2 px-6 sm:px-12 text-center text-[11.5px] sm:text-[13px] md:text-[13.5px] font-semibold leading-snug w-full mx-auto text-[#23201c]/80 md:whitespace-nowrap"
                              style={{
                                fontFamily: "'Montserrat', system-ui, -apple-system, sans-serif",
                              }}
                            >
                              {lang === 'fr' ? client.desc : client.desc_en || client.desc}
                            </p>
                          )}

                          {/* Still-working-on folders: draw-something placeholder */}
                          {DRAW_PLACEHOLDER_FOLDERS.has(client.id) ? (
                            <DrawPlaceholder lang={lang} />
                          ) : client.id === 'work-content-creation' ? (
                            <div className="px-4 sm:px-8 pt-2 pb-5 w-full">
                              <div className="w-full rounded-2xl border border-[#171717]/15 bg-gradient-to-br from-[#C8231C] via-[#B41E18] to-[#8F1612] p-5 sm:p-7 text-[#f7f0e4] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.28)]">
                                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-5 lg:gap-7 items-center">
                                  {/* Left: Intro, Stats & Profile Badge */}
                                  <div className="flex flex-col gap-4">
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#f7f0e4]/20">
                                      <p className="text-[13.5px] sm:text-[14.5px] font-medium leading-relaxed text-[#f7f0e4]/95 max-w-[40ch] m-0">
                                        {lang === 'fr'
                                          ? "En parallèle de mes projets de design, je partage également mes dessins, carnets de croquis et histoires visuelles sur Instagram. N'hésitez pas à passer voir mes dernières publications !"
                                          : 'Alongside my design work, I share art, sketchbooks, and visual stories on Instagram. Feel free to stop by and explore my latest posts.'}
                                      </p>

                                      <div className="flex items-center gap-2.5 shrink-0">
                                        <a
                                          href={igUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-2.5 rounded-xl bg-black/20 hover:bg-black/30 border border-[#f7f0e4]/25 px-3.5 py-2.5 text-[#f7f0e4] no-underline transition-colors"
                                          title={igHandle}
                                        >
                                          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                            <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="currentColor" strokeWidth="2" />
                                            <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2" />
                                            <circle cx="17.6" cy="6.4" r="1.4" />
                                          </svg>
                                          <span className="flex flex-col leading-tight">
                                            <b className="text-[13px] font-extrabold">{beholdFollowers || '26.4K'}</b>
                                            <span className="text-[10px] opacity-80 uppercase tracking-[0.06em]">Followers</span>
                                          </span>
                                        </a>

                                        <a
                                          href={SOCIAL_LINKS.linktree}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-2.5 rounded-xl bg-black/20 hover:bg-black/30 border border-[#f7f0e4]/25 px-3.5 py-2.5 text-[#f7f0e4] no-underline transition-colors"
                                          title="linktr.ee/sakitopia"
                                        >
                                          <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                            <path d="M13.736 5.853l4.005-4.117 2.325 2.38-4.2 4.005h5.908v3.305h-5.937l4.229 4.108-2.325 2.334-5.741-5.769-5.741 5.769-2.325-2.334 4.229-4.108H2.226V8.121h5.908l-4.2-4.005 2.324-2.38 4.005 4.117V0h3.473v5.853zM10.263 16.25h3.473V24h-3.473v-7.75z" />
                                          </svg>
                                          <span className="flex flex-col leading-tight">
                                            <b className="text-[13px] font-extrabold">Linktree</b>
                                            <span className="text-[10px] opacity-80 uppercase tracking-[0.06em]">All Links</span>
                                          </span>
                                        </a>
                                      </div>
                                    </div>

                                    <div className="rounded-xl border border-[#f7f0e4]/30 bg-black/15 p-4 text-[#f7f0e4]">
                                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                        <a
                                          href={igUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="flex items-center gap-3 text-inherit no-underline group min-w-0"
                                        >
                                          <img
                                            src={beholdFeed?.profilePictureUrl || '/assets/img/insta/avatar.png'}
                                            alt={`Sakina (${igHandle}) Instagram profile photo`}
                                            className="w-14 h-14 rounded-full object-cover border border-[#f7f0e4]/45 shrink-0 transition-transform duration-200 group-hover:scale-105"
                                          />
                                          <div className="min-w-0 flex-1">
                                            <div className="flex items-baseline gap-2 flex-wrap">
                                              <span className="text-[16px] font-extrabold leading-none tracking-[-0.01em] group-hover:underline">
                                                {igHandle}
                                              </span>
                                              <span className="text-[13px] font-medium opacity-75 leading-none">
                                                Sakina
                                              </span>
                                            </div>
                                            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12.5px] opacity-90">
                                              <span><strong className="font-bold">{beholdFollowers || '26.4K'}</strong> Followers</span>
                                              <span><strong className="font-bold">{beholdFeed?.followsCount ?? 174}</strong> Following</span>
                                            </div>
                                            <div className="mt-1 text-[12px] opacity-85 truncate">
                                              {instagramBioLine(beholdFeed)}
                                            </div>
                                          </div>
                                        </a>

                                        <a
                                          href={igUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#f7f0e4] px-4 py-2 text-[12.5px] font-bold text-[#a82622] no-underline transition-transform duration-200 hover:-translate-y-0.5 hover:bg-white w-full sm:w-auto shrink-0"
                                        >
                                          View Profile ↗
                                        </a>
                                      </div>

                                      <div className="mt-4 pt-3.5 border-t border-[#f7f0e4]/15 flex flex-wrap items-center gap-4">
                                        {INSTA_HIGHLIGHTS.map((hl) => (
                                          <a
                                            key={hl.label}
                                            href={igUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-2 text-[#f7f0e4]/90 no-underline hover:text-white transition-colors"
                                          >
                                            <img
                                              src={hl.img}
                                              alt={`${hl.label} highlight`}
                                              className="w-8 h-8 rounded-full object-cover border border-[#f7f0e4]/45"
                                            />
                                            <span className="text-[12px] font-semibold capitalize">
                                              {hl.label}
                                            </span>
                                          </a>
                                        ))}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Right: live Instagram badge + latest posts grid */}
                                  <div className="flex flex-col gap-2.5">
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                                      <InstagramBadge feed={beholdFeed} lang={lang} />
                                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#f7f0e4]/70">
                                        {lang === 'fr' ? 'direct depuis instagram' : 'live from instagram'}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em] text-[#f7f0e4]/80">
                                      <span>
                                        {beholdFeed
                                          ? lang === 'fr'
                                            ? 'dernières publications'
                                            : 'latest posts'
                                          : lang === 'fr'
                                            ? 'reels récents'
                                            : 'recent reels'}
                                      </span>
                                      <a
                                        href={`${igUrl}reels/`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[#f7f0e4] no-underline hover:underline"
                                      >
                                        See all ↗
                                      </a>
                                    </div>
                                    {beholdFeed ? (
                                      <InstagramPostGrid posts={beholdFeed.posts} />
                                    ) : beholdStatus === 'loading' ? (
                                      <InstagramPostGridSkeleton />
                                    ) : (
                                    <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                                      {INSTA_REELS.map((reel) => (
                                        <a
                                          key={reel.offset}
                                          href={`${igUrl}reels/`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="group relative rounded-xl overflow-hidden border border-[#f7f0e4]/25 bg-black/25 shadow-md block transition-transform duration-200 hover:-translate-y-0.5"
                                          style={{ aspectRatio: '667 / 1043' }}
                                          aria-label={`Watch ${reel.label} on Instagram`}
                                        >
                                          <img
                                            src="/assets/img/insta/reels-preview.jpg"
                                            alt={reel.label}
                                            className="absolute top-0 h-full max-w-none transition-transform duration-300 group-hover:scale-[1.03]"
                                            style={{ width: '300%', left: reel.offset }}
                                            loading="lazy"
                                          />
                                          <span className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors duration-200 flex items-center justify-center pointer-events-none">
                                            <span className="w-9 h-9 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white border border-white/30 opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200">
                                              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                                <path d="M8 5v14l11-7z" />
                                              </svg>
                                            </span>
                                          </span>
                                        </a>
                                      ))}
                                    </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : (
                          <>
                          {/* Slow-Moving Seamless Horizontal Project Marquee + Left/Right Navigation Arrows */}
                          <div className="work-marquee-shell">
                            <button
                              type="button"
                              className="work-marquee-arrow work-marquee-arrow--left"
                              onClick={(e) => {
                                e.stopPropagation();
                                stepMarquee(-1);
                              }}
                              aria-label={lang === 'fr' ? 'Projets précédents' : 'Previous projects'}
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <polyline points="15 18 9 12 15 6" />
                              </svg>
                            </button>

                            <div
                              ref={marqueeViewportRef}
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
                                  {loopProjects.map(({ proj, loopIdx, baseIdx }) => {
                                    const projTitle =
                                      (lang === 'fr' ? proj.title : proj.title_en || proj.title) ||
                                      displayName;
                                    const thumb = proj.cover || proj.photos?.[0];
                                    const cardAccent =
                                      proj.bg || CARD_PALETTE[(i * 2 + baseIdx) % CARD_PALETTE.length];
                                    const cardContrast = getContrastText(cardAccent);
                                    const artTilt = CARD_TILTS[(i + baseIdx) % CARD_TILTS.length];
                                    const pillTilt = baseIdx % 2 === 0 ? -7 : -5;

                                    return (
                                      <button
                                        key={`${proj.id || 'proj'}-${half}-${loopIdx}`}
                                        type="button"
                                        tabIndex={half === 1 ? -1 : 0}
                                        className="work-project-card"
                                        onClick={(e) => {
                                          const artEl = e.currentTarget.querySelector('.work-card-art');
                                          const rect = (artEl || e.currentTarget).getBoundingClientRect();
                                          setActiveProject({
                                            clientIdx: i,
                                            project: proj,
                                            originRect: {
                                              top: rect.top,
                                              left: rect.left,
                                              width: rect.width,
                                              height: rect.height,
                                            },
                                            accentColor: cardAccent,
                                          });
                                        }}
                                        style={
                                          {
                                            fontFamily: "'Montserrat', system-ui, -apple-system, sans-serif",
                                            '--card-tilt': `${artTilt}deg`,
                                            '--pill-tilt': `${pillTilt}deg`,
                                          } as React.CSSProperties
                                        }
                                      >
                                        {/* White ruled index card body */}
                                        <div className="work-card-paper">
                                          {/* Subtle punched notebook holes down the left margin */}
                                          <div className="work-card-holes" aria-hidden="true">
                                            <span />
                                            <span />
                                            <span />
                                            <span />
                                            <span />
                                          </div>

                                          {/* Only Title and Open Project in the written section */}
                                          <div className="work-card-text">
                                            <h3 className="work-card-title">{projTitle}</h3>
                                            <span className="work-card-open-pill">
                                              <span>{lang === 'fr' ? 'Voir le projet' : 'Open project'}</span>
                                              <span aria-hidden="true">↗</span>
                                            </span>
                                          </div>
                                        </div>

                                        {/* Tilted rounded artwork card resting on top */}
                                        <div
                                          className="work-card-art"
                                          style={{
                                            backgroundColor: cardAccent,
                                            backgroundImage: thumb
                                              ? undefined
                                              : 'radial-gradient(circle at 72% 24%, rgba(255,255,255,0.22), transparent 60%)',
                                          }}
                                        >
                                          {thumb ? (
                                            <img
                                              src={thumb}
                                              alt={projTitle}
                                              className="work-card-art-media w-full h-full object-cover"
                                              loading="lazy"
                                            />
                                          ) : (
                                            <div
                                              className="work-card-art-media w-[54%] aspect-square rounded-lg border-2 flex items-center justify-center"
                                              style={{
                                                borderColor:
                                                  cardContrast === '#ffffff'
                                                    ? 'rgba(255,255,255,0.4)'
                                                    : 'rgba(20,22,31,0.25)',
                                              }}
                                            >
                                              <div
                                                className="w-8 h-8 rounded-full"
                                                style={{
                                                  backgroundColor:
                                                    cardContrast === '#ffffff'
                                                      ? 'rgba(255,255,255,0.85)'
                                                      : 'rgba(20,22,31,0.75)',
                                                }}
                                              />
                                            </div>
                                          )}
                                        </div>

                                        {/* Realistic brushed-steel paperclip gripping the top edge of the tilted card */}
                                        <img
                                          className="work-card-wireclip"
                                          src="/assets/img/hardware/paperclip.png"
                                          alt=""
                                          aria-hidden="true"
                                          draggable={false}
                                        />
                                      </button>
                                    );
                                  })}
                                </div>
                              ))}
                            </div>
                          </div>

                            <button
                              type="button"
                              className="work-marquee-arrow work-marquee-arrow--right"
                              onClick={(e) => {
                                e.stopPropagation();
                                stepMarquee(1);
                              }}
                              aria-label={lang === 'fr' ? 'Projets suivants' : 'Next projects'}
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <polyline points="9 18 15 12 9 6" />
                              </svg>
                            </button>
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
                          </>
                          )}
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

      {/* Expanding Card-to-Page Case Study Sheet for Any Clicked Project */}
      <ProjectDetailModal
        isOpen={Boolean(activeProject)}
        project={activeProject?.project || null}
        category={activeCategory}
        allProjects={activeCategoryProjects}
        onClose={() => setActiveProject(null)}
        onSelectProject={(nextProj) => {
          if (activeProject) {
            setActiveProject({
              clientIdx: activeProject.clientIdx,
              project: nextProj,
              originRect: activeProject.originRect,
              accentColor: nextProj.bg || activeProject.accentColor,
            });
          }
        }}
        lang={lang}
        originRect={activeProject?.originRect || null}
        accentColor={activeProject?.accentColor}
      />
    </WrapperTag>
  );
};
