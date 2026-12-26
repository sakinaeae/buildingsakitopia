import React from 'react';
import { LaptopWebsiteFrame } from './LaptopWebsiteFrame';

interface LearnLineCaseStudyProps {
  prefersReduced: boolean;
}

const FRAME_W = 1400;
const FRAME_H = 15532;

export const LearnLineCaseStudy: React.FC<LearnLineCaseStudyProps> = ({
  prefersReduced,
}) => {
  return (
    <div className="w-full bg-[#FFFDF2] flex flex-col">
      {/* Beginning: Live Website inside a Laptop Mockup Frame */}
      <LaptopWebsiteFrame
        url="https://learn-line.vercel.app/"
        title="Learn Line — Live EdTech Platform"
        bgColor="#0F172A"
        accentColor="#F7C600"
        accentTextColor="#0F172A"
      />

      <div
        className="relative w-full overflow-hidden bg-[#FFFDF2]"
        style={{ aspectRatio: `${FRAME_W} / ${FRAME_H}` }}
      >
        {/* Full pixel-exact Figma canvas (1400 × 15532) */}
        <img
          src="/assets/img/learn-line/full.png"
          alt="Learn Line — UX & Product Design Case Study"
          className="w-full h-full block select-none"
          loading="eager"
          decoding="async"
        />

        {/* Animated GIF 1: Learn Line Motion Hero (Figma 88:6756, x=2, y=0, w=1397, h=786) */}
        {!prefersReduced && (
          <img
            src="/assets/img/learn-line/learn-line-motion.gif"
            alt="Learn Line motion animation"
            className="absolute block object-cover pointer-events-none select-none"
            style={{
              left: `${(2 / FRAME_W) * 100}%`,
              top: '0%',
              width: `${(1397 / FRAME_W) * 100}%`,
              height: `${(786 / FRAME_H) * 100}%`,
            }}
            loading="eager"
            decoding="async"
          />
        )}

        {/* Animated GIF 2: Transit Route Timeline (Figma 75:6657, x=3, y=786, w=1397, h=419) */}
        {!prefersReduced && (
          <img
            src="/assets/img/learn-line/route.gif"
            alt="Learn Line route animation"
            className="absolute block object-cover pointer-events-none select-none"
            style={{
              left: `${(3 / FRAME_W) * 100}%`,
              top: `${(786 / FRAME_H) * 100}%`,
              width: `${(1397 / FRAME_W) * 100}%`,
              height: `${(419 / FRAME_H) * 100}%`,
            }}
            loading="lazy"
            decoding="async"
          />
        )}

        {/* Animated GIF 3: Screens Walkthrough (Figma 75:6658, x=0, y=14262, w=1400, h=1050) */}
        {!prefersReduced && (
          <img
            src="/assets/img/learn-line/screens.gif"
            alt="Learn Line interactive screens walkthrough"
            className="absolute block object-cover pointer-events-none select-none"
            style={{
              left: '0%',
              top: `${(14262 / FRAME_H) * 100}%`,
              width: '100%',
              height: `${(1050 / FRAME_H) * 100}%`,
            }}
            loading="lazy"
            decoding="async"
          />
        )}
      </div>

    </div>
  );
};
