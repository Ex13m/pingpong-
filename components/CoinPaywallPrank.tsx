import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Coins, ExternalLink, QrCode, Sparkles, Volume2, X } from 'lucide-react';
import { soundEngine } from '../game/soundEngine';
import iigorPrankImage from '../src/assets/images/iigor_prank_laugh_1796862097851.jpg';

interface CoinPaywallPrankProps {
  mode: 'qr' | 'reveal';
  gamesUsed: number;
  freeLimit: number;
  onOpenReveal: () => void;
  onUnlockUnlimited: () => void;
  onClosePreview?: () => void;
  canClosePreview?: boolean;
}

export const CoinPaywallPrank: React.FC<CoinPaywallPrankProps> = ({
  mode,
  gamesUsed,
  freeLimit,
  onOpenReveal,
  onUnlockUnlimited,
  onClosePreview,
  canClosePreview = false,
}) => {
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [qrUrl, setQrUrl] = useState('');
  const [laughPulse, setLaughPulse] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}${window.location.pathname}?prank=iigor`;
    setQrUrl(url);
    if (mode === 'qr' && qrCanvasRef.current) {
      void QRCode.toCanvas(qrCanvasRef.current, url, {
        width: 220,
        margin: 2,
        color: {
          dark: '#09090b',
          light: '#fefce8',
        },
      });
    }
  }, [mode]);

  useEffect(() => {
    if (mode !== 'reveal') return;
    soundEngine.unlock();
    soundEngine.stopMusic();
    soundEngine.playEvilLaugh();
    setLaughPulse(true);
    const id = window.setTimeout(() => setLaughPulse(false), 1200);
    return () => window.clearTimeout(id);
  }, [mode]);

  const replayLaugh = () => {
    soundEngine.unlock();
    soundEngine.playEvilLaugh();
    setLaughPulse(true);
    window.setTimeout(() => setLaughPulse(false), 950);
  };

  if (mode === 'reveal') {
    return (
      <div className="fixed inset-0 z-[70] bg-[#0d0512] overflow-y-auto flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-3xl rounded-2xl border-2 border-rose-500/80 bg-gradient-to-b from-[#1f0a1b] via-[#130714] to-[#1a0d0a] shadow-[0_0_70px_rgba(244,63,94,0.35)] overflow-hidden">
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-black">
            <img
              src={iigorPrankImage}
              alt="И-И-горь смеётся и разбрасывает аркадные жетоны"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-transform duration-500 ${
                laughPulse ? 'scale-105' : 'scale-100'
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#130714] via-transparent to-black/30" />
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-arcade tracking-wide shadow-lg">
                ОПЛАТА НЕ ПРОШЛА :)
              </span>
              <button
                type="button"
                onClick={replayLaugh}
                className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#120b05] text-xs font-bold flex items-center gap-1.5 shadow-lg cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                МУАХАХА!
              </button>
            </div>
          </div>

          <div className="p-6 sm:p-8 text-center space-y-5">
            <div className="space-y-2">
              <h2 className="font-arcade text-xl sm:text-3xl text-amber-300 leading-snug drop-shadow-[0_2px_14px_rgba(250,204,21,0.45)]">
                И-И-ГОРЬ ВАС РАЗВЁЛ!
              </h2>
              <div className="font-arcade text-base sm:text-xl text-rose-400 animate-pulse">
                МУА-ХА-ХА-ХА-ХА-ХА!
              </div>
              <p className="text-sm sm:text-base text-slate-200 max-w-xl mx-auto leading-relaxed pt-1">
                Вы попались на аркадный пранк босса И-И-горя! Никакой оплаты по QR-коду нет — все 8 игр Atari и все 5 дизайнов Nano Banana 3 полностью бесплатны!
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onUnlockUnlimited}
                className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-[#140d04] font-bold text-sm sm:text-base flex items-center gap-2 shadow-xl cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Забрать безлимит бесплатно и играть дальше
              </button>
              <button
                type="button"
                onClick={replayLaugh}
                className="px-4 py-3.5 rounded-xl border border-rose-500/60 bg-rose-950/50 hover:bg-rose-900/50 text-rose-200 font-semibold text-sm flex items-center gap-2 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                Послушать смех ещё раз
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // QR Coin-Op Paywall Modal
  return (
    <div className="fixed inset-0 z-[65] bg-black/82 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border-2 border-amber-400/80 bg-[#17110d] text-[#f5efe6] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-amber-500/20 border-b border-amber-500/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Coins className="w-5 h-5 text-amber-400" />
            <span className="font-arcade text-xs sm:text-sm text-amber-300">
              INSERT COIN · {Math.min(gamesUsed, freeLimit)}/{freeLimit}
            </span>
          </div>
          {canClosePreview && onClosePreview && (
            <button
              type="button"
              onClick={onClosePreview}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Закрыть окно"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-6 text-center space-y-5">
          <div className="space-y-1.5">
            <h3 className="text-lg sm:text-xl font-bold text-white">
              {gamesUsed >= freeLimit
                ? '20 бесплатных игр закончились!'
                : `Осталось ${Math.max(0, freeLimit - gamesUsed)} из ${freeLimit} бесплатных игр`}
            </h3>
            <p className="text-xs sm:text-sm text-[#cfc3b4] leading-relaxed">
              Чтобы продолжить играть в аркаду Atari без ограничений, отсканируйте QR-код камерой телефона для «оплаты жетона».
            </p>
          </div>

          <div className="inline-flex flex-col items-center gap-2 p-4 rounded-2xl bg-[#fefce8] border-4 border-amber-400 shadow-[0_0_32px_rgba(250,204,21,0.28)]">
            <canvas ref={qrCanvasRef} className="block rounded-lg" aria-label="QR код оплаты аркады" />
            <div className="text-[11px] font-mono-tabular font-bold text-[#1c1917] flex items-center gap-1">
              <QrCode className="w-3.5 h-3.5" />
              СБП / ЖЕТОН ATARI · 199 ₽
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onOpenReveal}
              className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#14100b] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              Перейти по QR-коду (Оплатить)
            </button>
            <div className="text-[11px] text-[#9b8e7e] truncate" title={qrUrl}>
              Наведите камеру смартфона или нажмите кнопку выше
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
