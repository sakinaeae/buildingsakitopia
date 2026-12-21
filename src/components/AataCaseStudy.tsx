import React, { useEffect, useRef, useState } from 'react';

type AssetName =
  | 'card-back'
  | 'cap'
  | 'tshirt'
  | 'festival-poster'
  | 'signage'
  | 'play-schedule'
  | 'play-posters'
  | 'leaflets'
  | 'social-grid'
  | 'tickets'
  | 'logo-iterations'
  | 'banners';

const AataImage: React.FC<{ name: AssetName; alt: string; className?: string }> = ({ name, alt, className = '' }) => {
  const host = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState('');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '300px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || src) return;
    let active = true;
    fetch(`/aata-assets/${name}.png.base64`)
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load AATA artwork');
        return response.text();
      })
      .then((base64) => {
        if (active) setSrc(`data:image/png;base64,${base64.trim()}`);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [name, visible, src]);

  return (
    <div ref={host} className={`overflow-hidden bg-[#e8e3d9] ${className}`}>
      {src ? (
        <img src={src} alt={alt} loading="lazy" className="block h-auto w-full object-contain" />
      ) : (
        <div className="aspect-[4/3] w-full animate-pulse bg-[#e8e3d9]" aria-label={alt} />
      )}
    </div>
  );
};

const AataSection: React.FC<{
  index: string;
  title: string;
  copy?: string;
  children: React.ReactNode;
  dark?: boolean;
}> = ({ index, title, copy, children, dark = false }) => (
  <section className={`px-5 py-12 sm:px-9 sm:py-16 ${dark ? 'bg-[#171717] text-white' : 'bg-[#f7f4ed] text-[#171717]'}`}>
    <div className="mx-auto max-w-5xl">
      <div className="mb-7 flex items-baseline gap-4 border-b border-current/20 pb-3">
        <span className="font-mono text-xs tracking-[0.18em] opacity-60">{index}</span>
        <h3 className="m-0 text-xl font-extrabold uppercase tracking-[-0.035em] sm:text-2xl">{title}</h3>
      </div>
      {copy && <p className="mb-8 max-w-3xl text-sm leading-7 opacity-75 sm:text-base">{copy}</p>}
      {children}
    </div>
  </section>
);

export const AataCaseStudy: React.FC = () => (
  <article className="w-full bg-[#f7f4ed] text-[#171717]">
    <section className="relative overflow-hidden bg-[#e31d1c] px-5 py-14 text-white sm:px-9 sm:py-20">
      <div className="mx-auto grid max-w-5xl gap-9 md:grid-cols-[1.1fr_.9fr] md:items-center">
        <div>
          <p className="mb-4 text-xs font-bold uppercase tracking-[.24em] text-white/75">Ranga Shankara · Theatre Festival 2026</p>
          <h2 className="m-0 max-w-2xl text-5xl font-black uppercase leading-[.92] tracking-[-.065em] sm:text-7xl">Where Stories Take the Stage</h2>
          <p className="mt-6 max-w-xl text-sm leading-7 text-white/85 sm:text-base">A visual identity and communication system for a festival that brings diverse theatre practices, languages and stories together.</p>
        </div>
        <AataImage name="festival-poster" alt="Ranga Shankara Theatre Festival poster artwork" className="mx-auto w-full max-w-[420px] border border-white/20 shadow-2xl" />
      </div>
    </section>

    <section className="bg-[#171717] px-5 py-12 text-white sm:px-9 sm:py-16">
      <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-[.7fr_1.3fr]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-[#f2b705]">About the Festival</p>
          <h3 className="mt-3 text-3xl font-black leading-tight tracking-[-.04em] sm:text-4xl">A stage for many voices.</h3>
        </div>
        <div className="space-y-5 text-sm leading-7 text-white/80 sm:text-base">
          <p>Every October–November, Ranga Shankara hosts its annual Theatre Festival, opening its space to a wide spectrum of theatre practices across styles, forms, and languages. The festival typically revolves around a central theme, encouraging theatre-makers to explore creative interpretations within a shared framework.</p>
          <p>For over 20 years, the festival has showcased works ranging from Shakespeare and Girish Karnad to political theatre, contemporary productions, and performances from both metropolitan and emerging theatre communities. Festival 2026 returns with renewed anticipation, presenting five plays never before performed in Bengaluru, offering audiences diverse narratives unified through theatrical expression.</p>
          <p><strong className="text-white">Festival line-up (2026):</strong> Frankenstein, Karimaye, Ismat Apa Ke Naam, Nagamandala and Natsamrat.</p>
        </div>
      </div>
    </section>

    <AataSection index="01" title="Branding" copy="The identity system brings the festival's theatrical energy into a recognisable visual language across print and physical touchpoints.">
      <div className="grid gap-4 sm:grid-cols-2">
        <AataImage name="card-back" alt="Festival business card and identity artwork" className="sm:col-span-2" />
      </div>
    </AataSection>

    <AataSection index="02" title="Merchandise" copy="The identity extends into wearable and collectible festival merchandise.">
      <div className="grid gap-4 sm:grid-cols-2">
        <AataImage name="cap" alt="Ranga Shankara festival cap merchandise" />
        <AataImage name="tshirt" alt="Ranga Shankara festival T-shirt merchandise" />
      </div>
    </AataSection>

    <AataSection index="03" title="Environmental Branding" copy="Large-format graphics and festival visuals carry the identity into the venue and its surrounding spaces." dark>
      <AataImage name="banners" alt="Ranga Shankara environmental branding banners" />
    </AataSection>

    <AataSection index="04" title="Signage System" copy="A consistent visual language helps audiences recognise festival information and navigate the venue.">
      <AataImage name="signage" alt="Ranga Shankara theatre festival signage system" />
    </AataSection>

    <AataSection index="05" title="Festival Play Posters" copy="The poster series gives each production its own expression while retaining a connection to the larger festival identity." dark>
      <div className="grid gap-4 md:grid-cols-2">
        <AataImage name="play-posters" alt="Festival play poster series" />
        <AataImage name="play-schedule" alt="Festival play schedule and poster design" />
      </div>
    </AataSection>

    <AataSection index="06" title="Tickets" copy="Ticketing becomes another branded touchpoint in the audience's festival experience.">
      <div className="grid gap-4 sm:grid-cols-2">
        <AataImage name="tickets" alt="Ranga Shankara theatre festival play tickets" />
      </div>
    </AataSection>

    <AataSection index="07" title="Leaflets" copy="Compact printed communication supports discovery of the festival's productions and programme.">
      <AataImage name="leaflets" alt="Festival leaflet designs" />
    </AataSection>

    <AataSection index="08" title="Instagram Grid & Carousel" copy="The social system adapts the identity for digital announcements, play highlights and audience-facing updates." dark>
      <AataImage name="social-grid" alt="Ranga Shankara festival Instagram grid and carousel designs" />
    </AataSection>

    <AataSection index="09" title="Logo Iterations" copy="The identity explorations develop a recognisable theatre mark and a distinctive visual signature for Ranga Shankara." >
      <AataImage name="logo-iterations" alt="Ranga Shankara logo exploration" />
    </AataSection>

    <footer className="bg-[#f2b705] px-5 py-12 sm:px-9 sm:py-16">
      <div className="mx-auto max-w-5xl">
        <p className="text-xs font-bold uppercase tracking-[.22em]">Ranga Shankara · 2026</p>
        <h3 className="mt-4 max-w-3xl text-4xl font-black uppercase leading-[.95] tracking-[-.06em] sm:text-6xl">Where Stories Take the Stage.</h3>
        <p className="mt-5 text-sm font-medium">Brand identity · Campaign · Print · Environmental graphics · Digital communication</p>
      </div>
    </footer>
  </article>
);
