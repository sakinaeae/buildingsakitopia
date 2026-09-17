import React, { useEffect, useState, useRef } from 'react';
import { Client, Language, Project } from '../types';

interface YouTubeViewProps {
  clients: Client[];
  lang: Language;
  onOpenVideo: (url: string, title?: string, role?: string, desc?: string, photos?: string[]) => void;
}

const WEIGHTS = [1.1, 1.35, 0.8, 1.2, 0.9, 1.15, 0.85];
const TAB_LEFTS = [72, 14, 62, 8, 44, 80, 22];
const TILTS = [0, -1.3, 1.1, 1.2, 0, -1.15, 1.0];
const TEXTURES = [
  '/assets/img/carton-1.jpg',
  '/assets/img/carton-2.jpg',
  '/assets/img/carton-3.jpg',
  '/assets/img/carton-4.jpg',
];

const TAB_SHAPES = [
  { radius: '10px 10px 0 0', w: 170, h: 46 },
  { radius: '3px 26px 0 0', w: 190, h: 50 },
  { radius: '26px 3px 0 0', w: 150, h: 42 },
  { radius: '18px 18px 0 0', w: 210, h: 54 },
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

export const YouTubeView: React.FC<YouTubeViewProps> = ({ clients, lang, onOpenVideo }) => {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedProjects, setSelectedProjects] = useState<Record<number, number>>({});
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && expandedIdx !== null) {
        setExpandedIdx(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [expandedIdx]);

  const toggleExpand = (idx: number) => {
    setExpandedIdx((prev) => (prev === idx ? null : idx));
  };

  const handleSelectProject = (clientIdx: number, projIdx: number) => {
    setSelectedProjects((prev) => ({
      ...prev,
      [clientIdx]: projIdx,
    }));
  };

  const n = clients.length;
  // Calculate total height of the stacked dividers
  const chromeH = 96;
  const isExpanded = expandedIdx !== null;

  return (
    <main className="divider-page" id="divider-page">
      <div
        ref={wrapRef}
        className="dividers-wrap"
        id="dividers"
        style={{
          height: isExpanded
            ? 'calc(100vh - 120px)'
            : `max(540px, calc(100vh - ${chromeH + 64}px))`,
          minHeight: '480px',
        }}
      >
        {clients.map((client, i) => {
          const isOpen = expandedIdx === i;
          const isHovered = hoveredIdx === i;
          const shape = TAB_SHAPES[i % TAB_SHAPES.length];
          const tex = TEXTURES[i % TEXTURES.length];
          const tabLeft = TAB_LEFTS[i % TAB_LEFTS.length];
          const tilt = TILTS[i % TILTS.length];
          const clientBg = client.bg || '#B4BCAC';
          const clientText = client.text || '#111111';

          // Grow weights
          let grow: number;
          if (!isExpanded) {
            grow = WEIGHTS[i % WEIGHTS.length];
          } else if (isOpen) {
            grow = 80;
          } else {
            grow = n > 1 ? 20 / (n - 1) : 1;
          }

          // Active project
          const projects: Project[] =
            client.projects && client.projects.length > 0
              ? client.projects
              : [{ id: `proj-${i}`, title: client.name, url: '', role: '' }];
          const activeProjIdx = selectedProjects[i] ?? 0;
          const currentProject: Project = projects[activeProjIdx] || projects[0];

          const panelBg = darken(currentProject.bg || clientBg, 0.12);
          const panelText = currentProject.text || clientText;

          // Compute angle tilt
          const angle = tilt !== 0 && !isOpen ? tilt * 0.8 : 0;
          const overshoot = 6 + (tilt !== 0 ? 22 : 0);
          const bump = !isExpanded && isHovered ? 16 : 0;

          return (
            <div
              key={`${client.id || 'client'}-${i}`}
              className="divider-slot"
              style={{
                flexGrow: grow,
                zIndex: isOpen ? n + 10 : i + 1,
              }}
            >
              {/* Colored Cardboard File Sheet */}
              <div
                className="divider-sheet"
                onClick={() => toggleExpand(i)}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{
                  top: `-${overshoot + bump}px`,
                  bottom: `-${overshoot}px`,
                  transform: angle !== 0 ? `rotate(${angle}deg)` : 'none',
                  backgroundImage: `linear-gradient(${clientBg}, ${clientBg}), url(${tex})`,
                  backgroundSize: '100% 100%, 180px 180px',
                  backgroundRepeat: 'no-repeat, repeat',
                  backgroundBlendMode: 'color, normal',
                  boxShadow: isOpen
                    ? '0 24px 48px rgba(0,0,0,0.28), inset 0 -6px 0 #ffffff'
                    : '0 6px 12px rgba(0,0,0,0.16), inset 0 -5px 0 #ffffff',
                }}
              >
                {/* File Tab on top */}
                <div
                  className="divider-tab"
                  style={{
                    height: `${shape.h}px`,
                    top: `-${shape.h}px`,
                    left: `${tabLeft}%`,
                    width: `min(${shape.w}px, 44vw)`,
                    borderRadius: shape.radius,
                    color: clientText,
                    backgroundImage: `linear-gradient(${clientBg}, ${clientBg}), url(${tex})`,
                    backgroundSize: '100% 100%, 180px 180px',
                    backgroundRepeat: 'no-repeat, repeat',
                    backgroundBlendMode: 'color, normal',
                  }}
                >
                  {client.name}
                </div>

                {/* Big Background Title */}
                {(!isExpanded || isOpen) && (
                  <div
                    className="divider-toptitle"
                    style={{
                      color: clientText,
                      textAlign: tabLeft < 50 ? 'left' : 'right',
                      padding: tabLeft < 50 ? '2px 14px 0 24px' : '2px 24px 0 14px',
                      opacity: isOpen ? 0.15 : 0.85,
                    }}
                  >
                    {client.name}
                  </div>
                )}

                {/* Clip container for opened contents */}
                <div className="divider-clip">
                  {isOpen && (
                    <div
                      className="divider-content"
                      onClick={(e) => {
                        if (e.target === e.currentTarget) toggleExpand(i);
                      }}
                    >
                      {/* Close Round Button */}
                      <button
                        type="button"
                        className="divider-close"
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedIdx(null);
                        }}
                        style={{
                          backgroundColor: panelBg,
                          color: panelText,
                        }}
                        aria-label={lang === 'fr' ? 'Fermer' : 'Close'}
                      >
                        ✕
                      </button>

                      {/* Multi-Project Mini Tabs */}
                      {projects.length > 1 && (
                        <div
                          className="mini-tabs flex items-center justify-center gap-2 mb-3 z-10"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {projects.map((proj, pIdx) => {
                            const isTabActive = pIdx === activeProjIdx;
                            const tabTitle =
                              lang === 'fr' ? proj.title : proj.title_en || proj.title;

                            return (
                              <button
                                key={`${proj.id || 'tab'}-${pIdx}`}
                                type="button"
                                onClick={() => handleSelectProject(i, pIdx)}
                                className={`mini-tab px-4 py-1.5 rounded-t-lg font-bold text-xs uppercase tracking-wider transition-all border-t-2 border-x-2 border-white/60 shadow-sm ${
                                  isTabActive
                                    ? 'bg-white text-black shadow-md -translate-y-0.5'
                                    : 'bg-black/20 text-white hover:bg-black/30'
                                }`}
                              >
                                {tabTitle}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Opened File Folder Inside Panel */}
                      <div
                        className="divider-panel max-w-4xl w-full rounded-2xl p-4 sm:p-6 shadow-2xl relative flex flex-col md:flex-row gap-6 items-center border border-white/40"
                        style={{
                          backgroundColor: panelBg,
                          color: panelText,
                          backgroundImage: `linear-gradient(${panelBg}, ${panelBg}), url(${tex})`,
                          backgroundSize: '100% 100%, 160px 160px',
                          backgroundRepeat: 'no-repeat, repeat',
                          backgroundBlendMode: 'color, normal',
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {/* Video Player or Cover Area */}
                        <div className="divider-player relative w-full md:w-3/5 aspect-video bg-black rounded-xl overflow-hidden shadow-xl flex items-center justify-center flex-shrink-0 group">
                          {currentProject.cover ? (
                            <img
                              src={currentProject.cover}
                              alt={currentProject.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : null}

                          <div
                            className="absolute inset-0 bg-black/30 hover:bg-black/10 cursor-pointer flex flex-col items-center justify-center transition-colors"
                            onClick={() => {
                              onOpenVideo(
                                currentProject.url || '',
                                lang === 'fr'
                                  ? currentProject.title
                                  : currentProject.title_en || currentProject.title,
                                lang === 'fr'
                                  ? currentProject.role
                                  : currentProject.role_en || currentProject.role,
                                lang === 'fr'
                                  ? currentProject.desc
                                  : currentProject.desc_en || currentProject.desc,
                                currentProject.photos
                              );
                            }}
                          >
                            <div className="w-16 h-16 rounded-full bg-red-600 text-white flex items-center justify-center text-2xl shadow-2xl group-hover:scale-110 transition-transform">
                              ▶
                            </div>
                            <span className="text-[11px] font-mono uppercase tracking-widest text-white mt-3 drop-shadow bg-black/60 px-3 py-1 rounded-full">
                              {lang === 'fr' ? 'Lancer la vidéo' : 'Watch Project'}
                            </span>
                          </div>
                        </div>

                        {/* Text & Roles Section */}
                        <div className="divider-text flex-1 flex flex-col justify-center relative w-full">
                          {/* Angled Role Sticker */}
                          {(currentProject.role || currentProject.role_en) && (
                            <div
                              className="player-role inline-block self-start mb-3 font-mono font-bold text-xs uppercase tracking-wider px-3 py-1 bg-white text-black rounded shadow-md"
                              style={{
                                transform: 'rotate(-4deg)',
                                border: '1px solid #ddd',
                              }}
                            >
                              {lang === 'fr'
                                ? currentProject.role
                                : currentProject.role_en || currentProject.role}
                            </div>
                          )}

                          <h3 className="text-2xl font-black mb-2 tracking-tight">
                            {lang === 'fr'
                              ? currentProject.title
                              : currentProject.title_en || currentProject.title}
                          </h3>

                          {(currentProject.desc || currentProject.desc_en || client.desc) && (
                            <p className="text-sm opacity-90 leading-relaxed whitespace-pre-line mb-4">
                              {lang === 'fr'
                                ? currentProject.desc || client.desc
                                : currentProject.desc_en ||
                                  currentProject.desc ||
                                  client.desc_en ||
                                  client.desc}
                            </p>
                          )}

                          {currentProject.url && (
                            <button
                              type="button"
                              onClick={() => {
                                onOpenVideo(
                                  currentProject.url || '',
                                  lang === 'fr'
                                    ? currentProject.title
                                    : currentProject.title_en || currentProject.title,
                                  lang === 'fr'
                                    ? currentProject.role
                                    : currentProject.role_en || currentProject.role,
                                  lang === 'fr'
                                    ? currentProject.desc
                                    : currentProject.desc_en || currentProject.desc,
                                  currentProject.photos
                                );
                              }}
                              className="self-start inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-colors shadow"
                            >
                              <span>▶ {lang === 'fr' ? 'Visionner le projet' : 'Play Video'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Exploration Hint */}
      <p className="shorts-hint" style={{ bottom: '18px' }}>
        {lang === 'fr'
          ? 'CLIQUEZ SUR UN INTERCALAIRE POUR OUVRIR LE DOSSIER · ÉCHAP POUR FERMER'
          : 'CLICK A TAB TO OPEN FILE FOLDER · ESC TO CLOSE'}
      </p>
    </main>
  );
};
