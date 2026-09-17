import React, { useEffect, useRef, useState } from 'react';
import type { ContactData, Language } from '../types';

interface ContactBadgeProps {
  isOpen: boolean;
  onClose: () => void;
  contact: ContactData;
  lang: Language;
}

const CHROME_STOPS = (
  <>
    <stop offset="0" stopColor="#8d9199" />
    <stop offset=".15" stopColor="#f7f8fa" />
    <stop offset=".35" stopColor="#b3b8c0" />
    <stop offset=".5" stopColor="#ffffff" />
    <stop offset=".68" stopColor="#8f949c" />
    <stop offset=".85" stopColor="#e3e5e9" />
    <stop offset="1" stopColor="#6c7078" />
  </>
);

const HOOK_D = 'M80 90 L59 118 Q56 123 61 125 L99 125 Q104 123 101 118 Z';
const CHAIN_1 = 'M41 9 C43 30 34 40 32 58';
const CHAIN_2 = 'M32 88 C32 93 36 95 37 100';
const HEART_D = 'M0 -3 C0 -9 -9 -9 -9 -2 C-9 4 0 9 0 12 C0 9 9 4 9 -2 C9 -9 0 -9 0 -3 Z';
const STAR_D = 'M0 -11 L2.7 -3.7 L10.5 -3.4 L4.4 1.4 L6.5 8.9 L0 4.6 L-6.5 8.9 L-4.4 1.4 L-10.5 -3.4 L-2.7 -3.7 Z';

export const ContactBadge: React.FC<ContactBadgeProps> = ({
  isOpen,
  onClose,
  contact,
  lang,
}) => {
  const [mounted, setMounted] = useState(isOpen);
  const [active, setActive] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Transition & animation state synchronization
  useEffect(() => {
    let animFrame: number;
    let timer: number;

    if (isOpen) {
      setMounted(true);
      // Double rAF ensures the browser applies the initial 'open' class styles before transitioning to 'in'
      animFrame = requestAnimationFrame(() => {
        animFrame = requestAnimationFrame(() => {
          setActive(true);
        });
      });
    } else {
      setActive(false);
      timer = window.setTimeout(() => {
        setMounted(false);
      }, 500);
    }

    return () => {
      if (animFrame) cancelAnimationFrame(animFrame);
      if (timer) clearTimeout(timer);
    };
  }, [isOpen]);

  // Keyboard escape listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Dialog focus
  useEffect(() => {
    if (active && dialogRef.current) {
      try {
        dialogRef.current.focus({ preventScroll: true });
      } catch {}
    }
  }, [active]);

  if (!mounted) return null;

  const first = contact.first ?? 'sakitopia';
  const last = contact.last ?? '';
  const brand = contact.brand ?? 'SAKITOPIA';
  const title = lang === 'fr' ? (contact.title || '') : (contact.title_en || contact.title || '');
  const note = lang === 'fr' ? (contact.note || '') : (contact.note_en || contact.note || '');
  const cleanPhone = contact.phone ? String(contact.phone).replace(/[^\d+]/g, '') : '';

  return (
    <>
      {/* Blurred Backdrop */}
      <div
        className={`contact-backdrop ${active ? 'on' : ''}`}
        onClick={onClose}
        aria-hidden="true"
        id="contact-backdrop"
      />

      {/* Hanging Contact Badge Overlay */}
      <div
        className={`contact-overlay ${mounted ? 'open' : ''} ${active ? 'in' : ''}`}
        id="contact-overlay"
      >
        <div
          ref={dialogRef}
          className="contact-swing"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-name"
          tabIndex={-1}
          id="contact-dialog"
        >
          {/* Chrome Swivel Clip SVG */}
          <svg
            className="contact-clip"
            viewBox="0 0 160 134"
            width="160"
            height="134"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="cc-chrome-h" x1="0" y1="0" x2="1" y2="0">
                {CHROME_STOPS}
              </linearGradient>
              <linearGradient id="cc-chrome-v" x1="0" y1="0" x2="0" y2="1">
                {CHROME_STOPS}
              </linearGradient>
            </defs>
            <rect x="66" y="0" width="28" height="60" rx="7" fill="url(#cc-chrome-h)" stroke="#5d6169" strokeWidth="1" />
            <rect x="71" y="5" width="3" height="50" rx="1.5" fill="#fff" opacity=".7" />
            <ellipse cx="80" cy="48" rx="6" ry="6.5" fill="#33363c" />
            <circle cx="80" cy="66" r="13" fill="none" stroke="#4e525a" strokeWidth="6.5" />
            <circle cx="80" cy="66" r="13" fill="none" stroke="url(#cc-chrome-v)" strokeWidth="4.5" />
            <rect x="74.5" y="78" width="11" height="13" rx="3.5" fill="url(#cc-chrome-h)" stroke="#4e525a" strokeWidth="1" />
            <circle cx="80" cy="79" r="2.4" fill="#4e525a" />
            <path d={HOOK_D} fill="none" stroke="#4e525a" strokeWidth="7.5" strokeLinejoin="round" />
            <path d={HOOK_D} fill="none" stroke="url(#cc-chrome-h)" strokeWidth="5" strokeLinejoin="round" />
            <path d="M87 100 L97 113" stroke="#fff" strokeWidth="1.2" opacity=".6" />
            <circle cx="86.5" cy="99" r="2" fill="#4e525a" />
          </svg>

          {/* Beaded Ball Chain & Charms SVG */}
          <svg
            className="contact-chain"
            viewBox="0 0 100 150"
            width="100"
            height="150"
            aria-hidden="true"
          >
            {/* Top Chain Segment */}
            <path d={CHAIN_1} fill="none" stroke="#4e525a" strokeWidth="5.4" strokeLinecap="round" strokeDasharray="0.01 5.4" />
            <path d={CHAIN_1} fill="none" stroke="url(#cc-chrome-v)" strokeWidth="4" strokeLinecap="round" strokeDasharray="0.01 5.4" />
            
            {/* Heart Ring & Charm */}
            <circle cx="32" cy="62" r="3" fill="none" stroke="#4e525a" strokeWidth="2.2" />
            <circle cx="32" cy="62" r="3" fill="none" stroke="url(#cc-chrome-h)" strokeWidth="1.4" />
            <g transform="translate(32 73) rotate(-8) scale(1.3)">
              <path d={HEART_D} fill="url(#cc-chrome-v)" stroke="#4e525a" strokeWidth="1.2" strokeLinejoin="round" />
              <path d={HEART_D} fill="none" stroke="#fff" strokeWidth="1" opacity=".55" transform="scale(.62)" />
            </g>

            {/* Bottom Chain Segment */}
            <path d={CHAIN_2} fill="none" stroke="#4e525a" strokeWidth="5.4" strokeLinecap="round" strokeDasharray="0.01 5.4" />
            <path d={CHAIN_2} fill="none" stroke="url(#cc-chrome-v)" strokeWidth="4" strokeLinecap="round" strokeDasharray="0.01 5.4" />
            
            {/* Star Ring & Charm */}
            <circle cx="37.5" cy="102" r="3" fill="none" stroke="#4e525a" strokeWidth="2.2" />
            <circle cx="37.5" cy="102" r="3" fill="none" stroke="url(#cc-chrome-h)" strokeWidth="1.4" />
            <g transform="translate(38 116) rotate(12) scale(1.15)">
              <path d={STAR_D} fill="url(#cc-chrome-v)" stroke="#4e525a" strokeWidth="1.2" strokeLinejoin="round" />
              <path d={STAR_D} fill="none" stroke="#fff" strokeWidth="1" opacity=".55" transform="scale(.62)" />
            </g>
          </svg>

          {/* Translucent Plastic Badge Pocket */}
          <div className="contact-holder">
            <div className="contact-slot" />
            
            {/* White Printed ID Card */}
            <div className="contact-card">
              <div className="contact-head">
                <span className="contact-brand">{brand}</span>
                <span className="contact-id">ID N° 001</span>
              </div>
              <div className="contact-body">
                <div className="contact-photo">
                  {contact.photo ? (
                    <img
                      src={contact.photo}
                      alt={`${first} ${last}`.trim()}
                      decoding="async"
                      crossOrigin="anonymous"
                    />
                  ) : (
                    <svg viewBox="0 0 64 64" aria-hidden="true">
                      <circle cx="32" cy="22" r="12" />
                      <path d="M8 62c2-16 12-24 24-24s22 8 24 24z" />
                    </svg>
                  )}
                </div>
                <div className="contact-info">
                  <p className="contact-name" id="contact-name">
                    <span className="contact-first">{first}</span>{' '}
                    {last && <span className="contact-last">{last}</span>}
                  </p>
                  {title && <p className="contact-title">{title}</p>}
                  {contact.email && (
                    <a
                      className="contact-email"
                      href={`mailto:${contact.email}`}
                      id="contact-email-link"
                    >
                      {contact.email}
                    </a>
                  )}
                  {contact.phone && (
                    <a
                      className="contact-phone"
                      href={`tel:${cleanPhone}`}
                      id="contact-phone-link"
                    >
                      {contact.phone}
                    </a>
                  )}
                  {note && <p className="contact-note">{note}</p>}
                </div>
              </div>
            </div>

            {/* Specular Gloss Reflection */}
            <div className="contact-gloss" />
          </div>
        </div>

        {/* Global Floating Close Button */}
        <button
          className={`shorts-close contact-close ${active ? 'on' : ''}`}
          type="button"
          onClick={onClose}
          aria-label={lang === 'fr' ? 'Fermer' : 'Close'}
          id="contact-close-btn"
        >
          {lang === 'fr' ? 'FERMER ✕' : 'CLOSE ✕'}
        </button>
      </div>
    </>
  );
};
