import React from 'react';
import {
  pulpHero,
  pulpDetail,
  pulpAz,
  pulpNum,
  pulpTypeface,
  pulpMock,
  pulpGifAlphabet,
  pulpGifTyping,
  pulpGifBounce,
} from '../data/pulpAssets';

// Replicated exactly from Sakina's Figma frame "pulp typeface" (1400 wide):
// hero / The idea / gif_alphabet / Colour (detail + swatches) / Uppercase /
// Numerals and punctuation / gif_typing / Full character set / In motion
// (gif_bounce) / In use. Text is real selectable code in her Figma fonts
// (Fredoka SemiBold headings, DM Sans body, #1F4D2B on white / #FFF3DC).
const SWATCHES = [
  { name: 'Peel', color: '#E36F28' },
  { name: 'Pulp', color: '#F29F39' },
  { name: 'Zest', color: '#F4B252' },
  { name: 'Leaf', color: '#4A8B2C' },
  { name: 'Grove', color: '#1F4D2B' },
];

const headingStyle: React.CSSProperties = {
  fontFamily: "'Fredoka', sans-serif",
  fontWeight: 600,
  color: '#1F4D2B',
  fontSize: 'clamp(30px, 4.6vw, 44px)',
  lineHeight: 1.2,
};

const bodyStyle: React.CSSProperties = {
  fontFamily: "'DM Sans', sans-serif",
  fontWeight: 400,
  color: '#1F4D2B',
  fontSize: 'clamp(14px, 1.8vw, 17px)',
  lineHeight: 1.3,
};

const Img: React.FC<{ src: string; alt: string; ratio: string }> = ({ src, alt, ratio }) => (
  <img
    src={src}
    alt={alt}
    className="w-full h-auto block"
    style={{ aspectRatio: ratio, objectFit: 'cover' }}
    loading="lazy"
    decoding="async"
  />
);

export const PulpTypefaceCaseStudy: React.FC = () => {
  return (
    <div className="w-full overflow-hidden bg-white">
      {/* Pulp — hero */}
      <section className="w-full bg-[#FFF3DC]">
        <Img src={pulpHero} alt="Pulp typeface hero" ratio="1400 / 700" />
      </section>

      {/* The idea */}
      <section className="w-full bg-white text-center px-[7%] pt-[3%] pb-[5%]">
        <h3 className="m-0" style={headingStyle}>
          The idea
        </h3>
        <p className="m-0 mt-[2%]" style={bodyStyle}>
          Every letter is a cross-section of fruit, finished with a leaf here and there.
        </p>
      </section>

      {/* gif_alphabet.gif */}
      <Img src={pulpGifAlphabet} alt="Pulp alphabet animation" ratio="1400 / 788" />

      {/* Colour */}
      <section className="w-full bg-[#FFF3DC] text-center py-[4.5%]">
        <Img src={pulpDetail} alt="Pulp letter detail" ratio="1400 / 700" />
        <h3 className="m-0 mt-[5%]" style={headingStyle}>
          Colour
        </h3>
        <p className="m-0 mt-[2%] px-[7%]" style={bodyStyle}>
          Warm citrus oranges, balanced with leafy greens.
        </p>
        <div
          className="flex justify-center px-[11%] mt-[4%]"
          style={{ gap: '2.2%' }}
          role="img"
          aria-label="Colour swatches: Peel, Pulp, Zest, Leaf, Grove"
        >
          {SWATCHES.map((s) => (
            <div
              key={s.name}
              title={s.name}
              className="rounded-full shrink-0"
              style={{ backgroundColor: s.color, width: '17%', aspectRatio: '1 / 1' }}
            />
          ))}
        </div>
      </section>

      {/* Uppercase */}
      <section className="w-full bg-white">
        <Img src={pulpAz} alt="Pulp uppercase A to Z" ratio="1400 / 971" />
      </section>

      {/* Numerals and punctuation */}
      <section className="w-full bg-[#FFF3DC]">
        <Img src={pulpNum} alt="Pulp numerals and punctuation" ratio="1400 / 790" />
      </section>

      {/* gif_typing.gif */}
      <Img src={pulpGifTyping} alt="Pulp typing animation" ratio="1400 / 788" />

      {/* Full character set */}
      <section className="w-full bg-white text-center pt-[3%]">
        <h3 className="m-0 px-[7%]" style={headingStyle}>
          Full character set
        </h3>
        <div className="mt-[1%]">
          <Img src={pulpTypeface} alt="Pulp full character set" ratio="1400 / 990" />
        </div>
      </section>

      {/* In motion — gif_bounce.gif */}
      <section className="w-full bg-white">
        <Img src={pulpGifBounce} alt="Juicy letters bouncing animation" ratio="1400 / 788" />
      </section>

      {/* In use */}
      <section className="w-full bg-[#1F4D2B]">
        <Img src={pulpMock} alt="Pulp stickers in use" ratio="1400 / 1016" />
      </section>
    </div>
  );
};
