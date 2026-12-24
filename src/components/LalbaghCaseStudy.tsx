import React, { useState } from 'react';
import { motion } from 'motion/react';

interface LalbaghCaseStudyProps {
  prefersReduced: boolean;
  scrollRef: React.RefObject<HTMLDivElement | null>;
}

interface VideoSlotProps {
  src: string;
  poster?: string;
  aspectRatio: string;
  label: string;
  filename: string;
}

const LalbaghVideoSlot: React.FC<VideoSlotProps> = ({
  src,
  poster,
  aspectRatio,
  label,
  filename,
}) => {
  const [unavailable, setUnavailable] = useState(false);

  if (unavailable) {
    // If poster has real visual content (like poster-scene1.png), show it; otherwise show a clean themed video slot
    if (poster && !poster.includes('poster-screen1')) {
      return (
        <div className="relative w-full">
          <img src={poster} alt={label} className="w-full h-auto block" loading="lazy" />
        </div>
      );
    }
    return (
      <div
        className="relative w-full flex flex-col items-center justify-center bg-[#E8E5D3] text-[#103F2E] px-6 py-12 text-center border-y border-[#103F2E]/10"
        style={{ aspectRatio }}
      >
        <p className="m-0 font-bold text-[15px] tracking-[-0.01em]">{label}</p>
        <p className="m-0 mt-1.5 text-[12px] font-medium opacity-70">
          Add <code className="px-1.5 py-0.5 rounded bg-[#103F2E]/10">{filename}</code> to{' '}
          <code className="px-1.5 py-0.5 rounded bg-[#103F2E]/10">public/assets/video/lalbagh/</code> for video playback
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full overflow-hidden bg-[#F2F0E2]" style={{ aspectRatio }}>
      <video
        src={src}
        poster={poster}
        autoPlay
        loop
        muted
        playsInline
        controls
        preload="metadata"
        onError={() => setUnavailable(true)}
        className="w-full h-full object-cover block"
        aria-label={label}
      />
    </div>
  );
};

interface RevealBandProps {
  src: string;
  alt: string;
  eager?: boolean;
  prefersReduced: boolean;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  pulse?: boolean;
}

const RevealBand: React.FC<RevealBandProps> = ({
  src,
  alt,
  eager = false,
  prefersReduced,
  scrollRef,
  pulse = false,
}) => {
  if (prefersReduced || eager) {
    return (
      <img
        src={src}
        alt={alt}
        className="w-full h-auto block"
        loading="eager"
        decoding="async"
      />
    );
  }

  return (
    <motion.div
      className="w-full overflow-hidden"
      initial={{ opacity: 0, y: 20, scale: 0.994 }}
      whileInView={
        pulse
          ? { opacity: 1, y: 0, scale: [1, 1.035, 1, 1.035, 1] }
          : { opacity: 1, y: 0, scale: 1 }
      }
      viewport={{ once: true, amount: 'some', root: scrollRef }}
      transition={
        pulse
          ? {
              opacity: { duration: 0.58, ease: [0.22, 1, 0.36, 1] },
              y: { duration: 0.58, ease: [0.22, 1, 0.36, 1] },
              scale: { duration: 16, repeat: Infinity, ease: 'easeInOut' },
            }
          : { duration: 0.58, ease: [0.22, 1, 0.36, 1] }
      }
    >
      <img
        src={src}
        alt={alt}
        className="w-full h-auto block"
        loading="lazy"
        decoding="async"
      />
    </motion.div>
  );
};

export const LalbaghCaseStudy: React.FC<LalbaghCaseStudyProps> = ({
  prefersReduced,
  scrollRef,
}) => {
  const [overlayVideoReady, setOverlayVideoReady] = useState(false);

  return (
    <div className="flex flex-col gap-0 w-full bg-[#F2F0E2]">
      {/* 01 Hero */}
      <motion.div
        initial={prefersReduced ? undefined : { opacity: 0, scale: 0.985 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="w-full overflow-hidden"
      >
        <img
          src="/assets/img/lalbagh/sec-01-hero.jpg"
          alt="Lalbagh Service Design — Hero"
          className="w-full h-auto block"
          loading="eager"
          decoding="async"
        />
      </motion.div>

      {/* 02 Ticker Bar (matches Figma 1:1895 continuous horizontal glide) */}
      <div className="w-full overflow-hidden bg-[#0F3D24]">
        <motion.div
          className="flex w-max"
          animate={prefersReduced ? undefined : { x: ['0%', '-50%'] }}
          transition={
            prefersReduced
              ? undefined
              : { duration: 24, repeat: Infinity, ease: 'linear' }
          }
        >
          <img
            src="/assets/img/lalbagh/sec-02-bar.png"
            alt="Lalbagh Service Design — Overview Bar"
            className="w-full max-w-none h-auto block shrink-0"
            loading="eager"
            decoding="async"
          />
          <img
            src="/assets/img/lalbagh/sec-02-bar.png"
            alt=""
            aria-hidden="true"
            className="w-full max-w-none h-auto block shrink-0"
            loading="eager"
            decoding="async"
          />
        </motion.div>
      </div>

      {/* 03 Overview Section (with embedded video 1 slot + exact Figma "Move like a route." pulsing dots & arrow) */}
      <motion.div
        className="relative w-full overflow-hidden"
        initial={prefersReduced ? undefined : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some', root: scrollRef }}
        transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
      >
        <img
          src="/assets/img/lalbagh/sec-03-overview.png"
          alt="Lalbagh Service Design — Project Overview"
          className="w-full h-auto block"
          loading="lazy"
          decoding="async"
        />

        {/* Video 1 slot (1:2087 "1 10") */}
        <video
          src="/assets/video/lalbagh/video-1.mp4"
          autoPlay
          loop
          muted
          playsInline
          controls
          preload="metadata"
          onCanPlay={() => setOverlayVideoReady(true)}
          onError={() => setOverlayVideoReady(false)}
          className={`absolute left-0 w-full object-cover transition-opacity duration-300 ${
            overlayVideoReady ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          style={{
            top: '15.555%',
            height: '24.27%',
          }}
          aria-label="Lalbagh Service Design — Intro Video"
        />

        {/* Animated "Move like a route." indicator overlay matching Figma 1:2074, 1:2076, 1:2078, 1:2080 */}
        {!prefersReduced && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[6.2%] bottom-[4.3%] flex items-center gap-[1.8vw] bg-[#D9F06F] px-[1.5%] py-[1%]"
          >
            {[0, 0.28, 0.56].map((delay, i) => (
              <motion.span
                key={`route-dot-${i}`}
                className="block w-[1.1vw] h-[1.1vw] min-w-[7px] min-h-[7px] max-w-[14px] max-h-[14px] rounded-full bg-[#EE7357]"
                animate={{
                  opacity: [0.55, 1, 0.55],
                  scale: [1, 1.28, 1],
                  x: [0, 7, 0],
                }}
                transition={{
                  duration: 3,
                  delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
            ))}
            <motion.span
              className="text-[#103F2E] font-bold text-[clamp(14px,1.8vw,22px)] leading-none ml-1"
              animate={{
                x: [0, 14, 0],
                opacity: [1, 0.6, 1],
              }}
              transition={{
                duration: 3,
                delay: 0.72,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              →
            </motion.span>
          </div>
        )}
      </motion.div>

      {/* 04 Research */}
      <RevealBand
        src="/assets/img/lalbagh/sec-04-research.png"
        alt="Lalbagh Service Design — Research"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />

      {/* 05 Figures Grid */}
      <RevealBand
        src="/assets/img/lalbagh/sec-05-figures.jpg"
        alt="Lalbagh Service Design — Field Observations"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />

      {/* 06 Insights */}
      <RevealBand
        src="/assets/img/lalbagh/sec-06-insights.png"
        alt="Lalbagh Service Design — Key Insights"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />

      {/* 07 Journey (with Figma 1:2373 breathing pulse) */}
      <RevealBand
        src="/assets/img/lalbagh/sec-07-journey.jpg"
        alt="Lalbagh Service Design — Visitor Journey"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
        pulse
      />

      {/* 08 System */}
      <RevealBand
        src="/assets/img/lalbagh/sec-08-system.png"
        alt="Lalbagh Service Design — Service Ecosystem"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />

      {/* 09 Video 2: Scene 1 */}
      <LalbaghVideoSlot
        src="/assets/video/lalbagh/video-2.mp4"
        poster="/assets/img/lalbagh/poster-scene1.png"
        aspectRatio="1440 / 976"
        label="Lalbagh Companion — App Walkthrough"
        filename="video-2.mp4"
      />

      {/* 10–12 Flows */}
      <RevealBand
        src="/assets/img/lalbagh/sec-10-flow1.jpg"
        alt="Lalbagh Service Design — Flow 01"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />
      <RevealBand
        src="/assets/img/lalbagh/sec-11-flow2.jpg"
        alt="Lalbagh Service Design — Flow 02"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />
      <RevealBand
        src="/assets/img/lalbagh/sec-12-flow3.png"
        alt="Lalbagh Service Design — Flow 03"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />

      {/* 13 Video 3: Screen 1 */}
      <LalbaghVideoSlot
        src="/assets/video/lalbagh/video-3.mp4"
        poster="/assets/img/lalbagh/poster-screen1.png"
        aspectRatio="1440 / 1000"
        label="Lalbagh Companion — Interactive Prototype Demo"
        filename="video-3.mp4"
      />

      {/* 14 Prototype */}
      <RevealBand
        src="/assets/img/lalbagh/sec-14-prototype.jpg"
        alt="Lalbagh Service Design — Prototype Screens"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />

      {/* 15 Path Image */}
      <RevealBand
        src="/assets/img/lalbagh/sec-15-path.jpg"
        alt="A quiet path inside Lalbagh Botanical Garden"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />

      {/* 16 Closing */}
      <RevealBand
        src="/assets/img/lalbagh/sec-16-closing.png"
        alt="Lalbagh Service Design — Closing"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />
    </div>
  );
};
