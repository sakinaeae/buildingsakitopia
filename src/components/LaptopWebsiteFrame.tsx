import React from 'react';

interface LaptopWebsiteFrameProps {
  url: string;
  title: string;
  bgColor?: string;
  accentColor?: string;
  accentTextColor?: string;
  label?: string;
}

export const LaptopWebsiteFrame: React.FC<LaptopWebsiteFrameProps> = ({
  url,
  title,
  bgColor = '#0D5486',
  accentColor = '#FCD359',
  accentTextColor = '#0D5486',
  label,
}) => {
  const displayHost = url.replace(/^https?:\/\//, '').replace(/\/$/, '');

  return (
    <section
      className="w-full py-10 sm:py-14 px-4 sm:px-8 flex flex-col items-center"
      style={{ backgroundColor: bgColor }}
      aria-label={title}
    >
      {/* Top Bar */}
      <div className="w-full max-w-[1060px] flex flex-wrap items-center justify-between gap-3 mb-5 text-[#FAF7F0]">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
          <span>{label || `Live Interactive Website — ${displayHost}`}</span>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold no-underline hover:opacity-90 transition-opacity shadow-sm"
          style={{ backgroundColor: accentColor, color: accentTextColor }}
        >
          Open Live Site ↗
        </a>
      </div>

      {/* Realistic Laptop Mockup Frame */}
      <div className="w-full max-w-[1060px] flex flex-col items-center">
        {/* Lid / Screen Bezel */}
        <div className="w-[92%] sm:w-[90%] rounded-t-[20px] sm:rounded-t-[26px] bg-[#14161D] p-[10px] sm:p-[16px] pb-[12px] sm:pb-[18px] shadow-[0_24px_60px_rgba(0,0,0,0.45)] border border-white/10 relative">
          {/* Camera notch dot */}
          <div
            aria-hidden="true"
            className="mx-auto mb-2 w-2 h-2 rounded-full bg-[#2A2E3B] ring-1 ring-white/10"
          />

          {/* Browser Chrome + Live Iframe */}
          <div className="w-full overflow-hidden rounded-[8px] sm:rounded-[12px] bg-white border border-black/20 flex flex-col">
            <div className="h-7 sm:h-8 bg-[#F1F1F3] border-b border-black/10 px-3 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
              </div>
              <div className="mx-3 flex-1 max-w-[360px] h-4 sm:h-5 rounded bg-white border border-black/10 px-2.5 flex items-center justify-center text-[10px] sm:text-[11px] text-[#333]/75 font-mono truncate">
                {displayHost}
              </div>
              <div className="w-10" aria-hidden="true" />
            </div>

            <div className="w-full relative bg-white" style={{ aspectRatio: '16 / 10' }}>
              <iframe
                src={url}
                title={title}
                className="w-full h-full border-0 block"
                allowFullScreen
                loading="lazy"
              />
            </div>
          </div>
        </div>

        {/* Aluminum Laptop Base / Chin */}
        <div
          aria-hidden="true"
          className="w-full h-[14px] sm:h-[20px] rounded-b-[12px] sm:rounded-b-[16px] bg-gradient-to-b from-[#D5D8DF] via-[#B4B9C4] to-[#8C929E] shadow-[0_14px_30px_rgba(0,0,0,0.4)] relative flex justify-center"
        >
          <div className="w-[15%] h-[5px] sm:h-[7px] bg-[#9EA4B0] rounded-b-md border-x border-b border-black/15" />
        </div>
      </div>
    </section>
  );
};
