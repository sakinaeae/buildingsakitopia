import React from 'react';

interface WhatsInMyBagCaseStudyProps {
  prefersReduced: boolean;
}

const BAG_MARQUEE_ITEMS = [
  { text: 'WHAT’S IN MY BAG?', color: '#D8CEC4' },
  { text: 'UNZIP', color: '#F7C5CA' },
  { text: 'WHAT’S IN MY BAG?', color: '#B39F7A' },
  { text: 'UNZIP', color: '#A9C8AA' },
  { text: 'WHAT’S IN MY BAG?', color: '#D8CEC4' },
  { text: 'UNZIP', color: '#F7C5CA' },
];

const BagMarquee: React.FC<{ prefersReduced: boolean; reverse?: boolean }> = ({
  prefersReduced,
  reverse = false,
}) => (
  <section
    className="w-full bg-[#111010] py-3 sm:py-3.5 overflow-hidden select-none"
    aria-label="What's in My Bag Marquee"
  >
    <div
      className={`bag-marquee-track ${reverse ? 'bag-marquee-track--reverse' : ''}`}
      style={prefersReduced ? { animation: 'none' } : undefined}
    >
      {[0, 1].map((half) => (
        <div
          key={`bag-marquee-${half}`}
          aria-hidden={half === 1 ? 'true' : undefined}
          className="flex items-center gap-8 sm:gap-10 pr-8 sm:pr-10 shrink-0"
        >
          {BAG_MARQUEE_ITEMS.map((item, idx) => (
            <span
              key={`${half}-${idx}`}
              className="whitespace-nowrap leading-none uppercase"
              style={{
                color: item.color,
                fontFamily: "'Anton', sans-serif",
                fontSize: 'clamp(17px, 2.5vw, 26px)',
                letterSpacing: '0.02em',
              }}
            >
              {item.text}
            </span>
          ))}
        </div>
      ))}
    </div>
  </section>
);

export const WhatsInMyBagCaseStudy: React.FC<WhatsInMyBagCaseStudyProps> = ({
  prefersReduced,
}) => {
  return (
    <div className="w-full overflow-hidden bg-[#E1E1E1]">
      <BagMarquee prefersReduced={prefersReduced} />
      <img
        src="/assets/img/whats-in-my-bag/body.jpg"
        alt="What's in My Bag — Editorial Design"
        className="w-full h-auto block"
        loading="eager"
        decoding="async"
      />
      <BagMarquee prefersReduced={prefersReduced} reverse />
    </div>
  );
};
