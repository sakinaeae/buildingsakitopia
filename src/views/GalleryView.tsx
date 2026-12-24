import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Language, ShortsItem } from '../types';

interface GalleryViewProps {
  items?: ShortsItem[];
  lang: Language;
}

interface SphereSlot {
  idx: number;
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
}

export const GalleryView: React.FC<GalleryViewProps> = ({ lang }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [rotation, setRotation] = useState<{ x: number; y: number }>({ x: -14, y: 0 });

  const rotRef = useRef<{ x: number; y: number }>({ x: -14, y: 0 });
  const isDraggingRef = useRef<boolean>(false);
  const hasMovedRef = useRef<boolean>(false);
  const lastMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const velocityRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const animFrameRef = useRef<number>(0);

  // Exact spherical latitude rings calculation for 9:16 boxes
  const slots = useMemo<SphereSlot[]>(() => {
    const ratio = 9 / 16;
    const a = 0.52; // Angular height
    const aw = a * ratio;
    const step = a * 1.28;
    const latMax = Math.PI / 2 - a * 0.8;
    const m = Math.floor((2 * latMax) / step) + 1;

    const ringList: { lat: number; n: number }[] = [];
    for (let k = 0; k < m; k++) {
      const lat = (k - (m - 1) / 2) * step;
      ringList.push({
        lat,
        n: Math.max(1, Math.floor((2 * Math.PI * Math.cos(lat)) / (aw * 1.3))),
      });
    }

    const top = ((m - 1) / 2) * step;
    if (Math.PI / 2 - top > step * 0.75) {
      ringList.push({ lat: Math.PI / 2, n: 1 });
      ringList.push({ lat: -Math.PI / 2, n: 1 });
    }

    // Sort rings starting from equator outward
    const eq = ringList.slice().sort(
      (p, q) => Math.abs(p.lat) - Math.abs(q.lat) || q.lat - p.lat
    );

    const R = 320; // Globe sphere radius in px
    const out: SphereSlot[] = [];
    let slotCount = 0;

    eq.forEach((ring, k) => {
      const offset = (k % 2) * (Math.PI / ring.n) + k * 0.37;
      for (let j = 0; j < ring.n; j++) {
        const lon = offset + (j / ring.n) * 2 * Math.PI;
        const x = R * Math.cos(ring.lat) * Math.sin(lon);
        const y = -R * Math.sin(ring.lat);
        const z = R * Math.cos(ring.lat) * Math.cos(lon);

        const rotY = (lon * 180) / Math.PI;
        const rotX = -(ring.lat * 180) / Math.PI;

        out.push({
          idx: slotCount,
          x,
          y,
          z,
          rotX,
          rotY,
        });
        slotCount++;
      }
    });

    return out;
  }, []);

  useEffect(() => {
    let lastTime = performance.now();

    const animate = (time: number) => {
      const dt = time - lastTime;
      lastTime = time;

      if (!isDraggingRef.current) {
        // Continuous smooth auto-rotation matching cestclair.me (1 rev / 75s)
        rotRef.current.y += (360 / 75000) * dt;
        rotRef.current.x += velocityRef.current.x * 0.95;
        rotRef.current.y += velocityRef.current.y * 0.95;

        velocityRef.current.x *= 0.92;
        velocityRef.current.y *= 0.92;

        rotRef.current.x = Math.max(-78, Math.min(78, rotRef.current.x));
        setRotation({ x: rotRef.current.x, y: rotRef.current.y });
      }

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, []);

  // Pointer drag controls with momentum physics
  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    hasMovedRef.current = false;
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
    velocityRef.current = { x: 0, y: 0 };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastMouseRef.current.x;
    const dy = e.clientY - lastMouseRef.current.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      hasMovedRef.current = true;
    }
    lastMouseRef.current = { x: e.clientX, y: e.clientY };

    const speed = 0.32;
    rotRef.current.y += dx * speed;
    rotRef.current.x -= dy * speed;
    rotRef.current.x = Math.max(-78, Math.min(78, rotRef.current.x));

    velocityRef.current = { x: -dy * 0.1, y: dx * 0.1 };
    setRotation({ x: rotRef.current.x, y: rotRef.current.y });
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  return (
    <main
      className="shorts-page"
      id="shorts-page"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      {/* 3D Globe Spherical Stage */}
      <div className="globe-stage" ref={stageRef} id="globe-stage">
        <div
          className="globe"
          id="globe"
          style={{
            transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
          }}
        >
          {slots.map((slot) => {
            const num = slot.idx + 1 < 10 ? `0${slot.idx + 1}` : `${slot.idx + 1}`;

            return (
              <div
                key={`globe-slot-${slot.idx}`}
                className="tile"
                role="img"
                aria-label={`Blank 9:16 screen #${num}`}
                style={{
                  transform: `translate3d(${slot.x}px, ${slot.y}px, ${slot.z}px) rotateY(${slot.rotY}deg) rotateX(${slot.rotX}deg)`,
                  width: '58px',
                  height: '103px',
                }}
              >
                <div className="tile-inner w-full h-full">
                  {/* Clean blank 9:16 screen box */}
                  <div className="w-full h-full rounded-lg bg-neutral-900/80 dark:bg-black/75 border border-white/30 hover:border-white/80 shadow-lg flex flex-col justify-between p-2 transition-all group backdrop-blur-sm">
                    {/* Top corner: screen index */}
                    <div className="flex items-center justify-between">
                      <span className="text-[8px] font-bold tracking-wider text-white/55 group-hover:text-white/85">
                        {num}
                      </span>
                      <span className="text-[7px] font-bold px-1 py-0.5 rounded bg-white/10 text-white/65">
                        9:16
                      </span>
                    </div>

                    {/* Center: Minimalist vertical screen frame outline */}
                    <div className="self-center my-auto flex flex-col items-center justify-center opacity-40 group-hover:opacity-80 transition-opacity">
                      <div className="w-5 h-8 border border-white/60 rounded-[3px] flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-white/60" />
                      </div>
                    </div>

                    {/* Bottom: subtle audio/reel indicator line */}
                    <div className="w-full flex items-center justify-between opacity-30 group-hover:opacity-70">
                      <div className="h-0.5 w-6 bg-white/40 rounded-full" />
                      <span className="text-[7px] font-bold text-white/55">▶</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Exploration Hint */}
      <p className="shorts-hint">
        {lang === 'fr'
          ? 'GLISSEZ POUR FAIRE TOURNER LE GLOBE 3D · 48 REELS INSTAGRAM 9:16'
          : 'DRAG TO ROTATE 3D GLOBE · 48 INSTAGRAM REELS 9:16'}
      </p>
    </main>
  );
};
