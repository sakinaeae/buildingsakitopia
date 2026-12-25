import React from 'react';

interface DeskBuddyCaseStudyProps {
  prefersReduced: boolean;
}

const FRAME_W = 1400;
const FRAME_H = 11799;

export const DeskBuddyCaseStudy: React.FC<DeskBuddyCaseStudyProps> = ({
  prefersReduced,
}) => {
  return (
    <div className="w-full bg-[#151B54] flex flex-col">
      <div
        className="relative w-full overflow-hidden bg-[#151B54]"
        style={{ aspectRatio: `${FRAME_W} / ${FRAME_H}` }}
      >
        {/* Full pixel-exact Figma canvas (1400 × 11799) */}
        <img
          src="/assets/img/desk-buddy/full.png"
          alt="Desk Buddy — Product & Interaction Design Case Study"
          className="w-full h-full block select-none"
          loading="eager"
          decoding="async"
        />

        {/* Animated GIF 1: Intro sleeping face (Figma 72:6104, y=0..708) */}
        {!prefersReduced && (
          <img
            src="/assets/img/desk-buddy/intro.gif"
            alt="Desk Buddy sleeping face animation"
            className="absolute left-0 top-0 w-full object-cover block pointer-events-none select-none"
            style={{
              height: `${(708 / FRAME_H) * 100}%`,
            }}
            loading="eager"
            decoding="async"
          />
        )}

        {/* Animated GIF 2: Companion app / display demo (Figma 72:6106, y=9228..10016) */}
        {!prefersReduced && (
          <img
            src="/assets/img/desk-buddy/app-demo.gif"
            alt="Desk Buddy animated interaction demo"
            className="absolute left-0 w-full object-cover block pointer-events-none select-none"
            style={{
              top: `${(9228 / FRAME_H) * 100}%`,
              height: `${(788 / FRAME_H) * 100}%`,
            }}
            loading="lazy"
            decoding="async"
          />
        )}
      </div>

      {/* Interactive Figma File Embed */}
      <div className="w-full bg-[#151B54] p-4 sm:p-6">
        <div
          className="w-full overflow-hidden rounded-xl bg-white shadow-sm"
          style={{ height: 'min(78vh, 720px)', minHeight: '450px' }}
        >
          <iframe
            style={{ border: '1px solid rgba(0, 0, 0, 0.1)' }}
            className="w-full h-full block"
            src="https://embed.figma.com/design/pPhlQMAsNUqCgN8JekT49u/Desk-Buddy?node-id=0-1&embed-host=share"
            title="Desk Buddy — Interactive Figma Embed"
            allowFullScreen
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
};
