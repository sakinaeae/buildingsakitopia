import React, { useState } from 'react';
import { motion } from 'motion/react';
import { LaptopWebsiteFrame } from './LaptopWebsiteFrame';
import { FUREVER_DISCOVER_VIDEO, FUREVER_LOGO_VIDEO } from '../data/fureverVideos';

interface FureverCaseStudyProps {
  prefersReduced: boolean;
  scrollRef: React.RefObject<HTMLDivElement | null>;
}

const FUREVER_SLIDES = Array.from({ length: 30 }, (_, idx) => {
  const num = idx + 3;
  const padded = num < 10 ? `0${num}` : `${num}`;
  return `/assets/img/furever/slide-${padded}.jpg`;
});

const GifOrFallback: React.FC<{
  gifSrc: string;
  fallbackSrc?: string;
  alt: string;
  eager?: boolean;
}> = ({ gifSrc, fallbackSrc, alt, eager = false }) => {
  const [useFallback, setUseFallback] = useState(false);

  if (useFallback && !fallbackSrc) return null;

  return (
    <img
      src={useFallback && fallbackSrc ? fallbackSrc : gifSrc}
      alt={alt}
      onError={() => {
        if (!useFallback) setUseFallback(true);
      }}
      className="w-full h-auto block select-none"
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
};

// The animations are embedded as base64 data URIs (binary files can't go
// through the repo push route). Safari/iOS won't play data-URI videos and
// just shows the poster, so decode them to Blob URLs, which it does play.
const blobUrlCache = new Map<string, string>();
const toPlayableSrc = (src: string): string => {
  if (!src.startsWith('data:')) return src;
  const cached = blobUrlCache.get(src);
  if (cached) return cached;
  try {
    const [header, base64] = src.split(',', 2);
    const mime = header.match(/data:([^;]+)/)?.[1] || 'video/mp4';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    blobUrlCache.set(src, url);
    return url;
  } catch {
    return src;
  }
};

const VideoOrFallback: React.FC<{
  videoSrc: string;
  fallbackSrc: string;
  alt: string;
  aspectRatio: string;
}> = ({ videoSrc, fallbackSrc, alt, aspectRatio }) => {
  const [useFallback, setUseFallback] = useState(false);
  const playableSrc = React.useMemo(() => toPlayableSrc(videoSrc), [videoSrc]);

  if (useFallback) {
    return (
      <img
        src={fallbackSrc}
        alt={alt}
        className="w-full h-auto block select-none object-cover"
        style={{ aspectRatio }}
        loading="eager"
        decoding="async"
      />
    );
  }

  return (
    <video
      ref={(el) => {
        if (el) {
          el.muted = true;
          el.defaultMuted = true;
        }
      }}
      src={playableSrc}
      poster={fallbackSrc}
      aria-label={alt}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      onCanPlay={(e) => {
        e.currentTarget.muted = true;
        e.currentTarget.play().catch(() => undefined);
      }}
      onError={() => setUseFallback(true)}
      className="w-full h-auto block select-none object-cover"
      style={{ aspectRatio }}
    />
  );
};

export const FureverCaseStudy: React.FC<FureverCaseStudyProps> = ({
  prefersReduced,
  scrollRef,
}) => {
  return (
    <div className="w-full bg-[#0D5486] overflow-hidden flex flex-col gap-0">
      {/* Beginning: Live Website inside a Laptop Mockup Frame */}
      <LaptopWebsiteFrame
        url="https://furever-adoption.vercel.app/"
        title="Furever — Live Pet Adoption Website"
        bgColor="#0D5486"
        accentColor="#FCD359"
        accentTextColor="#0D5486"
      />

      {/* Slide 1 replacement: Furever logo animation (fits to screen, no zoom, zero gap) */}
      <VideoOrFallback
        videoSrc={FUREVER_LOGO_VIDEO}
        fallbackSrc="/assets/img/furever/slide-01.jpg"
        alt="Furever — Animated Brand Intro"
        aspectRatio="1600 / 800"
      />

      {/* Slide 2 replacement: Discover → Match → Meet animation (fits to screen, no zoom, zero gap) */}
      <VideoOrFallback
        videoSrc={FUREVER_DISCOVER_VIDEO}
        fallbackSrc="/assets/img/furever/discover-fallback.jpg"
        alt="Furever — Discover Pets Near You"
        aspectRatio="864 / 576"
      />

      {/* Slides 03–32 with subtle scroll-in animation and zero gap */}
      {FUREVER_SLIDES.map((src, idx) => {
        const slideImg = (
          <motion.img
            src={src}
            alt={`Furever Case Study — Slide ${idx + 3}`}
            className="w-full h-auto block select-none"
            loading="lazy"
            decoding="async"
            initial={prefersReduced ? undefined : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some', root: scrollRef }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          />
        );

        // Slide 3 (idx === 0) has the Vercel link card — overlay a clickable link right over it
        if (idx === 0) {
          return (
            <div key={src} className="relative w-full">
              {slideImg}
              <a
                href="https://furever-adoption.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open Furever live website on Vercel"
                title="Open https://furever-adoption.vercel.app/"
                className="absolute block rounded-sm ring-2 ring-transparent hover:ring-[#FCD359] hover:shadow-[0_0_24px_rgba(252,211,89,0.45)] transition-all duration-200 cursor-pointer"
                style={{
                  left: '3.5%',
                  top: '66.8%',
                  width: '27.5%',
                  height: '13.6%',
                }}
              />
            </div>
          );
        }

        return <React.Fragment key={src}>{slideImg}</React.Fragment>;
      })}

      {/* End: Furever Logo GIF */}
      {!prefersReduced && (
        <GifOrFallback
          gifSrc="/assets/img/furever/furever-logo.gif"
          alt="Furever — Closing Logo Animation"
        />
      )}

    </div>
  );
};
