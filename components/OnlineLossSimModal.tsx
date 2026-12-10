import React, { useEffect, useRef, useState } from 'react';
import { Coins, Flame, Play, RotateCcw, Skull, Swords, X } from 'lucide-react';
import { soundEngine } from '../game/soundEngine';
import { VisualTheme } from '../types';

interface OnlineLossSimModalProps {
  open: boolean;
  theme: VisualTheme;
  playerName: string;
  currentTokens: number;
  initialStake?: number;
  onClose: () => void;
  onCommitLoss: (stakeLost: number, opponentName: string) => Promise<number>;
  onOpenTokenShop: () => void;
}

const OPPONENTS = ['CYBER_VIKTOR', 'ATARI_SHARK', 'NEON_DMITRY', 'BOSS_IIGOR_PRO'];

export const OnlineLossSimModal: React.FC<OnlineLossSimModalProps> = ({
  open,
  theme,
  playerName,
  currentTokens,
  initialStake = 2500,
  onClose,
  onCommitLoss,
  onOpenTokenShop,
}) => {
  const isAtari = theme === 'atari';
  const [phase, setPhase] = useState<'setup' | 'matching' | 'playing' | 'lost'>('setup');
  const [stake, setStake] = useState<number>(Math.min(initialStake, Math.max(0, currentTokens)));
  const [opponentName, setOpponentName] = useState<string>(OPPONENTS[0]);
  const [myScore, setMyScore] = useState(0);
  const [oppScore, setOppScore] = useState(0);
  const [balanceBefore, setBalanceBefore] = useState(currentTokens);
  const [balanceAfter, setBalanceAfter] = useState(currentTokens);
  const [tickerText, setTickerText] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const committedRef = useRef(false);

  useEffect(() => {
    if (open) {
      setPhase('setup');
      const suggested =
        currentTokens <= 0
          ? 0
          : Math.min(currentTokens, Math.max(500, Math.min(initialStake, currentTokens)));
      setStake(suggested);
      setMyScore(0);
      setOppScore(0);
      setBalanceBefore(currentTokens);
      setBalanceAfter(currentTokens);
      setOpponentName(OPPONENTS[Math.floor(Math.random() * OPPONENTS.length)]);
      committedRef.current = false;
    }
  }, [open, currentTokens, initialStake]);

  const startSimulation = (chosenStake: number) => {
    const safeStake = Math.max(0, Math.min(currentTokens, Math.round(chosenStake)));
    if (safeStake <= 0) {
      onOpenTokenShop();
      return;
    }
    const chosenOpp = OPPONENTS[Math.floor(Math.random() * OPPONENTS.length)];
    setOpponentName(chosenOpp);
    setStake(safeStake);
    setBalanceBefore(currentTokens);
    setBalanceAfter(Math.max(0, currentTokens - safeStake));
    setMyScore(0);
    setOppScore(0);
    committedRef.current = false;
    setTickerText(`${chosenOpp} согласился на вашу ставку ${safeStake.toLocaleString('ru-RU')} 🪙!`);
    setPhase('matching');
    soundEngine.unlock();
    soundEngine.playPaddleHit(2, false);
  };

  // Phase transition: matching -> playing
  useEffect(() => {
    if (!open || phase !== 'matching') return;
    const id = window.setTimeout(() => {
      setPhase('playing');
      setTickerText('Онлайн-дуэль началась! Идёт синхронизация ракеток...');
    }, 1350);
    return () => window.clearTimeout(id);
  }, [open, phase]);

  // Live 60fps Canvas Pong Loss Simulation
  useEffect(() => {
    if (!open || phase !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 720;
    const H = 380;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    const startMs = performance.now();
    let ballX = W / 2;
    let ballY = H / 2;
    let ballVx = -420;
    let ballVy = 175;
    let leftY = H / 2;
    let rightY = H / 2;
    let pScore = 0;
    let oScore = 0;
    let goalCooldown = 0;
    // Scripted thrilling loss sequence: 0:1 -> 1:1 -> 1:2 -> 2:2 -> 2:3 -> 2:4 -> 2:5
    const scoreTimeline = [
      { t: 0.75, winner: 'opp' as const, msg: 'Соперник открыл счёт мощным ударом в угол!' },
      { t: 1.55, winner: 'me' as const, msg: 'Отличный ответ — счёт равный 1 : 1!' },
      { t: 2.3, winner: 'opp' as const, msg: 'Кручёная подача от соперника — 1 : 2!' },
      { t: 3.05, winner: 'me' as const, msg: 'Вы сравниваете счёт 2 : 2! Напряжение растёт!' },
      { t: 3.8, winner: 'opp' as const, msg: 'Соперник перехватывает инициативу — 2 : 3!' },
      { t: 4.5, winner: 'opp' as const, msg: 'МАТЧ-ПОИНТ соперника — 2 : 4!' },
      { t: 5.25, winner: 'opp' as const, msg: 'ОГНЕННЫЙ УДАР! 2 : 5 — ПОРАЖЕНИЕ В ОНЛАЙНЕ!' },
    ];
    let timelineIdx = 0;

    let lastTs = startMs;
    const frame = (now: number) => {
      const dt = Math.min(0.032, (now - lastTs) / 1000);
      lastTs = now;
      const elapsed = (now - startMs) / 1000;

      // Advance scripted match events cleanly
      if (timelineIdx < scoreTimeline.length && elapsed >= scoreTimeline[timelineIdx].t) {
        const ev = scoreTimeline[timelineIdx];
        timelineIdx += 1;
        if (ev.winner === 'me') {
          pScore += 1;
          setMyScore(pScore);
          soundEngine.playScore(true);
          ballX = W - 24;
          ballVx = -460;
        } else {
          oScore += 1;
          setOppScore(oScore);
          soundEngine.playScore(false);
          ballX = 24;
          ballVx = 460;
        }
        setTickerText(ev.msg);
        goalCooldown = 0.16;

        if (oScore >= 5) {
          if (!committedRef.current) {
            committedRef.current = true;
            void onCommitLoss(stake, opponentName).then((nextBal) => {
              setBalanceAfter(nextBal);
            });
          }
          soundEngine.playGameOver();
          setPhase('lost');
          return;
        }
      }

      if (goalCooldown > 0) {
        goalCooldown -= dt;
      } else {
        ballX += ballVx * dt;
        ballY += ballVy * dt;
        if (ballY < 14) {
          ballY = 14;
          ballVy = Math.abs(ballVy);
        } else if (ballY > H - 14) {
          ballY = H - 14;
          ballVy = -Math.abs(ballVy);
        }
        if (ballX < 44) {
          ballX = 44;
          ballVx = Math.abs(ballVx) * 1.03;
          soundEngine.playPaddleHit(3, false);
        } else if (ballX > W - 44) {
          ballX = W - 44;
          ballVx = -Math.abs(ballVx) * 1.03;
          soundEngine.playPaddleHit(4, true);
        }
      }

      // Smooth animated paddles (left slightly misses near the end)
      const leftLag = oScore >= 3 ? 0.08 : 0.14;
      leftY += (ballY - leftY) * leftLag;
      rightY += (ballY - rightY) * 0.22;
      leftY = Math.max(46, Math.min(H - 46, leftY));
      rightY = Math.max(46, Math.min(H - 46, rightY));

      // Render crisp arcade court
      ctx.fillStyle = isAtari ? '#0b0a08' : '#050914';
      ctx.fillRect(0, 0, W, H);

      // Center dashed line
      ctx.strokeStyle = isAtari ? 'rgba(245,158,11,0.35)' : 'rgba(56,189,248,0.35)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 16);
      ctx.lineTo(W / 2, H - 16);
      ctx.stroke();
      ctx.setLineDash([]);

      // Big subtle score
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.font = 'bold 74px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(pScore), W * 0.25, 92);
      ctx.fillText(String(oScore), W * 0.75, 92);

      // Left paddle (You)
      ctx.fillStyle = isAtari ? '#FCD34D' : '#38BDF8';
      ctx.fillRect(24, leftY - 38, 12, 76);

      // Right paddle (Opponent)
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(W - 36, rightY - 38, 12, 76);

      // Glowing Ball
      ctx.save();
      ctx.shadowColor = oScore >= 4 ? '#F43F5E' : '#FACC15';
      ctx.shadowBlur = 18;
      ctx.fillStyle = oScore >= 4 ? '#FDA4AF' : '#FEF08A';
      ctx.beginPath();
      ctx.arc(ballX, ballY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [open, phase, isAtari, onCommitLoss, stake, opponentName]);

  if (!open) return null;

  const presetStakes = [1000, 2500, 5000, currentTokens].filter(
    (v, i, arr) => v > 0 && v <= currentTokens && arr.indexOf(v) === i
  );

  return (
    <div className="fixed inset-0 z-[74] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div
        className={`w-full max-w-2xl rounded-2xl border-2 overflow-hidden shadow-2xl my-auto ${
          phase === 'lost'
            ? 'border-rose-500/80 bg-[#180a10] text-slate-100'
            : isAtari
              ? 'border-amber-500/70 bg-[#17120d] text-[#f5efe6]'
              : 'border-cyan-500/60 bg-slate-950 text-slate-100'
        }`}
      >
        {/* Top Bar */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 bg-gradient-to-r from-rose-500/15 via-transparent to-amber-500/15">
          <div className="flex items-center gap-2.5 min-w-0">
            <Swords className="w-5 h-5 text-rose-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold truncate">
                Онлайн-симуляция проигрыша на ставку
              </h2>
              <div className="text-xs text-amber-300 font-mono-tabular">
                Ваш баланс: {currentTokens.toLocaleString('ru-RU')} 🪙
                {phase !== 'setup' && ` · Банк матча: ${(stake * 2).toLocaleString('ru-RU')} 🪙`}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Закрыть симуляцию"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {phase === 'setup' && (
            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Выберите сумму ставки — мы проведём живую симуляцию онлайн-дуэли 1 на 1 против соперника, покажем списание токенов при проигрыше и проверим механику пополнения <strong className="text-amber-300">$10 = 10 000 🪙</strong>.
              </p>

              {currentTokens <= 0 ? (
                <div className="p-4 rounded-xl border border-rose-500/50 bg-rose-950/40 text-center space-y-3">
                  <div className="text-sm font-bold text-rose-200">
                    На балансе 0 🪙 — нечего поставить на кон!
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenTokenShop();
                    }}
                    className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#140d04] font-bold text-sm cursor-pointer"
                  >
                    Докупить 10 000 токенов ($10)
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-400">Размер ставки на кон:</div>
                    <div className="flex flex-wrap gap-2">
                      {presetStakes.map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setStake(val)}
                          className={`px-3.5 py-2 rounded-lg text-xs font-mono-tabular font-bold border transition-colors cursor-pointer ${
                            stake === val
                              ? 'bg-rose-500 border-rose-400 text-white'
                              : 'bg-white/5 border-white/15 text-slate-200 hover:border-rose-400'
                          }`}
                        >
                          {val === currentTokens ? `Ва-банк (${val.toLocaleString('ru-RU')} 🪙)` : `${val.toLocaleString('ru-RU')} 🪙`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs font-mono-tabular">
                    <span>Ваша ставка: <strong className="text-amber-300">{stake.toLocaleString('ru-RU')} 🪙</strong></span>
                    <span>Общий банк: <strong className="text-emerald-300">{(stake * 2).toLocaleString('ru-RU')} 🪙</strong></span>
                    <span>Остаток после проигрыша: <strong className="text-rose-300">{Math.max(0, currentTokens - stake).toLocaleString('ru-RU')} 🪙</strong></span>
                  </div>

                  <button
                    type="button"
                    onClick={() => startSimulation(stake)}
                    className="w-full py-3.5 px-5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    Запустить онлайн-симуляцию проигрыша (−{stake.toLocaleString('ru-RU')} 🪙)
                  </button>
                </>
              )}
            </div>
          )}

          {(phase === 'matching' || phase === 'playing') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs sm:text-sm font-mono-tabular px-1">
                <span className="font-bold text-amber-300">{playerName} (Вы)</span>
                <span className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold">
                  НА КОНУ: {(stake * 2).toLocaleString('ru-RU')} 🪙
                </span>
                <span className="font-bold text-rose-300">{opponentName}</span>
              </div>

              <div className="relative rounded-xl overflow-hidden border border-white/15 bg-black aspect-[720/380]">
                <canvas ref={canvasRef} className="w-full h-full block" />
                {phase === 'matching' && (
                  <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center p-5 text-center space-y-2.5">
                    <Flame className="w-9 h-9 text-amber-400 animate-pulse" />
                    <div className="text-base sm:text-lg font-bold text-amber-300">
                      Соперник принял вашу ставку!
                    </div>
                    <div className="text-xs sm:text-sm text-slate-200 font-mono-tabular">
                      {opponentName} поставил {stake.toLocaleString('ru-RU')} 🪙 · Общий банк {(stake * 2).toLocaleString('ru-RU')} 🪙
                    </div>
                  </div>
                )}
              </div>

              <div className="px-3.5 py-2 rounded-lg bg-white/5 border border-white/10 text-xs text-center text-slate-200 font-medium">
                Счёт: <strong className="font-mono-tabular text-white">{myScore} : {oppScore}</strong> · {tickerText}
              </div>
            </div>
          )}

          {phase === 'lost' && (
            <div className="text-center space-y-5 py-2">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-rose-500/20 border border-rose-400/60">
                <Skull className="w-8 h-8 text-rose-400" />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-arcade text-lg sm:text-2xl text-rose-400">
                  ПОРАЖЕНИЕ В ОНЛАЙНЕ (2 : 5)
                </h3>
                <p className="text-xs sm:text-sm text-slate-300">
                  Соперник <strong className="text-white">{opponentName}</strong> забрал банк{' '}
                  <strong className="text-amber-300">{(stake * 2).toLocaleString('ru-RU')} 🪙</strong>.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center font-mono-tabular">
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[11px] text-slate-400">Было</div>
                  <div className="text-sm sm:text-base font-bold text-slate-200 mt-0.5">
                    {balanceBefore.toLocaleString('ru-RU')} 🪙
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400/50">
                  <div className="text-[11px] text-rose-200">Проигрыш</div>
                  <div className="text-sm sm:text-base font-bold text-rose-300 mt-0.5">
                    −{stake.toLocaleString('ru-RU')} 🪙
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/40">
                  <div className="text-[11px] text-amber-200">Осталось</div>
                  <div className="text-sm sm:text-base font-bold text-amber-300 mt-0.5">
                    {balanceAfter.toLocaleString('ru-RU')} 🪙
                  </div>
                </div>
              </div>

              {balanceAfter === 0 && (
                <div className="px-4 py-2.5 rounded-xl bg-rose-950/70 border border-rose-500/60 text-xs sm:text-sm text-rose-200 font-semibold">
                  Все токены проиграны (0 🪙)! Чтобы снова ставить на кон, докупите пакет $10 = 10 000 токенов.
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTokenShop();
                  }}
                  className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-[#140d04] font-bold text-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Coins className="w-4 h-4" />
                  Докупить 10 000 🪙 ($10)
                </button>
                {balanceAfter > 0 && (
                  <button
                    type="button"
                    onClick={() => setPhase('setup')}
                    className="px-4 py-3 rounded-xl border border-rose-400/50 bg-rose-950/40 hover:bg-rose-900/50 text-rose-200 font-semibold text-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Повторить симуляцию
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-3 rounded-xl border border-white/20 hover:bg-white/10 text-slate-200 font-semibold text-sm cursor-pointer"
                >
                  В лобби
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
