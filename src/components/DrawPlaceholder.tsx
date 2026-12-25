import React, { useEffect, useRef } from 'react';
import { Language } from '../types';

/**
 * Placeholder for folders Sakina is still working on: a short note in real
 * selectable text plus a small drawing area visitors can draw on
 * (mouse + touch) with a clear control. Sits on the folder's white paper
 * sheet, in the site's existing paper style.
 */
export const DrawPlaceholder: React.FC<{ lang: Language }> = ({ lang }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);

  // Size the canvas backing store to its displayed size (keeping any
  // existing drawing when the folder/viewport resizes).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width === w && canvas.height === h) return;
      const prev = document.createElement('canvas');
      prev.width = canvas.width;
      prev.height = canvas.height;
      prev.getContext('2d')?.drawImage(canvas, 0, 0);
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx && prev.width > 0) ctx.drawImage(prev, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  const pos = (e: React.PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const dpr = canvasRef.current!.width / Math.max(1, rect.width);
    return { x: (e.clientX - rect.left) * dpr, y: (e.clientY - rect.top) * dpr, dpr };
  };

  const start = (e: React.PointerEvent) => {
    e.stopPropagation();
    canvasRef.current?.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const { x, y, dpr } = pos(e);
    lastRef.current = { x, y };
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#23201c';
      ctx.beginPath();
      ctx.arc(x, y, 1.6 * dpr, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const move = (e: React.PointerEvent) => {
    if (!drawingRef.current || !lastRef.current) return;
    e.stopPropagation();
    const { x, y, dpr } = pos(e);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = '#23201c';
      ctx.lineWidth = 3.2 * dpr;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(lastRef.current.x, lastRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    lastRef.current = { x, y };
  };

  const end = (e: React.PointerEvent) => {
    e.stopPropagation();
    drawingRef.current = false;
    lastRef.current = null;
  };

  const clear = (e: React.MouseEvent) => {
    e.stopPropagation();
    const canvas = canvasRef.current;
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
  };

  return (
    <div
      className="px-5 sm:px-12 pt-3 pb-7 w-full flex flex-col items-center gap-4"
      style={{ fontFamily: "'Montserrat', system-ui, -apple-system, sans-serif" }}
    >
      <p className="m-0 text-center text-[15px] sm:text-[17px] font-semibold leading-relaxed text-[#23201c]/85 max-w-[46ch]">
        {lang === 'fr'
          ? "Je travaille encore sur cette partie — dessine quelque chose en attendant !"
          : "I'm still working on this one — please draw something while I work on it!"}
      </p>

      <div className="relative w-full max-w-[640px]">
        <canvas
          ref={canvasRef}
          className="block w-full h-[240px] sm:h-[300px] rounded-lg border-[1.5px] border-dashed border-[#23201c]/35 bg-white/60 cursor-crosshair"
          style={{ touchAction: 'none' }}
          aria-label={lang === 'fr' ? 'Zone de dessin' : 'Drawing area — draw something here'}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onClick={(e) => e.stopPropagation()}
        />
        <button
          type="button"
          onClick={clear}
          className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#e9eff2] border-[1.5px] border-dashed border-[#1a2a2e]/40 px-3.5 py-1.5 text-[11px] font-bold text-[#132528] shadow-[0_2px_6px_rgba(0,0,0,0.08)] transition-colors hover:bg-[#132528] hover:text-white cursor-pointer"
        >
          {lang === 'fr' ? 'effacer' : 'clear'}
        </button>
      </div>
    </div>
  );
};
