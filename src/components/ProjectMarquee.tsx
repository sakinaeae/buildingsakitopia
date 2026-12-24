import React from 'react';

export interface MarqueeToken {
  text?: string;
  color?: string;
  fontFamily?: string;
  fontWeight?: number;
  letterSpacing?: string;
  imageSrc?: string;
  imageAlt?: string;
  imageClassName?: string;
  dotColor?: string;
}

interface ProjectMarqueeProps {
  bg: string;
  items: MarqueeToken[];
  prefersReduced: boolean;
  reverse?: boolean;
  ariaLabel: string;
  borderClassName?: string;
}

export const ProjectMarquee: React.FC<ProjectMarqueeProps> = ({
  bg,
  items,
  prefersReduced,
  reverse = false,
  ariaLabel,
  borderClassName = '',
}) => (
  <section
    className={`w-full py-2.5 sm:py-3 overflow-hidden select-none ${borderClassName}`}
    style={{ backgroundColor: bg }}
    aria-label={ariaLabel}
  >
    <div
      className={`bag-marquee-track ${reverse ? 'bag-marquee-track--reverse' : ''}`}
      style={prefersReduced ? { animation: 'none' } : undefined}
    >
      {[0, 1].map((half) => (
        <div
          key={`pm-${half}`}
          aria-hidden={half === 1 ? 'true' : undefined}
          className="flex items-center gap-7 sm:gap-9 pr-7 sm:pr-9 shrink-0"
        >
          {items.map((item, idx) =>
            item.imageSrc ? (
              <img
                key={`${half}-${idx}`}
                src={item.imageSrc}
                alt={half === 0 ? item.imageAlt || '' : ''}
                className={item.imageClassName || 'h-8 sm:h-10 w-auto block shrink-0'}
                loading="eager"
                decoding="async"
              />
            ) : item.dotColor ? (
              <span
                key={`${half}-${idx}`}
                className="inline-block w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full shrink-0"
                style={{ backgroundColor: item.dotColor }}
                aria-hidden="true"
              />
            ) : (
              <span
                key={`${half}-${idx}`}
                className="whitespace-nowrap leading-none uppercase"
                style={{
                  color: item.color || '#ffffff',
                  fontFamily: item.fontFamily || "'Bricolage Grotesque', system-ui, sans-serif",
                  fontWeight: item.fontWeight ?? 800,
                  fontSize: 'clamp(15px, 2.2vw, 22px)',
                  letterSpacing: item.letterSpacing || '0.04em',
                }}
              >
                {item.text}
              </span>
            )
          )}
        </div>
      ))}
    </div>
  </section>
);
