import React, { useEffect, useState } from 'react';
import { Language } from '../types';

export interface VideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  url?: string;
  title?: string;
  role?: string;
  desc?: string;
  photos?: string[];
  lang: Language;
}

export function parseVideoEmbed(url?: string): { type: 'youtube' | 'vimeo' | 'tiktok' | 'direct' | 'none'; embedUrl: string } {
  if (!url) return { type: 'none', embedUrl: '' };

  // YouTube
  let m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/);
  if (m) {
    return {
      type: 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0&modestbranding=1`,
    };
  }

  // Vimeo
  m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (m) {
    return {
      type: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${m[1]}?autoplay=1`,
    };
  }

  // TikTok
  m = url.match(/tiktok\.com\/(?:@[^/]+\/video\/|v\/)?(\d+)/);
  if (m) {
    return {
      type: 'tiktok',
      embedUrl: `https://www.tiktok.com/player/v1/${m[1]}?autoplay=1`,
    };
  }

  return { type: 'direct', embedUrl: url };
}

export const VideoModal: React.FC<VideoModalProps> = ({
  isOpen,
  onClose,
  url,
  title,
  role,
  desc,
  photos,
  lang,
}) => {
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setActivePhotoIdx(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const { type, embedUrl } = parseVideoEmbed(url);
  const hasPhotos = photos && photos.length > 0;

  return (
    <>
      <div
        className="shorts-backdrop on"
        onClick={onClose}
        aria-hidden="true"
        id="video-modal-backdrop"
      />

      <div className="player-overlay on" id="video-player-overlay">
        <div className="player-dialog" role="dialog" aria-modal="true">
          <div className="player-bezel">
            {hasPhotos ? (
              <div className="player-gallery">
                <div className="gallery-main">
                  <img
                    src={photos[activePhotoIdx]}
                    alt={title || 'Project photo'}
                    className="gallery-image"
                  />
                </div>
                {photos.length > 1 && (
                  <div className="gallery-thumbs">
                    {photos.map((p, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className={`gallery-thumb ${idx === activePhotoIdx ? 'active' : ''}`}
                        onClick={() => setActivePhotoIdx(idx)}
                      >
                        <img src={p} alt={`Thumb ${idx + 1}`} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : type === 'youtube' || type === 'vimeo' || type === 'tiktok' ? (
              <div className="player-iframe-wrap">
                <iframe
                  src={embedUrl}
                  title={title || 'Video player'}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="player-iframe"
                />
              </div>
            ) : url ? (
              <div className="player-iframe-wrap">
                <video
                  src={url}
                  controls
                  autoPlay
                  playsInline
                  className="player-video"
                />
              </div>
            ) : (
              <div className="player-placeholder">
                <p>{lang === 'fr' ? 'VIDÉO À VENIR' : 'VIDEO COMING SOON'}</p>
              </div>
            )}
          </div>

          {(title || role || desc) && (
            <div className="player-meta">
              {title && <h3 className="player-title">{title}</h3>}
              {role && <p className="player-role">{role}</p>}
              {desc && <p className="player-desc">{desc}</p>}
            </div>
          )}
        </div>

        <button
          className="shorts-close on"
          type="button"
          onClick={onClose}
          aria-label={lang === 'fr' ? 'Fermer' : 'Close'}
          id="video-modal-close-btn"
        >
          {lang === 'fr' ? 'FERMER ✕' : 'CLOSE ✕'}
        </button>
      </div>
    </>
  );
};
