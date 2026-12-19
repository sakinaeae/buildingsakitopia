import React from 'react';

interface SakitopiaLogoProps {
  className?: string;
  dotColor?: string;
}

/**
 * Lowercase Bricolage Grotesque "sakitopia" wordmark where the dot of the first "i"
 * is the actual font glyph dot recolored red.
 */
export const SakitopiaLogo: React.FC<SakitopiaLogoProps> = ({
  className = '',
  dotColor = '#c8231c',
}) => {
  return (
    <span
      className={`inline-flex items-baseline font-extrabold lowercase tracking-[-0.045em] select-none whitespace-nowrap ${className}`}
      style={{
        fontFamily: "'Bricolage Grotesque', system-ui, -apple-system, sans-serif",
        textTransform: 'none',
        lineHeight: 1,
      }}
      aria-label="sakitopia"
    >
      <span>sak</span>
      <span
        className="relative inline-block"
        style={{ lineHeight: 1 }}
        aria-hidden="true"
      >
        {/* Exact Bricolage Grotesque stem */}
        <span>ı</span>
        {/* Exact Bricolage Grotesque "i" dot isolated from the same glyph */}
        <span
          className="absolute inset-0 pointer-events-none"
          style={{
            lineHeight: 1,
            color: dotColor,
            clipPath: 'inset(-20% -30% 71.8% -30%)',
          }}
        >
          i
        </span>
      </span>
      <span>topia</span>
    </span>
  );
};
