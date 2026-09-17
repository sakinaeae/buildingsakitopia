import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { AboutData, Language } from '../types';

interface AboutViewProps {
  about: AboutData;
  lang: Language;
  onOpenVideo?: (url: string, title?: string) => void;
}

type CardKey = 'desc' | 'cv' | 'hobbies' | 'content';
const KEYS: CardKey[] = ['desc', 'cv', 'hobbies', 'content'];

const DATED_REGEX = /^(\d{4}(?:\s*[—–-]\s*(?:\d{4}|auj\.?|aujourd'hui|now))?)\s*[—–-]\s+(.+)$/i;
const BULLET_REGEX = /^[-•](?:\s+|$)/;

const PALETTE_MAIN = ['#e65c53', '#3d7ea6', '#729b79', '#d9a74a', '#8a6bb1', '#df7e51'];

export const AboutView: React.FC<AboutViewProps> = ({ about, lang, onOpenVideo }) => {
  const [order, setOrder] = useState<CardKey[]>(() => {
    try {
      const wanted = new URLSearchParams(window.location.search).get('tab') as CardKey | null;
      if (wanted && KEYS.includes(wanted)) {
        return [wanted, ...KEYS.filter(k => k !== wanted)];
      }
    } catch {}
    return [...KEYS];
  });

  const [curPhoto, setCurPhoto] = useState(0);
  const [leavingPhoto, setLeavingPhoto] = useState<number | null>(null);
  const [liftingKey, setLiftingKey] = useState<CardKey | null>(null);
  const [liftOrigin, setLiftOrigin] = useState<{ x0: number; y0: number }>({ x0: 0, y0: 0 });
  const [raisedKey, setRaisedKey] = useState<CardKey | null>(null);
  const [bigHowOpen, setBigHowOpen] = useState(false);
  const [bigHowIn, setBigHowIn] = useState(false);
  const [entering, setEntering] = useState(true);

  const rootRef = useRef<HTMLElement | null>(null);
  const folderRef = useRef<HTMLDivElement | null>(null);
  const leftRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLElement | null>(null);
  const liftTimerRef = useRef<number | null>(null);

  // Photos list
  const photos = React.useMemo(() => {
    const list: string[] = [];
    if (about.photo && !list.includes(about.photo)) list.push(about.photo);
    if (Array.isArray(about.photos)) {
      about.photos.forEach(p => {
        if (p && !list.includes(p)) list.push(p);
      });
    }
    return list;
  }, [about.photo, about.photos]);

  // Entrance animation
  useEffect(() => {
    const timer = setTimeout(() => {
      setEntering(false);
    }, 1400);
    return () => clearTimeout(timer);
  }, []);

  // Fit frame calculation
  const updateFitFrame = useCallback(() => {
    const root = rootRef.current;
    const folderEl = folderRef.current;
    const leftEl = leftRef.current;
    const frameEl = frameRef.current;

    if (!root || !folderEl || !leftEl || !frameEl) return;
    if (window.innerWidth <= 1000) {
      root.style.removeProperty('--frame-h');
      root.style.removeProperty('--how-gap');
      return;
    }

    const fcs = getComputedStyle(folderEl);
    const innerH = folderEl.clientHeight - (parseFloat(fcs.paddingTop) || 0) - (parseFloat(fcs.paddingBottom) || 0);
    const frameLeft = parseFloat(getComputedStyle(frameEl).left) || 20;
    const colTop = leftEl.offsetTop || 0;
    const noteEl = leftEl.querySelector('.note') as HTMLElement | null;
    const howGap = colTop + 36 + (noteEl ? noteEl.offsetHeight + 12 : 26);
    const byW = leftEl.clientWidth - frameLeft - 10;
    const byH = colTop + innerH + 30 - howGap - 150;
    const size = Math.round(Math.max(266, Math.min(440, byW, byH)));

    root.style.setProperty('--frame-h', `${size}px`);
    root.style.setProperty('--how-gap', `${howGap}px`);
  }, []);

  useEffect(() => {
    updateFitFrame();
    window.addEventListener('resize', updateFitFrame);
    return () => window.removeEventListener('resize', updateFitFrame);
  }, [updateFitFrame]);

  // Handle Tab Select
  const handleSelectTab = (key: CardKey) => {
    const d0 = order.indexOf(key);
    if (d0 <= 0) return; // already front

    const x0 = 4 * d0;
    const y0 = -40 * d0;
    setLiftOrigin({ x0, y0 });
    setLiftingKey(key);
    setRaisedKey(null);

    const newOrder = [key, ...order.filter(k => k !== key)];
    setOrder(newOrder);

    if (liftTimerRef.current) clearTimeout(liftTimerRef.current);
    liftTimerRef.current = window.setTimeout(() => {
      setLiftingKey(null);
    }, 480);
  };

  // Photo switching
  const nextPhoto = () => {
    if (photos.length <= 1) return;
    const leaving = curPhoto;
    setLeavingPhoto(leaving);
    setCurPhoto(prev => (prev + 1) % photos.length);
    setTimeout(() => {
      setLeavingPhoto(null);
    }, 450);
  };

  const goToPhoto = (idx: number) => {
    if (idx === curPhoto || photos.length <= 1) return;
    if (idx === (curPhoto + 1) % photos.length) {
      nextPhoto();
    } else {
      setCurPhoto(idx);
    }
  };

  // How overlay animation
  useEffect(() => {
    if (bigHowOpen) {
      const t = setTimeout(() => setBigHowIn(true), 20);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setBigHowOpen(false);
      };
      window.addEventListener('keydown', onKey);
      return () => {
        clearTimeout(t);
        window.removeEventListener('keydown', onKey);
      };
    } else {
      setBigHowIn(false);
    }
  }, [bigHowOpen]);

  // Text Formatter
  const renderFormattedText = (text: string) => {
    if (!text || !text.trim()) {
      return (
        <p className="card-empty">
          {lang === 'fr' ? 'Rien de classé ici pour l\'instant…' : 'Nothing filed here yet…'}
        </p>
      );
    }
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    const nodes: React.ReactNode[] = [];
    let curBullets: string[] = [];
    let curParagraphLines: string[] = [];

    const flushParagraph = () => {
      if (curParagraphLines.length > 0) {
        nodes.push(
          <p key={`p-${nodes.length}`}>
            {curParagraphLines.map((l, i) => (
              <React.Fragment key={i}>
                {i > 0 && <br />}
                {l}
              </React.Fragment>
            ))}
          </p>
        );
        curParagraphLines = [];
      }
    };

    const flushBullets = () => {
      if (curBullets.length > 0) {
        nodes.push(
          <ul key={`ul-${nodes.length}`}>
            {curBullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        );
        curBullets = [];
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].replace(/\s+$/, '');
      if (!line.trim()) {
        flushParagraph();
        flushBullets();
        continue;
      }

      if (BULLET_REGEX.test(line)) {
        flushParagraph();
        const item = line.replace(BULLET_REGEX, '');
        if (item) curBullets.push(item);
      } else {
        const match = line.match(DATED_REGEX);
        if (match) {
          flushParagraph();
          flushBullets();
          nodes.push(
            <div className="dated" key={`dated-${nodes.length}`}>
              <span className="dated-when">{match[1]}</span>
              <span className="dated-what">{match[2]}</span>
            </div>
          );
        } else {
          flushBullets();
          curParagraphLines.push(line);
        }
      }
    }

    flushParagraph();
    flushBullets();
    return nodes;
  };

  const name = about.name || 'SAKITOPIA';
  const title = lang === 'fr' ? (about.title || '') : (about.title_en || about.title || '');
  const stampText = lang === 'fr' ? (about.stamp || 'PRESQUE CONFIDENTIEL') : (about.stamp_en || about.stamp || 'ALMOST CONFIDENTIAL');
  const noteText = lang === 'fr' ? (about.note || '') : (about.note_en || about.note || '');
  const howText = lang === 'fr' ? (about.how || '') : (about.how_en || about.how || '');

  const defaultTabLabels: Record<CardKey, { fr: string; en: string }> = {
    desc: { fr: 'Description de moi', en: 'About me' },
    cv: { fr: 'CV / Exp pro', en: 'CV / Experience' },
    hobbies: { fr: 'Hobbies', en: 'Hobbies' },
    content: { fr: 'Créa de contenu', en: 'Content creation' },
  };

  const getCardLabel = (key: CardKey) => {
    const c = about.cards?.[key];
    const custom = lang === 'fr' ? (c?.label || '') : (c?.label_en || c?.label || '');
    return custom || defaultTabLabels[key][lang];
  };

  const getCardText = (key: CardKey) => {
    const c = about.cards?.[key];
    return lang === 'fr' ? (c?.text || '') : (c?.text_en || c?.text || '');
  };

  const social = about.social;

  return (
    <main className="about-root" id="about-root" ref={rootRef}>
      <div className={`folder-wrap ${entering ? 'about-in' : ''}`} id="folder" ref={folderRef}>
        {/* SVG Global Definitions */}
        <svg className="about-defs" width="0" height="0" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="ab-shade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity=".45" />
              <stop offset=".5" stopColor="#fff" stopOpacity=".06" />
              <stop offset="1" stopColor="#000" stopOpacity=".32" />
            </linearGradient>
            <linearGradient id="ab-roll" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#000" stopOpacity=".18" />
              <stop offset=".3" stopColor="#fff" stopOpacity=".55" />
              <stop offset="1" stopColor="#000" stopOpacity=".42" />
            </linearGradient>
            <linearGradient id="ab-chrome" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f4f6f8" />
              <stop offset=".5" stopColor="#9ba2a9" />
              <stop offset="1" stopColor="#e2e6e9" />
            </linearGradient>
            <pattern id="ab-dots" width="12" height="12" patternUnits="userSpaceOnUse">
              <circle cx="3" cy="3" r="2.1" fill="#fff" fillOpacity=".9" />
              <circle cx="9" cy="9" r="2.1" fill="#fff" fillOpacity=".9" />
            </pattern>

            {/* Bulldog Standard Clip */}
            <symbol id="ab-bulldog" viewBox="0 0 96 72" overflow="visible">
              <g fill="currentColor">
                <rect x="11" y="22" width="17" height="16" rx="2.5" transform="rotate(-14 19.5 30)" />
                <rect x="68" y="22" width="17" height="16" rx="2.5" transform="rotate(14 76.5 30)" />
              </g>
              <g fill="url(#ab-shade)">
                <rect x="11" y="22" width="17" height="16" rx="2.5" transform="rotate(-14 19.5 30)" />
                <rect x="68" y="22" width="17" height="16" rx="2.5" transform="rotate(14 76.5 30)" />
              </g>
              <g fill="none" stroke="rgba(0,0,0,.28)">
                <rect x="11" y="22" width="17" height="16" rx="2.5" transform="rotate(-14 19.5 30)" />
                <rect x="68" y="22" width="17" height="16" rx="2.5" transform="rotate(14 76.5 30)" />
              </g>
              <g fill="currentColor">
                <path fillRule="evenodd" d="M34 44V17a14 14 0 0 1 28 0v27zM43.5 17a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z" />
              </g>
              <g fill="url(#ab-shade)">
                <path fillRule="evenodd" d="M34 44V17a14 14 0 0 1 28 0v27zM43.5 17a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z" />
              </g>
              <path fill="none" stroke="rgba(0,0,0,.3)" d="M34 44V17a14 14 0 0 1 28 0v27zM43.5 17a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z" />
              <g fill="currentColor">
                <rect x="4" y="40" width="88" height="28" rx="3" />
              </g>
              <g fill="url(#ab-shade)">
                <rect x="4" y="40" width="88" height="28" rx="3" />
              </g>
              <rect x="4.5" y="40.5" width="87" height="27" rx="3" fill="none" stroke="rgba(0,0,0,.3)" />
              <g fill="currentColor">
                <rect x="4" y="33" width="88" height="11" rx="5" />
              </g>
              <g fill="url(#ab-roll)">
                <rect x="4" y="33" width="88" height="11" rx="5" />
              </g>
              <rect x="4.5" y="33.5" width="87" height="10" rx="5" fill="none" stroke="rgba(0,0,0,.3)" />
              <path d="M5 44.5h86" stroke="rgba(0,0,0,.28)" />
              <rect x="9" y="46" width="78" height="1.6" rx=".8" fill="#fff" fillOpacity=".5" />
            </symbol>

            {/* Bulldog Clip with Dots Pattern */}
            <symbol id="ab-bulldog-dots" viewBox="0 0 96 72" overflow="visible">
              <g fill="currentColor">
                <rect x="11" y="22" width="17" height="16" rx="2.5" transform="rotate(-14 19.5 30)" />
                <rect x="68" y="22" width="17" height="16" rx="2.5" transform="rotate(14 76.5 30)" />
              </g>
              <g fill="url(#ab-shade)">
                <rect x="11" y="22" width="17" height="16" rx="2.5" transform="rotate(-14 19.5 30)" />
                <rect x="68" y="22" width="17" height="16" rx="2.5" transform="rotate(14 76.5 30)" />
              </g>
              <g fill="none" stroke="rgba(0,0,0,.28)">
                <rect x="11" y="22" width="17" height="16" rx="2.5" transform="rotate(-14 19.5 30)" />
                <rect x="68" y="22" width="17" height="16" rx="2.5" transform="rotate(14 76.5 30)" />
              </g>
              <g fill="currentColor">
                <path fillRule="evenodd" d="M34 44V17a14 14 0 0 1 28 0v27zM43.5 17a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z" />
              </g>
              <g fill="url(#ab-dots)">
                <path fillRule="evenodd" d="M34 44V17a14 14 0 0 1 28 0v27zM43.5 17a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z" />
              </g>
              <g fill="url(#ab-shade)">
                <path fillRule="evenodd" d="M34 44V17a14 14 0 0 1 28 0v27zM43.5 17a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z" />
              </g>
              <path fill="none" stroke="rgba(0,0,0,.3)" d="M34 44V17a14 14 0 0 1 28 0v27zM43.5 17a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z" />
              <g fill="currentColor">
                <rect x="4" y="40" width="88" height="28" rx="3" />
              </g>
              <g fill="url(#ab-dots)">
                <rect x="4" y="40" width="88" height="28" rx="3" />
              </g>
              <g fill="url(#ab-shade)">
                <rect x="4" y="40" width="88" height="28" rx="3" />
              </g>
              <rect x="4.5" y="40.5" width="87" height="27" rx="3" fill="none" stroke="rgba(0,0,0,.3)" />
              <g fill="currentColor">
                <rect x="4" y="33" width="88" height="11" rx="5" />
              </g>
              <g fill="url(#ab-roll)">
                <rect x="4" y="33" width="88" height="11" rx="5" />
              </g>
              <rect x="4.5" y="33.5" width="87" height="10" rx="5" fill="none" stroke="rgba(0,0,0,.3)" />
              <path d="M5 44.5h86" stroke="rgba(0,0,0,.28)" />
              <rect x="9" y="46" width="78" height="1.6" rx=".8" fill="#fff" fillOpacity=".5" />
            </symbol>

            {/* Bulldog Clip with Stamped White Logo */}
            <symbol id="ab-bulldog-logo" viewBox="0 0 96 72" overflow="visible">
              <g fill="currentColor">
                <rect x="11" y="22" width="17" height="16" rx="2.5" transform="rotate(-14 19.5 30)" />
                <rect x="68" y="22" width="17" height="16" rx="2.5" transform="rotate(14 76.5 30)" />
              </g>
              <g fill="url(#ab-shade)">
                <rect x="11" y="22" width="17" height="16" rx="2.5" transform="rotate(-14 19.5 30)" />
                <rect x="68" y="22" width="17" height="16" rx="2.5" transform="rotate(14 76.5 30)" />
              </g>
              <g fill="none" stroke="rgba(0,0,0,.28)">
                <rect x="11" y="22" width="17" height="16" rx="2.5" transform="rotate(-14 19.5 30)" />
                <rect x="68" y="22" width="17" height="16" rx="2.5" transform="rotate(14 76.5 30)" />
              </g>
              <g fill="currentColor">
                <path fillRule="evenodd" d="M34 44V17a14 14 0 0 1 28 0v27zM43.5 17a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z" />
              </g>
              <g fill="url(#ab-shade)">
                <path fillRule="evenodd" d="M34 44V17a14 14 0 0 1 28 0v27zM43.5 17a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z" />
              </g>
              <path fill="none" stroke="rgba(0,0,0,.3)" d="M34 44V17a14 14 0 0 1 28 0v27zM43.5 17a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z" />
              <g fill="currentColor">
                <rect x="4" y="40" width="88" height="28" rx="3" />
              </g>
              <g fill="#fff" fillOpacity=".92">
                <ellipse cx="48" cy="54.5" rx="14" ry="6.5" fill="none" stroke="#fff" strokeOpacity=".92" strokeWidth="1.5" />
                <rect x="40" y="52" width="16" height="2.2" rx="1.1" />
                <rect x="43" y="55.8" width="10" height="1.5" rx=".75" />
              </g>
              <g fill="url(#ab-shade)">
                <rect x="4" y="40" width="88" height="28" rx="3" />
              </g>
              <rect x="4.5" y="40.5" width="87" height="27" rx="3" fill="none" stroke="rgba(0,0,0,.3)" />
              <g fill="currentColor">
                <rect x="4" y="33" width="88" height="11" rx="5" />
              </g>
              <g fill="url(#ab-roll)">
                <rect x="4" y="33" width="88" height="11" rx="5" />
              </g>
              <rect x="4.5" y="33.5" width="87" height="10" rx="5" fill="none" stroke="rgba(0,0,0,.3)" />
              <path d="M5 44.5h86" stroke="rgba(0,0,0,.28)" />
              <rect x="9" y="46" width="78" height="1.6" rx=".8" fill="#fff" fillOpacity=".5" />
            </symbol>

            {/* Binder Double Clip */}
            <symbol id="ab-binder" viewBox="0 0 72 72" overflow="visible">
              <path d="M18 30V13a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v17M38 30V13a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v17" fill="none" stroke="rgba(0,0,0,.38)" strokeWidth="4" strokeLinecap="round" />
              <path d="M18 30V13a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v17M38 30V13a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v17" fill="none" stroke="url(#ab-chrome)" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M18.9 28V13a5.1 5.1 0 0 1 5.1-5.1h4M38.9 28V13a5.1 5.1 0 0 1 5.1-5.1h4" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth=".8" strokeLinecap="round" />
              <g fill="currentColor">
                <path d="M8 36h56l-9 28H17z" />
              </g>
              <g fill="url(#ab-shade)">
                <path d="M8 36h56l-9 28H17z" />
              </g>
              <g fill="currentColor">
                <rect x="8" y="27" width="56" height="10" rx="2" />
              </g>
              <g fill="url(#ab-roll)">
                <rect x="8" y="27" width="56" height="10" rx="2" />
              </g>
              <path d="M17.5 64h37" stroke="rgba(0,0,0,.5)" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M8.5 27.5h55v9l-9 27.5H17.5l-9-27.5z" fill="none" stroke="rgba(0,0,0,.32)" />
            </symbol>

            {/* Heart & Star Stickers */}
            <symbol id="ab-heart" viewBox="0 0 64 60" overflow="visible">
              <path d="M32 56 C10 40 2 30 2 18 A12 12 0 0 1 32 12 A12 12 0 0 1 62 18 C62 30 54 40 32 56Z" />
            </symbol>
            <symbol id="ab-star" viewBox="0 0 64 64" overflow="visible">
              <path d="M32 3 L40.5 23 L62 25 L45.5 39 L50.5 61 L32 49 L13.5 61 L18.5 39 L2 25 L23.5 23Z" />
            </symbol>

            {/* Social Platform Icons */}
            <symbol id="ab-instagram" viewBox="0 0 24 24" fill="currentColor">
              <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="currentColor" strokeWidth="2" />
              <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2" />
              <circle cx="17.6" cy="6.4" r="1.4" />
            </symbol>
            <symbol id="ab-tiktok" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12.53.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
            </symbol>
            <symbol id="ab-twitch" viewBox="0 0 24 24" fill="currentColor">
              <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z" />
            </symbol>
            <symbol id="ab-youtube" viewBox="0 0 24 24" fill="currentColor">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </symbol>
          </defs>
        </svg>

        {/* Kraft Folder Backing */}
        <div className="folder-back" />

        {/* The Open Kraft Folder */}
        <div className="folder">
          {/* Vertical Edge Spine Name */}
          <div className="folder-side">{name}</div>

          {/* Golden Main Folder Clamp on Top */}
          <svg className="clip folder-clamp" viewBox="0 0 96 72" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
            <use href="#ab-bulldog" />
          </svg>

          {/* Folder Label with Washi Tape */}
          <div className="folder-label">
            <span className="tape" />
            <p className="label-name">{name}</p>
            {title && <p className="label-title">{title}</p>}
          </div>

          {/* Left Column: Photo Frame + Stamps + Notes */}
          <div className="col-left" ref={leftRef}>
            <figure className="photo-frame" ref={frameRef}>
              <div
                className={`photo-stack ${photos.length > 1 ? 'is-pile' : ''}`}
                tabIndex={photos.length > 1 ? 0 : undefined}
                role={photos.length > 1 ? 'button' : undefined}
                aria-label={`${name} · ${curPhoto + 1} / ${photos.length}`}
                onClick={nextPhoto}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    nextPhoto();
                  }
                }}
              >
                {photos.length === 0 ? (
                  <div className="photo-print pos-0">
                    <div className="photo-empty">
                      <span>{lang === 'fr' ? 'PAS DE PHOTO AU DOSSIER' : 'NO PHOTO ON FILE'}</span>
                    </div>
                  </div>
                ) : (
                  photos.map((u, i) => {
                    const pos = (i - curPhoto + photos.length) % photos.length;
                    const posClass = pos < 3 ? `pos-${pos}` : 'pos-back';
                    const isLeaving = leavingPhoto === i;
                    return (
                      <div
                        key={u + i}
                        className={`photo-print ${posClass} ${isLeaving ? 'leaving' : ''}`}
                        aria-hidden={pos !== 0 ? 'true' : 'false'}
                      >
                        <img
                          className="photo"
                          src={u}
                          alt={name}
                          decoding="async"
                          draggable={false}
                          crossOrigin="anonymous"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      </div>
                    );
                  })
                )}
              </div>

              {/* Mint Green Bulldog Clamp with Stamped Logo */}
              <svg className="clip clip-photo" viewBox="0 0 96 72" aria-hidden="true" focusable="false">
                <use href="#ab-bulldog-logo" />
              </svg>
            </figure>

            {/* Photo Pagination Dots */}
            {photos.length > 1 && (
              <div className="photo-dots">
                {photos.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`dot ${i === curPhoto ? 'is-on' : ''}`}
                    title={String(i + 1)}
                    aria-current={i === curPhoto ? 'true' : 'false'}
                    onClick={(e) => {
                      e.stopPropagation();
                      goToPhoto(i);
                    }}
                  />
                ))}
              </div>
            )}

            {/* Ink Stamp */}
            {stampText && <div className="stamp">{stampText}</div>}

            {/* Handwritten Ink Note */}
            {noteText && <p className="note">{noteText}</p>}
          </div>

          {/* Right Column: Cascading Stack of 4 Cards & Tabs */}
          <div className="stack">
            {/* 4 Cards in Depth Order */}
            {KEYS.map((key) => {
              const depth = order.indexOf(key);
              const isFront = depth === 0;
              const isLifting = liftingKey === key;
              const isRaised = raisedKey === key;
              const cardLabel = getCardLabel(key);
              const cardText = getCardText(key);

              const liftStyle = isLifting
                ? ({ '--x0': `${liftOrigin.x0}px`, '--y0': `${liftOrigin.y0}px` } as React.CSSProperties)
                : undefined;

              return (
                <section
                  key={key}
                  className={`card ${isFront ? 'is-front' : ''} ${isLifting ? 'lifting' : ''} ${isRaised ? 'raised' : ''}`}
                  data-key={key}
                  data-depth={String(depth)}
                  role="tabpanel"
                  id={`about-panel-${key}`}
                  aria-labelledby={`about-tab-${key}`}
                  aria-hidden={!isFront ? 'true' : undefined}
                  style={liftStyle}
                  onClick={() => {
                    if (!isFront) handleSelectTab(key);
                  }}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse' && !isFront) setRaisedKey(key);
                  }}
                  onPointerLeave={() => {
                    if (raisedKey === key) setRaisedKey(null);
                  }}
                >
                  {/* Red Binder Clip on Left Edge of the Front Card */}
                  <svg className="clip clip-edge" viewBox="0 0 72 72" aria-hidden="true" focusable="false">
                    <use href="#ab-binder" />
                  </svg>

                  {/* Polka Dot Bulldog Clip on CV Card */}
                  {key === 'cv' && (
                    <svg className="clip clip-cv" viewBox="0 0 96 72" aria-hidden="true" focusable="false">
                      <use href="#ab-bulldog-dots" />
                    </svg>
                  )}

                  {/* Card Body Content */}
                  <div className="card-body">
                    <h2 className="card-title">{cardLabel}</h2>

                    {/* Content Hub on the Red Card */}
                    {key === 'content' && social ? (
                      <div className="hub">
                        <header className="hub-head">
                          {social.handle && <p className="hub-handle">{social.handle}</p>}
                          {social.platforms && social.platforms.length > 0 && (
                            <div className="hub-platforms">
                              {social.platforms.map((p, pIdx) => {
                                const kind = p.kind || 'instagram';
                                return (
                                  <a
                                    key={pIdx}
                                    href={p.url || '#'}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`hub-chip hub-chip-${kind}`}
                                    title={kind.toUpperCase()}
                                  >
                                    <svg className="hub-icon" viewBox="0 0 24 24" aria-hidden="true">
                                      <use href={`#ab-${kind}`} />
                                    </svg>
                                    {p.followers && (
                                      <span className="hub-count">
                                        <b>{p.followers}</b>
                                        <span>{lang === 'fr' ? 'abonnés' : 'followers'}</span>
                                      </span>
                                    )}
                                  </a>
                                );
                              })}
                            </div>
                          )}
                        </header>

                        {/* Optional Card Text above grids */}
                        {cardText && cardText.trim() && (
                          <div className="card-text mb-4">
                            {renderFormattedText(cardText)}
                          </div>
                        )}

                        {/* Video Shorts Grid (9:16) */}
                        {social.videos && social.videos.length > 0 && (
                          <section className="hub-section hub-videos">
                            <h3>{lang === 'fr' ? 'Vidéos' : 'Videos'}</h3>
                            <div className="hub-grid">
                              {social.videos.map((vid, vIdx) => {
                                const isExternal = vid.url && (vid.url.includes('instagram.com') || vid.url.includes('tiktok.com'));
                                return (
                                  <a
                                    key={vIdx}
                                    href={vid.url}
                                    target={isExternal ? '_blank' : undefined}
                                    rel="noopener noreferrer"
                                    className="hub-tile tile-9x16 cursor-pointer"
                                    onClick={(e) => {
                                      if (!isExternal && onOpenVideo && vid.url) {
                                        e.preventDefault();
                                        onOpenVideo(vid.url, vid.title || (lang === 'fr' ? 'Vidéo' : 'Video'));
                                      }
                                    }}
                                  >
                                    {vid.cover ? (
                                      <img
                                        src={vid.cover}
                                        alt={vid.title || 'Video cover'}
                                        className="thumb"
                                        crossOrigin="anonymous"
                                      />
                                    ) : (
                                      <div
                                        className="thumb flex items-center justify-center font-bold text-white text-xs p-2 text-center"
                                        style={{ background: PALETTE_MAIN[vIdx % PALETTE_MAIN.length] }}
                                      >
                                        {vid.title || 'VIDEO'}
                                      </div>
                                    )}
                                    {vid.url && (vid.url.includes('instagram.com') || vid.url.includes('tiktok.com')) && (
                                      <svg className="hub-badge" viewBox="0 0 24 24" aria-hidden="true">
                                        <use href={vid.url.includes('tiktok.com') ? '#ab-tiktok' : '#ab-instagram'} />
                                      </svg>
                                    )}
                                    {vid.title && <div className="tile-label">{vid.title}</div>}
                                  </a>
                                );
                              })}
                            </div>
                          </section>
                        )}

                        {/* Photos Grid (4 cols square) */}
                        {social.photos && social.photos.length > 0 && (
                          <section className="hub-section hub-photos">
                            <h3>{lang === 'fr' ? 'Photos' : 'Photos'}</h3>
                            <div className="hub-grid">
                              {social.photos.map((photo, pIdx) => {
                                const imgSrc = photo.img || photo.url;
                                const linkUrl = photo.link;
                                return (
                                  <a
                                    key={pIdx}
                                    href={linkUrl || '#'}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hub-photo"
                                  >
                                    <img
                                      src={imgSrc}
                                      alt=""
                                      decoding="async"
                                      loading="lazy"
                                      crossOrigin="anonymous"
                                      onError={(e) => {
                                        (e.target as HTMLElement).style.display = 'none';
                                      }}
                                    />
                                  </a>
                                );
                              })}
                            </div>
                          </section>
                        )}

                        {/* Collabs Grid (16:9) */}
                        {social.collabs && social.collabs.length > 0 && (
                          <section className="hub-section hub-collab">
                            <h3>{lang === 'fr' ? 'Collab' : 'Collab'}</h3>
                            <div className="hub-grid">
                              {social.collabs.map((col, cIdx) => (
                                <a
                                  key={cIdx}
                                  href={col.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="hub-tile tile-16x9"
                                >
                                  {col.cover ? (
                                    <img
                                      src={col.cover}
                                      alt={col.title || 'Collab cover'}
                                      className="thumb"
                                      crossOrigin="anonymous"
                                    />
                                  ) : (
                                    <div
                                      className="thumb flex items-center justify-center font-bold text-white text-xs p-2 text-center"
                                      style={{ background: PALETTE_MAIN[(cIdx + 3) % PALETTE_MAIN.length] }}
                                    >
                                      {col.title || 'COLLAB'}
                                    </div>
                                  )}
                                  {col.title && <div className="tile-label">{col.title}</div>}
                                </a>
                              ))}
                            </div>
                          </section>
                        )}
                      </div>
                    ) : (
                      <div className="card-text">
                        {renderFormattedText(cardText)}
                      </div>
                    )}
                  </div>
                </section>
              );
            })}

            {/* The 4 Tab Handles */}
            <div className="tabs" role="tablist" aria-label={lang === 'fr' ? 'Dossier À propos' : 'About me file'}>
              {KEYS.map((key) => {
                const depth = order.indexOf(key);
                const isFront = depth === 0;
                const isLifting = liftingKey === key;
                const isRaised = raisedKey === key;
                const label = getCardLabel(key);

                const liftStyle = isLifting
                  ? ({ '--x0': `${liftOrigin.x0}px`, '--y0': `${liftOrigin.y0}px` } as React.CSSProperties)
                  : undefined;

                return (
                  <button
                    key={key}
                    type="button"
                    className={`tab ${isLifting ? 'lifting' : ''} ${isRaised ? 'raised' : ''}`}
                    data-key={key}
                    data-depth={String(depth)}
                    role="tab"
                    id={`about-tab-${key}`}
                    aria-controls={`about-panel-${key}`}
                    aria-selected={isFront ? 'true' : 'false'}
                    tabIndex={isFront ? 0 : -1}
                    style={liftStyle}
                    onClick={() => handleSelectTab(key)}
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') setRaisedKey(key);
                    }}
                    onPointerLeave={() => {
                      if (raisedKey === key) setRaisedKey(null);
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Yellow Post-it Note « Comment j'♥ taffer » */}
          <article
            className="how-card"
            role="button"
            tabIndex={0}
            aria-expanded={bigHowOpen ? 'true' : 'false'}
            onClick={() => setBigHowOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setBigHowOpen(true);
              }
            }}
          >
            <span className="tape" />
            <h3 className="how-title">
              <span>{lang === 'fr' ? 'COMMENT J\'' : 'HOW I '}</span>
              <svg className="how-heart" viewBox="0 0 64 60" aria-hidden="true">
                <use href="#ab-heart" />
              </svg>
              <span>{lang === 'fr' ? 'TAFFER' : 'WORK'}</span>
            </h3>

            {howText && <div className="how-text">{renderFormattedText(howText)}</div>}

            <svg className="sticker sticker-heart" viewBox="0 0 64 60" aria-hidden="true">
              <use href="#ab-heart" />
            </svg>
            <svg className="sticker sticker-star" viewBox="0 0 64 64" aria-hidden="true">
              <use href="#ab-star" />
            </svg>
          </article>
        </div>
      </div>

      {/* Expanded Big Post-It Modal */}
      {bigHowOpen && (
        <div className={`how-overlay ${bigHowIn ? 'in' : ''}`}>
          <div className="how-backdrop" onClick={() => setBigHowOpen(false)} />
          <div className="how-card how-big" role="dialog" aria-modal="true">
            <span className="tape" />
            <button
              type="button"
              className="how-close"
              aria-label={lang === 'fr' ? 'Fermer' : 'Close'}
              onClick={() => setBigHowOpen(false)}
            >
              ✕
            </button>
            <h3 className="how-title">
              <span>{lang === 'fr' ? 'COMMENT J\'' : 'HOW I '}</span>
              <svg className="how-heart" viewBox="0 0 64 60" aria-hidden="true">
                <use href="#ab-heart" />
              </svg>
              <span>{lang === 'fr' ? 'TAFFER' : 'WORK'}</span>
            </h3>
            <div className="how-text scrolls">
              {renderFormattedText(howText)}
            </div>
            <svg className="sticker sticker-heart" viewBox="0 0 64 60" aria-hidden="true">
              <use href="#ab-heart" />
            </svg>
            <svg className="sticker sticker-star" viewBox="0 0 64 64" aria-hidden="true">
              <use href="#ab-star" />
            </svg>
          </div>
        </div>
      )}
    </main>
  );
};
