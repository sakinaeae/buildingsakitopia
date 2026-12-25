import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Language } from '../types';
import { SOCIAL_LINKS } from './Footer';
import { SakitopiaLogo } from './SakitopiaLogo';
import { downloadCv } from '../data/cvPdf';

interface LanyardBadgeProps {
  name: string;
  badgeRole: string;
  lang: Language;
  photos: string[];
  curPhoto: number;
  onSelectPhoto: (index: number) => void;
}

const STRAP_ANCHOR_X = 170;
const STRAP_ANCHOR_Y = 0;
const STRAP_REST_LEN = 114;
const STRAP_TOP_LEFT_X = 116;
const STRAP_TOP_RIGHT_X = 224;
const STRAP_TOP_Y = -2;

interface PhysicsState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotZ: number;
  vRotZ: number;
  hoverRx: number;
  hoverRy: number;
  targetHoverRx: number;
  targetHoverRy: number;
  glossX: number;
  glossY: number;
  isDragging: boolean;
  hasMoved: boolean;
  startX: number;
  startY: number;
  pointerOffsetX: number;
  pointerOffsetY: number;
  lastPointerX: number;
  lastPointerY: number;
  lastTime: number;
  charmAngle: number;
  vCharmAngle: number;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export const LanyardBadge: React.FC<LanyardBadgeProps> = ({
  name,
  badgeRole,
  lang,
  photos,
  curPhoto,
  onSelectPhoto,
}) => {
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [isDraggingUI, setIsDraggingUI] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const pendulumRef = useRef<HTMLDivElement | null>(null);
  const holderRef = useRef<HTMLDivElement | null>(null);
  const glossRef = useRef<HTMLDivElement | null>(null);
  const upperRibbonRef = useRef<SVGPathElement | null>(null);
  const upperEdgeRef = useRef<SVGPathElement | null>(null);
  const lowerRibbonRef = useRef<SVGPathElement | null>(null);
  const lowerPatternRef = useRef<SVGPathElement | null>(null);
  const lowerStitchLRef = useRef<SVGPathElement | null>(null);
  const lowerStitchRRef = useRef<SVGPathElement | null>(null);
  const shadowRibbonRef = useRef<SVGPathElement | null>(null);
  const ringGroupRef = useRef<SVGGElement | null>(null);
  const charmGroupRef = useRef<SVGGElement | null>(null);

  const physRef = useRef<PhysicsState>({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rotZ: -1.4,
    vRotZ: 0,
    hoverRx: 0,
    hoverRy: 0,
    targetHoverRx: 0,
    targetHoverRy: 0,
    glossX: 40,
    glossY: 32,
    isDragging: false,
    hasMoved: false,
    startX: 0,
    startY: 0,
    pointerOffsetX: 0,
    pointerOffsetY: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    lastTime: 0,
    charmAngle: 0,
    vCharmAngle: 0,
  });

  const activePhoto = photos[curPhoto] || '';

  const updateStrapVisuals = useCallback((x: number, y: number, rotZ: number, charmAngle: number) => {
    const ex = STRAP_ANCHOR_X + x;
    const ey = STRAP_ANCHOR_Y + STRAP_REST_LEN + y;

    const buildStrap = (ax: number, ay: number, endX: number, endY: number, wTop: number, wBot: number) => {
      const dx = endX - ax;
      const dy = endY - ay;
      const len = Math.max(0.001, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      const hwT = wTop * 0.5;
      const hwB = wBot * 0.5;
      const pts = [
        `${(ax + nx * hwT).toFixed(2)},${(ay + ny * hwT).toFixed(2)}`,
        `${(endX + nx * hwB).toFixed(2)},${(endY + ny * hwB).toFixed(2)}`,
        `${(endX - nx * hwB).toFixed(2)},${(endY - ny * hwB).toFixed(2)}`,
        `${(ax - nx * hwT).toFixed(2)},${(ay - ny * hwT).toFixed(2)}`,
      ];
      const shT = Math.max(0, hwT - 2.3);
      const shB = Math.max(0, hwB - 2.3);
      return {
        fill: `M${pts.join(' L')} Z`,
        stitchL: `M${(ax + nx * shT).toFixed(2)},${(ay + ny * shT).toFixed(2)} L${(endX + nx * shB).toFixed(2)},${(endY + ny * shB).toFixed(2)}`,
        stitchR: `M${(ax - nx * shT).toFixed(2)},${(ay - ny * shT).toFixed(2)} L${(endX - nx * shB).toFixed(2)},${(endY - ny * shB).toFixed(2)}`,
        shadow: `M${(ax + 5).toFixed(1)},${(ay + 4).toFixed(1)} L${(endX + 6).toFixed(1)},${(endY + 5).toFixed(1)}`,
      };
    };

    // Dual V-shaped straps meeting at the crimped metallic clasp top
    const leftStrap = buildStrap(STRAP_TOP_LEFT_X, STRAP_TOP_Y, ex - 6, ey - 6, 20, 16);
    const rightStrap = buildStrap(STRAP_TOP_RIGHT_X, STRAP_TOP_Y, ex + 6, ey - 6, 20, 16);

    if (upperRibbonRef.current) upperRibbonRef.current.setAttribute('d', leftStrap.fill);
    if (upperEdgeRef.current) upperEdgeRef.current.setAttribute('d', leftStrap.fill);
    if (lowerRibbonRef.current) lowerRibbonRef.current.setAttribute('d', rightStrap.fill);
    if (lowerPatternRef.current) lowerPatternRef.current.setAttribute('d', rightStrap.fill);
    if (lowerStitchLRef.current) lowerStitchLRef.current.setAttribute('d', `${leftStrap.stitchL} ${leftStrap.stitchR}`);
    if (lowerStitchRRef.current) lowerStitchRRef.current.setAttribute('d', `${rightStrap.stitchL} ${rightStrap.stitchR}`);

    if (shadowRibbonRef.current) {
      shadowRibbonRef.current.setAttribute('d', `${leftStrap.shadow} ${rightStrap.shadow}`);
    }

    if (ringGroupRef.current) {
      ringGroupRef.current.setAttribute('transform', `translate(${ex.toFixed(2)}, ${ey.toFixed(2)}) rotate(${(rotZ * 0.4).toFixed(2)})`);
    }

    if (charmGroupRef.current) {
      charmGroupRef.current.setAttribute(
        'transform',
        `translate(${(ex + 6).toFixed(2)}, ${(ey + 4).toFixed(2)}) rotate(${charmAngle.toFixed(2)})`
      );
    }
  }, []);

  // Main 60fps physics simulation loop
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let prevTs = performance.now();

    // Give a gentle initial drop-in swing when About mounts
    if (!reduced) {
      physRef.current.y = -18;
      physRef.current.x = -12;
      physRef.current.vx = 48;
      physRef.current.vRotZ = -45;
      physRef.current.charmAngle = 8;
    }

    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - prevTs) / 1000));
      prevTs = now;
      const p = physRef.current;

      if (!reduced) {
        if (!p.isDragging) {
          // Subtle ambient breath sway when settled
          const idlePullX = Math.sin(now * 0.00115) * 3.2;

          // Spring-pendulum restoring force toward rest (0, 0)
          const kx = 105;
          const ky = 155;
          const damping = 5.4;

          const fx = -kx * (p.x - idlePullX) - damping * p.vx;
          const fy = -ky * p.y - damping * p.vy;

          p.vx += fx * dt;
          p.vy += fy * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          // Natural pendulum tilt angle driven by strap angle & horizontal momentum
          const strapAngleDeg = Math.atan2(p.x, STRAP_REST_LEN + p.y) * (180 / Math.PI);
          const targetRot = -strapAngleDeg * 0.52 - clamp(p.vx * 0.055, -24, 24);
          const rotStiff = 120;
          const rotDamp = 6.2;
          const aRot = rotStiff * (targetRot - p.rotZ) - rotDamp * p.vRotZ;
          p.vRotZ += aRot * dt;
          p.rotZ += p.vRotZ * dt;
        } else {
          // While dragging, card swings smoothly around pivot based on pull angle & velocity
          const strapAngleDeg = Math.atan2(p.x, STRAP_REST_LEN + p.y) * (180 / Math.PI);
          const targetRot = clamp(-strapAngleDeg * 0.62 - p.vx * 0.038, -38, 38);
          p.rotZ += (targetRot - p.rotZ) * Math.min(1, dt * 16);
          p.vRotZ = (targetRot - p.rotZ) * 4;
        }

        // Smooth 3D hover tilt & dynamic velocity tilt
        p.hoverRx += (p.targetHoverRx - p.hoverRx) * Math.min(1, dt * 12);
        p.hoverRy += (p.targetHoverRy - p.hoverRy) * Math.min(1, dt * 12);

        // Secondary pendulum physics for the hanging red enamel star charm
        const charmTarget = clamp(-p.vx * 0.065 + p.rotZ * 0.35 + Math.sin(now * 0.0021) * 2.5, -36, 36);
        const charmAcc = 135 * (charmTarget - p.charmAngle) - 5.2 * p.vCharmAngle;
        p.vCharmAngle += charmAcc * dt;
        p.charmAngle += p.vCharmAngle * dt;
      }

      const velTiltY = clamp(p.vx * 0.035, -16, 16);
      const velTiltX = clamp(-p.vy * 0.025, -12, 12);
      const totalRx = clamp(p.hoverRx + velTiltX, -18, 18);
      const totalRy = clamp(p.hoverRy + velTiltY, -22, 22);

      if (pendulumRef.current) {
        pendulumRef.current.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) rotate(${p.rotZ.toFixed(2)}deg)`;
      }

      if (holderRef.current) {
        const dragLift = p.isDragging ? 1.03 : 1;
        holderRef.current.style.transform = `perspective(950px) rotateX(${totalRx.toFixed(2)}deg) rotateY(${totalRy.toFixed(2)}deg) scale(${dragLift})`;
        const shadowX = clamp(-p.x * 0.06 - totalRy * 0.65, -24, 24);
        const shadowY = p.isDragging ? 34 : 24;
        const shadowBlur = p.isDragging ? 52 : 42;
        holderRef.current.style.boxShadow = `${shadowX.toFixed(1)}px ${shadowY}px ${shadowBlur}px -18px rgba(0, 0, 0, ${p.isDragging ? 0.56 : 0.48}), 0 6px 14px -6px rgba(0, 0, 0, 0.25), inset 0 0 0 1.5px rgba(255, 255, 255, 0.72), inset 0 0 18px rgba(255, 255, 255, 0.36)`;
      }

      if (glossRef.current) {
        const angle = 118 + totalRy * 1.4;
        const shift = clamp(p.glossX + totalRy * 1.1, 14, 78);
        glossRef.current.style.background = `linear-gradient(${angle.toFixed(1)}deg, transparent ${(shift - 18).toFixed(1)}%, rgba(255, 255, 255, 0.52) ${shift.toFixed(1)}%, rgba(255, 255, 255, 0.12) ${(shift + 8).toFixed(1)}%, transparent ${(shift + 18).toFixed(1)}%)`;
      }

      updateStrapVisuals(p.x, p.y, p.rotZ, p.charmAngle);

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [updateStrapVisuals]);

  // Global window drag listeners while dragging
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const p = physRef.current;
      if (!p.isDragging) return;

      const dxTotal = e.clientX - p.startX;
      const dyTotal = e.clientY - p.startY;
      if (Math.hypot(dxTotal, dyTotal) > 6) {
        p.hasMoved = true;
      }

      const rawX = e.clientX - p.pointerOffsetX;
      const rawY = e.clientY - p.pointerOffsetY;

      // Soft rubber-band clamping so the strap feels physically tethered
      const nextX = clamp(rawX, -210, 210);
      const nextY = clamp(rawY, -74, 175);

      const now = performance.now();
      const dt = Math.max(0.008, (now - p.lastTime) / 1000);
      const instVx = (e.clientX - p.lastPointerX) / dt;
      const instVy = (e.clientY - p.lastPointerY) / dt;

      p.vx = p.vx * 0.45 + clamp(instVx, -1600, 1600) * 0.55;
      p.vy = p.vy * 0.45 + clamp(instVy, -1600, 1600) * 0.55;
      p.x = nextX;
      p.y = nextY;
      p.lastPointerX = e.clientX;
      p.lastPointerY = e.clientY;
      p.lastTime = now;
    };

    const handlePointerUp = () => {
      const p = physRef.current;
      if (!p.isDragging) return;
      p.isDragging = false;
      setIsDraggingUI(false);

      // Treat quick tap / small jitter (<6px) as a click to flip front/back
      if (!p.hasMoved) {
        setIsCardFlipped((prev) => !prev);
        // Tiny tactile flip impulse
        p.vRotZ += (Math.random() > 0.5 ? 1 : -1) * 55;
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, []);

  const handleCardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    // Allow clicking social links or photo pagination dots without dragging/flipping
    if (target.closest('a') || target.closest('.about-badge-photo-dots')) {
      return;
    }
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    const p = physRef.current;
    p.isDragging = true;
    p.hasMoved = false;
    p.startX = e.clientX;
    p.startY = e.clientY;
    p.pointerOffsetX = e.clientX - p.x;
    p.pointerOffsetY = e.clientY - p.y;
    p.lastPointerX = e.clientX;
    p.lastPointerY = e.clientY;
    p.lastTime = performance.now();
    setIsDraggingUI(true);
  };

  const handleCardHoverMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physRef.current;
    if (p.isDragging || e.pointerType !== 'mouse') return;
    const el = holderRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    p.targetHoverRy = clamp(nx * 10, -10, 10);
    p.targetHoverRx = clamp(-ny * 8, -8, 8);
    p.glossX = 40 + nx * 24;
    p.glossY = 32 + ny * 18;
  };

  const handleCardHoverLeave = () => {
    const p = physRef.current;
    p.targetHoverRx = 0;
    p.targetHoverRy = 0;
    p.glossX = 40;
    p.glossY = 32;
  };

  return (
    <div
      className={`about-lanyard-stage ${isDraggingUI ? 'is-dragging' : ''}`}
      ref={stageRef}
    >
      {/* Dynamic Woven Fabric Lanyard Ribbon & Hardware (tracks card displacement in 60fps) */}
      <svg
        className="about-lanyard-svg"
        viewBox="0 0 340 176"
        overflow="visible"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          {/* Woven crimson twill lanyard pattern */}
          <pattern
            id="ab-lanyard-weave"
            width="24"
            height="28"
            patternUnits="userSpaceOnUse"
          >
            <rect width="24" height="28" fill="#c8231c" />
            {/* Fine fabric ribs */}
            <line x1="0" y1="0" x2="24" y2="28" stroke="#000" strokeOpacity="0.06" strokeWidth="1" />
            <line x1="24" y1="0" x2="0" y2="28" stroke="#fff" strokeOpacity="0.06" strokeWidth="0.7" />
            {/* Subtle woven 4-point star / clover motif */}
            <path
              d="M12 6.5 L13.9 11.4 L18.8 13.3 L13.9 15.2 L12 20.1 L10.1 15.2 L5.2 13.3 L10.1 11.4 Z"
              fill="#6a0d09"
              fillOpacity="0.45"
            />
          </pattern>

          <linearGradient id="ab-lanyard-backface" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6c0e0a" />
            <stop offset="50%" stopColor="#8d1611" />
            <stop offset="100%" stopColor="#580a07" />
          </linearGradient>

          <linearGradient id="ab-lanyard-fold-shadow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#000" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#000" stopOpacity="0" />
          </linearGradient>

          {/* Soft vertical fade right at the very top edge of the board */}
          <linearGradient id="ab-lanyard-topfade-grad" x1="0" y1="0" x2="0" y2="1" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="28" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="160" stopColor="#ffffff" stopOpacity="1" />
          </linearGradient>
          {/* Mask region must cover the full pull range (card drags to y +175,
              x ±210) or the straps get clipped mid-air, leaving a blank gap
              between the strap ends and the clasp when the card is pulled. */}
          <mask id="ab-lanyard-topfade" maskUnits="userSpaceOnUse" x="-280" y="-12" width="900" height="520">
            <rect x="-280" y="-12" width="900" height="520" fill="url(#ab-lanyard-topfade-grad)" />
          </mask>
        </defs>

        <g mask="url(#ab-lanyard-topfade)">
          {/* Soft ambient shadows behind both V-shaped straps */}
          <path
            ref={shadowRibbonRef}
            d=""
            fill="none"
            stroke="rgba(0,0,0,0.18)"
            strokeWidth="16"
            strokeLinecap="round"
          />

          {/* Left woven crimson strap descending from the top edge of the board */}
          <path
            ref={upperRibbonRef}
            d=""
            fill="#8c1510"
            stroke="#590b08"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <path
            ref={upperEdgeRef}
            d=""
            fill="url(#ab-lanyard-weave)"
            opacity="0.82"
            pointerEvents="none"
          />

          {/* Right woven crimson strap descending from the top edge of the board */}
          <path
            ref={lowerRibbonRef}
            d=""
            fill="#b51e18"
            stroke="#6e0e0a"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <path
            ref={lowerPatternRef}
            d=""
            fill="url(#ab-lanyard-weave)"
            pointerEvents="none"
          />

          {/* Subtle woven edge stitching on both straps */}
          <path
            ref={lowerStitchLRef}
            d=""
            fill="none"
            stroke="#ffe4e2"
            strokeOpacity="0.32"
            strokeWidth="0.9"
            strokeDasharray="2.5 2"
          />
          <path
            ref={lowerStitchRRef}
            d=""
            fill="none"
            stroke="#ffe4e2"
            strokeOpacity="0.34"
            strokeWidth="0.9"
            strokeDasharray="2.5 2"
          />
        </g>

        {/* Hanging Steel Ball Chain & Glossy Cream Daisy Enamel Charm (crimson center echoes sakitopia dot) */}
        <g ref={charmGroupRef} transform={`translate(${STRAP_ANCHOR_X + 6}, ${STRAP_ANCHOR_Y + STRAP_REST_LEN + 4})`}>
          <circle cx="0" cy="4" r="3" fill="none" stroke="#2c313a" strokeWidth="2.1" />
          <circle cx="0" cy="4" r="3" fill="none" stroke="url(#ab-chrome)" strokeWidth="1.2" />
          {[
            [4, 11],
            [7.5, 18],
            [10.8, 25],
            [13.6, 32],
          ].map(([cx, cy], idx) => (
            <circle
              key={`charm-bead-${idx}`}
              cx={cx}
              cy={cy}
              r="1.9"
              fill="url(#ab-bead)"
              stroke="#2b3039"
              strokeWidth="0.35"
            />
          ))}
          <circle cx="15.5" cy="38.5" r="2.9" fill="none" stroke="#2c313a" strokeWidth="2" />
          <circle cx="15.5" cy="38.5" r="2.9" fill="none" stroke="url(#ab-chrome)" strokeWidth="1.2" />
          {/* Glossy Cream & Crimson Daisy Enamel Charm */}
          <g transform="translate(15.5, 51)" filter="url(#ab-soft-shadow)">
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={`daisy-petal-${deg}`}
                cx="0"
                cy="-6.2"
                rx="4.4"
                ry="5.6"
                transform={`rotate(${deg})`}
                fill="#faf7f0"
                stroke="#d6cfc2"
                strokeWidth="0.9"
              />
            ))}
            {/* Soft inner petal gloss */}
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={`daisy-gloss-${deg}`}
                cx="0"
                cy="-6.8"
                rx="2.3"
                ry="3.1"
                transform={`rotate(${deg})`}
                fill="#ffffff"
                fillOpacity="0.65"
              />
            ))}
            {/* Signature crimson enamel center dot */}
            <circle cx="0" cy="0" r="4.2" fill="url(#ab-enamel-red)" stroke="#f8fafc" strokeWidth="0.9" />
            <ellipse cx="-1.3" cy="-1.5" rx="1.4" ry="0.9" transform="rotate(-24 -1.3 -1.5)" fill="#ffffff" fillOpacity="0.62" />
          </g>
        </g>

        {/* Bottom Crimped Strap Fold feeding into the real chrome O-ring clasp */}
        <g ref={ringGroupRef} transform={`translate(${STRAP_ANCHOR_X}, ${STRAP_ANCHOR_Y + STRAP_REST_LEN})`}>
          {/* Stitched hem tab at ribbon base */}
          <rect x="-15" y="-12" width="30" height="12" rx="2" fill="#9f1913" stroke="#5c0c08" strokeWidth="0.9" />
          <line x1="-12" y1="-6" x2="12" y2="-6" stroke="#ffe4e2" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="2.5 2" />
          {/* Dark shadow under hem where it wraps the real O-ring */}
          <rect x="-9" y="-1.5" width="18" height="3" rx="1.2" fill="rgba(0,0,0,0.34)" />
        </g>
      </svg>

      {/* Physics-Driven Pendulum Card Assembly (pivots right at the O-ring clasp) */}
      <div
        className="about-badge-pendulum"
        ref={pendulumRef}
        onPointerDown={handleCardPointerDown}
        onPointerMove={handleCardHoverMove}
        onPointerLeave={handleCardHoverLeave}
      >
        {/* Photorealistic Brushed-Chrome Lanyard O-Ring & Swivel Snap Clasp */}
        <img
          className="about-badge-swivel"
          src="/assets/img/hardware/lanyard-clasp.png"
          alt=""
          aria-hidden="true"
          draggable={false}
        />

        {/* Translucent Plastic Pouch */}
        <div className="about-badge-holder" ref={holderRef}>
          <div className="about-badge-slot" />
          <div className="about-badge-gloss" ref={glossRef} />

          {/* 3D Flippable ID Card (Front & Back) */}
          <div
            className={`about-badge-flip ${isCardFlipped ? 'is-flipped' : ''}`}
            role="button"
            tabIndex={0}
            aria-pressed={isCardFlipped ? 'true' : 'false'}
            aria-label={
              isCardFlipped
                ? (lang === 'fr' ? 'Retourner la carte ID' : 'Flip ID card back to front')
                : (lang === 'fr' ? 'Retourner la carte ID pour voir les contacts' : 'Flip ID card over for contact details')
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsCardFlipped((prev) => !prev);
              }
            }}
          >
            <div className="about-badge-flip-in">
              {/* FRONT FACE */}
              <div className="about-badge-face about-badge-card about-badge-front">
                <div className="about-badge-head">
                  <SakitopiaLogo className="text-[13px] text-[#171717]" />
                </div>

                <div className="about-badge-body">
                  <div className="about-badge-photo">
                    {activePhoto ? (
                      <img
                        src={activePhoto}
                        alt={name}
                        decoding="async"
                        draggable={false}
                        crossOrigin="anonymous"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="photo-empty">
                        <span>{lang === 'fr' ? 'PAS DE PHOTO' : 'NO PHOTO'}</span>
                      </div>
                    )}

                    {photos.length > 1 && (
                      <div className="about-badge-photo-dots">
                        {photos.map((_, i) => (
                          <button
                            key={i}
                            type="button"
                            className={`about-badge-photo-dot ${i === curPhoto ? 'is-on' : ''}`}
                            aria-label={`${i + 1}`}
                            aria-current={i === curPhoto ? 'true' : 'false'}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectPhoto(i);
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="about-badge-info">
                    <p className="about-badge-name">Sakina Ali</p>
                    <p className="about-badge-role">{badgeRole}</p>
                    <div className="about-badge-barcode" aria-hidden="true" />
                  </div>
                </div>

                <div className="about-badge-foot !justify-end">
                  <em className="about-badge-flip-hint">
                    {lang === 'fr' ? 'retourner ↻' : 'tap to flip ↻'}
                  </em>
                </div>
              </div>

              {/* BACK FACE */}
              <div className="about-badge-face about-badge-back">
                <div className="h-3 w-full bg-[#c8231c] shrink-0" />

                <div className="flex flex-wrap items-center justify-center gap-2 px-3 py-4 flex-1 content-center">
                  <a
                    href={`mailto:${SOCIAL_LINKS.email}`}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#171717] border border-white px-3.5 py-2 text-[11.5px] font-bold shadow-[0_3px_10px_-5px_rgba(0,0,0,0.4)] transition-all duration-200 ease-out hover:bg-[#c8231c] hover:text-white hover:border-[#c8231c] hover:-translate-y-0.5 active:scale-[0.98] no-underline"
                  >
                    <svg
                      className="w-3.5 h-3.5 flex-shrink-0"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                    <span>Email</span>
                  </a>

                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      downloadCv();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#171717] border border-white px-3.5 py-2 text-[11.5px] font-bold shadow-[0_3px_10px_-5px_rgba(0,0,0,0.4)] transition-all duration-200 ease-out hover:bg-[#c8231c] hover:text-white hover:border-[#c8231c] hover:-translate-y-0.5 active:scale-[0.98] no-underline cursor-pointer"
                  >
                    <svg
                      className="w-3.5 h-3.5 flex-shrink-0"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <path d="M11.1 12.3c-.5-.7-1.2-1.1-2-1.1-1.5 0-2.3 1.5-2.3 3.4s.8 3.4 2.3 3.4c.8 0 1.5-.4 2-1.1" strokeWidth="1.85" />
                      <path d="M12.7 11.3L15 17.9l2.3-6.6" strokeWidth="1.85" />
                    </svg>
                    <span>Download CV</span>
                  </button>

                  <a
                    href={SOCIAL_LINKS.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#171717] border border-white px-3.5 py-2 text-[11.5px] font-bold shadow-[0_3px_10px_-5px_rgba(0,0,0,0.4)] transition-all duration-200 ease-out hover:bg-[#c8231c] hover:text-white hover:border-[#c8231c] hover:-translate-y-0.5 active:scale-[0.98] no-underline"
                  >
                    <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <use href="#ab-linkedin" />
                    </svg>
                    <span>LinkedIn</span>
                  </a>

                  <a
                    href={SOCIAL_LINKS.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#171717] border border-white px-3.5 py-2 text-[11.5px] font-bold shadow-[0_3px_10px_-5px_rgba(0,0,0,0.4)] transition-all duration-200 ease-out hover:bg-[#c8231c] hover:text-white hover:border-[#c8231c] hover:-translate-y-0.5 active:scale-[0.98] no-underline"
                  >
                    <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <use href="#ab-instagram" />
                    </svg>
                    <span>Instagram</span>
                  </a>

                  <a
                    href={SOCIAL_LINKS.behance}
                    target="_blank"
                    rel="noopener noreferrer"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#171717] border border-white px-3.5 py-2 text-[11.5px] font-bold shadow-[0_3px_10px_-5px_rgba(0,0,0,0.4)] transition-all duration-200 ease-out hover:bg-[#c8231c] hover:text-white hover:border-[#c8231c] hover:-translate-y-0.5 active:scale-[0.98] no-underline"
                  >
                    <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <use href="#ab-behance" />
                    </svg>
                    <span>Behance</span>
                  </a>

                  <a
                    href={SOCIAL_LINKS.linktree}
                    target="_blank"
                    rel="noopener noreferrer"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#171717] border border-white px-3.5 py-2 text-[11.5px] font-bold shadow-[0_3px_10px_-5px_rgba(0,0,0,0.4)] transition-all duration-200 ease-out hover:bg-[#c8231c] hover:text-white hover:border-[#c8231c] hover:-translate-y-0.5 active:scale-[0.98] no-underline"
                  >
                    <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <use href="#ab-linktree" />
                    </svg>
                    <span>Linktree</span>
                  </a>
                </div>

                <div className="about-badge-foot about-badge-back-foot !justify-end">
                  <em className="about-badge-flip-hint">
                    {lang === 'fr' ? 'revenir ↺' : 'flip back ↺'}
                  </em>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
