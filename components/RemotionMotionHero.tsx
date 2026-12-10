import React, { useEffect, useRef } from 'react';
import { Coins } from 'lucide-react';
import { ModernDesignConfig, VisualTheme } from '../types';
import { AnimatedCounter } from './AnimatedCounter';

interface RemotionMotionHeroProps {
  theme: VisualTheme;
  activeDesign: ModernDesignConfig;
  isIgorTab: boolean;
  isNano: boolean;
  nanoIndex: number;
  isMobile: boolean;
  imageSrc: string;
  imageFailed: boolean;
  onImageError: () => void;
  title: string;
  subtitle: string;
  localBestRally: number;
  myTokens: number;
  remainingFree: number;
  freeGamesLimit: number;
  prankUnlocked: boolean;
  motionKey: string;
  onOpenTokenShop: () => void;
  onOpenPrankQr: () => void;
}

/**
 * Remotion-inspired programmatic 60fps kinetic motion graphics stage
 * blended smoothly over the arcade marquee with measured contrast scrims.
 */
export const RemotionMotionHero: React.FC<RemotionMotionHeroProps> = ({
  theme,
  activeDesign,
  isIgorTab,
  isNano,
  isMobile,
  imageSrc,
  imageFailed,
  onImageError,
  title,
  subtitle,
  localBestRally,
  myTokens,
  remainingFree,
  freeGamesLimit,
  prankUnlocked,
  motionKey,
  onOpenTokenShop,
  onOpenPrankQr,
}) => {
  const isAtari = theme === 'atari';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // 60fps programmatic Remotion-style kinetic vector stage (rings, waveform bars, sweep lines)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const accent = isIgorTab
      ? '#FB7185'
      : isAtari
        ? '#F59E0B'
        : activeDesign.accentHex || '#38BDF8';
    const secondary = isIgorTab
      ? '#F59E0B'
      : isAtari
        ? '#FDE68A'
        : activeDesign.rightPaddleColor || '#A855F7';

    const draw = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        if (!reducedMotion) rafId = requestAnimationFrame(draw);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.floor(rect.width);
      const h = Math.floor(rect.height);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const t = reducedMotion ? 1.2 : now * 0.001;

      // 1. Subtle perspective motion grid lines sliding right -> left
      ctx.strokeStyle = isIgorTab
        ? 'rgba(251, 113, 133, 0.14)'
        : isAtari
          ? 'rgba(245, 158, 11, 0.13)'
          : 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 1;
      const spacing = isMobile ? 34 : 46;
      const offset = (t * 28) % spacing;
      for (let x = w - offset; x > w * 0.42; x -= spacing) {
        const fade = Math.max(0, Math.min(1, (x - w * 0.42) / (w * 0.4)));
        ctx.globalAlpha = fade * 0.55;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x - 24, h);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 2. Remotion-style kinetic rotating geometric rings on right focal zone
      const cx = isMobile ? w - 42 : w - 108;
      const cy = h * 0.52;
      const baseR = isMobile ? 26 : 44;

      ctx.save();
      ctx.translate(cx, cy);

      // Outer segmented orbit
      ctx.rotate(t * 0.65);
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2;
      ctx.setLineDash([14, 9]);
      ctx.beginPath();
      ctx.arc(0, 0, baseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Inner counter-rotating precision diamond
      ctx.rotate(-t * 1.45);
      ctx.strokeStyle = secondary;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 1.75;
      const d = baseR * 0.56 + Math.sin(t * 3.1) * 3;
      ctx.beginPath();
      ctx.moveTo(0, -d);
      ctx.lineTo(d, 0);
      ctx.lineTo(0, d);
      ctx.lineTo(-d, 0);
      ctx.closePath();
      ctx.stroke();

      // Orbiting kinetic node
      const orbitAngle = t * 2.1;
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(Math.cos(orbitAngle) * baseR, Math.sin(orbitAngle) * baseR, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 3. Synchronized Kinetic Audio/Motion Equalizer Bars (bottom-right corner)
      const barCount = isMobile ? 10 : 18;
      const barW = isMobile ? 3 : 4;
      const barGap = 4;
      const startX = w - (barCount * (barW + barGap)) - (isMobile ? 14 : 26);
      const baseY = h - 10;

      for (let i = 0; i < barCount; i++) {
        const wave =
          0.32 +
          0.35 * Math.sin(t * 4.4 + i * 0.55) +
          0.25 * Math.cos(t * 2.7 - i * 0.85);
        const barH = Math.max(4, Math.min(isMobile ? 22 : 34, wave * (isMobile ? 24 : 36)));
        ctx.fillStyle = i % 3 === 0 ? secondary : accent;
        ctx.globalAlpha = 0.35 + (i / barCount) * 0.4;
        ctx.fillRect(startX + i * (barW + barGap), baseY - barH, barW, barH);
      }

      // 4. Sweeping kinetic horizon laser accent along bottom border
      const beamX = ((t * 170) % (w + 220)) - 110;
      const grad = ctx.createLinearGradient(beamX - 90, 0, beamX + 90, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.5, accent);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = grad;
      ctx.fillRect(0, h - 2.5, w, 2.5);

      ctx.restore();

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [theme, activeDesign, isIgorTab, isMobile]);

  return (
    <div
      className={`relative overflow-hidden border motion-sheen ${
        isIgorTab
          ? 'border-rose-500/60 rounded-xl'
          : isAtari
            ? 'border-[#5a422b] rounded-xl'
            : 'border-slate-800 rounded-2xl'
      }`}
    >
      <div className={`relative w-full ${isMobile ? 'min-h-[116px] py-3.5' : 'h-36'}`}>
        {/* Background Marquee Media */}
        <div className="absolute inset-0">
          {!imageFailed ? (
            <img
              src={imageSrc}
              alt="Аркадный зал Atari Arcade"
              referrerPolicy="no-referrer"
              onError={onImageError}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full atari-woodgrain" />
          )}
          <div
            className={`absolute inset-0 ${
              isIgorTab
                ? 'bg-gradient-to-r from-[#1d0a11]/95 via-[#1d0a11]/82 to-rose-950/45'
                : isAtari
                  ? 'bg-gradient-to-r from-[#120e0b]/94 via-[#120e0b]/78 to-[#120e0b]/42'
                  : 'bg-gradient-to-r from-slate-950/92 via-slate-950/74 to-black/35'
            }`}
          />
        </div>

        {/* Live 60fps Remotion-Style Kinetic Graphics Canvas */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full block"
        />

        {/* Spring-Animated Foreground Typography & Primary Wallet / Free Counter */}
        <div
          key={motionKey}
          className={`relative z-10 h-full flex flex-col justify-center gap-1.5 motion-spring-in ${
            isMobile ? 'px-4 pr-16' : 'px-6 pr-44'
          }`}
        >
          <h1
            className={`font-bold text-balance ${
              isMobile ? 'text-sm leading-snug' : 'text-lg md:text-2xl max-w-2xl'
            } ${
              isIgorTab
                ? 'font-arcade text-rose-400 leading-snug'
                : isAtari
                  ? 'font-arcade text-amber-300 leading-snug'
                  : 'text-white'
            }`}
          >
            {title}
          </h1>

          <div className="text-xs md:text-sm text-[#ddd3c6] flex flex-wrap items-center gap-x-2 gap-y-1">
            {!isMobile && (
              <>
                <span className="truncate max-w-md">{subtitle}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="font-mono-tabular text-amber-300">
              Серия: {localBestRally}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenTokenShop}
              className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer min-h-[28px]"
              title="Ваш банк токенов (старт 10 000 🪙, докупка $10 = 10к)"
            >
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <AnimatedCounter value={myTokens} suffix=" 🪙" />
              <span>(+$10)</span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenPrankQr}
              className="inline-flex items-center gap-1 text-xs font-mono-tabular text-amber-200 hover:text-amber-100 underline underline-offset-4 cursor-pointer min-h-[28px]"
              title="20 игр бесплатно, затем оплата жетона по QR-коду"
            >
              {prankUnlocked
                ? 'Безлимит'
                : isNano || isMobile
                  ? `${remainingFree}/${freeGamesLimit} · QR`
                  : `Бесплатно: ${remainingFree}/${freeGamesLimit} · QR`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
