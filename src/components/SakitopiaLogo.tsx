import React, { useEffect, useRef, useState } from 'react';
import { FOLDER_CYCLE_FRAMES } from '../data/folderPalette';

interface SakitopiaLogoProps {
  className?: string;
  dotColor?: string;
  animateDot?: boolean;
  followHover?: boolean;
  dotRef?: React.Ref<HTMLSpanElement>;
  dropDot?: boolean;
  animateLetters?: boolean;
  letterDelayStart?: number;
  frameIdxOverride?: number;
  solidDot?: boolean;
}

const PREFIX_LETTERS = ['s', 'a', 'k'];
const SUFFIX_LETTERS = ['t', 'o', 'p', 'i', 'a'];
const LETTER_STEP = 0.045;

/**
 * Lowercase Bricolage Grotesque "sakitopia" wordmark where the dot of the first "i"
 * is the actual font glyph dot recolored (or cycling through textured Work folder colors).
 */
export const SakitopiaLogo: React.FC<SakitopiaLogoProps> = ({
  className = '',
  dotColor = '#c8231c',
  animateDot = false,
  followHover = false,
  dotRef,
  dropDot = false,
  animateLetters = false,
  letterDelayStart = 0.45,
  frameIdxOverride,
  solidDot = false,
}) => {
  const [internalFrameIdx, setInternalFrameIdx] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0, active: false });
  const rootRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!animateDot || frameIdxOverride !== undefined) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setInternalFrameIdx((prev) => (prev + 1) % FOLDER_CYCLE_FRAMES.length);
    }, 360);

    return () => window.clearInterval(timer);
  }, [animateDot, frameIdxOverride]);

  const frameIdx =
    frameIdxOverride !== undefined
      ? frameIdxOverride % FOLDER_CYCLE_FRAMES.length
      : internalFrameIdx;

  const handleMouseMove = (e: React.MouseEvent<HTMLSpanElement>) => {
    if (!followHover || !rootRef.current) return;
    const rect = rootRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    setOffset({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
      active: true,
    });
  };

  const handleMouseLeave = () => {
    if (!followHover) return;
    setOffset({ x: 0, y: 0, active: false });
  };

  const frame = FOLDER_CYCLE_FRAMES[frameIdx];
  const dotStyle: React.CSSProperties = animateDot
    ? solidDot
      ? {
          lineHeight: 1,
          top: '-0.35em',
          left: '-0.2em',
          right: '-0.2em',
          bottom: 0,
          paddingTop: '0.35em',
          paddingLeft: '0.2em',
          paddingRight: '0.2em',
          color: frame.color,
          clipPath: 'inset(0px 0px 0.718em 0px)',
          transform: followHover && !dropDot
            ? `translate(${(offset.x * 3.4).toFixed(2)}px, ${(offset.y * 2.8).toFixed(2)}px)`
            : undefined,
          transition: followHover && !dropDot ? 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)' : undefined,
        }
      : {
          lineHeight: 1,
          top: '-0.35em',
          left: '-0.2em',
          right: '-0.2em',
          bottom: 0,
          paddingTop: '0.35em',
          paddingLeft: '0.2em',
          paddingRight: '0.2em',
          backgroundImage: `linear-gradient(${frame.color}, ${frame.color}), url(${frame.texture})`,
          backgroundSize: '100% 100%, 42px 42px',
          backgroundRepeat: 'no-repeat, repeat',
          backgroundPosition: `0 0, ${frame.pos}`,
          backgroundBlendMode: 'color, normal',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          color: 'transparent',
          WebkitTextFillColor: 'transparent',
          clipPath: 'inset(0px 0px 0.718em 0px)',
          transform: followHover && !dropDot
            ? `translate(${(offset.x * 3.4).toFixed(2)}px, ${(offset.y * 2.8).toFixed(2)}px)`
            : undefined,
          transition: followHover && !dropDot ? 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)' : undefined,
          filter: frame.stroke ? 'drop-shadow(0 0.5px 0 rgba(23,23,23,0.4))' : undefined,
        }
    : {
        lineHeight: 1,
        top: '-0.35em',
        left: '-0.2em',
        right: '-0.2em',
        bottom: 0,
        paddingTop: '0.35em',
        paddingLeft: '0.2em',
        paddingRight: '0.2em',
        color: dotColor,
        clipPath: 'inset(0px 0px 0.718em 0px)',
        transform: followHover && !dropDot
          ? `translate(${(offset.x * 3.4).toFixed(2)}px, ${(offset.y * 2.8).toFixed(2)}px)`
          : undefined,
        transition: followHover && !dropDot ? 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)' : undefined,
      };

  const wrapperTransform = followHover
    ? `translate(${(offset.x * 3.2).toFixed(2)}px, ${(offset.y * 2.2).toFixed(2)}px) rotate(${(offset.x * 1.4).toFixed(2)}deg)`
    : undefined;

  const getDelay = (idx: number) => `${(letterDelayStart + idx * LETTER_STEP).toFixed(3)}s`;

  return (
    <span
      ref={rootRef}
      onMouseMove={followHover ? handleMouseMove : undefined}
      onMouseLeave={followHover ? handleMouseLeave : undefined}
      className={`inline-flex items-baseline font-extrabold lowercase tracking-[-0.045em] select-none whitespace-nowrap ${animateLetters ? 'saki-wave-word' : ''} ${className}`}
      style={{
        fontFamily: "'Bricolage Grotesque', system-ui, -apple-system, sans-serif",
        textTransform: 'none',
        lineHeight: 1,
        transform: wrapperTransform,
        transition: followHover
          ? offset.active
            ? 'transform 0.14s cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)'
          : undefined,
        willChange: followHover ? 'transform' : undefined,
      }}
      aria-label="sakitopia"
    >
      {animateLetters ? (
        <>
          {PREFIX_LETTERS.map((ch, idx) => (
            <span
              key={`p-${ch}-${idx}`}
              className="saki-letter"
              style={{ animationDelay: getDelay(idx) }}
              aria-hidden="true"
            >
              {ch}
            </span>
          ))}
          <span
            ref={dotRef}
            className="relative inline-block saki-letter"
            style={{ lineHeight: 1, animationDelay: getDelay(3) }}
            aria-hidden="true"
          >
            {/* Exact Bricolage Grotesque stem */}
            <span>ı</span>
            {/* Exact Bricolage Grotesque "i" dot isolated from the same glyph */}
            <span
              className={`absolute inset-0 pointer-events-none ${dropDot ? 'saki-dot-drop' : ''}`}
              style={dotStyle}
            >
              i
            </span>
          </span>
          {SUFFIX_LETTERS.map((ch, idx) => (
            <span
              key={`s-${ch}-${idx}`}
              className="saki-letter"
              style={{ animationDelay: getDelay(4 + idx) }}
              aria-hidden="true"
            >
              {ch}
            </span>
          ))}
        </>
      ) : (
        <>
          <span>sak</span>
          <span
            ref={dotRef}
            className="relative inline-block"
            style={{ lineHeight: 1 }}
            aria-hidden="true"
          >
            {/* Exact Bricolage Grotesque stem */}
            <span>ı</span>
            {/* Exact Bricolage Grotesque "i" dot isolated from the same glyph */}
            <span
              className={`absolute inset-0 pointer-events-none ${dropDot ? 'saki-dot-drop' : ''}`}
              style={dotStyle}
            >
              i
            </span>
          </span>
          <span>topia</span>
        </>
      )}
    </span>
  );
};
