import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { Client, Language, Project } from '../types';

interface BrandViewProps {
  clients: Client[];
  lang: Language;
  onOpenVideo?: (url: string, title?: string, role?: string, desc?: string, photos?: string[]) => void;
}

const FINISHES = ['cuir', 'vernis', 'mat'] as const;
const ROLE_ANGLE = 10;

const TEXTURES = [
  '/assets/img/carton-1.jpg',
  '/assets/img/carton-2.jpg',
  '/assets/img/carton-3.jpg',
  '/assets/img/carton-4.jpg',
];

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

// Seeded pseudorandom function for deterministic styling
function seeded(s: number) {
  const x = Math.sin(s) * 10000;
  return x - Math.floor(x);
}

function pickLeans(n: number): Record<number, number> {
  const out: Record<number, number> = {};
  if (n < 2) return out;
  if (n === 2) {
    out[0] = 1;
    return out;
  }
  const want = Math.max(1, Math.round(n / 4));
  let dir = seeded(n * 7 + 1) > 0.5 ? 1 : -1;
  let i = 1 + Math.floor(seeded(n * 13 + 5) * Math.min(3, n - 2));
  let count = 0;
  while (i <= n - 2 && count < want) {
    out[i] = dir;
    dir = -dir;
    count++;
    i += 3 + Math.floor(seeded(i * 5 + n) * 3);
  }
  return out;
}

function parseVideoEmbed(url?: string): {
  type: 'youtube' | 'vimeo' | 'tiktok' | 'drive' | 'instagram' | 'file' | 'none';
  embedUrl: string;
} {
  if (!url) return { type: 'none', embedUrl: '' };
  const trimmed = url.trim();

  // YouTube
  let m = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/);
  if (m) {
    return {
      type: 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0&playsinline=1&modestbranding=1`,
    };
  }

  // Vimeo
  m = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (m) {
    return {
      type: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${m[1]}?autoplay=1`,
    };
  }

  // Google Drive
  m = trimmed.match(/drive\.google\.com\/file\/d\/([^/?#]+)/);
  if (m) {
    return {
      type: 'drive',
      embedUrl: `https://drive.google.com/file/d/${m[1]}/preview`,
    };
  }

  // Instagram
  m = trimmed.match(/instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(reels?|p|tv)\/([A-Za-z0-9_-]{5,20})/);
  if (m) {
    const kind = m[1] === 'reels' ? 'reel' : m[1];
    return {
      type: 'instagram',
      embedUrl: `https://www.instagram.com/${kind}/${m[2]}/embed/`,
    };
  }

  // TikTok
  m = trimmed.match(/tiktok\.com\/(?:@[^/]+\/video\/|v\/)?(\d+)/);
  if (m) {
    return {
      type: 'tiktok',
      embedUrl: `https://www.tiktok.com/player/v1/${m[1]}?autoplay=1`,
    };
  }

  if (/\.(mp4|webm|mov|m4v)([?#]|$)/i.test(trimmed)) {
    return { type: 'file', embedUrl: trimmed };
  }

  return { type: 'file', embedUrl: trimmed };
}

function isPortraitUrl(url?: string): boolean {
  if (!url) return false;
  if (/tiktok\.com/i.test(url) || /instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(reels?|p|tv)/i.test(url)) return true;
  if (/youtube\.com\/shorts\//i.test(url)) return true;
  return false;
}

function mediaMode(p: Project): 'gallery' | 'portrait' | 'landscape' {
  if (p.photos && p.photos.length > 0) return 'gallery';
  if (p.format === 'portrait' || p.format === 'landscape') return p.format;
  return isPortraitUrl(p.url) ? 'portrait' : 'landscape';
}

interface GroupedItem {
  p?: Project;
  phones?: Project[];
}

function groupProjects(list: Project[]): GroupedItem[] {
  const items: GroupedItem[] = [];
  let currentPhoneGroup: Project[] | null = null;

  for (const p of list) {
    if (mediaMode(p) !== 'portrait') {
      currentPhoneGroup = null;
      items.push({ p });
    } else {
      if (!currentPhoneGroup) {
        currentPhoneGroup = [p];
        items.push({ phones: currentPhoneGroup });
      } else {
        currentPhoneGroup.push(p);
      }
    }
  }

  // Convert single-item phone groups back to standard p item
  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    if (item.phones && item.phones.length === 1) {
      items[idx] = { p: item.phones[0] };
    }
  }

  return items;
}

function commonPrefix(titles: string[]): string {
  let pre = titles[0] || '';
  for (let k = 1; k < titles.length && pre; k++) {
    const t = titles[k] || '';
    let n = 0;
    while (n < pre.length && n < t.length && pre.charAt(n) === t.charAt(n)) n++;
    pre = pre.slice(0, n);
  }
  return pre;
}

const SEP_END = /[\s\/\-–—:·#.,|]+$/;
const SEP_START = /^[\s\/\-–—:·#.,|]+/;

function getItemTitle(item: GroupedItem, lang: Language): string {
  if (!item.phones) {
    const p = item.p;
    if (!p) return '';
    return lang === 'fr' ? p.title : (p.title_en || p.title);
  }
  const titles = item.phones.map((p) => (lang === 'fr' ? p.title : (p.title_en || p.title)));
  const pre = commonPrefix(titles).replace(SEP_END, '');
  return pre.length >= 3 ? pre : (titles[0] || '');
}

function getPhoneCaptions(item: GroupedItem, lang: Language): string[] {
  if (!item.phones) return [];
  const titles = item.phones.map((p) => (lang === 'fr' ? p.title : (p.title_en || p.title)));
  const same = titles.every((t) => t === titles[0]);
  if (same) return titles.map(() => '');
  const pre = commonPrefix(titles).replace(SEP_END, '');
  return titles.map((t) => t.slice(pre.length).replace(SEP_START, '') || t);
}

export const BrandView: React.FC<BrandViewProps> = ({ clients, lang }) => {
  const [openedIdx, setOpenedIdx] = useState<number | null>(null);
  const [activeItemIdx, setActiveItemIdx] = useState<number>(0);
  const [galleryPhotoIdx, setGalleryPhotoIdx] = useState<number>(0);
  const [descScrollState, setDescScrollState] = useState<{ up: boolean; down: boolean }>({ up: false, down: false });
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  const descRef = useRef<HTMLParagraphElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleResize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const geo = useMemo(() => {
    const mobile = windowSize.width <= 768;
    const chrome = 96;
    const stageH = Math.max(120, windowSize.height - chrome);
    const floorH = mobile ? 64 : 78;
    const landscape = mobile && stageH < 300;
    let hmax = landscape
      ? stageH - floorH - 12
      : mobile
      ? Math.min(375, Math.round(0.50 * stageH))
      : Math.min(700, Math.round(0.82 * stageH));
    hmax = Math.max(60, hmax);
    const hmin = Math.round(0.66 * hmax);
    const shelfY = chrome + stageH - floorH; // = windowSize.height - floorH

    return {
      mobile,
      chrome,
      stageH,
      stageW: windowSize.width,
      floorH,
      shelfY,
      hmax,
      hmin,
      landscape,
    };
  }, [windowSize]);

  const box = useMemo(() => {
    if (geo.mobile) {
      const cap = geo.stageH - 16;
      return {
        Wc: geo.stageW - 24,
        Hc: Math.min(cap, geo.stageH - 36),
        left: 12,
        top: geo.chrome + 12,
        cap: cap,
      };
    }
    const Hc = Math.max(260, geo.shelfY - geo.chrome - 28);
    let Wc = Math.max(Math.round(1.12 * Hc), Math.min(600, Math.round(0.46 * geo.stageW)));
    Wc = Math.max(280, Math.min(Wc, geo.stageW - 240, Math.round(0.6 * geo.stageW)));
    const left = Math.round((geo.stageW - Wc) / 2);
    const top = geo.shelfY - Hc;
    return { Wc, Hc, left, top, cap: Hc };
  }, [geo]);

  const openedClient = openedIdx !== null ? clients[openedIdx] : null;
  const projects = openedClient?.projects || [];
  const groupedItems = useMemo(() => groupProjects(projects), [projects]);
  const currentItem: GroupedItem | undefined = groupedItems[activeItemIdx] || groupedItems[0];

  const leans = useMemo(() => pickLeans(clients.length), [clients.length]);

  const bookLayouts = useMemo(() => {
    return clients.map((client, idx) => {
      const nameLen = client.name.length;
      const t = Math.max(0, Math.min(1, (nameLen - 6) / 14));
      const h = Math.round(geo.hmin + t * (geo.hmax - geo.hmin) + seeded(idx * 7 + 3) * 15);
      const w = Math.round(52 + (1 - t) * 10);
      const lean = leans[idx] || 0;
      const isLeanR = lean === 1;
      const isLeanL = lean === -1;
      const deg = isLeanR ? 7.5 : isLeanL ? -7.5 : 0;
      const leanMargin = lean !== 0 ? Math.round(h * Math.sin(Math.abs(deg) * (Math.PI / 180))) : 0;
      const effectiveMargin = Math.max(16, leanMargin);
      const finish =
        client.finish && FINISHES.includes(client.finish as typeof FINISHES[number])
          ? client.finish
          : FINISHES[Math.floor(seeded(idx * 19 + 7) * 3) % 3];

      return {
        w,
        h,
        lean,
        isLeanR,
        isLeanL,
        deg,
        finish,
        marginR: isLeanR ? effectiveMargin - 4 : 0,
        marginL: isLeanL ? effectiveMargin - 4 : 0,
      };
    });
  }, [clients, geo.hmax, geo.hmin, leans]);

  const { delta, split } = useMemo(() => {
    let currentX = 0;
    const offsets: Array<{ left: number; center: number; width: number }> = [];
    const gap = 4;

    bookLayouts.forEach((b, i) => {
      const leftMargin = b.marginL;
      const rightMargin = b.marginR;
      const bookLeft = currentX + leftMargin;
      const bookCenter = bookLeft + b.w / 2;
      offsets.push({ left: bookLeft, center: bookCenter, width: b.w });
      currentX += leftMargin + b.w + rightMargin + (i < bookLayouts.length - 1 ? gap : 0);
    });

    const totalRowW = currentX;
    const rowRestLeft = (geo.stageW - totalRowW) / 2;

    let delta = 0;
    let split = 0;

    if (openedIdx !== null && offsets[openedIdx]) {
      const targetBook = offsets[openedIdx];
      const targetCenterOnStage = rowRestLeft + targetBook.center;
      // Shift shelf row so the target book center is exactly at stage center (geo.stageW / 2)
      delta = geo.stageW / 2 - targetCenterOnStage;
      // Split distance to push left and right books away with generous clearance
      split = Math.round((box.Wc + 72 - targetBook.width) / 2);
    }

    return {
      delta,
      split,
    };
  }, [bookLayouts, geo.stageW, openedIdx, box.Wc]);

  const currentMode = useMemo(() => {
    if (!currentItem) return 'landscape';
    if (currentItem.phones && currentItem.phones.length > 0) return 'phones';
    if (currentItem.p) return mediaMode(currentItem.p);
    return 'landscape';
  }, [currentItem]);

  const currentPhotos = useMemo(() => {
    if (currentMode === 'gallery' && currentItem?.p?.photos) {
      return currentItem.p.photos;
    }
    return [];
  }, [currentMode, currentItem]);

  const currentRole = useMemo(() => {
    if (!currentItem) return '';
    if (currentItem.p) {
      return lang === 'fr' ? (currentItem.p.role || '') : (currentItem.p.role_en || currentItem.p.role || '');
    }
    if (currentItem.phones && currentItem.phones.length > 0) {
      const pWithRole = currentItem.phones.find((p) => (lang === 'fr' ? p.role : (p.role_en || p.role)));
      if (pWithRole) {
        return lang === 'fr' ? (pWithRole.role || '') : (pWithRole.role_en || pWithRole.role || '');
      }
    }
    return '';
  }, [currentItem, lang]);

  const currentDesc = useMemo(() => {
    if (!currentItem || !openedClient) return '';
    if (currentItem.p) {
      const pDesc = lang === 'fr' ? currentItem.p.desc : (currentItem.p.desc_en || currentItem.p.desc);
      if (pDesc) return pDesc;
    }
    if (currentItem.phones && currentItem.phones.length > 0) {
      const pWithDesc = currentItem.phones.find((p) => (lang === 'fr' ? p.desc : (p.desc_en || p.desc)));
      if (pWithDesc) {
        const d = lang === 'fr' ? pWithDesc.desc : (pWithDesc.desc_en || pWithDesc.desc);
        if (d) return d;
      }
    }
    return lang === 'fr' ? (openedClient.desc || '') : (openedClient.desc_en || openedClient.desc || '');
  }, [currentItem, openedClient, lang]);

  const handleOpen = useCallback((idx: number) => {
    setOpenedIdx(idx);
    setActiveItemIdx(0);
    setGalleryPhotoIdx(0);
  }, []);

  const handleClose = useCallback(() => {
    setOpenedIdx(null);
  }, []);

  const handleNextBook = useCallback(() => {
    if (openedIdx === null) return;
    const nextIdx = (openedIdx + 1) % clients.length;
    handleOpen(nextIdx);
  }, [openedIdx, clients.length, handleOpen]);

  const handlePrevBook = useCallback(() => {
    if (openedIdx === null) return;
    const prevIdx = (openedIdx - 1 + clients.length) % clients.length;
    handleOpen(prevIdx);
  }, [openedIdx, clients.length, handleOpen]);

  // Update description scroll state
  const checkDescScroll = useCallback(() => {
    if (!descRef.current) return;
    const el = descRef.current;
    const isUp = el.scrollTop > 2;
    const isDown = el.scrollHeight - el.scrollTop - el.clientHeight > 2;
    setDescScrollState({ up: isUp, down: isDown });
  }, []);

  useEffect(() => {
    checkDescScroll();
  }, [currentDesc, activeItemIdx, checkDescScroll]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && openedIdx !== null) {
        handleClose();
      } else if (openedIdx !== null) {
        if (e.key === 'ArrowRight') {
          if (currentPhotos.length > 1) {
            setGalleryPhotoIdx((prev) => (prev + 1) % currentPhotos.length);
          } else {
            handleNextBook();
          }
        } else if (e.key === 'ArrowLeft') {
          if (currentPhotos.length > 1) {
            setGalleryPhotoIdx((prev) => (prev === 0 ? currentPhotos.length - 1 : prev - 1));
          } else {
            handlePrevBook();
          }
        } else if (e.key === 'ArrowDown' && descRef.current) {
          descRef.current.scrollTop += 36;
          setTimeout(checkDescScroll, 50);
        } else if (e.key === 'ArrowUp' && descRef.current) {
          descRef.current.scrollTop -= 36;
          setTimeout(checkDescScroll, 50);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openedIdx, currentPhotos, handleClose, handleNextBook, handlePrevBook, checkDescScroll]);

  useEffect(() => {
    if (openedIdx !== null && dialogRef.current) {
      try {
        dialogRef.current.focus();
      } catch {
        // ignore
      }
    }
  }, [openedIdx]);

  // Video embed parse
  const videoParsed = useMemo(() => {
    if (currentItem?.p?.url) {
      return parseVideoEmbed(currentItem.p.url);
    }
    return null;
  }, [currentItem]);

  // Role sticker angle and offset
  const roleStyle = useMemo(() => {
    if (openedIdx === null) return {};
    const sens = seeded(openedIdx * 53 + activeItemIdx * 29 + 11) > 0.5 ? 1 : -1;
    const leftPct = Math.min(78, Math.max(22, 26 + seeded(openedIdx * 97 + activeItemIdx * 17 + 3) * 48));
    return {
      left: `${leftPct}%`,
      transform: `translate(-50%, 50%) rotate(${sens * ROLE_ANGLE}deg)`,
    };
  }, [openedIdx, activeItemIdx]);

  const finish = useMemo(() => {
    if (!openedClient) return 'cuir';
    return openedClient.finish && FINISHES.includes(openedClient.finish as typeof FINISHES[number])
      ? openedClient.finish
      : FINISHES[Math.floor(seeded((openedIdx ?? 0) * 19 + 7) * 3) % 3];
  }, [openedClient, openedIdx]);

  return (
    <main className={`shelf-page ${geo.landscape ? 'landscape' : ''}`} id="shelf-page">
      {/* 3D Bookshelf Stage */}
      <div
        className={`shelf-stage ${openedIdx !== null ? 'is-open' : ''}`}
        id="shelf-stage"
        style={{
          '--split': `${split}px`,
          '--hmax': `${geo.hmax}px`,
          '--floor-h': `${geo.floorH}px`,
          '--chrome-h': `${geo.chrome}px`,
        } as React.CSSProperties}
      >
        <div className="shelf-scroll" id="shelf-scroll">
          <div
            className="shelf-row"
            id="shelf-row"
            style={{
              '--delta': `${delta.toFixed(2)}px`,
            } as React.CSSProperties}
          >
            {clients.map((client, idx) => {
              const isOpened = openedIdx === idx;
              const bg = client.bg || '#1C2440';
              const text = client.text || '#DFEFFB';
              const b = bookLayouts[idx] || {
                w: 58,
                h: 300,
                lean: 0,
                isLeanR: false,
                isLeanL: false,
                deg: 0,
                finish: 'cuir',
                marginR: 0,
                marginL: 0,
              };

              const tex = TEXTURES[idx % TEXTURES.length];

              return (
                <div
                  key={`${client.id || 'client'}-${idx}`}
                  className={`book ${isOpened ? 'ghost' : ''} ${
                    b.isLeanR ? 'lean lean-r' : b.isLeanL ? 'lean lean-l' : ''
                  }`}
                  data-side={openedIdx !== null ? (idx < openedIdx ? 'l' : idx > openedIdx ? 'r' : undefined) : undefined}
                  style={{
                    width: `${b.w}px`,
                    height: `${b.h}px`,
                    '--w': `${b.w}px`,
                    '--h': `${b.h}px`,
                    '--deg': `${Math.abs(b.deg)}deg`,
                    '--lean': `${b.marginR || b.marginL ? (b.marginR || b.marginL) + 4 : 0}px`,
                    marginRight: b.marginR ? `${b.marginR}px` : undefined,
                    marginLeft: b.marginL ? `${b.marginL}px` : undefined,
                  } as React.CSSProperties}
                >
                  <button
                    type="button"
                    className={`spine-body fin-${b.finish}`}
                    onClick={() => handleOpen(idx)}
                    style={{
                      '--book-bg': bg,
                      '--book-text': text,
                      '--deg': `${Math.abs(b.deg)}deg`,
                      backgroundColor: bg,
                      backgroundImage: `linear-gradient(${bg}, ${bg}), url(${tex})`,
                      backgroundSize: '100% 100%, 180px 180px',
                      backgroundRepeat: 'no-repeat, repeat',
                      backgroundBlendMode: 'color, normal',
                      color: text,
                      fontFamily: client.font || 'inherit',
                      fontWeight: 800,
                    } as React.CSSProperties}
                    aria-label={client.name}
                    aria-expanded={isOpened}
                    id={`shelf-book-${idx}`}
                  >
                    {/* Vertical Title on Book Spine */}
                    <span className="spine-title">{client.name}</span>

                    {/* Order Number on Foot of Spine */}
                    <span className="spine-foot">
                      {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                      {(client.projects?.length || 0) > 1 ? `·${client.projects!.length}` : ''}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Wooden Shelf Board */}
        <div className="shelf-board" aria-hidden="true" />
      </div>

      {/* Opened Hardcover Book 3D Showcase (Pop-up standing directly on the shelf) */}
      {openedClient && (
        <div className="shelf-open on" id="shelf-open">
          {(() => {
            const openTex = TEXTURES[(openedIdx ?? 0) % TEXTURES.length];
            const clientBg = openedClient.bg || '#1C2440';
            const clientText = openedClient.text || '#DFEFFB';

            return (
              <div
                ref={dialogRef}
                className={`book3d settled fin-${finish}`}
                role="dialog"
                aria-label={openedClient.name}
                tabIndex={-1}
                style={{
                  '--book-bg': clientBg,
                  '--book-text': clientText,
                  left: `${box.left}px`,
                  top: `${box.top}px`,
                  width: `${box.Wc}px`,
                  height: `${box.Hc}px`,
                } as React.CSSProperties}
              >
                {/* Hardcover Outer Book Frame */}
                <div
                  className={`book3d-cover fin-${finish}`}
                  style={{
                    backgroundColor: clientBg,
                    backgroundImage: `linear-gradient(${clientBg}, ${clientBg}), url(${openTex})`,
                    backgroundSize: '100% 100%, 200px 200px',
                    backgroundRepeat: 'no-repeat, repeat',
                    backgroundBlendMode: 'color, normal',
                    color: clientText,
                    width: '100%',
                    height: '100%',
                  }}
                >
                  {/* Header with Client Name and Volume Number */}
                  <div className="cover-head relative">
                    <span
                      className="tape"
                      style={{ top: '-12px', right: '36px', transform: 'rotate(-4deg)', zIndex: 10 }}
                    />
                    <h2
                      className="cover-title"
                      style={{
                        fontFamily: openedClient.font || 'inherit',
                        fontWeight: 900,
                        fontSize:
                          openedClient.name.length <= 14
                            ? '34px'
                            : openedClient.name.length <= 22
                            ? '28px'
                            : '22px',
                      }}
                    >
                      {openedClient.name}
                    </h2>
                    <span className="cover-num">
                      {openedIdx !== null && openedIdx + 1 < 10
                        ? `0${openedIdx + 1}`
                        : (openedIdx ?? 0) + 1}
                    </span>
                  </div>

                  {/* Multi-Project Chapter Navigation Tabs */}
                  {groupedItems.length > 1 && (
                    <div
                      className={`cover-tabs ${groupedItems.length > 3 ? 'scrolls' : ''}`}
                      role="tablist"
                      onWheel={(e) => {
                        const target = e.currentTarget;
                        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                          target.scrollLeft += e.deltaY;
                        }
                      }}
                    >
                      {groupedItems.map((item, j) => {
                        const isTabActive = j === activeItemIdx;
                        const tabTitle = getItemTitle(item, lang);
                        const tabBg = isTabActive ? '#101013' : darken(clientBg, 0.2);
                        const tabText = isTabActive ? '#f2f2ef' : clientText;

                        return (
                          <button
                            key={`tab-${j}`}
                            type="button"
                            className={`cover-tab ${isTabActive ? 'active' : ''}`}
                            role="tab"
                            aria-selected={isTabActive}
                            onClick={() => {
                              setActiveItemIdx(j);
                              setGalleryPhotoIdx(0);
                            }}
                            style={{
                              fontFamily: openedClient.font || 'inherit',
                              fontWeight: 800,
                              backgroundColor: tabBg,
                              backgroundImage: isTabActive
                                ? undefined
                                : `linear-gradient(${tabBg}, ${tabBg}), url(${openTex})`,
                              backgroundSize: '100% 100%, 160px 160px',
                              backgroundRepeat: 'no-repeat, repeat',
                              backgroundBlendMode: 'color, normal',
                              color: tabText,
                            }}
                          >
                            {tabTitle || `Projet ${j + 1}`}
                          </button>
                        );
                      })}
                    </div>
                  )}

              {/* Media Player Showcase */}
              <div className={`cover-player-wrap ${currentRole ? 'has-role' : ''}`}>
                <div
                  className={`cover-player divider-player lit ${
                    currentMode === 'portrait'
                      ? 'portrait'
                      : currentMode === 'gallery'
                      ? 'gallery'
                      : currentMode === 'phones'
                      ? 'phones'
                      : ''
                  }`}
                  style={{
                    width: currentMode === 'portrait' ? '300px' : '100%',
                    maxWidth: '100%',
                    aspectRatio: currentMode === 'portrait' ? '9 / 16' : undefined,
                  }}
                >
                  {/* Mode 1: Photo Gallery */}
                  {currentMode === 'gallery' && currentPhotos.length > 0 && (
                    <div
                      className="cover-gallery"
                      style={{ position: 'relative', width: '100%', height: '100%', minHeight: '300px' }}
                      onClick={() => {
                        if (currentPhotos.length > 1) {
                          setGalleryPhotoIdx((prev) => (prev + 1) % currentPhotos.length);
                        }
                      }}
                    >
                      <img
                        src={currentPhotos[galleryPhotoIdx]}
                        alt={getItemTitle(currentItem, lang)}
                        className="gal-img"
                        draggable={false}
                      />

                      {/* Header Dots & Index Badge */}
                      <div className="gal-foot">
                        {currentPhotos.length > 1 && (
                          <div className="gal-dots">
                            {currentPhotos.map((_, dotIdx) => (
                              <span
                                key={dotIdx}
                                className={`gal-dot ${dotIdx === galleryPhotoIdx ? 'active' : ''}`}
                              />
                            ))}
                          </div>
                        )}
                        <span className="gal-count">
                          {galleryPhotoIdx + 1} / {currentPhotos.length}
                        </span>
                      </div>

                      {/* Previous / Next Arrows */}
                      {currentPhotos.length > 1 && (
                        <>
                          <button
                            type="button"
                            className="gal-arrow gal-prev"
                            onClick={(e) => {
                              e.stopPropagation();
                              setGalleryPhotoIdx((prev) =>
                                prev === 0 ? currentPhotos.length - 1 : prev - 1
                              );
                            }}
                            aria-label="Previous"
                          >
                            ‹
                          </button>
                          <button
                            type="button"
                            className="gal-arrow gal-next"
                            onClick={(e) => {
                              e.stopPropagation();
                              setGalleryPhotoIdx((prev) => (prev + 1) % currentPhotos.length);
                            }}
                            aria-label="Next"
                          >
                            ›
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  {/* Mode 2: Multiple Phones Side-by-Side (9:16 portrait videos) */}
                  {currentMode === 'phones' && currentItem.phones && (
                    <div className="w-full flex items-end justify-center gap-4 overflow-x-auto py-2 px-1">
                      {currentItem.phones.map((p, k) => {
                        const caps = getPhoneCaptions(currentItem, lang);
                        const caption = caps[k];
                        const parsed = parseVideoEmbed(p.url);
                        return (
                          <div key={`phone-${k}`} className="phone flex-none w-[170px] sm:w-[190px]">
                            {caption && (
                              <p
                                className="phone-cap text-xs font-bold text-center truncate mb-1.5 opacity-90 tracking-wider"
                                style={{ fontFamily: openedClient.font || 'inherit', fontWeight: 700 }}
                              >
                                {caption}
                              </p>
                            )}
                            <div className="phone-frame aspect-[9/16] w-full bg-[#101013] rounded-[18px] border-[3px] border-black overflow-hidden shadow-2xl relative">
                              {parsed.type === 'file' ? (
                                <video
                                  src={parsed.embedUrl}
                                  controls
                                  autoPlay
                                  playsInline
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <iframe
                                  src={parsed.embedUrl}
                                  title={p.title}
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                  className="w-full h-full border-0"
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Mode 3: Single Vertical Video (Portrait 9:16) */}
                  {currentMode === 'portrait' && videoParsed && (
                    <div className="w-full aspect-[9/16] bg-[#101013] rounded-[18px] border-[3px] border-black overflow-hidden shadow-2xl relative mx-auto">
                      {videoParsed.type === 'file' ? (
                        <video
                          src={videoParsed.embedUrl}
                          controls
                          autoPlay
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <iframe
                          src={videoParsed.embedUrl}
                          title={getItemTitle(currentItem, lang)}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="w-full h-full border-0"
                        />
                      )}
                    </div>
                  )}

                  {/* Mode 4: Standard 16:9 Landscape Video */}
                  {currentMode === 'landscape' && videoParsed && videoParsed.embedUrl && (
                    <div className="w-full aspect-video bg-black rounded-lg overflow-hidden relative shadow-2xl">
                      {videoParsed.type === 'file' ? (
                        <video
                          src={videoParsed.embedUrl}
                          controls
                          autoPlay
                          playsInline
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <iframe
                          src={videoParsed.embedUrl}
                          title={getItemTitle(currentItem, lang)}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="w-full h-full border-0"
                        />
                      )}
                    </div>
                  )}

                  {/* Mode 5: Placeholder */}
                  {!videoParsed?.embedUrl && currentMode !== 'gallery' && currentMode !== 'phones' && (
                    <div className="player-placeholder w-full aspect-video flex items-center justify-center bg-black/80 rounded-lg text-xs font-bold uppercase tracking-widest opacity-60">
                      {lang === 'fr' ? 'PROJET EN COURS' : 'PROJECT COMING SOON'}
                    </div>
                  )}

                  {/* Role Sticker angled across the bottom border of the media player */}
                  {currentRole && (
                    <span
                      className="player-role"
                      style={{
                        ...roleStyle,
                        backgroundColor: clientBg,
                        backgroundImage: `linear-gradient(${clientBg}, ${clientBg}), url(${openTex})`,
                        backgroundSize: '100% 100%, 160px 160px',
                        backgroundRepeat: 'no-repeat, repeat',
                        backgroundBlendMode: 'color, normal',
                        color: clientText,
                        fontFamily: openedClient.font || 'inherit',
                        fontWeight: 800,
                      }}
                    >
                      {currentRole}
                    </span>
                  )}
                </div>
              </div>

              {/* Bottom Description with Smooth Scroll and Masking */}
              {currentDesc && (
                <div className="cover-text">
                  <p
                    ref={descRef}
                    className={`cover-desc ${descScrollState.up ? 'fade-t' : ''} ${
                      descScrollState.down ? 'fade-b' : ''
                    }`}
                    onScroll={checkDescScroll}
                  >
                    {currentDesc}
                  </p>

                  {/* Up/Down Scroll Buttons for Description */}
                  {(descScrollState.up || descScrollState.down) && (
                    <div className="desc-nav">
                      <button
                        type="button"
                        className={`desc-arrow desc-up ${!descScrollState.up ? 'off' : ''}`}
                        onClick={() => {
                          if (descRef.current) {
                            descRef.current.scrollTop -= 36;
                            setTimeout(checkDescScroll, 50);
                          }
                        }}
                        aria-label="Scroll description up"
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        className={`desc-arrow desc-down ${!descScrollState.down ? 'off' : ''}`}
                        onClick={() => {
                          if (descRef.current) {
                            descRef.current.scrollTop += 36;
                            setTimeout(checkDescScroll, 50);
                          }
                        }}
                        aria-label="Scroll description down"
                      >
                        ▼
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Foot of Monograph for Single-Item Collections */}
              {groupedItems.length === 1 && getItemTitle(groupedItems[0], lang) && (
                <div className="cover-foot">
                  {getItemTitle(groupedItems[0], lang)}
                </div>
              )}
            </div>
          </div>
            );
          })()}

          {/* Authentic Top-Right Close Button */}
          <button
            type="button"
            className="shorts-close on"
            onClick={handleClose}
            aria-label={lang === 'fr' ? 'Fermer' : 'Close'}
            id="shelf-close-btn"
          >
            {lang === 'fr' ? 'FERMER ✕' : 'CLOSE ✕'}
          </button>
        </div>
      )}

      {/* Exploration Hint */}
      <p className="shorts-hint">
        {openedIdx !== null
          ? lang === 'fr'
            ? '← → PHOTOS & TEXTE · CLIQUEZ SUR LA PHOTO POUR LA SUIVANTE · ÉCHAP POUR FERMER'
            : '← → PHOTOS & TEXT · CLICK THE PHOTO FOR THE NEXT · ESC TO CLOSE'
          : lang === 'fr'
          ? 'CLIQUEZ SUR UNE TRANCHE POUR OUVRIR LE LIVRE · ÉCHAP POUR FERMER'
          : 'CLICK A SPINE TO OPEN THE BOOK · ESC TO CLOSE'}
      </p>
    </main>
  );
};
