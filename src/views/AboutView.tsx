import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { AboutData, Language } from '../types';
import { TOOL_GROUPS } from '../components/ToolIcons';
import { SOCIAL_LINKS } from '../components/Footer';
import { SakitopiaLogo } from '../components/SakitopiaLogo';
import { LanyardBadge } from '../components/LanyardBadge';
import { formatFollowers, useBeholdFeed } from '../data/behold';
import { InstagramPostStrip } from '../components/InstagramPosts';
import { downloadCv, viewCv } from '../data/cvPdf';

export type AboutCardKey = 'desc' | 'cv' | 'contact';

interface AboutViewProps {
  about: AboutData;
  lang: Language;
  requestedTab?: AboutCardKey | null;
  tabRequestKey?: number;
}

const KEYS: AboutCardKey[] = ['desc', 'cv', 'contact'];

const DATED_REGEX = /^(\d{4}(?:\s*[—–-]\s*(?:\d{4}|auj\.?|aujourd'hui|now|present))?)\s*[—–-]\s+(.+)$/i;
const BULLET_REGEX = /^[-•](?:\s+|$)/;

export const AboutView: React.FC<AboutViewProps> = ({
  about,
  lang,
  requestedTab,
  tabRequestKey,
}) => {
  const [order, setOrder] = useState<AboutCardKey[]>(() => {
    if (requestedTab && KEYS.includes(requestedTab)) {
      return [requestedTab, ...KEYS.filter(k => k !== requestedTab)];
    }
    try {
      const wanted = new URLSearchParams(window.location.search).get('tab') as AboutCardKey | null;
      if (wanted && KEYS.includes(wanted)) {
        return [wanted, ...KEYS.filter(k => k !== wanted)];
      }
    } catch {}
    return [...KEYS];
  });
  const [curPhoto, setCurPhoto] = useState(0);
  const [liftingKey, setLiftingKey] = useState<AboutCardKey | null>(null);
  const [liftOrigin, setLiftOrigin] = useState<{ x0: number; y0: number }>({ x0: 0, y0: 0 });
  const [raisedKey, setRaisedKey] = useState<AboutCardKey | null>(null);
  const [entering, setEntering] = useState(true);

  // Behold Instagram feed — fetched only when the content-creation
  // card is in front; shared/cached with the Work folder placement.
  const { feed: beholdFeed } = useBeholdFeed(order[0] === 'contact');
  const beholdFollowers = formatFollowers(beholdFeed?.followersCount);

  const rootRef = useRef<HTMLElement | null>(null);
  const folderRef = useRef<HTMLDivElement | null>(null);
  const leftRef = useRef<HTMLDivElement | null>(null);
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

  // Cleanup lift timer on unmount
  useEffect(() => {
    return () => {
      if (liftTimerRef.current) clearTimeout(liftTimerRef.current);
    };
  }, []);

  // Handle Tab Select
  const handleSelectTab = useCallback((key: AboutCardKey) => {
    setOrder(prev => {
      const d0 = prev.indexOf(key);
      if (d0 <= 0) return prev;

      const x0 = 4 * d0;
      const y0 = -40 * d0;
      setLiftOrigin({ x0, y0 });
      setLiftingKey(key);
      setRaisedKey(null);

      if (liftTimerRef.current) clearTimeout(liftTimerRef.current);
      liftTimerRef.current = window.setTimeout(() => {
        setLiftingKey(null);
      }, 480);

      return [key, ...prev.filter(k => k !== key)];
    });
  }, []);

  // React to external tab navigation (e.g. clicking Contact in Header or Footer)
  useEffect(() => {
    if (requestedTab && KEYS.includes(requestedTab)) {
      handleSelectTab(requestedTab);
    }
  }, [requestedTab, tabRequestKey, handleSelectTab]);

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

  const name = 'Sakina Ali';
  const badgeRole = lang === 'fr' ? 'Designer' : 'Designer';

  const defaultTabLabels: Record<AboutCardKey, { fr: string; en: string }> = {
    desc: { fr: 'à propos', en: 'about' },
    cv: { fr: 'parcours', en: 'experience' },
    contact: { fr: 'création de contenu', en: 'content creation' },
  };

  const getCardLabel = (key: AboutCardKey) => defaultTabLabels[key][lang];

  const getCardText = (key: AboutCardKey) => {
    if (key === 'desc') {
      const c = about.cards?.desc;
      return lang === 'fr' ? (c?.text || '') : (c?.text_en || c?.text || '');
    }
    if (key === 'cv') {
      const c = about.cards?.cv;
      return lang === 'fr' ? (c?.text || '') : (c?.text_en || c?.text || '');
    }
    return '';
  };

  const interestChips = [
    'communication design',
    'visual storytelling',
    'brand identity',
    'interaction design',
    'ui/ux design',
    'creative direction',
    'typography & graphics',
    'editorial design',
    'digital experiences',
    'illustration',
    'art direction',
    'experimentation',
    'content creation',
    'music',
  ];

  const extLinkClass =
    'font-extrabold text-[#23201c] underline decoration-[#23201c]/45 underline-offset-2 hover:text-[#c8231c] hover:decoration-[#c8231c] transition-colors';

  const experiences: {
    key: string;
    period: string;
    role: React.ReactNode;
    desc: React.ReactNode;
  }[] = [
    {
      key: 'freelance',
      period: '2026–present',
      role: 'Freelance Designer — ongoing.',
      desc: 'Ongoing freelance design work.',
    },
    {
      key: 'zinc-broccoli',
      period: 'may–jul 2026',
      role: (
        <>
          Graphic Design Intern —{' '}
          <a href="https://www.zandb.in" target="_blank" rel="noopener noreferrer" className={extLinkClass}>
            Zinc &amp; Broccoli
          </a>
          , Bengaluru
        </>
      ),
      desc: (
        <>
          Branding, social media creatives, presentations and digital design for clients including{' '}
          <a href="https://www.buhlergroup.com" target="_blank" rel="noopener noreferrer" className={extLinkClass}>
            Bühler Group
          </a>
          ,{' '}
          <a href="https://aetos.co.in" target="_blank" rel="noopener noreferrer" className={extLinkClass}>
            Aetos
          </a>{' '}
          and{' '}
          <a href="https://www.metalpower.net" target="_blank" rel="noopener noreferrer" className={extLinkClass}>
            Metal Power Analytical
          </a>
          .
        </>
      ),
    },
    {
      key: 'greenwood',
      period: 'jun–jul 2024',
      role: (
        <>
          Creative Design Intern —{' '}
          <a href="https://www.greenwoodhigh.edu.in" target="_blank" rel="noopener noreferrer" className={extLinkClass}>
            Greenwood High International School
          </a>
          , Bengaluru
        </>
      ),
      desc: 'Social media posts, videos and visual content editing.',
    },
  ];

  const leadership = [
    {
      prefix: 'Design Head — ',
      club: 'DSGNR',
      url: 'https://www.instagram.com/dsgnr_pesu/',
      handle: '@dsgnr_pesu',
      suffix: ', Official Design Club of PES University · 2026–2027',
    },
    {
      prefix: 'Media Head — ',
      club: 'Meraki',
      url: 'https://www.instagram.com/pesumeraki/',
      handle: '@pesumeraki',
      suffix: ', Official Fashion Club of PES University · 2026–2027',
    },
    {
      prefix: 'Design Head — ',
      club: 'DCOP',
      url: 'https://www.instagram.com/danceclubofpes/',
      handle: '@danceclubofpes',
      suffix: ', Dance Club of PES University · 2026–2027',
    },
  ];

  const instaHighlights = [
    { label: 'days', img: '/assets/img/insta/highlight-days.png' },
    { label: 'postcarded', img: '/assets/img/insta/highlight-postcarded.png' },
    { label: 'starred', img: '/assets/img/insta/highlight-starred.png' },
  ];

  return (
    <main className="about-root" id="about-root" ref={rootRef}>
      <div className={`folder-wrap ${entering ? 'about-in' : ''}`} id="folder" ref={folderRef}>
        {/* SVG Global Definitions */}
        <svg className="about-defs" width="0" height="0" aria-hidden="true" focusable="false">
          <defs>
            {/* Cylindrical Brushed Chrome (horizontal/vertical barrels & wires) */}
            <linearGradient id="ab-chrome-v" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1b1e23" />
              <stop offset="14%" stopColor="#697382" />
              <stop offset="28%" stopColor="#f8fafc" />
              <stop offset="40%" stopColor="#cbd3dd" />
              <stop offset="58%" stopColor="#586170" />
              <stop offset="76%" stopColor="#9aa4b2" />
              <stop offset="88%" stopColor="#e2e7ee" />
              <stop offset="100%" stopColor="#262b33" />
            </linearGradient>
            <linearGradient id="ab-chrome" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#eef2f6" />
              <stop offset="18%" stopColor="#b9c2ce" />
              <stop offset="34%" stopColor="#616a78" />
              <stop offset="50%" stopColor="#ffffff" />
              <stop offset="66%" stopColor="#4c5563" />
              <stop offset="84%" stopColor="#c9d1dc" />
              <stop offset="100%" stopColor="#f5f7fa" />
            </linearGradient>
            <linearGradient id="ab-chrome-h" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#3c434f" />
              <stop offset="16%" stopColor="#cfd6df" />
              <stop offset="32%" stopColor="#ffffff" />
              <stop offset="52%" stopColor="#86909e" />
              <stop offset="72%" stopColor="#dce2ea" />
              <stop offset="86%" stopColor="#6b7482" />
              <stop offset="100%" stopColor="#2c313a" />
            </linearGradient>
            {/* Matte Powder-Coated Black Steel Body */}
            <linearGradient id="ab-gunmetal-body" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3a3d45" />
              <stop offset="10%" stopColor="#1e2026" />
              <stop offset="42%" stopColor="#2b2e36" />
              <stop offset="74%" stopColor="#16171c" />
              <stop offset="92%" stopColor="#0f1014" />
              <stop offset="100%" stopColor="#282a30" />
            </linearGradient>
            <linearGradient id="ab-gunmetal-roll" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0a0b0e" />
              <stop offset="18%" stopColor="#4e5360" />
              <stop offset="30%" stopColor="#8c93a3" />
              <stop offset="48%" stopColor="#292c34" />
              <stop offset="78%" stopColor="#14151a" />
              <stop offset="90%" stopColor="#3e424d" />
              <stop offset="100%" stopColor="#090a0c" />
            </linearGradient>
            <linearGradient id="ab-gunmetal-handle" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4c515c" />
              <stop offset="28%" stopColor="#23262d" />
              <stop offset="52%" stopColor="#3b3f49" />
              <stop offset="78%" stopColor="#18191f" />
              <stop offset="100%" stopColor="#2b2e35" />
            </linearGradient>
            <linearGradient id="ab-jaw-shadow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#000" stopOpacity=".5" />
              <stop offset="100%" stopColor="#000" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="ab-bead" cx="34%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="28%" stopColor="#dce2e8" />
              <stop offset="68%" stopColor="#758090" />
              <stop offset="100%" stopColor="#313740" />
            </radialGradient>
            <radialGradient id="ab-rivet" cx="35%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="45%" stopColor="#8c96a4" />
              <stop offset="85%" stopColor="#343a44" />
              <stop offset="100%" stopColor="#1b1e24" />
            </radialGradient>
            <linearGradient id="ab-enamel-red" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ff6b61" />
              <stop offset="32%" stopColor="#e22c24" />
              <stop offset="76%" stopColor="#aa1510" />
              <stop offset="100%" stopColor="#6c0a07" />
            </linearGradient>
            <filter id="ab-soft-shadow" x="-20%" y="-20%" width="140%" height="160%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.4" floodColor="#000" floodOpacity="0.42" />
            </filter>

            {/* Photorealistic Stamped Matte-Black Bulldog Clip */}
            <symbol id="ab-bulldog" viewBox="0 0 96 72" overflow="visible">
              {/* Contact shadow on paper under jaws */}
              <path d="M8 65 L88 65 L90 71 Q48 74 6 71 Z" fill="url(#ab-jaw-shadow)" />

              {/* Inner coiled steel spring visible behind hinge notches */}
              <g stroke="url(#ab-chrome-v)" strokeWidth="2.2" fill="none">
                <path d="M21 31 V42 M24.5 31 V42 M28 31 V42" />
                <path d="M68 31 V42 M71.5 31 V42 M75 31 V42" />
              </g>

              {/* Sculpted Stamped Upper Handle with Punched Teardrop Hanging Hole */}
              <path
                fillRule="evenodd"
                d="M31 40 C30 22 33 6 48 6 C63 6 66 22 65 40 Z M48 11.5 A4.6 5.2 0 1 0 48 21.9 A4.6 5.2 0 1 0 48 11.5 Z"
                fill="url(#ab-gunmetal-handle)"
                stroke="#0c0d10"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
              {/* Beveled metallic rim highlight along upper arch & punched hole */}
              <path
                d="M32.5 34 C32 20 35 7.5 48 7.5 C61 7.5 64 20 63.5 34"
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.28"
                strokeWidth="1"
              />
              <ellipse cx="48" cy="16.7" rx="4.9" ry="5.5" fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="0.8" />
              {/* Embossed shoulder ridge on handle */}
              <path d="M36 28 Q48 24 60 28" fill="none" stroke="#000" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M36 29.4 Q48 25.4 60 29.4" fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="0.9" strokeLinecap="round" />

              {/* Rear Curved Steel Wing Ears (tucked seamlessly into hinge barrel) */}
              <path
                d="M14 39 C13 28 16 24 21 24 L29 26 L30 39 Z"
                fill="url(#ab-chrome-h)"
                stroke="#181b21"
                strokeWidth="0.9"
              />
              <path
                d="M82 39 C83 28 80 24 75 24 L67 26 L66 39 Z"
                fill="url(#ab-chrome-h)"
                stroke="#181b21"
                strokeWidth="0.9"
              />

              {/* Tapered Flared Spring-Steel Jaw Plate */}
              <path
                d="M6 41 L90 41 L93 64 Q93 68 88 68 L8 68 Q3 68 3 64 Z"
                fill="url(#ab-gunmetal-body)"
                stroke="#0b0c0f"
                strokeWidth="1.1"
              />
              {/* Soft diagonal metallic sheen across front jaw */}
              <path
                d="M7 42 L56 42 L44 67 L5 67 Z"
                fill="#ffffff"
                fillOpacity="0.055"
              />
              {/* Stamped horizontal grip ridges near clamping edge */}
              <line x1="9" y1="57" x2="87" y2="57" stroke="#000" strokeOpacity="0.55" strokeWidth="1.3" />
              <line x1="9" y1="58.2" x2="87" y2="58.2" stroke="#fff" strokeOpacity="0.16" strokeWidth="0.7" />
              <line x1="9" y1="62" x2="87" y2="62" stroke="#000" strokeOpacity="0.6" strokeWidth="1.4" />
              <line x1="9" y1="63.3" x2="87" y2="63.3" stroke="#fff" strokeOpacity="0.18" strokeWidth="0.8" />
              {/* Crisp bottom clamping edge highlight */}
              <path d="M8 66.8 L88 66.8" stroke="#ffffff" strokeOpacity="0.24" strokeWidth="0.9" strokeLinecap="round" />

              {/* Cylindrical Rolled Hinge Barrel */}
              <rect
                x="4"
                y="33"
                width="88"
                height="11.5"
                rx="5.5"
                fill="url(#ab-gunmetal-roll)"
                stroke="#0a0b0e"
                strokeWidth="1"
              />
              {/* Specular reflection line along barrel */}
              <rect x="8" y="35.6" width="80" height="1.8" rx="0.9" fill="#ffffff" fillOpacity="0.45" />
              <rect x="8" y="41.4" width="80" height="1.1" rx="0.55" fill="#000000" fillOpacity="0.55" />

              {/* Turned Chrome Rivet End Caps on Hinge Axis */}
              <circle cx="9.5" cy="38.8" r="2.7" fill="url(#ab-rivet)" stroke="#0e1014" strokeWidth="0.7" />
              <circle cx="86.5" cy="38.8" r="2.7" fill="url(#ab-rivet)" stroke="#0e1014" strokeWidth="0.7" />
            </symbol>

            {/* Photorealistic Matte-Black & Chrome Wire Spring Binder Clip */}
            <symbol id="ab-binder" viewBox="0 0 72 72" overflow="visible">
              {/* Cast shadow behind wire handles */}
              <path
                d="M21 34 L15 16 C14 9 23 5 29 9 C32 11 33 17 31 34 M51 34 L57 16 C58 9 49 5 43 9 C40 11 39 17 41 34"
                fill="none"
                stroke="rgba(0,0,0,0.34)"
                strokeWidth="4.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                transform="translate(1.5, 2.5)"
              />
              {/* Chrome wire handles — outer dark metallic edge */}
              <path
                d="M21 34 L15 16 C14 9 23 5 29 9 C32 11 33 17 31 34 M51 34 L57 16 C58 9 49 5 43 9 C40 11 39 17 41 34"
                fill="none"
                stroke="#30353f"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Chrome wire handles — brushed steel core */}
              <path
                d="M21 34 L15 16 C14 9 23 5 29 9 C32 11 33 17 31 34 M51 34 L57 16 C58 9 49 5 43 9 C40 11 39 17 41 34"
                fill="none"
                stroke="url(#ab-chrome)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Sharp specular highlight along wire bend */}
              <path
                d="M16 17 C15.2 10 22.8 6.8 28 9.8 M56 17 C56.8 10 49.2 6.8 44 9.8"
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.9"
                strokeWidth="0.9"
                strokeLinecap="round"
              />

              {/* Ambient shadow under triangular clip body */}
              <path d="M9 36 L63 36 L55 66 Q36 70 17 66 Z" fill="url(#ab-jaw-shadow)" transform="translate(0, 2.5)" />

              {/* Matte Powder-Coated Black Folded Triangular Body */}
              <path
                d="M9 33 Q9 27 15 27 L57 27 Q63 27 63 33 L54 62 Q53 65 50 65 L22 65 Q19 65 18 62 Z"
                fill="url(#ab-gunmetal-body)"
                stroke="#0c0d10"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
              {/* Left & right folded flank bevel shading */}
              <path d="M10 34 L22 64 L18 62 L9 33 Z" fill="#ffffff" fillOpacity="0.09" />
              <path d="M62 34 L50 64 L54 62 L63 33 Z" fill="#000000" fillOpacity="0.32" />
              {/* Diagonal soft sheen across flat triangular face */}
              <path d="M16 34 L42 34 L34 64 L22 64 Z" fill="#ffffff" fillOpacity="0.06" />

              {/* Rolled Front Hinge Curls wrapping around the wire levers */}
              <rect x="11" y="25" width="21" height="9.5" rx="4.75" fill="url(#ab-gunmetal-roll)" stroke="#090a0d" strokeWidth="0.9" />
              <rect x="40" y="25" width="21" height="9.5" rx="4.75" fill="url(#ab-gunmetal-roll)" stroke="#090a0d" strokeWidth="0.9" />
              <rect x="13.5" y="27.2" width="16" height="1.5" rx="0.75" fill="#fff" fillOpacity="0.42" />
              <rect x="42.5" y="27.2" width="16" height="1.5" rx="0.75" fill="#fff" fillOpacity="0.42" />

              {/* Steel Spine Edge & Bottom Clamping Lip */}
              <path d="M18.5 63.6 L53.5 63.6" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="0.9" strokeLinecap="round" />
              <path d="M17.5 65.2 L54.5 65.2" stroke="#000000" strokeOpacity="0.7" strokeWidth="2.2" strokeLinecap="round" />
            </symbol>

            {/* Social Platform Icons */}
            <symbol id="ab-instagram" viewBox="0 0 24 24" fill="currentColor">
              <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="currentColor" strokeWidth="2" />
              <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2" />
              <circle cx="17.6" cy="6.4" r="1.4" />
            </symbol>
            <symbol id="ab-behance" viewBox="0 0 24 24" fill="currentColor">
              <path d="M22 7h-7v-2h7v2zm1.726 10c-.442 1.297-2.029 3-5.101 3-3.074 0-5.564-1.729-5.564-5.675 0-3.91 2.325-5.92 5.466-5.92 3.082 0 4.964 1.782 5.375 4.426.078.506.109 1.188.095 2.14H15.97c.13 3.211 3.483 3.312 4.588 2.029h3.168zm-7.686-4h4.965c-.105-1.547-1.136-2.219-2.477-2.219-1.466 0-2.277.768-2.488 2.219zm-9.574 6.988H0V5.021h6.953c5.476.081 5.58 5.444 2.72 6.906 3.461 1.26 3.577 8.061-3.207 8.061zM3 11h3.584c2.508 0 2.906-3-.312-3H3v3zm3.391 3H3v3.016h3.341c3.055 0 2.868-3.016.05-3.016z" />
            </symbol>
            <symbol id="ab-linkedin" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
            </symbol>
            <symbol id="ab-linktree" viewBox="0 0 24 24" fill="currentColor">
              <path d="M13.736 5.853l4.005-4.117 2.325 2.38-4.2 4.005h5.908v3.305h-5.937l4.229 4.108-2.325 2.334-5.741-5.769-5.741 5.769-2.325-2.334 4.229-4.108H2.226V8.121h5.908l-4.2-4.005 2.324-2.38 4.005 4.117V0h3.473v5.853zM10.263 16.25h3.473V24h-3.473v-7.75z" />
            </symbol>
          </defs>
        </svg>

        {/* Kraft Folder Backing */}
        <div className="folder-back" />

        {/* The Open Kraft Folder */}
        <div className="folder">
          {/* Vertical Edge Spine Name */}
          <div className="folder-side">
            <SakitopiaLogo className="text-[18px] text-[#23201c] rotate-90" />
          </div>

          {/* Frosted Washi Tape strip securing the top edge of the kraft folder */}
          <span className="tape folder-top-tape" aria-hidden="true" />

          {/* Left Column: Draggable Lanyard ID Badge + Hover-Bulging App Icons Dock */}
          <div className="col-left" ref={leftRef}>
            <LanyardBadge
              name={name}
              badgeRole={badgeRole}
              lang={lang}
              photos={photos}
              curPhoto={curPhoto}
              onSelectPhoto={setCurPhoto}
            />

            {/* Apps & Tools Icons Dock (icons only at rest; bulge + name tooltip on hover) */}
            <div className="about-tools-dock" aria-label={lang === 'fr' ? 'Applications et outils' : 'Apps and tools'}>
              <p className="about-tools-label">
                {lang === 'fr' ? 'outils & apps' : 'tools & apps'}
              </p>
              <div className="about-tools-icons">
                {TOOL_GROUPS.map((group, rowIdx) => (
                  <div className="about-tools-row" key={`tools-row-${group.title}-${rowIdx}`}>
                    {group.items.map((tool) => (
                      <button
                        key={tool.id}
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
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Cascading Stack of 3 Cards & Tabs */}
          <div className="stack">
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
                  {/* Binder Clip on Left Edge of the Front Card */}
                  <img
                    className="clip clip-edge"
                    src="/assets/img/hardware/binder-clip.png"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                  />

                  {/* Card Body Content */}
                  <div className="card-body">
                    <h2 className="card-title">
                      {key === 'contact' && lang !== 'fr' ? 'content creation' : cardLabel}
                    </h2>

                    {/* Tab 1: about */}
                    {key === 'desc' && (
                      <div className="flex flex-col gap-3.5">
                        <p className="text-[15px] font-extrabold text-[#23201c] leading-snug m-0">
                          hello, i&apos;m Sakina Ali
                        </p>

                        <p className="text-[13.5px] font-medium text-[#23201c]/90 leading-relaxed m-0">
                          I&apos;m a student who loves turning little ideas into loud, happy visuals! I work on graphic, brand and visual design, UI/UX, illustration and packaging, and I have a keen interest in communication and interaction design. I like art (a lot), and I make content on Instagram{' '}
                          <a
                            href={SOCIAL_LINKS.instagram}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={extLinkClass}
                          >
                            @sakitopia
                          </a>{' '}
                          — come say hi!
                        </p>

                        <div className="pt-3 border-t border-black/10">
                          <p className="text-[10.5px] font-extrabold lowercase tracking-[0.12em] text-[#23201c]/60 m-0 mb-2">
                            interests
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {interestChips.map((chip) => (
                              <span
                                key={chip}
                                className="inline-flex items-center px-3 py-1 rounded-full bg-[#23201c] text-[#faf8f4] text-[12px] font-bold tracking-[0.01em]"
                              >
                                {chip}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Tab 2: experience */}
                    {key === 'cv' && (
                      <div className="flex flex-col gap-3">
                        <div className="flex flex-col gap-2.5">
                          {experiences.map((exp) => (
                            <div key={exp.key} className="flex flex-col gap-0.5">
                              <span className="text-[10.5px] font-extrabold lowercase tracking-[0.08em] text-[#c8231c]">
                                {exp.period}
                              </span>
                              <p className="text-[13px] font-extrabold text-[#23201c] leading-snug m-0">
                                {exp.role}
                              </p>
                              <p className="text-[12.5px] font-medium text-[#23201c]/85 leading-snug m-0">
                                {exp.desc}
                              </p>
                            </div>
                          ))}
                        </div>

                        <div className="pt-2.5 border-t border-black/10">
                          <p className="text-[10.5px] font-extrabold lowercase tracking-[0.12em] text-[#23201c]/60 m-0 mb-1.5">
                            leadership
                          </p>
                          <ul className="m-0 pl-4 space-y-1 text-[12.5px] font-semibold text-[#23201c]/90 leading-snug">
                            {leadership.map((item) => (
                              <li key={item.club}>
                                {item.prefix}
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={item.handle}
                                  className="font-extrabold text-[#23201c] underline decoration-[#23201c]/45 underline-offset-2 hover:text-[#c8231c] hover:decoration-[#c8231c] transition-colors"
                                >
                                  {item.club}
                                </a>
                                {item.suffix}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="pt-2.5 border-t border-black/10">
                          <p className="text-[10.5px] font-extrabold lowercase tracking-[0.12em] text-[#23201c]/60 m-0 mb-1">
                            education
                          </p>
                          <p className="text-[12.5px] font-bold text-[#23201c] leading-snug m-0">
                            PES University, B.Des 2024–2028 · CGPA 9.64
                          </p>
                        </div>

                        <div className="pt-2.5 border-t border-black/10 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={downloadCv}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#23201c] text-[#faf8f4] px-4 py-2 text-[12px] font-bold transition-all duration-200 hover:bg-[#c8231c] hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                              <polyline points="7 10 12 15 17 10" />
                              <line x1="12" y1="15" x2="12" y2="3" />
                            </svg>
                            {lang === 'fr' ? 'Télécharger le CV' : 'Download CV'}
                          </button>
                          <button
                            type="button"
                            onClick={viewCv}
                            className="inline-flex items-center gap-1.5 rounded-full bg-transparent text-[#23201c] border-[1.5px] border-[#23201c]/60 px-4 py-2 text-[12px] font-bold transition-all duration-200 hover:border-[#c8231c] hover:text-[#c8231c] hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
                          >
                            {lang === 'fr' ? 'Voir le CV ↗' : 'View CV ↗'}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Tab 3: Content Creation (Red Sheet) */}
                    {key === 'contact' && (() => {
                      const social = about.social;
                      const igPlatform = social?.platforms?.find(
                        (p) => (p.kind || '').toLowerCase() === 'instagram'
                      );
                      const igUrl = igPlatform?.url || SOCIAL_LINKS.instagram;
                      const igHandle = social?.handle || igPlatform?.handle || '@sakitopia';
                      const igFollowers =
                        beholdFollowers || igPlatform?.followers?.trim() || '26.4K';

                      return (
                        <div className="hub">
                          <header className="hub-head">
                            <p className="text-[13.5px] font-medium leading-relaxed text-[#f7f0e4]/95 max-w-[38ch] m-0">
                              {lang === 'fr'
                                ? "En parallèle de mes projets de design, je partage également mes dessins, carnets de croquis et histoires visuelles sur Instagram. N'hésitez pas à passer voir mes dernières publications !"
                                : 'Alongside my design work, I share art, sketchbooks, and visual stories on Instagram. Feel free to stop by and explore my latest posts.'}
                            </p>

                            <div className="hub-platforms">
                              <a
                                href={igUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hub-chip hub-chip-instagram min-w-[92px] px-3 py-2.5"
                                title={igHandle}
                              >
                                <svg className="hub-icon" viewBox="0 0 24 24" aria-hidden="true">
                                  <use href="#ab-instagram" />
                                </svg>
                                <span className="hub-count">
                                  <b>{igFollowers}</b>
                                  <span>Followers</span>
                                </span>
                              </a>
                              <a
                                href={SOCIAL_LINKS.linktree}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hub-chip min-w-[92px] px-3 py-2.5"
                                title="linktr.ee/sakitopia"
                              >
                                <svg className="hub-icon" viewBox="0 0 24 24" aria-hidden="true">
                                  <use href="#ab-linktree" />
                                </svg>
                                <span className="hub-count">
                                  <b>Linktree</b>
                                  <span>All Links</span>
                                </span>
                              </a>
                              <button
                                type="button"
                                onClick={downloadCv}
                                className="hub-chip min-w-[92px] px-3 py-2.5 cursor-pointer"
                                title={lang === 'fr' ? 'Télécharger le CV' : 'Download CV'}
                              >
                                <svg className="hub-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                  <polyline points="14 2 14 8 20 8" />
                                  <path d="M12 18v-6" />
                                  <path d="m9 15 3 3 3-3" />
                                </svg>
                                <span className="hub-count">
                                  <b>CV</b>
                                  <span>{lang === 'fr' ? 'Télécharger' : 'Download'}</span>
                                </span>
                              </button>
                            </div>
                          </header>

                          {/* Linked @sakitopia Instagram Profile Card */}
                          <div className="rounded-xl border border-[#f7f0e4]/30 bg-black/15 p-3.5 sm:p-4 text-[#f7f0e4]">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                              <a
                                href={igUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-3 text-inherit no-underline group min-w-0"
                              >
                                <img
                                  src="/assets/img/insta/avatar.png"
                                  alt="Sakina (@sakitopia) Instagram profile photo"
                                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border border-[#f7f0e4]/40 shrink-0 transition-transform duration-200 group-hover:scale-105"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-baseline gap-1.5 flex-wrap">
                                    <span className="text-[14.5px] sm:text-[15px] font-extrabold leading-none tracking-[-0.01em] group-hover:underline">
                                      {igHandle}
                                    </span>
                                    <span className="text-[12px] sm:text-[12.5px] font-medium opacity-75 leading-none">
                                      Sakina
                                    </span>
                                  </div>
                                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11.5px] sm:text-[12px] opacity-90">
                                    <span><strong className="font-bold">7</strong> Posts</span>
                                    <span><strong className="font-bold">{igFollowers}</strong> Followers</span>
                                    <span><strong className="font-bold">174</strong> Following</span>
                                  </div>
                                  <div className="mt-1 text-[11px] sm:text-[11.5px] opacity-85 truncate">
                                    Art &amp; Design · Bangalore
                                  </div>
                                </div>
                              </a>

                              <a
                                href={igUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#f7f0e4] px-4 py-2 text-[12px] font-bold text-[#a82622] no-underline transition-transform duration-200 hover:-translate-y-0.5 hover:bg-white w-full sm:w-auto shrink-0"
                              >
                                View Profile ↗
                              </a>
                            </div>

                            <div className="mt-3.5 pt-3 border-t border-[#f7f0e4]/15 flex flex-wrap items-center gap-3">
                              {instaHighlights.map((hl) => (
                                <a
                                  key={hl.label}
                                  href={igUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-1.5 text-[#f7f0e4]/90 no-underline hover:text-white transition-colors"
                                >
                                  <img
                                    src={hl.img}
                                    alt={`${hl.label} highlight`}
                                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border border-[#f7f0e4]/45"
                                  />
                                  <span className="text-[11px] sm:text-[11.5px] font-semibold capitalize">
                                    {hl.label}
                                  </span>
                                </a>
                              ))}
                            </div>
                          </div>

                          {/* Latest Instagram posts (Behold) — only when feed data exists */}
                          {beholdFeed && (
                            <InstagramPostStrip posts={beholdFeed.posts} lang={lang} />
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </section>
              );
            })}

            {/* The 3 Tab Handles */}
            <div className="tabs" role="tablist" aria-label={lang === 'fr' ? 'Dossier À propos' : 'About file'}>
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
        </div>
      </div>
    </main>
  );
};
