import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InGameAvatarThumb } from './PlayerAvatar';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Flame,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Shield,
  ShieldAlert,
  Shuffle,
  Snowflake,
  Sparkles,
  Square,
  Trophy,
  Zap,
} from 'lucide-react';
import { drawModernCourtBackground } from '../game/modernCourtRenderer';
import {
  blurActiveButton,
  isTextInputFocused,
  makeTapButtonProps,
} from '../game/controlHelpers';
import { getNanoSprite } from '../game/nanoBananaThemes';
import { soundEngine } from '../game/soundEngine';
import { useArcadeFullscreen } from '../game/useArcadeFullscreen';
import {
  CpuDifficulty,
  GameMode,
  ModernDesignConfig,
  PlayState,
  VisualTheme,
} from '../types';

interface SnakeArenaProps {
  mode: 'cpu' | 'local2p';
  theme: VisualTheme;
  modernDesign: ModernDesignConfig;
  crtScanlines: boolean;
  winScore: number;
  cpuDifficulty: CpuDifficulty;
  playerName: string;
  onRematchStart?: () => void;
  onRegenerateModernDesign?: () => void;
  onRecordResult?: (result: {
    mode: GameMode;
    cpuDifficulty: CpuDifficulty;
    won: boolean;
    maxRally: number;
    playerScore: number;
    opponentScore: number;
  }) => void;
}

const COLS = 30;
const ROWS = 20;
const CELL = 28;
const W = COLS * CELL; // 840
const H = ROWS * CELL; // 560

interface Pt {
  x: number;
  y: number;
}

interface SnakeEntity {
  id: 'p1' | 'p2';
  body: Pt[];
  dir: Pt;
  nextDir: Pt;
  grow: number;
  alive: boolean;
  ghostUntil: number;
  frozenUntil: number;
}

interface FoodItem {
  x: number;
  y: number;
  kind: 'apple' | 'gold' | 'ice';
}

const DIFF_LABELS: Record<CpuDifficulty, string> = {
  easy: 'Змейка-новичок',
  pro: 'Аркадный соперник',
  master: 'Мастер-перехватчик',
  iigor: 'БОСС И-И-ГОРЬ',
};

export const SnakeArena: React.FC<SnakeArenaProps> = ({
  mode,
  theme,
  modernDesign,
  crtScanlines,
  winScore,
  cpuDifficulty,
  playerName,
  onRematchStart,
  onRegenerateModernDesign,
  onRecordResult,
}) => {
  const isAtari = theme === 'atari';
  const isIgorMode = mode === 'cpu' && cpuDifficulty === 'iigor';
  const { containerRef, isFullscreen, isFullscreenRef, toggleFullscreen, exitFullscreen } =
    useArcadeFullscreen();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modernDesignRef = useRef(modernDesign);
  useEffect(() => {
    modernDesignRef.current = modernDesign;
  }, [modernDesign]);

  const [playState, setPlayState] = useState<PlayState>('idle');
  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [applesEaten, setApplesEaten] = useState(0);
  const [speedPct, setSpeedPct] = useState(100);
  const [winnerSide, setWinnerSide] = useState<'left' | 'right' | null>(null);
  const [callout, setCallout] = useState<string | null>(null);
  const [igorBanner, setIgorBanner] = useState<string | null>(null);
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [shaking, setShaking] = useState(false);

  const playStateRef = useRef<PlayState>('idle');
  const snakesRef = useRef<SnakeEntity[]>([]);
  const foodsRef = useRef<FoodItem[]>([]);
  const wallsRef = useRef<Pt[]>([]);
  const p1ScoreRef = useRef(0);
  const p2ScoreRef = useRef(0);
  const applesEatenRef = useRef(0);
  const stepMsRef = useRef(135);
  const roundEndingRef = useRef(false);
  const trickEnergyRef = useRef(100);
  const resultRecordedRef = useRef(false);

  useEffect(() => {
    playStateRef.current = playState;
  }, [playState]);

  const triggerShake = useCallback(() => {
    if (theme === 'atari' && !isIgorMode) return;
    setShaking(true);
    window.setTimeout(() => setShaking(false), 200);
  }, [theme, isIgorMode]);

  const flashCallout = useCallback(
    (msg: string, shake = false) => {
      setCallout(msg);
      if (shake) triggerShake();
      window.setTimeout(() => setCallout((prev) => (prev === msg ? null : prev)), 1350);
    },
    [triggerShake]
  );

  const flashIgorBanner = useCallback(
    (msg: string) => {
      setIgorBanner(msg);
      triggerShake();
      window.setTimeout(() => setIgorBanner((prev) => (prev === msg ? null : prev)), 2400);
    },
    [triggerShake]
  );

  const spawnFood = useCallback((kind: FoodItem['kind'] = 'apple') => {
    for (let tries = 0; tries < 80; tries++) {
      const x = 1 + Math.floor(Math.random() * (COLS - 2));
      const y = 1 + Math.floor(Math.random() * (ROWS - 2));
      const occupied =
        snakesRef.current.some((s) => s.body.some((seg) => seg.x === x && seg.y === y)) ||
        wallsRef.current.some((w) => w.x === x && w.y === y) ||
        foodsRef.current.some((f) => f.x === x && f.y === y);
      if (!occupied) {
        foodsRef.current.push({ x, y, kind });
        return;
      }
    }
  }, []);

  const initRound = useCallback(() => {
    roundEndingRef.current = false;
    wallsRef.current = [];
    foodsRef.current = [];
    const roundIdx = p1ScoreRef.current + p2ScoreRef.current;
    const baseStep = Math.max(76, 132 - roundIdx * 8);
    stepMsRef.current = baseStep;
    setSpeedPct(Math.round((132 / baseStep) * 100));
    soundEngine.setIntensity(1 + roundIdx * 2);

    snakesRef.current = [
      {
        id: 'p1',
        body: [
          { x: 6, y: 10 },
          { x: 5, y: 10 },
          { x: 4, y: 10 },
          { x: 3, y: 10 },
        ],
        dir: { x: 1, y: 0 },
        nextDir: { x: 1, y: 0 },
        grow: 0,
        alive: true,
        ghostUntil: 0,
        frozenUntil: 0,
      },
      {
        id: 'p2',
        body: [
          { x: COLS - 7, y: 10 },
          { x: COLS - 6, y: 10 },
          { x: COLS - 5, y: 10 },
          { x: COLS - 4, y: 10 },
        ],
        dir: { x: -1, y: 0 },
        nextDir: { x: -1, y: 0 },
        grow: 0,
        alive: true,
        ghostUntil: 0,
        frozenUntil: 0,
      },
    ];
    spawnFood('apple');
    spawnFood('apple');
  }, [spawnFood]);

  const concludeMatch = useCallback(
    (side: 'left' | 'right') => {
      if (playStateRef.current === 'gameover') return;
      playStateRef.current = 'gameover';
      setPlayState('gameover');
      setWinnerSide(side);
      soundEngine.stopMusic();
      const won = side === 'left';
      if (won) {
        soundEngine.playVictory();
        if (isIgorMode) soundEngine.speakRussian('Вы перехитрили змею И-И-горя!', 0.9, 1.0);
      } else {
        soundEngine.playGameOver();
        if (isIgorMode) soundEngine.speakRussian('И-И-горь обвил вас вокруг пальца!', 0.78, 0.94);
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode,
          cpuDifficulty,
          won,
          maxRally: applesEatenRef.current,
          playerScore: p1ScoreRef.current,
          opponentScore: p2ScoreRef.current,
        });
      }
    },
    [mode, cpuDifficulty, isIgorMode, onRecordResult]
  );

  const startGame = useCallback(() => {
    soundEngine.unlock();
    p1ScoreRef.current = 0;
    p2ScoreRef.current = 0;
    applesEatenRef.current = 0;
    trickEnergyRef.current = 100;
    resultRecordedRef.current = false;
    setP1Score(0);
    setP2Score(0);
    setApplesEaten(0);
    setTrickEnergy(100);
    setWinnerSide(null);
    setCallout(null);
    setIgorBanner(null);
    initRound();
    if (isIgorMode) {
      soundEngine.playIgorWarning();
      flashIgorBanner('ВНИМАНИЕ! РЕЖИМ И-И-ГОРЬ: ЛАЗЕРНЫЕ СТЕНЫ И ТУРБО-УСКОРЕНИЕ!');
    }
    playStateRef.current = 'playing';
    setPlayState('playing');
    soundEngine.startMusic();
  }, [initRound, isIgorMode, flashIgorBanner]);

  useEffect(() => {
    soundEngine.stopMusic();
    playStateRef.current = 'idle';
    setPlayState('idle');
    setWinnerSide(null);
    initRound();
  }, [mode, cpuDifficulty, initRound]);

  useEffect(() => () => soundEngine.stopMusic(), []);

  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (trickEnergyRef.current < 100) {
        trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 2.4);
        setTrickEnergy(Math.floor(trickEnergyRef.current));
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [isIgorMode, playState]);

  // Crazy II-Gor Snake Cheats
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (playStateRef.current !== 'playing') return;
      const boss = snakesRef.current[1];
      if (!boss || !boss.alive || Date.now() < boss.frozenUntil) return;
      const roll = Math.random();
      if (roll < 0.42) {
        // Spawn 4 neon laser obstacle blocks in mid-arena
        for (let i = 0; i < 4; i++) {
          const wx = 5 + Math.floor(Math.random() * (COLS - 10));
          const wy = 4 + Math.floor(Math.random() * (ROWS - 8));
          if (!snakesRef.current.some((s) => Math.hypot(s.body[0].x - wx, s.body[0].y - wy) < 4)) {
            wallsRef.current.push({ x: wx, y: wy });
          }
        }
        soundEngine.playTrickSfx('cheat');
        soundEngine.speakRussian('Ставлю лазерные преграды!', 0.84, 1.04);
        flashIgorBanner('И-И-ГОРЬ ПОСТАВИЛ НЕОНОВЫЕ СТЕНЫ НА ПОЛЕ!');
      } else if (roll < 0.75) {
        // Sudden speed surge
        stepMsRef.current = Math.max(62, stepMsRef.current - 16);
        setSpeedPct(Math.round((132 / stepMsRef.current) * 100));
        soundEngine.setIntensity(9);
        soundEngine.playTrickSfx('smash');
        soundEngine.speakRussian('Включаю турбо-скорость!', 0.85, 1.08);
        flashIgorBanner('ТУРБО-РЫВОК И-И-ГОРЯ: СКОРОСТЬ РЕЗКО ВЫРОСЛА!');
      } else {
        // Boss grows longer to block arena
        boss.grow += 4;
        soundEngine.playTrickSfx('teleport');
        soundEngine.speakRussian('Мой хвост длиннее!', 0.84, 1.05);
        flashIgorBanner('И-И-ГОРЬ УДЛИНИЛ СВОЙ ХВОСТ!');
      }
    }, 5800);
    return () => window.clearInterval(id);
  }, [isIgorMode, playState, flashIgorBanner]);

  const triggerPlayerTrick = useCallback(
    (trickId: 1 | 2 | 3 | 4) => {
      if (!isIgorMode || playStateRef.current !== 'playing') return;
      const costs: Record<1 | 2 | 3 | 4, number> = { 1: 25, 2: 30, 3: 35, 4: 40 };
      const cost = costs[trickId];
      if (trickEnergyRef.current < cost) {
        flashCallout(`НУЖНО ${cost}% ЭНЕРГИИ`);
        return;
      }
      trickEnergyRef.current = Math.max(0, trickEnergyRef.current - cost);
      setTrickEnergy(Math.floor(trickEnergyRef.current));
      const p1 = snakesRef.current[0];
      const boss = snakesRef.current[1];

      if (trickId === 1 && p1) {
        p1.ghostUntil = Date.now() + 4500;
        soundEngine.playTrickSfx('shield');
        flashCallout('ПРИЗРАК СКВОЗЬ СТЕНЫ НА 4.5с!', true);
      } else if (trickId === 2 && p1) {
        p1.body = p1.body.slice(0, Math.max(3, Math.floor(p1.body.length * 0.5)));
        wallsRef.current = [];
        soundEngine.playTrickSfx('intercept');
        flashCallout('ХВОСТ УКОРОЧЕН И СТЕНЫ ОЧИЩЕНЫ!', true);
      } else if (trickId === 3 && boss) {
        boss.frozenUntil = Date.now() + 4000;
        soundEngine.playTrickSfx('freeze');
        flashCallout('ЗМЕЯ И-И-ГОРЯ ЗАМОРОЖЕНА НА 4с!', true);
      } else if (trickId === 4) {
        spawnFood('gold');
        spawnFood('gold');
        spawnFood('ice');
        stepMsRef.current = Math.min(130, stepMsRef.current + 18);
        setSpeedPct(Math.round((132 / stepMsRef.current) * 100));
        soundEngine.playPowerup();
        flashCallout('ЗОЛОТЫЕ ЯБЛОКИ + КОНТРОЛЬ СКОРОСТИ!', true);
      }
    },
    [isIgorMode, flashCallout, spawnFood]
  );

  const togglePause = useCallback(() => {
    if (playStateRef.current === 'playing') {
      playStateRef.current = 'paused';
      setPlayState('paused');
      soundEngine.stopMusic();
    } else if (playStateRef.current === 'paused') {
      playStateRef.current = 'playing';
      setPlayState('playing');
      soundEngine.startMusic();
    }
  }, []);

  const stopGame = useCallback(() => {
    soundEngine.stopMusic();
    playStateRef.current = 'idle';
    setPlayState('idle');
    setWinnerSide(null);
    setCallout(null);
    setIgorBanner(null);
    initRound();
  }, [initRound]);

  const queueTurn = useCallback((id: 'p1' | 'p2', dx: number, dy: number) => {
    const s = snakesRef.current.find((sn) => sn.id === id);
    if (!s) return;
    if (s.dir.x === -dx && s.dir.y === -dy) return; // Prevent 180-degree instant suicide
    s.nextDir = { x: dx, y: dy };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTextInputFocused(e.target)) return;
      if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }
      if (e.code === 'Escape' && isFullscreenRef.current) {
        e.preventDefault();
        exitFullscreen();
        return;
      }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (playStateRef.current === 'playing' || playStateRef.current === 'paused') {
          e.preventDefault();
          togglePause();
        }
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'NumpadEnter'].includes(e.code)) {
        e.preventDefault();
        blurActiveButton();
      }
      if (playStateRef.current === 'idle' && (e.code === 'Space' || e.code === 'Enter')) {
        startGame();
        return;
      }
      if (playStateRef.current !== 'playing') return;

      if (e.code === 'KeyW' || (mode !== 'local2p' && e.code === 'ArrowUp')) queueTurn('p1', 0, -1);
      if (e.code === 'KeyS' || (mode !== 'local2p' && e.code === 'ArrowDown')) queueTurn('p1', 0, 1);
      if (e.code === 'KeyA' || (mode !== 'local2p' && e.code === 'ArrowLeft')) queueTurn('p1', -1, 0);
      if (e.code === 'KeyD' || (mode !== 'local2p' && e.code === 'ArrowRight')) queueTurn('p1', 1, 0);

      if (mode === 'local2p') {
        if (e.code === 'ArrowUp') queueTurn('p2', 0, -1);
        if (e.code === 'ArrowDown') queueTurn('p2', 0, 1);
        if (e.code === 'ArrowLeft') queueTurn('p2', -1, 0);
        if (e.code === 'ArrowRight') queueTurn('p2', 1, 0);
      }

      if (e.code === 'Digit1') triggerPlayerTrick(1);
      if (e.code === 'Digit2') triggerPlayerTrick(2);
      if (e.code === 'Digit3') triggerPlayerTrick(3);
      if (e.code === 'Digit4') triggerPlayerTrick(4);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, togglePause, toggleFullscreen, exitFullscreen, isFullscreenRef, queueTurn, triggerPlayerTrick, startGame]);

  // 60fps Snake Render + Fixed-Tick Grid Simulation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTick = performance.now();

    const isBlockedCell = (x: number, y: number): boolean => {
      if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return true;
      if (wallsRef.current.some((w) => w.x === x && w.y === y)) return true;
      return snakesRef.current.some((s) => s.alive && s.body.some((seg) => seg.x === x && seg.y === y));
    };

    const tickSim = (nowMs: number) => {
      if (roundEndingRef.current) return;
      const [p1, p2] = snakesRef.current;
      if (!p1 || !p2) return;

      // CPU AI for P2
      if (mode === 'cpu' && p2.alive && nowMs >= p2.frozenUntil) {
        const head = p2.body[0];
        const targetFood = foodsRef.current[0];
        const dirs = [
          { x: 1, y: 0 },
          { x: -1, y: 0 },
          { x: 0, y: 1 },
          { x: 0, y: -1 },
        ].filter((d) => !(d.x === -p2.dir.x && d.y === -p2.dir.y));

        const safe = dirs.filter((d) => !isBlockedCell(head.x + d.x, head.y + d.y));
        if (safe.length > 0) {
          if (targetFood && Math.random() > (cpuDifficulty === 'easy' ? 0.35 : 0.08)) {
            safe.sort(
              (a, b) =>
                Math.hypot(head.x + a.x - targetFood.x, head.y + a.y - targetFood.y) -
                Math.hypot(head.x + b.x - targetFood.x, head.y + b.y - targetFood.y)
            );
            p2.nextDir = safe[0];
          } else {
            p2.nextDir = safe[Math.floor(Math.random() * safe.length)];
          }
        }
      }

      // Advance both snakes
      for (const s of snakesRef.current) {
        if (!s.alive || nowMs < s.frozenUntil) continue;
        s.dir = { ...s.nextDir };
        let nx = s.body[0].x + s.dir.x;
        let ny = s.body[0].y + s.dir.y;
        const ghost = nowMs < s.ghostUntil;

        if (ghost) {
          nx = (nx + COLS) % COLS;
          ny = (ny + ROWS) % ROWS;
        } else {
          if (isBlockedCell(nx, ny)) {
            s.alive = false;
            soundEngine.playExplosion(true);
            triggerShake();
            continue;
          }
        }

        s.body.unshift({ x: nx, y: ny });

        // Check food eaten
        const fIdx = foodsRef.current.findIndex((f) => f.x === nx && f.y === ny);
        if (fIdx >= 0) {
          const food = foodsRef.current[fIdx];
          foodsRef.current.splice(fIdx, 1);
          s.grow += food.kind === 'gold' ? 2 : 1;
          applesEatenRef.current += 1;
          setApplesEaten(applesEatenRef.current);

          if (food.kind === 'ice') {
            stepMsRef.current = Math.min(138, stepMsRef.current + 14);
            soundEngine.playPowerup();
            if (s.id === 'p1') flashCallout('ЛЁД-СФЕРА: ЗАМЕДЛЕНИЕ СКОРОСТИ!');
          } else if (food.kind === 'gold') {
            stepMsRef.current = Math.max(58, stepMsRef.current - 9);
            soundEngine.playPowerup();
            if (s.id === 'p1') flashCallout('ЗОЛОТОЕ ЯБЛОКО! ТУРБО-УСКОРЕНИЕ!', true);
          } else {
            // Iconic Snake progressive acceleration!
            stepMsRef.current = Math.max(60, stepMsRef.current - 4.5);
            soundEngine.playBrickBreak();
          }
          const pct = Math.round((132 / stepMsRef.current) * 100);
          setSpeedPct(pct);
          soundEngine.setIntensity(Math.min(10, Math.floor((pct - 80) / 14)));

          const nextKind: FoodItem['kind'] =
            Math.random() < 0.2 ? 'gold' : Math.random() < 0.14 ? 'ice' : 'apple';
          spawnFood(nextKind);
        }

        if (s.grow > 0) {
          s.grow -= 1;
        } else {
          s.body.pop();
        }
      }

      // Check round winner
      if (!p1.alive || !p2.alive) {
        roundEndingRef.current = true;
        if (!p1.alive && p2.alive) {
          p2ScoreRef.current += 1;
          setP2Score(p2ScoreRef.current);
          if (p2ScoreRef.current >= winScore) {
            concludeMatch('right');
          } else {
            flashCallout(mode === 'local2p' ? 'РАУНД ЗА ИГРОКОМ 2!' : 'СОПЕРНИК ПЕРЕХВАТИЛ ВАС!', true);
            window.setTimeout(() => {
              if (playStateRef.current === 'playing') initRound();
            }, 1100);
          }
        } else if (p1.alive && !p2.alive) {
          p1ScoreRef.current += 1;
          setP1Score(p1ScoreRef.current);
          if (p1ScoreRef.current >= winScore) {
            concludeMatch('left');
          } else {
            flashCallout('РАУНД ВЫИГРАН!', true);
            window.setTimeout(() => {
              if (playStateRef.current === 'playing') initRound();
            }, 1100);
          }
        } else {
          flashCallout('НИЧЬЯ! НОВЫЙ РАУНД!', true);
          window.setTimeout(() => {
            if (playStateRef.current === 'playing') initRound();
          }, 1100);
        }
      }
    };

    const frame = (nowPerf: number) => {
      const nowMs = Date.now();
      const activeDesign = modernDesignRef.current;

      if (playStateRef.current === 'playing' && nowPerf - lastTick >= stepMsRef.current) {
        lastTick = nowPerf;
        tickSim(nowMs);
      }

      // --- RENDER ---
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(W * dpr) || canvas.height !== Math.floor(H * dpr)) {
        canvas.width = Math.floor(W * dpr);
        canvas.height = Math.floor(H * dpr);
      }
      ctx.save();
      ctx.scale(dpr, dpr);

      const reducedMotion =
        typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (theme === 'atari' && !isIgorMode) {
        ctx.fillStyle = '#0d140c';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(134, 239, 172, 0.08)';
        ctx.lineWidth = 1;
        for (let c = 0; c <= COLS; c++) {
          ctx.beginPath();
          ctx.moveTo(c * CELL, 0);
          ctx.lineTo(c * CELL, H);
          ctx.stroke();
        }
        for (let r = 0; r <= ROWS; r++) {
          ctx.beginPath();
          ctx.moveTo(0, r * CELL);
          ctx.lineTo(W, r * CELL);
          ctx.stroke();
        }
      } else {
        drawModernCourtBackground(ctx, W, H, activeDesign, isIgorMode, nowPerf, reducedMotion);
      }

      // Draw II-Gor Neon Obstacle Walls
      for (const w of wallsRef.current) {
        ctx.save();
        ctx.fillStyle = '#F43F5E';
        ctx.shadowColor = '#F43F5E';
        ctx.shadowBlur = 10;
        ctx.fillRect(w.x * CELL + 3, w.y * CELL + 3, CELL - 6, CELL - 6);
        ctx.restore();
      }

      // Draw Apples & Special Orbs
      for (const f of foodsRef.current) {
        const cx = (f.x + 0.5) * CELL;
        const cy = (f.y + 0.5) * CELL;
        const pulse = 9.5 + Math.sin(nowPerf * 0.012) * 1.8;
        ctx.save();
        const orbImg = theme === 'nano' ? getNanoSprite('orb') : null;
        if (orbImg) {
          ctx.translate(cx, cy);
          ctx.rotate(nowPerf * 0.005);
          ctx.globalCompositeOperation = 'screen';
          const sz = pulse * 3.1;
          ctx.drawImage(orbImg, -sz / 2, -sz / 2, sz, sz);
        } else {
          ctx.fillStyle = f.kind === 'gold' ? '#FACC15' : f.kind === 'ice' ? '#38BDF8' : '#22C55E';
          ctx.shadowColor = ctx.fillStyle as string;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw Snakes
      for (const s of snakesRef.current) {
        if (!s.alive) continue;
        const ghost = nowMs < s.ghostUntil;
        const frozen = nowMs < s.frozenUntil;
        const baseCol = frozen
          ? '#7DD3FC'
          : s.id === 'p1'
            ? theme === 'atari' && !isIgorMode
              ? '#FACC15'
              : activeDesign.leftPaddleColor
            : isIgorMode
              ? '#F43F5E'
              : theme === 'atari'
                ? '#38BDF8'
                : activeDesign.rightPaddleColor;

        ctx.save();
        if (ghost) ctx.globalAlpha = 0.58;
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = baseCol;
          ctx.shadowBlur = 10;
        }
        s.body.forEach((seg, idx) => {
          ctx.fillStyle = idx === 0 ? '#FFFFFF' : baseCol;
          const pad = idx === 0 ? 2 : 3.5;
          ctx.beginPath();
          ctx.roundRect(seg.x * CELL + pad, seg.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, idx === 0 ? 7 : 5);
          ctx.fill();
        });
        ctx.restore();
      }

      if (playStateRef.current === 'paused' || playStateRef.current === 'gameover') {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [mode, theme, cpuDifficulty, isIgorMode, winScore, spawnFood, triggerShake, flashCallout, concludeMatch, initRound]);

  const mutedText = isAtari ? 'text-[#b5a898]' : 'text-slate-400';

  return (
    <div className="w-full space-y-4">
      {!isFullscreen && isIgorMode && igorBanner && (
        <div className="px-4 py-3 rounded-xl bg-rose-950/85 border border-rose-500/70 flex items-center gap-2.5 text-sm font-bold text-amber-300">
          <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
          <span>{igorBanner}</span>
        </div>
      )}

      <div
        ref={containerRef}
        className={`transition-colors duration-300 ${
          isFullscreen
            ? 'fixed inset-0 z-50 w-screen h-dvh p-2 sm:p-4 flex flex-col rounded-none border-0'
            : 'p-3 sm:p-5 rounded-2xl shadow-2xl'
        } ${
          isIgorMode
            ? isFullscreen
              ? 'bg-gradient-to-br from-[#2a1119] via-[#12080f] to-[#24160c]'
              : 'bg-gradient-to-br from-[#2a1119] via-[#1a0d14] to-[#24160c] border-2 border-rose-500/70'
            : isAtari
              ? isFullscreen ? 'atari-woodgrain' : 'atari-woodgrain border-2 border-[#6a482c]'
              : isFullscreen ? '' : 'border'
        }`}
        style={!isAtari && !isIgorMode ? { backgroundColor: modernDesign.cabinetBg, borderColor: modernDesign.cabinetBorder } : undefined}
      >
        <div
          className={`rounded-xl transition-colors duration-300 ${
            isFullscreen ? 'flex-1 min-h-0 flex flex-col justify-between p-2.5 sm:p-4 gap-2.5' : 'p-3 sm:p-5 space-y-4'
          } ${
            isIgorMode ? 'bg-[#120a0f] border border-rose-500/35' : isAtari ? 'bg-[#120e0b] border border-[#3d2f21]' : 'border border-white/10'
          }`}
          style={!isAtari && !isIgorMode ? { backgroundColor: modernDesign.innerBg } : undefined}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm shrink-0">
            <div className="flex flex-wrap items-center gap-3 font-mono-tabular">
              <span className="inline-flex items-center gap-2 font-sans font-bold" style={{ color: isAtari ? '#FCD34D' : modernDesign.leftPaddleColor }}>
                <InGameAvatarThumb
                  name={playerName}
                  ringColor={isAtari ? '#FCD34D' : modernDesign.leftPaddleColor}
                />
                {mode === 'local2p' ? 'Игрок 1 (WASD)' : playerName}
              </span>
              <span className="text-base font-bold">{p1Score} : {p2Score}</span>
              <span className="font-sans font-bold" style={{ color: isIgorMode ? '#FDA4AF' : isAtari ? '#38BDF8' : modernDesign.rightPaddleColor }}>
                {mode === 'local2p' ? 'Игрок 2 (↑↓←→)' : DIFF_LABELS[cpuDifficulty]}
              </span>
              <span className="text-cyan-300">Скорость: {speedPct}%</span>
              <span className={mutedText}>Яблоки: {applesEaten}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
              <span className={mutedText}>До {winScore} побед</span>
              {isFullscreen && !isAtari && !isIgorMode && onRegenerateModernDesign && (
                <button type="button" onClick={onRegenerateModernDesign} className="px-2.5 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-slate-100 flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer">
                  <Shuffle className="w-3.5 h-3.5" style={{ color: modernDesign.accentHex }} />
                  Новый вид
                </button>
              )}
              {(playState === 'playing' || playState === 'paused') && (
                <>
                  <button type="button" onClick={togglePause} className="px-3 py-1.5 rounded-lg border border-white/20 hover:border-amber-400 text-slate-100 flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer">
                    {playState === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    {playState === 'paused' ? 'Продолжить' : 'Пауза'}
                  </button>
                  <button type="button" onClick={stopGame} className="px-3 py-1.5 rounded-lg border border-rose-500/45 bg-rose-950/35 hover:bg-rose-900/50 text-rose-200 flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer" title="Остановить игру">
                    <Square className="w-3 h-3 fill-current" />
                    Стоп
                  </button>
                </>
              )}
              <button type="button" onClick={toggleFullscreen} className="px-3 py-1.5 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 text-slate-100 flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer" title="Во весь экран (клавиша F)">
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                {isFullscreen ? 'Выйти' : 'Во весь экран'}
              </button>
            </div>
          </div>

          {isFullscreen && isIgorMode && igorBanner && (
            <div className="px-3 py-1.5 rounded-lg bg-rose-950/85 border border-rose-500/60 flex items-center gap-2 text-xs font-bold text-amber-300 shrink-0">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{igorBanner}</span>
            </div>
          )}

          <div className={isFullscreen ? 'flex-1 min-h-0 w-full flex items-center justify-center' : 'w-full'}>
            <div
              className={`relative mx-auto aspect-[840/560] overflow-hidden select-none touch-none ${
                isFullscreen ? 'max-h-full max-w-full' : 'w-full max-w-[900px]'
              } ${shaking ? 'animate-board-shake' : ''} ${
                isAtari && !isIgorMode ? 'border-2 border-[#6e553b] bg-[#0d140c]' : 'rounded-xl border border-slate-700/80 bg-[#060a14]'
              }`}
              style={
                isFullscreen
                  ? { width: isIgorMode ? 'min(100%, calc((100dvh - 220px) * 1.5))' : 'min(100%, calc((100dvh - 110px) * 1.5))' }
                  : undefined
              }
            >
              <canvas ref={canvasRef} className="w-full h-full block" aria-label="Змейка Atari Дуэль" />
              {crtScanlines && <div className="pointer-events-none absolute inset-0 crt-scanlines opacity-65" />}

              {callout && playState === 'playing' && (
                <div className="pointer-events-none absolute inset-x-0 top-8 flex justify-center z-20 px-3">
                  <div className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold shadow-lg ${isIgorMode ? 'bg-rose-500 text-white' : 'bg-amber-500 text-[#14100b]'}`}>
                    {callout}
                  </div>
                </div>
              )}

              {playState === 'idle' && (
                <div className="absolute inset-0 z-20 bg-black/78 flex flex-col items-center justify-center p-6 text-center space-y-4">
                  <div
                    className={`text-lg sm:text-2xl font-bold ${isIgorMode ? 'font-arcade text-rose-400' : isAtari ? 'font-arcade text-amber-300' : ''}`}
                    style={!isAtari && !isIgorMode ? { color: modernDesign.accentHex } : undefined}
                  >
                    {isIgorMode ? 'ЗМЕЙКА · РЕЖИМ И-И-ГОРЬ' : 'ЗМЕЙКА ДУЭЛЬ (ATARI 1976)'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#d6cdc1] max-w-md leading-relaxed">
                    {mode === 'local2p'
                      ? 'Дуэль на двоих: Игрок 1 (WASD) против Игрока 2 (Стрелки). Подрезайте соперника! С каждым яблоком скорость растёт!'
                      : 'Собирайте зелёные и золотые яблоки, подрезайте змею-соперника! Голубая сфера замедляет темп, а каждое яблоко ускоряет игру.'}
                  </p>
                  <button
                    type="button"
                    onClick={startGame}
                    className={`px-7 py-3 text-sm font-bold rounded-lg whitespace-nowrap cursor-pointer ${
                      isIgorMode ? 'bg-rose-500 hover:bg-rose-400 text-white' : isAtari ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]' : 'hover:brightness-110'
                    }`}
                    style={!isAtari && !isIgorMode ? { backgroundColor: modernDesign.accentHex, color: modernDesign.accentTextHex } : undefined}
                  >
                    Начать игру
                  </button>
                </div>
              )}

              {playState === 'paused' && (
                <div className="absolute inset-0 z-20 bg-black/75 flex flex-col items-center justify-center gap-4">
                  <div className="text-xl font-bold font-arcade text-amber-300">ПАУЗА</div>
                  <div className="flex gap-3">
                    <button type="button" onClick={togglePause} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-amber-500 text-[#14100b] cursor-pointer">Продолжить</button>
                    <button type="button" onClick={startGame} className="px-4 py-2.5 text-sm font-medium rounded-lg border border-white/25 text-white cursor-pointer">Заново</button>
                  </div>
                </div>
              )}

              {playState === 'gameover' && (
                <div className="absolute inset-0 z-20 bg-black/82 flex flex-col items-center justify-center p-6 text-center space-y-4">
                  <Trophy className="w-10 h-10 text-amber-400" />
                  <div className={`text-lg sm:text-2xl font-bold ${winnerSide === 'left' ? 'text-amber-300' : 'text-rose-300'}`}>
                    {mode === 'local2p'
                      ? winnerSide === 'left' ? 'ПОБЕДИЛ ИГРОК 1!' : 'ПОБЕДИЛ ИГРОК 2!'
                      : winnerSide === 'left' ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ'}
                  </div>
                  <div className="text-sm font-mono-tabular text-[#e0d6c9]">Счёт: {p1Score} : {p2Score}</div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isAtari) onRematchStart?.();
                      startGame();
                    }}
                    className="px-6 py-2.5 text-sm font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14100b] cursor-pointer"
                  >
                    Сыграть реванш
                  </button>
                </div>
              )}
            </div>
          </div>

          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2.5 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm font-bold text-amber-300 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Змеиные финты (клавиши 1–4)
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-rose-200 font-mono-tabular font-semibold">Энергия: {trickEnergy}%</span>
                  <div className="w-32 h-2 bg-black/60 rounded-full overflow-hidden border border-rose-500/40">
                    <div className="h-full bg-gradient-to-r from-rose-500 to-amber-400" style={{ width: `${trickEnergy}%` }} />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 25} onClick={() => triggerPlayerTrick(1)} className="p-2.5 rounded-xl border border-amber-500/50 bg-[#211316] hover:bg-amber-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-amber-300"><span className="flex items-center gap-1"><Shield className="w-3.5 h-3.5" /> [1] Призрак 4.5с</span><span>25%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 30} onClick={() => triggerPlayerTrick(2)} className="p-2.5 rounded-xl border border-purple-500/50 bg-[#1e1326] hover:bg-purple-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-purple-300"><span className="flex items-center gap-1"><Flame className="w-3.5 h-3.5" /> [2] Сброс хвоста</span><span>30%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 35} onClick={() => triggerPlayerTrick(3)} className="p-2.5 rounded-xl border border-cyan-500/50 bg-[#131c29] hover:bg-cyan-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-cyan-300"><span className="flex items-center gap-1"><Snowflake className="w-3.5 h-3.5" /> [3] Заморозка 4с</span><span>35%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 40} onClick={() => triggerPlayerTrick(4)} className="p-2.5 rounded-xl border border-emerald-500/50 bg-[#11201a] hover:bg-emerald-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-emerald-300"><span className="flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> [4] Золотой дождь</span><span>40%</span></div>
                </button>
              </div>
            </div>
          )}

          <div className={`text-xs shrink-0 ${mutedText}`}>
            Управление: WASD / Стрелки (2P: WASD и Стрелки) · Полный экран: F · Пауза: P · Мьют: M
          </div>
        </div>
      </div>

      {/* Mobile Touch D-Pad (instant response, touch-none) */}
      <div className="md:hidden flex items-center justify-center select-none touch-none">
        <div className="grid grid-cols-3 gap-2">
          <div />
          <button type="button" {...makeTapButtonProps(() => queueTurn('p1', 0, -1))} className="w-12 h-12 rounded-lg border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowUp className="w-5 h-5" /></button>
          <div />
          <button type="button" {...makeTapButtonProps(() => queueTurn('p1', -1, 0))} className="w-12 h-12 rounded-lg border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowLeft className="w-5 h-5" /></button>
          <button type="button" {...makeTapButtonProps(() => queueTurn('p1', 0, 1))} className="w-12 h-12 rounded-lg border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowDown className="w-5 h-5" /></button>
          <button type="button" {...makeTapButtonProps(() => queueTurn('p1', 1, 0))} className="w-12 h-12 rounded-lg border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowRight className="w-5 h-5" /></button>
        </div>
      </div>
    </div>
  );
};
