import React, { useState } from 'react';
import { motion } from 'motion/react';

interface LalbaghCaseStudyProps {
  prefersReduced: boolean;
  scrollRef: React.RefObject<HTMLDivElement | null>;
}

const CaseStudyImage: React.FC<{
  src: string;
  alt: string;
  prefersReduced: boolean;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  eager?: boolean;
}> = ({ src, alt, prefersReduced, scrollRef, eager = false }) => (
  <motion.img
    src={src}
    alt={alt}
    loading={eager ? 'eager' : 'lazy'}
    decoding="async"
    className="w-full h-auto block"
    initial={prefersReduced || eager ? undefined : { opacity: 0, y: 14 }}
    whileInView={eager ? undefined : { opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 'some', root: scrollRef }}
    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
  />
);

const CaseStudyVideo: React.FC<{
  src: string;
  poster: string;
  aspectRatio: string;
  label: string;
}> = ({ src, poster, aspectRatio, label }) => {
  const [hasVideo, setHasVideo] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative w-full bg-[#FAF9EF] overflow-hidden" style={{ aspectRatio }}>
      <img
        src={poster}
        alt={label}
        className="w-full h-full object-cover block"
        loading="lazy"
        decoding="async"
      />
      {!failed && (
        <video
          src={src}
          poster={poster}
          autoPlay
          loop
          muted
          playsInline
          controls
          preload="auto"
          onCanPlay={() => setHasVideo(true)}
          onLoadedData={() => setHasVideo(true)}
          onError={() => {
            setHasVideo(false);
            setFailed(true);
          }}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
            hasVideo ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          aria-label={label}
        />
      )}
    </div>
  );
};

export const LalbaghCaseStudy: React.FC<LalbaghCaseStudyProps> = ({
  prefersReduced,
  scrollRef,
}) => {
  return (
    <div className="w-full bg-[#FAF9EF] overflow-hidden flex flex-col">
      {/* 01 Hero (cropped to exact photo bottom at row 1024 so marquee sits flush below) */}
      <div className="relative w-full overflow-hidden" style={{ aspectRatio: '1440 / 1024' }}>
        <img
          src="/assets/img/lalbagh/sec-01-hero.jpg"
          alt="Lalbagh Service Design — Hero"
          loading="eager"
          decoding="async"
          className="w-full h-auto block"
        />
      </div>

      {/* 02 Ticker Bar (exact match: ADMISSION → ORIENTATION → NAVIGATION → RECOVERY →) */}
      <div className="w-full overflow-hidden bg-[#D9F06F] border-y-[3px] border-[#082A20] py-3 sm:py-3.5 select-none">
        <motion.div
          className="flex w-max items-center"
          animate={prefersReduced ? undefined : { x: ['0%', '-50%'] }}
          transition={
            prefersReduced
              ? undefined
              : { duration: 22, repeat: Infinity, ease: 'linear' }
          }
        >
          {[0, 1].map((half) => (
            <div
              key={`lalbagh-marquee-${half}`}
              aria-hidden={half === 1 ? 'true' : undefined}
              className="flex items-center shrink-0"
            >
              {['ADMISSION', 'ORIENTATION', 'NAVIGATION', 'RECOVERY', 'ADMISSION', 'ORIENTATION', 'NAVIGATION', 'RECOVERY'].map(
                (label, idx) => (
                  <React.Fragment key={`${half}-${idx}`}>
                    <span
                      className="text-[#082A20] font-bold uppercase tracking-[-0.01em] whitespace-nowrap leading-none px-5 sm:px-7"
                      style={{
                        fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
                        fontSize: 'clamp(16px, 2.2vw, 30px)',
                      }}
                    >
                      {label}
                    </span>
                    <span
                      className="text-[#082A20] font-medium whitespace-nowrap leading-none"
                      style={{ fontSize: 'clamp(14px, 1.8vw, 24px)' }}
                    >
                      →
                    </span>
                  </React.Fragment>
                )
              )}
            </div>
          ))}
        </motion.div>
      </div>

      {/* 03 Overview (with Lalbagh logo animation GIF seamlessly placed inside the blank cream slot) */}
      <div className="relative w-full overflow-hidden">
        <CaseStudyImage
          src="/assets/img/lalbagh/sec-03-overview.png"
          alt="Lalbagh Service Design — Project Overview"
          prefersReduced={prefersReduced}
          scrollRef={scrollRef}
          eager
        />
        <img
          src="/assets/video/lalbagh/lalbagh%20logo.gif"
          alt="Lalbagh Botanical Garden — Animated Logo"
          className="absolute left-0 w-full object-contain bg-[#F2F0E2] block"
          style={{ top: '15.555%', height: '24.27%' }}
          loading="eager"
          decoding="async"
        />
      </div>

      {/* 04 Research */}
      <CaseStudyImage
        src="/assets/img/lalbagh/sec-04-research.png"
        alt="Lalbagh Service Design — Research"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />

      {/* 05 Field Observations Grid */}
      <CaseStudyImage
        src="/assets/img/lalbagh/sec-05-figures.jpg"
        alt="Lalbagh Service Design — Field Observations"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />

      {/* 06 Key Insights */}
      <CaseStudyImage
        src="/assets/img/lalbagh/sec-06-insights.png"
        alt="Lalbagh Service Design — Key Insights"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />

      {/* 07 Visitor Journey & Stakeholder Map */}
      <CaseStudyImage
        src="/assets/img/lalbagh/sec-07-journey.jpg"
        alt="Lalbagh Service Design — Visitor Journey"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />

      {/* 08 Service Ecosystem (cropped to exact lime band bottom so empty exported canvas is hidden) */}
      <motion.div
        className="relative w-full overflow-hidden"
        style={{ aspectRatio: '1089 / 673' }}
        initial={prefersReduced ? undefined : { opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some', root: scrollRef }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <img
          src="/assets/img/lalbagh/sec-08-system.png"
          alt="Lalbagh Service Design — Service Ecosystem"
          className="w-full h-auto block"
          loading="lazy"
          decoding="async"
        />
      </motion.div>

      {/* 09 Video 2: App Walkthrough */}
      <CaseStudyVideo
        src="/assets/video/lalbagh/1.mp4"
        poster="/assets/img/lalbagh/poster-scene1.png"
        aspectRatio="1440 / 976"
        label="Lalbagh Companion — App Walkthrough"
      />

      {/* 10–12 Flows */}
      <CaseStudyImage
        src="/assets/img/lalbagh/sec-10-flow1.jpg"
        alt="Lalbagh Service Design — Flow 01"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />
      <CaseStudyImage
        src="/assets/img/lalbagh/sec-11-flow2.jpg"
        alt="Lalbagh Service Design — Flow 02"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />
      <CaseStudyImage
        src="/assets/img/lalbagh/sec-12-flow3.png"
        alt="Lalbagh Service Design — Flow 03"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />

      {/* 13 Video 3: Interactive Prototype Demo */}
      <CaseStudyVideo
        src="/assets/video/lalbagh/2.mp4"
        poster="/assets/img/lalbagh/poster-screen1.png"
        aspectRatio="1440 / 1000"
        label="Lalbagh Companion — Interactive Prototype Demo"
      />

      {/* 14 Prototype Screens */}
      <CaseStudyImage
        src="/assets/img/lalbagh/sec-14-prototype.jpg"
        alt="Lalbagh Service Design — Prototype Screens"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />

      {/* 15 Quiet Path */}
      <CaseStudyImage
        src="/assets/img/lalbagh/sec-15-path.jpg"
        alt="A quiet path inside Lalbagh Botanical Garden"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />

      {/* 16 Closing */}
      <CaseStudyImage
        src="/assets/img/lalbagh/sec-16-closing.png"
        alt="Lalbagh Service Design — Closing"
        prefersReduced={prefersReduced}
        scrollRef={scrollRef}
      />

      {/* 17 Interactive Figma Prototype Embed */}
      <div className="w-full bg-[#D9F06F] p-4 sm:p-6">
        <div className="w-full overflow-hidden rounded-xl bg-white shadow-sm" style={{ height: 'min(78vh, 720px)', minHeight: '450px' }}>
          <iframe
            style={{ border: '1px solid rgba(0, 0, 0, 0.1)' }}
            className="w-full h-full block"
            src="https://embed.figma.com/design/9YX18ZSMhffgI9VX0sdO6U/Lalbagh-Navigation-Companion?node-id=377-28302&embed-host=share"
            title="Lalbagh Navigation Companion — Interactive Figma Embed"
            allowFullScreen
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
};
