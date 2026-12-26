import React, { useRef, useEffect } from 'react';
import { motion } from 'motion/react';

interface CharmConfig {
  src: string;
  alt: string;
  tilt: number;
  swayDur: number;
  swayDelay: number;
}

const INTRO_CHARMS: Record<string, CharmConfig> = {
  globe: {
    src: '/assets/img/intro-charms/globe.png',
    alt: 'Cute 3D globe charm',
    tilt: -7,
    swayDur: 3.9,
    swayDelay: 0,
  },
  pencil: {
    src: '/assets/img/intro-charms/pencil.png',
    alt: 'Cute 3D yellow pencil charm',
    tilt: 9,
    swayDur: 3.5,
    swayDelay: 0.4,
  },
  dog: {
    src: '/assets/img/intro-charms/balloon-dog.png',
    alt: 'Playful 3D rainbow balloon dog charm',
    tilt: -5,
    swayDur: 4.1,
    swayDelay: 0.8,
  },
  rainbow: {
    src: '/assets/img/intro-charms/rainbow.png',
    alt: 'Chunky 3D rainbow charm',
    tilt: 6,
    swayDur: 3.7,
    swayDelay: 0.25,
  },
  crayon: {
    src: '/assets/img/intro-charms/crayon.png',
    alt: 'Glossy 3D red crayon charm',
    tilt: -9,
    swayDur: 3.4,
    swayDelay: 0.6,
  },
  folder: {
    src: '/assets/img/intro-charms/folder.png',
    alt: 'Playful 3D yellow folder charm with paperclip and stickers',
    tilt: 3,
    swayDur: 3.8,
    swayDelay: 0.15,
  },
};

interface GentleCharmProps extends CharmConfig {
  prefersReduced: boolean;
  sizeClass?: string;
}

const GentleCharm: React.FC<GentleCharmProps> = ({
  src,
  alt,
  tilt,
  swayDur,
  swayDelay,
  prefersReduced,
  sizeClass = 'w-[1.85em] h-[1.85em] sm:w-[2.05em] sm:h-[2.05em]',
}) => (
  <motion.span
    aria-hidden="false"
    className={`inline-flex items-center justify-center align-middle mx-1 sm:mx-1.5 -my-2 select-none ${sizeClass}`}
    style={{
      filter: 'drop-shadow(0 4px 7px rgba(23, 23, 23, 0.15))',
      transformStyle: 'preserve-3d',
    }}
    initial={{ rotate: tilt }}
    animate={
      prefersReduced
        ? { rotate: tilt }
        : {
            y: [-1, 1, -1],
            rotate: [tilt - 1.25, tilt + 1.25, tilt - 1.25],
          }
    }
    transition={{
      duration: swayDur,
      delay: swayDelay,
      repeat: Infinity,
      ease: 'easeInOut',
    }}
    whileHover={
      prefersReduced
        ? undefined
        : {
            scale: 1.05,
            y: -1,
            rotate: tilt + (tilt >= 0 ? 2 : -2),
            transition: { type: 'spring', stiffness: 360, damping: 18 },
          }
    }
  >
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      draggable={false}
      className="w-full h-full object-contain block select-none pointer-events-none"
    />
  </motion.span>
);

interface IntroStatementProps {
  prefersReduced: boolean;
  onScrollToFolders?: () => void;
}

export const IntroStatement: React.FC<IntroStatementProps> = ({
  prefersReduced,
  onScrollToFolders,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const pointerTarget = useRef({ x: 0, y: 0, active: false });
  const pointerState = useRef({ rx: 0, ry: 0 });

  // 60fps follow-text 3D gaze tracking & dynamic responsive text shadow
  useEffect(() => {
    if (prefersReduced) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const target = pointerTarget.current;
      const targetRy = target.active ? target.x * 4 : 0;
      const targetRx = target.active ? -target.y * 3.5 : 0;

      const lerp = 1 - Math.exp(-dt * 8.5);
      pointerState.current.rx += (targetRx - pointerState.current.rx) * lerp;
      pointerState.current.ry += (targetRy - pointerState.current.ry) * lerp;

      const { rx, ry } = pointerState.current;
      if (textRef.current) {
        textRef.current.style.transform = `perspective(820px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        const sx = (-ry * 0.75).toFixed(1);
        const sy = (2.2 + rx * 0.55).toFixed(1);
        textRef.current.style.textShadow = `${sx}px ${sy}px 11px rgba(23, 23, 23, 0.13), ${(parseFloat(sx) * 0.4).toFixed(1)}px ${(parseFloat(sy) * 0.4).toFixed(1)}px 3px rgba(23, 23, 23, 0.08)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [prefersReduced]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    pointerTarget.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
      active: true,
    };
  };

  const handlePointerLeave = () => {
    pointerTarget.current.active = false;
  };

  const handleFoldersClick = () => {
    if (onScrollToFolders) {
      onScrollToFolders();
      return;
    }
    const el = document.getElementById('work-folders-section') || document.getElementById('dividers');
    if (!el) return;
    const top = Math.max(0, window.scrollY + el.getBoundingClientRect().top - 108);
    window.scrollTo({ top, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="w-full flex justify-center py-2"
      style={{ perspective: '820px' }}
    >
      <p
        ref={textRef}
        style={{
          fontFamily: "'Bricolage Grotesque', system-ui, -apple-system, sans-serif",
          fontSize: 'clamp(13.5px, 1.65vw, 20px)',
          textShadow: '0 2px 7px rgba(23, 23, 23, 0.11), 0 1px 2px rgba(23, 23, 23, 0.08)',
          transformStyle: 'preserve-3d',
        }}
        className="relative z-[3] m-0 w-full max-w-[1160px] mx-auto text-center font-semibold text-[#171717] leading-[2.15] sm:leading-[2.3] tracking-[-0.012em] lowercase will-change-transform"
      >
        <span className="block md:whitespace-nowrap">
          a{' '}
          <span className="relative inline-block cursor-default group px-0.5">
            <span
              className="relative z-[1] italic font-semibold text-[1.08em] tracking-[0em]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              little corner
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 bottom-[0.14em] h-[0.42em] bg-[#EC7448]/30 rounded-[3px] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out"
            />
          </span>{' '}
          of the internet{' '}
          <GentleCharm {...INTRO_CHARMS.globe} prefersReduced={prefersReduced} />{' '}
          where{' '}
          <span className="relative inline-block cursor-default group px-0.5">
            <span
              className="relative z-[1] italic font-semibold text-[1.08em] tracking-[0em]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              ideas take shape
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 bottom-[0.14em] h-[0.42em] bg-[#E9F072] rounded-[3px] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out"
            />
          </span>
          ,
        </span>
        <span className="block md:whitespace-nowrap">
          <span className="relative inline-block cursor-default group px-0.5">
            <span
              className="relative z-[1] italic font-semibold text-[1.08em] tracking-[0em] group-hover:text-[#EC7448] transition-colors duration-200"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              creativity
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 bottom-[0.14em] h-[0.42em] bg-[#FF8A00]/30 rounded-[3px] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out"
            />
          </span>{' '}
          runs wild{' '}
          <GentleCharm {...INTRO_CHARMS.pencil} prefersReduced={prefersReduced} />
          , and{' '}
          <span className="relative inline-block cursor-default group px-0.5">
            <span
              className="relative z-[1] italic font-semibold text-[1.08em] tracking-[0em]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              random thoughts
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 bottom-[0.14em] h-[0.42em] bg-[#DA4C8E]/30 rounded-[3px] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out"
            />
          </span>{' '}
          <GentleCharm {...INTRO_CHARMS.dog} prefersReduced={prefersReduced} />{' '}
          turn into{' '}
          <span className="relative inline-block cursor-default group px-0.5">
            <span
              className="relative z-[1] italic font-semibold text-[1.08em] tracking-[0em]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              something real
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 bottom-[0.14em] h-[0.42em] bg-[#588CF8]/35 rounded-[3px] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out"
            />
          </span>{' '}
          <GentleCharm {...INTRO_CHARMS.rainbow} prefersReduced={prefersReduced} />
        </span>
        <span className="block md:whitespace-nowrap">
          — a{' '}
          <span className="relative inline-block cursor-default group px-0.5">
            <span
              className="relative z-[1] italic font-semibold text-[1.08em] tracking-[0em]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              studio
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 bottom-[0.14em] h-[0.42em] bg-[#A855F7]/28 rounded-[3px] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out"
            />
          </span>{' '}
          of things{' '}
          <span className="relative inline-block cursor-default group px-0.5">
            <span
              className="relative z-[1] italic font-semibold text-[1.08em] tracking-[0em]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              designed
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 bottom-[0.14em] h-[0.42em] bg-[#14B8A6]/30 rounded-[3px] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out"
            />
          </span>
          ,{' '}
          <span className="relative inline-block cursor-default group px-0.5">
            <span
              className="relative z-[1] italic font-semibold text-[1.08em] tracking-[0em]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              made
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 bottom-[0.14em] h-[0.42em] bg-[#EC7448]/30 rounded-[3px] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out"
            />
          </span>{' '}
          <GentleCharm {...INTRO_CHARMS.crayon} prefersReduced={prefersReduced} />{' '}
          and{' '}
          <span className="relative inline-block cursor-default group px-0.5">
            <span
              className="relative z-[1] italic font-semibold text-[1.08em] tracking-[0em]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              loved
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 bottom-[0.14em] h-[0.42em] bg-[#FF4D80]/30 rounded-[3px] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out"
            />
          </span>{' '}
          along the way.
        </span>
        <span className="block mt-2 sm:mt-2.5">
          take a look in the{' '}
          <button
            type="button"
            onClick={handleFoldersClick}
            className="inline border-0 bg-transparent p-0 font-extrabold text-[0.96em] tracking-[-0.02em] text-inherit cursor-pointer hover:text-[#EC7448] transition-colors duration-200 lowercase underline decoration-[#EC7448]/60 decoration-2 underline-offset-4"
            style={{ fontFamily: "'Bricolage Grotesque', system-ui, -apple-system, sans-serif" }}
          >
            folders
          </button>{' '}
          <GentleCharm
            {...INTRO_CHARMS.folder}
            prefersReduced={prefersReduced}
            sizeClass="w-[2.05em] h-[2.05em] sm:w-[2.25em] sm:h-[2.25em]"
          />{' '}
          below
          <motion.span
            className="inline-flex items-center align-middle ml-1.5 text-[#EC7448]"
            style={{ transformStyle: 'preserve-3d' }}
            animate={prefersReduced ? {} : { x: [0, 1.2, 0], y: [0, 1.2, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            aria-hidden="true"
          >
            <svg
              width="1.15em"
              height="1.15em"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="inline-block"
            >
              <line x1="7" y1="7" x2="17" y2="17" />
              <polyline points="17 7 17 17 7 17" />
            </svg>
          </motion.span>
        </span>
      </p>
    </div>
  );
};
