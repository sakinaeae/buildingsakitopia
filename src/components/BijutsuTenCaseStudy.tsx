import React from 'react';
import { motion } from 'motion/react';

interface BijutsuTenCaseStudyProps {
  prefersReduced: boolean;
  scrollRef: React.RefObject<HTMLDivElement | null>;
}

const MARQUEE_ITEMS = [
  { text: 'BIJUTSU TEN', jp: false, color: '#FFD200' },
  { text: '美術展', jp: true, color: '#FFF5E0' },
  { text: 'BIJUTSU TEN', jp: false, color: 'rgba(255, 245, 224, 0.4)' },
  { text: '美術展', jp: true, color: '#FFD200' },
  { text: 'BIJUTSU TEN', jp: false, color: '#FFF5E0' },
  { text: '美術展', jp: true, color: 'rgba(255, 245, 224, 0.4)' },
  { text: 'BIJUTSU TEN', jp: false, color: '#FFD200' },
  { text: '美術展', jp: true, color: '#FFF5E0' },
];

const VermillionMarquee: React.FC<{ prefersReduced: boolean; reverse?: boolean }> = ({
  prefersReduced,
  reverse = false,
}) => (
  <section className="w-full bg-[#C03010] py-4 overflow-hidden" aria-label="Bijutsu Ten Marquee">
    <motion.div
      className="flex w-max items-center"
      animate={
        prefersReduced
          ? undefined
          : { x: reverse ? ['-50%', '0%'] : ['0%', '-50%'] }
      }
      transition={
        prefersReduced
          ? undefined
          : { duration: 22, repeat: Infinity, ease: 'linear' }
      }
    >
      {[0, 1].map((half) => (
        <div
          key={`bt-marquee-${half}`}
          aria-hidden={half === 1 ? 'true' : undefined}
          className="flex items-center gap-10 pr-10 shrink-0"
        >
          {MARQUEE_ITEMS.map((item, idx) => (
            <span
              key={`${half}-${idx}`}
              className="whitespace-nowrap leading-none"
              style={{
                color: item.color,
                fontFamily: item.jp
                  ? "'Noto Serif JP', 'Source Serif 4', serif"
                  : "'Monoton', cursive, sans-serif",
                fontWeight: item.jp ? 900 : 400,
                fontSize: item.jp ? '21px' : '17px',
                letterSpacing: '0.05em',
              }}
            >
              {item.text}
            </span>
          ))}
        </div>
      ))}
    </motion.div>
  </section>
);

export const BijutsuTenCaseStudy: React.FC<BijutsuTenCaseStudyProps> = ({
  prefersReduced,
  scrollRef,
}) => {
  return (
    <div className="w-full overflow-hidden bg-[#E8A020] text-[#1A0800] select-none">
      {/* 0. Top Animated Vermillion Marquee Strip (added in Figma 40:395) */}
      <VermillionMarquee prefersReduced={prefersReduced} reverse />

      {/* 1. Hero + Koi + Two Framed Posters (exact #E8A020 Temple Gold layout) */}
      <section className="relative w-full bg-[#E8A020] pt-[5%] pb-[6%] px-[4%] sm:px-[6%] overflow-hidden">
        {/* Top Row: Koi illustration on left + Title lockup on right */}
        <div className="relative flex flex-col md:flex-row items-start justify-between gap-4">
          {/* Koi Fish School */}
          <motion.div
            className="w-[46%] md:w-[44%] -ml-[2%] -mt-[1%] pointer-events-none"
            initial={prefersReduced ? undefined : { opacity: 0, x: -24, y: 14 }}
            animate={
              prefersReduced
                ? undefined
                : {
                    opacity: 1,
                    x: 0,
                    y: [0, -7, 0],
                  }
            }
            transition={
              prefersReduced
                ? undefined
                : {
                    opacity: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
                    x: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
                    y: { duration: 5.4, repeat: Infinity, ease: 'easeInOut' },
                  }
            }
          >
            <div className="relative w-full aspect-[494/433] overflow-hidden">
              <img
                src="/assets/img/bijutsu-ten/hero-11.png"
                alt="Koi fish illustration"
                className="w-[180.82%] max-w-none h-[291.55%] object-cover pointer-events-none"
                style={{
                  transform: 'translate(0%, -65.7%) rotate(0.27deg)',
                }}
              />
            </div>
          </motion.div>

          {/* BIJUTSU TEN + 美術展 Title Lockup */}
          <div className="w-full md:w-[54%] flex flex-col items-end text-right z-10 md:-mt-[1%]">
            <motion.p
              initial={prefersReduced ? undefined : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.62, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="m-0 text-[#C03010] leading-[1.05] tracking-[0.02em] whitespace-nowrap"
              style={{
                fontFamily: "'Monoton', cursive, sans-serif",
                fontSize: 'clamp(28px, 6.2vw, 62px)',
              }}
            >
              BIJUTSU TEN
            </motion.p>
            <motion.p
              initial={prefersReduced ? undefined : { opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.68, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="m-0 mt-1 font-black text-[#C03010] leading-[0.95] whitespace-nowrap"
              style={{
                fontFamily: "'Source Serif 4', 'Noto Serif JP', serif",
                fontSize: 'clamp(56px, 13.5vw, 152px)',
              }}
            >
              美術展
            </motion.p>
          </div>
        </div>

        {/* Staggered Framed Posters (Poster 2 left lower, Poster 1 right higher) */}
        <div className="relative mt-4 sm:mt-6 md:-mt-[6%] grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 md:gap-12 items-start">
          {/* Left Poster (lower) */}
          <motion.div
            initial={prefersReduced ? undefined : { opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some', root: scrollRef }}
            whileHover={prefersReduced ? undefined : { y: -6, transition: { duration: 0.25 } }}
            transition={{ duration: 0.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="sm:mt-[24%] mx-auto w-[86%] sm:w-full max-w-[380px] bg-[#1E0C04] p-[4.5%]"
            style={{
              boxShadow: '0 30px 70px rgba(0, 0, 0, 0.55)',
            }}
          >
            <img
              src="/assets/img/bijutsu-ten/poster-2.jpg"
              alt="Bijutsu Ten — Pagoda Pixel Poster"
              className="w-full h-auto block"
              loading="eager"
            />
          </motion.div>

          {/* Right Poster (higher) */}
          <motion.div
            initial={prefersReduced ? undefined : { opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some', root: scrollRef }}
            whileHover={prefersReduced ? undefined : { y: -6, transition: { duration: 0.25 } }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-[86%] sm:w-full max-w-[380px] bg-[#1E0C04] p-[4.5%]"
            style={{
              boxShadow: '0 30px 70px rgba(0, 0, 0, 0.55)',
            }}
          >
            <img
              src="/assets/img/bijutsu-ten/poster-1.jpg"
              alt="Bijutsu Ten — Street Perspective Poster"
              className="w-full h-auto block"
              loading="eager"
            />
          </motion.div>
        </div>
      </section>

      {/* 2. Posters Under The Bridge Mockup */}
      <motion.section
        initial={prefersReduced ? undefined : { opacity: 0, scale: 0.99 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, amount: 'some', root: scrollRef }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="w-full overflow-hidden bg-[#1A0800]"
      >
        <img
          src="/assets/img/bijutsu-ten/bridge-posters.jpg"
          alt="Bijutsu Ten — Street Posters Installation"
          className="w-full h-auto block"
          loading="lazy"
        />
      </motion.section>

      {/* 3. Color Palette Grid (exact 6 swatches) */}
      <section
        className="w-full grid grid-cols-1 sm:grid-cols-4 bg-[#FFF5E0]"
        style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
      >
        {/* Vermillion (50% width) */}
        <motion.div
          initial={prefersReduced ? undefined : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 'some', root: scrollRef }}
          transition={{ duration: 0.45 }}
          className="sm:col-span-2 bg-[#C03010] min-h-[200px] sm:min-h-[300px] p-5 flex flex-col justify-between"
        >
          <span className="text-[11px] tracking-[2.2px] uppercase text-[#FFF5E0]/55">
            Vermillion
          </span>
          <span className="text-[11px] tracking-[1.1px] text-[#FFF5E0]/75">
            HEX #C03010
          </span>
        </motion.div>

        {/* Temple Gold & Golden Koi (25% width stacked) */}
        <div className="sm:col-span-1 flex flex-col">
          <motion.div
            initial={prefersReduced ? undefined : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 'some', root: scrollRef }}
            transition={{ duration: 0.45, delay: 0.06 }}
            className="flex-1 bg-[#E8A020] min-h-[120px] sm:min-h-[150px] p-4 flex flex-col justify-between"
          >
            <span className="text-[11px] tracking-[2.2px] uppercase text-[#6C450D]">
              Temple Gold
            </span>
            <span className="text-[10px] tracking-[0.5px] text-[#1A0800]/60">
              HEX #E8A020
            </span>
          </motion.div>
          <motion.div
            initial={prefersReduced ? undefined : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 'some', root: scrollRef }}
            transition={{ duration: 0.45, delay: 0.12 }}
            className="flex-1 bg-[#FFD200] min-h-[120px] sm:min-h-[150px] p-4 flex flex-col justify-between"
          >
            <span className="text-[11px] tracking-[2.2px] uppercase text-[#6C450D]">
              Golden Koi
            </span>
            <span className="text-[10px] tracking-[0.5px] text-[#1A0800]/60">
              HEX #FFD200
            </span>
          </motion.div>
        </div>

        {/* Sumi Ink, Torii Red & Rice Paper (25% width stacked) */}
        <div className="sm:col-span-1 flex flex-col">
          <motion.div
            initial={prefersReduced ? undefined : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 'some', root: scrollRef }}
            transition={{ duration: 0.45, delay: 0.16 }}
            className="flex-1 bg-[#1A0800] min-h-[90px] sm:min-h-[100px] px-3.5 py-3 flex flex-col justify-between"
          >
            <span className="text-[11px] tracking-[2.2px] uppercase text-[#A39686]">
              Sumi Ink
            </span>
            <span className="text-[9.5px] tracking-[0.45px] text-[#FFF5E0]/60">
              HEX #1A0800
            </span>
          </motion.div>
          <motion.div
            initial={prefersReduced ? undefined : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 'some', root: scrollRef }}
            transition={{ duration: 0.45, delay: 0.22 }}
            className="flex-1 bg-[#8B1A0A] min-h-[90px] sm:min-h-[100px] px-3.5 py-3 flex flex-col justify-between"
          >
            <span className="text-[11px] tracking-[2.2px] uppercase text-[#A39686]">
              Torii Red
            </span>
            <span className="text-[9.5px] tracking-[0.45px] text-[#FFF5E0]/60">
              HEX #8B1A0A
            </span>
          </motion.div>
          <motion.div
            initial={prefersReduced ? undefined : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 'some', root: scrollRef }}
            transition={{ duration: 0.45, delay: 0.28 }}
            className="flex-1 bg-[#FFF5E0] min-h-[90px] sm:min-h-[100px] px-3.5 py-3 flex flex-col justify-between"
          >
            <span className="text-[11px] tracking-[2.2px] uppercase text-[#A39686]">
              Rice Paper
            </span>
            <span className="text-[9.5px] tracking-[0.45px] text-[#1A0800]/50">
              HEX #FFF5E0
            </span>
          </motion.div>
        </div>
      </section>

      {/* 4. Typography Specimen (Monoton + Source Serif 4 Black) */}
      <motion.section
        initial={prefersReduced ? undefined : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some', root: scrollRef }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="w-full bg-[#E8A020] px-5 sm:px-7 py-8 sm:py-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-start overflow-hidden"
      >
        <div className="md:col-span-4 flex flex-col gap-3">
          <p
            className="m-0 text-[10px] tracking-[2.5px] uppercase text-[#1A0800]/45"
            style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
          >
            Display — Monoton
          </p>
          <div className="w-[82%] max-w-[260px] aspect-[294/277] overflow-hidden">
            <img
              src="/assets/img/bijutsu-ten/monoton-9.png"
              alt="Monoton A-Z Display Specimen"
              className="w-[121.56%] max-w-none h-[182.98%] object-cover pointer-events-none"
              style={{ transform: 'translate(-8%, -21.5%)' }}
            />
          </div>
        </div>

        <div className="md:col-span-8 flex flex-col gap-3 overflow-hidden">
          <p
            className="m-0 text-[10px] tracking-[2.5px] uppercase text-[#1A0800]/45"
            style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
          >
            Japanese — Source Serif 4 Black
          </p>
          <div
            className="font-black text-[#C03010] leading-[0.98] tracking-[-0.14em] whitespace-nowrap"
            style={{
              fontFamily: "'Source Serif 4', 'Noto Serif JP', serif",
              fontSize: 'clamp(28px, 4.6vw, 52px)',
            }}
          >
            <p className="m-0">ア イ ウ エ オ カ キ ク ケ コ サ</p>
            <p className="m-0">シ ス セ ソ タ チ ツ テ ト ナ ニ</p>
            <p className="m-0">ヌ ネ ノ ハ ヒ フ ヘ ホ マ ミ ム</p>
            <p className="m-0">メ モ ヤ ユ ヨ ラ リ ル レ ロ ワ ヲ ン</p>
          </div>
        </div>
      </motion.section>

      {/* 5. Bottom Animated Vermillion Marquee Strip */}
      <VermillionMarquee prefersReduced={prefersReduced} />
    </div>
  );
};
