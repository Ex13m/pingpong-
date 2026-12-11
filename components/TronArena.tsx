import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InGameAvatarThumb } from './PlayerAvatar';
import {
  Eraser,
  Flame,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Shield,
  ShieldAlert,
  Shuffle,
  Snowflake,
  Square,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  blurActiveButton,
  isTextInputFocused,
  makeHoldButtonProps,
} from '../game/controlHelpers';
import { drawModernCourtBackground } from '../game/modernCourtRenderer';
import { soundEngine } from '../game/soundEngine';
import { useArcadeFullscreen } from '../game/useArcadeFullscreen';
import {
  CpuDifficulty,
  GameMode,
  ModernDesignConfig,
  PlayState,
  VisualTheme,
} from '../types';

interface TronArenaProps {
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

const W = 960;
const H = 570;
const CELL = 15;
const COLS = W / CELL; // 64
const ROWS = H / CELL; // 38

type Dir = 0 | 1 | 2 | 3; // 0=Up, 1=Right, 2=Down, 3=Left
const DX: Record<Dir, number> = { 0: 0, 1: 1, 2: 0, 3: -1 };
const DY: Record<Dir, number> = { 0: -1, 1: 0, 2: 1, 3: 0 };
const OPPOSITE: Record<Dir, Dir> = { 0: 2, 1: 3, 2: 0, 3: 1 };

interface CycleState {
  gx: number;
  gy: number;
  prevGx: number;
  prevGy: number;
  dir: Dir;
  queuedDir: Dir;
  jumpUntil: number;
  jumpCooldownUntil: number;
  ramUntil: number;
  turboUntil: number;
  alive: boolean;
}

interface Pickup {
  gx: number;
  gy: number;
  kind: 'eraser' | 'turbo';
  spawnedAt: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

function inBounds(gx: number, gy: number): boolean {
  return gx >= 0 && gx < COLS && gy >= 0 && gy < ROWS;
}

export const TronArena: React.FC<TronArenaProps> = ({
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
  const [p1Wins, setP1Wins] = useState(0);
  const [p2Wins, setP2Wins] = useState(0);
  const [score, setScore] = useState(0);
  const [jumpReadyPct, setJumpReadyPct] = useState(100);
  const [callout, setCallout] = useState<string | null>(null);
  const [igorBanner, setIgorBanner] = useState<string | null>(null);
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [shaking, setShaking] = useState(false);

  const playStateRef = useRef<PlayState>('idle');
  const gridRef = useRef<Uint8Array>(new Uint8Array(COLS * ROWS)); // 0=empty, 1=p1, 2=p2/ai, 3=igor glitch wall
  const p1Ref = useRef<CycleState>({
    gx: 10,
    gy: Math.floor(ROWS / 2),
    prevGx: 10,
    prevGy: Math.floor(ROWS / 2),
    dir: 1,
    queuedDir: 1,
    jumpUntil: 0,
    jumpCooldownUntil: 0,
    ramUntil: 0,
    turboUntil: 0,
    alive: true,
  });
  const p2Ref = useRef<CycleState>({
    gx: COLS - 11,
    gy: Math.floor(ROWS / 2),
    prevGx: COLS - 11,
    prevGy: Math.floor(ROWS / 2),
    dir: 3,
    queuedDir: 3,
    jumpUntil: 0,
    jumpCooldownUntil: 0,
    ramUntil: 0,
    turboUntil: 0,
    alive: true,
  });

  const pickupsRef = useRef<Pickup[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const stepAccRef = useRef(0);
  const roundFreezeUntilRef = useRef(0);
  const igorFrozenUntilRef = useRef(0);
  const p1WinsRef = useRef(0);
  const p2WinsRef = useRef(0);
  const scoreRef = useRef(0);
  const stepsSurvivedRef = useRef(0);
  const trickEnergyRef = useRef(100);
  const resultRecordedRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    playStateRef.current = playState;
  }, [playState]);

  const triggerShake = useCallback(() => {
    if (theme === 'atari' && !isIgorMode) return;
    setShaking(true);
    window.setTimeout(() => setShaking(false), 180);
  }, [theme, isIgorMode]);

  const flashCallout = useCallback(
    (msg: string, shake = false) => {
      setCallout(msg);
      if (shake) triggerShake();
      window.setTimeout(() => setCallout((prev) => (prev === msg ? null : prev)), 1400);
    },
    [triggerShake]
  );

  const flashIgorBanner = useCallback(
    (msg: string) => {
      setIgorBanner(msg);
      triggerShake();
      window.setTimeout(() => setIgorBanner((prev) => (prev === msg ? null : prev)), 2500);
    },
    [triggerShake]
  );

  const spawnBurst = useCallback((gx: number, gy: number, color: string, count = 18) => {
    const cx = gx * CELL + CELL * 0.5;
    const cy = gy * CELL + CELL * 0.5;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 220;
      sparksRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        life: 0,
        maxLife: 240 + Math.random() * 260,
        size: 3 + Math.random() * 4,
      });
    }
  }, []);

  const resetRound = useCallback(() => {
    gridRef.current.fill(0);
    const midY = Math.floor(ROWS / 2);
    p1Ref.current = {
      gx: 10,
      gy: midY,
      prevGx: 9,
      prevGy: midY,
      dir: 1,
      queuedDir: 1,
      jumpUntil: 0,
      jumpCooldownUntil: 0,
      ramUntil: 0,
      turboUntil: 0,
      alive: true,
    };
    p2Ref.current = {
      gx: COLS - 11,
      gy: midY,
      prevGx: COLS - 10,
      prevGy: midY,
      dir: 3,
      queuedDir: 3,
      jumpUntil: 0,
      jumpCooldownUntil: 0,
      ramUntil: 0,
      turboUntil: 0,
      alive: true,
    };
    gridRef.current[midY * COLS + 10] = 1;
    gridRef.current[midY * COLS + (COLS - 11)] = 2;
    pickupsRef.current = [];
    stepAccRef.current = 0;
    roundFreezeUntilRef.current = performance.now() + 650;
    setJumpReadyPct(100);
  }, []);

  const concludeMatch = useCallback(
    (p1Won: boolean) => {
      if (playStateRef.current === 'gameover') return;
      playStateRef.current = 'gameover';
      setPlayState('gameover');
      soundEngine.stopMusic();
      if (p1Won) {
        soundEngine.playVictory();
        if (isIgorMode) {
          soundEngine.speakRussian('Не может быть! Ты перерезал мой неоновый след!', 0.9, 1.0);
        }
      } else {
        soundEngine.playGameOver();
        if (isIgorMode) {
          soundEngine.speakRussian('Ха-ха! Мои лазерные стены не пробить!', 0.78, 0.96);
        }
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode,
          cpuDifficulty,
          won: p1Won,
          maxRally: Math.max(stepsSurvivedRef.current, p1WinsRef.current * 15),
          playerScore: scoreRef.current,
          opponentScore: p2WinsRef.current * 250,
        });
      }
    },
    [mode, cpuDifficulty, isIgorMode, onRecordResult]
  );

  const startGame = useCallback(() => {
    soundEngine.unlock();
    p1WinsRef.current = 0;
    p2WinsRef.current = 0;
    scoreRef.current = 0;
    stepsSurvivedRef.current = 0;
    trickEnergyRef.current = 100;
    igorFrozenUntilRef.current = 0;
    resultRecordedRef.current = false;
    sparksRef.current = [];

    setP1Wins(0);
    setP2Wins(0);
    setScore(0);
    setTrickEnergy(100);
    setCallout(null);
    setIgorBanner(null);

    resetRound();

    if (isIgorMode) {
      soundEngine.playIgorWarning();
      flashIgorBanner('ТРОН-БАЙКИ И-И-ГОРЯ: ПРЫГАЙ ЧЕРЕЗ ЛАЗЕРЫ (ПРОБЕЛ) И ЗАГОНЯЙ БОССА В УГОЛ!');
    }
    playStateRef.current = 'playing';
    setPlayState('playing');
    soundEngine.setIntensity(3);
    soundEngine.startMusic();
  }, [isIgorMode, resetRound, flashIgorBanner]);

  useEffect(() => {
    soundEngine.stopMusic();
    playStateRef.current = 'idle';
    setPlayState('idle');
  }, [mode, cpuDifficulty, winScore]);

  useEffect(() => () => soundEngine.stopMusic(), []);

  // Energy regen in II-Gor mode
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

  // II-Gor Boss Chaos Mutations (drops glitch laser barriers on the grid!)
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (playStateRef.current !== 'playing' || Date.now() < igorFrozenUntilRef.current) return;
      const grid = gridRef.current;
      const p1 = p1Ref.current;
      const roll = Math.random();
      if (roll < 0.6) {
        // Drop a short 5-cell glitch wall away from player's immediate nose
        const horiz = Math.random() < 0.5;
        const bx = 8 + Math.floor(Math.random() * (COLS - 16));
        const by = 6 + Math.floor(Math.random() * (ROWS - 12));
        if (Math.hypot(bx - p1.gx, by - p1.gy) > 7) {
          for (let i = -2; i <= 2; i++) {
            const gx = horiz ? bx + i : bx;
            const gy = horiz ? by : by + i;
            if (inBounds(gx, gy) && grid[gy * COLS + gx] === 0) {
              grid[gy * COLS + gx] = 3;
            }
          }
          spawnBurst(bx, by, '#F43F5E', 14);
          soundEngine.playTrickSfx('cheat');
          soundEngine.speakRussian('Лови глюк-стену!', 0.85, 1.04);
          flashIgorBanner('И-И-ГОРЬ СБРОСИЛ ГЛЮК-СТЕНУ! ПРЫГАЙ ЧЕРЕЗ НЕЁ ПРОБЕЛОМ!');
        }
      } else {
        p2Ref.current.jumpUntil = Date.now() + 450;
        soundEngine.playTrickSfx('teleport');
        soundEngine.speakRussian('Оп, перепрыгнул!', 0.88, 1.05);
        flashIgorBanner('И-И-ГОРЬ ИСПОЛЬЗОВАЛ КВАНТОВЫЙ ПРЫЖОК!');
      }
    }, 6800);
    return () => window.clearInterval(id);
  }, [isIgorMode, playState, spawnBurst, flashIgorBanner]);

  const queueTurn = useCallback((player: 1 | 2, nextDir: Dir) => {
    const cycle = player === 1 ? p1Ref.current : p2Ref.current;
    if (OPPOSITE[cycle.dir] !== nextDir) {
      cycle.queuedDir = nextDir;
    }
  }, []);

  const triggerJump = useCallback(
    (player: 1 | 2) => {
      if (playStateRef.current !== 'playing') return;
      const cycle = player === 1 ? p1Ref.current : p2Ref.current;
      const now = Date.now();
      if (now < cycle.jumpCooldownUntil) return;
      cycle.jumpUntil = now + 400;
      cycle.jumpCooldownUntil = now + 2400;
      soundEngine.playCurveSlice(1.4);
      spawnBurst(cycle.gx, cycle.gy, player === 1 ? '#FACC15' : '#38BDF8', 12);
      if (player === 1) {
        setJumpReadyPct(0);
      }
    },
    [spawnBurst]
  );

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
      const now = Date.now();

      if (trickId === 1) {
        const grid = gridRef.current;
        for (let i = 0; i < grid.length; i++) {
          if (grid[i] === 2 || grid[i] === 3) grid[i] = 0;
        }
        soundEngine.playTrickSfx('shield');
        flashCallout('ЛАЗЕРНЫЙ ЛАСТИК СТЁР СТЕНЫ И-И-ГОРЯ!', true);
      } else if (trickId === 2) {
        p1Ref.current.jumpUntil = now + 1300;
        p1Ref.current.jumpCooldownUntil = now + 1300;
        soundEngine.playCurveSlice(2.0);
        flashCallout('МЕГА-ПРЫЖОК НАД ВСЕМИ ЛАЗЕРАМИ!', true);
      } else if (trickId === 3) {
        igorFrozenUntilRef.current = now + 3200;
        soundEngine.playTrickSfx('freeze');
        flashCallout('И-И-ГОРЬ ЗАМОРОЖЕН НА 3 СЕКУНДЫ!', true);
      } else if (trickId === 4) {
        p1Ref.current.ramUntil = now + 3800;
        soundEngine.playTrickSfx('smash');
        flashCallout('ЩИТ-ТАРАН! ПРОБИВАЙ ЛЮБЫЕ СТЕНЫ!', true);
      }
    },
    [isIgorMode, flashCallout]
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
    setCallout(null);
    setIgorBanner(null);
  }, []);

  // Keyboard bindings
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
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'NumpadEnter'].includes(
          e.code
        )
      ) {
        e.preventDefault();
        blurActiveButton();
      }

      if (playStateRef.current === 'idle' && (e.code === 'Space' || e.code === 'Enter')) {
        startGame();
        return;
      }
      if (playStateRef.current !== 'playing') return;

      // Player 1
      if (e.code === 'KeyW' || (mode !== 'local2p' && e.code === 'ArrowUp')) queueTurn(1, 0);
      if (e.code === 'KeyD' || (mode !== 'local2p' && e.code === 'ArrowRight')) queueTurn(1, 1);
      if (e.code === 'KeyS' || (mode !== 'local2p' && e.code === 'ArrowDown')) queueTurn(1, 2);
      if (e.code === 'KeyA' || (mode !== 'local2p' && e.code === 'ArrowLeft')) queueTurn(1, 3);
      if (e.code === 'Space' || e.code === 'ShiftLeft') triggerJump(1);

      // Player 2 (local2p)
      if (mode === 'local2p') {
        if (e.code === 'ArrowUp') queueTurn(2, 0);
        if (e.code === 'ArrowRight') queueTurn(2, 1);
        if (e.code === 'ArrowDown') queueTurn(2, 2);
        if (e.code === 'ArrowLeft') queueTurn(2, 3);
        if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'ShiftRight') {
          triggerJump(2);
        }
      }

      if (e.code === 'Digit1') triggerPlayerTrick(1);
      if (e.code === 'Digit2') triggerPlayerTrick(2);
      if (e.code === 'Digit3') triggerPlayerTrick(3);
      if (e.code === 'Digit4') triggerPlayerTrick(4);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    mode,
    queueTurn,
    triggerJump,
    triggerPlayerTrick,
    togglePause,
    toggleFullscreen,
    exitFullscreen,
    isFullscreenRef,
    startGame,
  ]);

  // Main Game Loop (smooth interpolation + crisp grid logic)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const countOpenSpace = (startX: number, startY: number, maxVisit: number): number => {
      const grid = gridRef.current;
      const visited = new Uint8Array(COLS * ROWS);
      const qx: number[] = [startX];
      const qy: number[] = [startY];
      visited[startY * COLS + startX] = 1;
      let count = 0;
      let head = 0;
      while (head < qx.length && count < maxVisit) {
        const cx = qx[head];
        const cy = qy[head];
        head++;
        count++;
        for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
          const nx = cx + DX[d];
          const ny = cy + DY[d];
          if (inBounds(nx, ny)) {
            const idx = ny * COLS + nx;
            if (!visited[idx] && grid[idx] === 0) {
              visited[idx] = 1;
              qx.push(nx);
              qy.push(ny);
            }
          }
        }
      }
      return count;
    };

    const chooseAiDirection = (ai: CycleState, nowMs: number) => {
      const grid = gridRef.current;
      const candidates: Dir[] = ([0, 1, 2, 3] as Dir[]).filter((d) => d !== OPPOSITE[ai.dir]);
      const p1 = p1Ref.current;
      const lookDepth =
        cpuDifficulty === 'easy' ? 14 : cpuDifficulty === 'pro' ? 35 : 70;

      let bestDir = ai.dir;
      let bestScore = -99999;

      for (const d of candidates) {
        const nx = ai.gx + DX[d];
        const ny = ai.gy + DY[d];
        if (!inBounds(nx, ny)) continue;
        const blocked = grid[ny * COLS + nx] !== 0;
        if (blocked && nowMs >= ai.jumpUntil) continue;

        let sc = countOpenSpace(nx, ny, lookDepth) * 3;
        // Prefer staying straight slightly for clean Atari lines
        if (d === ai.dir) sc += 5;
        // Aggressive intercept in Pro/Master/Igor
        if (cpuDifficulty !== 'easy') {
          const distToP1 = Math.hypot(nx - (p1.gx + DX[p1.dir] * 4), ny - (p1.gy + DY[p1.dir] * 4));
          sc -= distToP1 * (cpuDifficulty === 'iigor' ? 1.15 : 0.65);
        } else {
          sc += (Math.random() - 0.5) * 14;
        }
        if (sc > bestScore) {
          bestScore = sc;
          bestDir = d;
        }
      }

      // If cornered on Master/Igor, try jumping over the wall!
      if (bestScore < -50000 && (cpuDifficulty === 'master' || cpuDifficulty === 'iigor')) {
        if (nowMs >= ai.jumpCooldownUntil) {
          const nx = ai.gx + DX[ai.dir];
          const ny = ai.gy + DY[ai.dir];
          if (inBounds(nx, ny)) {
            ai.jumpUntil = nowMs + 380;
            ai.jumpCooldownUntil = nowMs + 2800;
            soundEngine.playCurveSlice(1.3);
          }
        }
      }
      ai.queuedDir = bestDir;
    };

    const stepSimulation = (nowMs: number) => {
      const grid = gridRef.current;
      const p1 = p1Ref.current;
      const p2 = p2Ref.current;

      // Randomly spawn helpful pickups on open tiles (max 2)
      if (pickupsRef.current.length < 2 && Math.random() < 0.018) {
        const gx = 5 + Math.floor(Math.random() * (COLS - 10));
        const gy = 5 + Math.floor(Math.random() * (ROWS - 10));
        if (grid[gy * COLS + gx] === 0) {
          pickupsRef.current.push({
            gx,
            gy,
            kind: Math.random() < 0.55 ? 'eraser' : 'turbo',
            spawnedAt: nowMs,
          });
        }
      }

      const advanceCycle = (cycle: CycleState, ownerId: 1 | 2, frozen: boolean) => {
        cycle.prevGx = cycle.gx;
        cycle.prevGy = cycle.gy;
        if (frozen) return;
        cycle.dir = cycle.queuedDir;
        const nx = cycle.gx + DX[cycle.dir];
        const ny = cycle.gy + DY[cycle.dir];
        if (!inBounds(nx, ny)) {
          cycle.alive = false;
          return;
        }
        const cell = grid[ny * COLS + nx];
        const jumping = nowMs < cycle.jumpUntil;
        const ramming = nowMs < cycle.ramUntil;
        if (cell !== 0 && !jumping) {
          if (ramming) {
            grid[ny * COLS + nx] = ownerId;
            spawnBurst(nx, ny, '#FACC15', 8);
          } else {
            cycle.alive = false;
            return;
          }
        }
        cycle.gx = nx;
        cycle.gy = ny;
        if (!jumping) {
          grid[ny * COLS + nx] = ownerId;
        }

        // Check pickup collection
        const idx = pickupsRef.current.findIndex((p) => p.gx === nx && p.gy === ny);
        if (idx >= 0) {
          const picked = pickupsRef.current[idx];
          pickupsRef.current.splice(idx, 1);
          soundEngine.playPowerup();
          if (picked.kind === 'eraser') {
            const enemyId = ownerId === 1 ? 2 : 1;
            for (let k = 0; k < grid.length; k++) {
              if ((grid[k] === enemyId || grid[k] === 3) && Math.random() < 0.55) {
                grid[k] = 0;
              }
            }
            spawnBurst(nx, ny, '#34D399', 20);
            if (ownerId === 1) {
              scoreRef.current += 150;
              setScore(scoreRef.current);
              flashCallout('ЛАСТИК СТЁР ПОЛОВИНУ СТЕН СОПЕРНИКА! +150');
            }
          } else {
            cycle.jumpCooldownUntil = 0;
            spawnBurst(nx, ny, '#FACC15', 16);
            if (ownerId === 1) {
              scoreRef.current += 120;
              setScore(scoreRef.current);
              setJumpReadyPct(100);
              flashCallout('ЗАРЯД ПРЫЖКА ВОССТАНОВЛЕН! +120');
            }
          }
        }
      };

      if (mode === 'cpu' && nowMs >= igorFrozenUntilRef.current) {
        chooseAiDirection(p2, nowMs);
      }

      advanceCycle(p1, 1, false);
      advanceCycle(p2, 2, mode === 'cpu' && nowMs < igorFrozenUntilRef.current);

      // Head-on collision check
      if (
        p1.alive &&
        p2.alive &&
        p1.gx === p2.gx &&
        p1.gy === p2.gy &&
        nowMs >= p1.jumpUntil &&
        nowMs >= p2.jumpUntil
      ) {
        p1.alive = false;
        p2.alive = false;
      }

      if (p1.alive && p2.alive) {
        stepsSurvivedRef.current += 1;
        scoreRef.current += 5;
        setScore(scoreRef.current);
        return;
      }

      // Round ended!
      if (!p1.alive) spawnBurst(p1.gx, p1.gy, '#F59E0B', 28);
      if (!p2.alive) spawnBurst(p2.gx, p2.gy, '#38BDF8', 28);

      if (p1.alive && !p2.alive) {
        p1WinsRef.current += 1;
        scoreRef.current += isIgorMode ? 450 : 300;
        setP1Wins(p1WinsRef.current);
        setScore(scoreRef.current);
        soundEngine.playScore(true);
        flashCallout(
          mode === 'local2p' ? 'ИГРОК 1 ПОДРЕЗАЛ СОПЕРНИКА!' : 'РАУНД ЗА ТОБОЙ! +300',
          true
        );
        if (p1WinsRef.current >= winScore) {
          concludeMatch(true);
        } else {
          resetRound();
        }
      } else if (!p1.alive && p2.alive) {
        p2WinsRef.current += 1;
        setP2Wins(p2WinsRef.current);
        soundEngine.playScore(false);
        flashCallout(
          mode === 'local2p'
            ? 'ИГРОК 2 ПОДРЕЗАЛ СОПЕРНИКА!'
            : isIgorMode
              ? 'И-И-ГОРЬ ЗАГНАЛ ТЕБЯ В ЛОВУШКУ!'
              : 'ИИ ВЗЯЛ РАУНД!',
          true
        );
        if (p2WinsRef.current >= winScore) {
          concludeMatch(false);
        } else {
          resetRound();
        }
      } else {
        soundEngine.playWallBounce();
        flashCallout('ЛОБОВОЙ ТАРАН — НИЧЬЯ!', true);
        resetRound();
      }
    };

    const frame = (nowPerf: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowPerf - lastTs) / 1000));
      lastTs = nowPerf;
      const nowMs = Date.now();
      const activeDesign = modernDesignRef.current;

      // Update jump cooldown meter smoothly
      if (playStateRef.current === 'playing') {
        const rem = Math.max(0, p1Ref.current.jumpCooldownUntil - nowMs);
        const pct = Math.min(100, Math.round((1 - rem / 2400) * 100));
        setJumpReadyPct(pct);

        if (nowPerf >= roundFreezeUntilRef.current) {
          const stepInterval =
            cpuDifficulty === 'easy'
              ? 0.088
              : cpuDifficulty === 'pro'
                ? 0.072
                : cpuDifficulty === 'master'
                  ? 0.06
                  : 0.064;
          stepAccRef.current += dt;
          while (stepAccRef.current >= stepInterval && playStateRef.current === 'playing') {
            stepAccRef.current -= stepInterval;
            stepSimulation(nowMs);
            if (nowPerf < roundFreezeUntilRef.current) break;
          }
        }
      }

      // Render Canvas
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(W * dpr) || canvas.height !== Math.floor(H * dpr)) {
        canvas.width = Math.floor(W * dpr);
        canvas.height = Math.floor(H * dpr);
      }
      ctx.save();
      ctx.scale(dpr, dpr);

      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (theme === 'atari') {
        ctx.fillStyle = isIgorMode ? '#14090b' : '#090807';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, activeDesign, isIgorMode, nowPerf, reducedMotion);
        if (theme !== 'nano') {
          ctx.fillStyle = 'rgba(4, 7, 15, 0.24)';
          ctx.fillRect(0, 0, W, H);
        }
      }

      // Crisp Atari Vector Grid
      ctx.save();
      ctx.strokeStyle = isIgorMode
        ? 'rgba(244, 63, 94, 0.12)'
        : theme === 'atari'
          ? 'rgba(245, 158, 11, 0.09)'
          : activeDesign.gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= W; x += CELL * 2) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
      }
      for (let y = 0; y <= H; y += CELL * 2) {
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
      }
      ctx.stroke();
      ctx.restore();

      const p1Color = theme === 'atari' && !isIgorMode ? '#FBBF24' : activeDesign.leftPaddleColor;
      const p2Color = isIgorMode
        ? '#FB7185'
        : theme === 'atari'
          ? '#38BDF8'
          : activeDesign.rightPaddleColor;

      // Render Laser Trail Walls
      const grid = gridRef.current;
      for (let gy = 0; gy < ROWS; gy++) {
        for (let gx = 0; gx < COLS; gx++) {
          const v = grid[gy * COLS + gx];
          if (v === 0) continue;
          const x = gx * CELL;
          const y = gy * CELL;
          ctx.fillStyle = v === 1 ? p1Color : v === 2 ? p2Color : '#F43F5E';
          ctx.fillRect(x + 2, y + 2, CELL - 4, CELL - 4);
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fillRect(x + 5, y + 5, CELL - 10, CELL - 10);
        }
      }

      // Render Pickups
      for (const pk of pickupsRef.current) {
        const cx = pk.gx * CELL + CELL * 0.5;
        const cy = pk.gy * CELL + CELL * 0.5;
        const pulse = 1 + Math.sin(nowPerf * 0.008) * 0.16;
        ctx.save();
        ctx.fillStyle = pk.kind === 'eraser' ? '#34D399' : '#FACC15';
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(cx, cy, 6.5 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pk.kind === 'eraser' ? '✕' : '⚡', cx, cy + 0.5);
        ctx.restore();
      }

      // Render Light-Cycles (with jump altitude shadow & ram shield!)
      const drawCycle = (cycle: CycleState, color: string, label: string, frozen: boolean) => {
        const cx = cycle.gx * CELL + CELL * 0.5;
        const cy = cycle.gy * CELL + CELL * 0.5;
        const jumping = nowMs < cycle.jumpUntil;
        const ramming = nowMs < cycle.ramUntil;
        const scale = jumping ? 1.55 : 1.0;

        ctx.save();
        if (jumping) {
          // Ground shadow below airborne bike
          ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
          ctx.beginPath();
          ctx.ellipse(cx + 4, cy + 8, 9, 5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.translate(cx, cy - (jumping ? 6 : 0));
        ctx.scale(scale, scale);

        if (ramming) {
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = frozen ? '#38BDF8' : jumping ? '#FEF08A' : '#FFFFFF';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = color;
          ctx.shadowBlur = jumping ? 20 : 14;
        }
        ctx.fillRect(-6, -6, 12, 12);
        ctx.strokeRect(-7, -7, 14, 14);

        // Direction nose indicator
        ctx.fillStyle = color;
        ctx.fillRect(DX[cycle.dir] * 6 - 2, DY[cycle.dir] * 6 - 2, 4, 4);
        ctx.restore();

        ctx.save();
        ctx.fillStyle = color;
        ctx.font = 'bold 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, cx, cy - 13);
        ctx.restore();
      };

      if (playStateRef.current !== 'idle') {
        drawCycle(p1Ref.current, p1Color, mode === 'local2p' ? 'P1' : 'ТЫ', false);
        drawCycle(
          p2Ref.current,
          p2Color,
          mode === 'local2p' ? 'P2' : isIgorMode ? 'И-И-ГОРЬ' : 'ИИ',
          mode === 'cpu' && nowMs < igorFrozenUntilRef.current
        );
      }

      // Sparks
      const aliveSparks: Spark[] = [];
      for (const s of sparksRef.current) {
        s.life += dt * 1000;
        if (s.life < s.maxLife) {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          ctx.save();
          ctx.globalAlpha = 1 - s.life / s.maxLife;
          ctx.fillStyle = s.color;
          ctx.fillRect(s.x - s.size * 0.5, s.y - s.size * 0.5, s.size, s.size);
          ctx.restore();
          aliveSparks.push(s);
        }
      }
      sparksRef.current = aliveSparks;

      if (playStateRef.current === 'paused' || playStateRef.current === 'gameover') {
        ctx.fillStyle = 'rgba(0,0,0,0.58)';
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [
    mode,
    theme,
    isIgorMode,
    cpuDifficulty,
    winScore,
    resetRound,
    spawnBurst,
    flashCallout,
    concludeMatch,
  ]);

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
              ? isFullscreen
                ? 'atari-woodgrain'
                : 'atari-woodgrain border-2 border-[#6a482c]'
              : isFullscreen
                ? ''
                : 'border'
        }`}
        style={
          !isAtari && !isIgorMode
            ? { backgroundColor: modernDesign.cabinetBg, borderColor: modernDesign.cabinetBorder }
            : undefined
        }
      >
        <div
          className={`rounded-xl transition-colors duration-300 ${
            isFullscreen
              ? 'flex-1 min-h-0 flex flex-col justify-between p-2.5 sm:p-4 gap-2.5'
              : 'p-3 sm:p-5 space-y-4'
          } ${
            isIgorMode
              ? 'bg-[#120a0f] border border-rose-500/35'
              : isAtari
                ? 'bg-[#120e0b] border border-[#3d2f21]'
                : 'border border-white/10'
          }`}
          style={!isAtari && !isIgorMode ? { backgroundColor: modernDesign.innerBg } : undefined}
        >
          {/* Compact Top HUD */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm shrink-0">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 font-mono-tabular">
              <span
                className="inline-flex items-center gap-2 font-sans font-bold"
                style={{ color: isAtari ? '#FCD34D' : modernDesign.leftPaddleColor }}
              >
                <InGameAvatarThumb
                  name={playerName}
                  ringColor={isAtari ? '#FCD34D' : modernDesign.leftPaddleColor}
                />
                {playerName}
              </span>
              <span className="text-base font-bold text-white">
                {p1Wins} : {p2Wins}
              </span>
              <span className="text-xs text-slate-400">до {winScore}</span>
              <span>
                Очки: <strong className="text-amber-300">{score}</strong>
              </span>
              <span>
                Прыжок:{' '}
                <strong className={jumpReadyPct >= 100 ? 'text-emerald-300' : 'text-slate-400'}>
                  {jumpReadyPct >= 100 ? 'ГОТОВ' : `${jumpReadyPct}%`}
                </strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {isFullscreen && !isAtari && !isIgorMode && onRegenerateModernDesign && (
                <button
                  type="button"
                  onClick={onRegenerateModernDesign}
                  className="px-2.5 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-slate-100 flex items-center gap-1.5 font-semibold whitespace-nowrap cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" style={{ color: modernDesign.accentHex }} />
                  Новый вид
                </button>
              )}
              {(playState === 'playing' || playState === 'paused') && (
                <>
                  <button
                    type="button"
                    onClick={togglePause}
                    className="px-3 py-1.5 rounded-lg border border-white/20 hover:border-amber-400 text-slate-100 flex items-center gap-1.5 font-semibold whitespace-nowrap cursor-pointer"
                  >
                    {playState === 'paused' ? (
                      <Play className="w-3.5 h-3.5" />
                    ) : (
                      <Pause className="w-3.5 h-3.5" />
                    )}
                    {playState === 'paused' ? 'Продолжить' : 'Пауза'}
                  </button>
                  <button
                    type="button"
                    onClick={stopGame}
                    className="px-3 py-1.5 rounded-lg border border-rose-500/45 bg-rose-950/35 hover:bg-rose-900/50 text-rose-200 flex items-center gap-1.5 font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    Стоп
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={toggleFullscreen}
                className="px-3 py-1.5 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 text-slate-100 flex items-center gap-1.5 font-semibold whitespace-nowrap cursor-pointer"
                title="Во весь экран (F)"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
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

          {/* Tron Grid Viewport */}
          <div
            className={
              isFullscreen ? 'flex-1 min-h-0 w-full flex items-center justify-center' : 'w-full'
            }
          >
            <div
              className={`relative mx-auto aspect-[960/570] overflow-hidden select-none touch-none ${
                isFullscreen ? 'max-h-full max-w-full' : 'w-full max-w-[960px]'
              } ${shaking ? 'animate-board-shake' : ''} ${
                isAtari && !isIgorMode
                  ? 'border-2 border-[#6e553b] bg-[#090807]'
                  : 'rounded-xl border border-slate-700/80 bg-[#050812]'
              }`}
              style={
                isFullscreen
                  ? {
                      width: isIgorMode
                        ? 'min(100%, calc((100dvh - 220px) * 1.684))'
                        : 'min(100%, calc((100dvh - 110px) * 1.684))',
                    }
                  : undefined
              }
              onTouchStart={(e) => {
                if (e.touches.length === 1) {
                  touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
                }
              }}
              onTouchEnd={(e) => {
                const start = touchStartRef.current;
                touchStartRef.current = null;
                if (!start || e.changedTouches.length === 0) return;
                const dx = e.changedTouches[0].clientX - start.x;
                const dy = e.changedTouches[0].clientY - start.y;
                if (Math.hypot(dx, dy) < 18) {
                  triggerJump(1);
                  return;
                }
                if (Math.abs(dx) > Math.abs(dy)) {
                  queueTurn(1, dx > 0 ? 1 : 3);
                } else {
                  queueTurn(1, dy > 0 ? 2 : 0);
                }
              }}
            >
              <canvas
                ref={canvasRef}
                className="w-full h-full block"
                aria-label="Трон-Байки И-И-горя"
              />
              {crtScanlines && (
                <div className="pointer-events-none absolute inset-0 crt-scanlines opacity-65" />
              )}

              {callout && playState === 'playing' && (
                <div className="pointer-events-none absolute inset-x-0 top-7 flex justify-center z-20 px-3">
                  <div
                    className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold shadow-lg ${
                      isIgorMode ? 'bg-rose-500 text-white' : 'bg-amber-500 text-[#14100b]'
                    }`}
                  >
                    {callout}
                  </div>
                </div>
              )}

              {playState === 'idle' && (
                <div className="absolute inset-0 z-20 bg-black/78 flex flex-col items-center justify-center p-5 text-center space-y-4">
                  <div
                    className={`text-base sm:text-2xl font-bold ${
                      isIgorMode
                        ? 'font-arcade text-rose-400'
                        : isAtari
                          ? 'font-arcade text-amber-300'
                          : ''
                    }`}
                    style={!isAtari && !isIgorMode ? { color: modernDesign.accentHex } : undefined}
                  >
                    {isIgorMode ? 'ТРОН-БАЙКИ · БОСС И-И-ГОРЬ' : 'ТРОН-БАЙКИ И-И-ГОРЯ (1982)'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#e0d7ca] max-w-lg leading-relaxed">
                    {mode === 'local2p'
                      ? 'P1: W A S D + Пробел (прыжок) · P2: Стрелки + Enter (прыжок). Подрежь соперника своим лазерным следом и перепрыгивай чужие стены!'
                      : 'Неоновая гонка на выживание от И-И-горя! Оставляй лазерный след, загоняй соперника в ловушку и жми Пробел, чтобы перепрыгивать через стены!'}
                  </p>
                  <button
                    type="button"
                    onClick={startGame}
                    className={`px-7 py-3 text-sm font-bold rounded-lg whitespace-nowrap cursor-pointer ${
                      isIgorMode
                        ? 'bg-rose-500 hover:bg-rose-400 text-white'
                        : isAtari
                          ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                          : 'hover:brightness-110'
                    }`}
                    style={
                      !isAtari && !isIgorMode
                        ? {
                            backgroundColor: modernDesign.accentHex,
                            color: modernDesign.accentTextHex,
                          }
                        : undefined
                    }
                  >
                    Запустить байки
                  </button>
                </div>
              )}

              {playState === 'paused' && (
                <div className="absolute inset-0 z-20 bg-black/75 flex flex-col items-center justify-center gap-4">
                  <div className="text-xl font-bold font-arcade text-amber-300">ПАУЗА</div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={togglePause}
                      className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-amber-500 text-[#14100b] cursor-pointer"
                    >
                      Продолжить
                    </button>
                    <button
                      type="button"
                      onClick={startGame}
                      className="px-4 py-2.5 text-sm font-medium rounded-lg border border-white/25 text-white cursor-pointer"
                    >
                      Заново
                    </button>
                  </div>
                </div>
              )}

              {playState === 'gameover' && (
                <div className="absolute inset-0 z-20 bg-black/82 flex flex-col items-center justify-center p-6 text-center space-y-4">
                  <Trophy className="w-10 h-10 text-amber-400" />
                  <div
                    className={`text-lg sm:text-2xl font-bold ${
                      p1Wins >= winScore ? 'text-amber-300' : 'text-rose-300'
                    }`}
                  >
                    {p1Wins >= winScore
                      ? mode === 'local2p'
                        ? 'ПОБЕДИЛ ИГРОК 1!'
                        : 'ПОЛИГОН ЗАЧИЩЕН!'
                      : mode === 'local2p'
                        ? 'ПОБЕДИЛ ИГРОК 2!'
                        : 'БАЙК РАЗБИТ'}
                  </div>
                  <div className="text-sm font-mono-tabular text-[#e0d6c9]">
                    Счёт раундов: {p1Wins} : {p2Wins} · Очки: {score}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isAtari) onRematchStart?.();
                      startGame();
                    }}
                    className="px-6 py-2.5 text-sm font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14100b] cursor-pointer"
                  >
                    Сыграть ещё
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* II-Gor Boss Mode Tricks (Keys 1-4) */}
          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2.5 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm font-bold text-amber-300 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Финты Трон-полигона И-И-горя (1–4)
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-rose-200 font-mono-tabular font-semibold">
                    Энергия: {trickEnergy}%
                  </span>
                  <div className="w-32 h-2 bg-black/60 rounded-full overflow-hidden border border-rose-500/40">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-amber-400"
                      style={{ width: `${trickEnergy}%` }}
                    />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  disabled={playState !== 'playing' || trickEnergy < 25}
                  onClick={() => triggerPlayerTrick(1)}
                  className="p-2.5 rounded-xl border border-emerald-500/50 bg-[#11201a] hover:bg-emerald-500/15 disabled:opacity-40 text-left cursor-pointer"
                >
                  <div className="flex justify-between text-xs font-bold text-emerald-300">
                    <span className="flex items-center gap-1">
                      <Eraser className="w-3.5 h-3.5" /> [1] Ластик стен
                    </span>
                    <span>25%</span>
                  </div>
                </button>
                <button
                  type="button"
                  disabled={playState !== 'playing' || trickEnergy < 30}
                  onClick={() => triggerPlayerTrick(2)}
                  className="p-2.5 rounded-xl border border-amber-500/50 bg-[#211316] hover:bg-amber-500/15 disabled:opacity-40 text-left cursor-pointer"
                >
                  <div className="flex justify-between text-xs font-bold text-amber-300">
                    <span className="flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" /> [2] Мега-прыжок
                    </span>
                    <span>30%</span>
                  </div>
                </button>
                <button
                  type="button"
                  disabled={playState !== 'playing' || trickEnergy < 35}
                  onClick={() => triggerPlayerTrick(3)}
                  className="p-2.5 rounded-xl border border-cyan-500/50 bg-[#131c29] hover:bg-cyan-500/15 disabled:opacity-40 text-left cursor-pointer"
                >
                  <div className="flex justify-between text-xs font-bold text-cyan-300">
                    <span className="flex items-center gap-1">
                      <Snowflake className="w-3.5 h-3.5" /> [3] Лёд боссу
                    </span>
                    <span>35%</span>
                  </div>
                </button>
                <button
                  type="button"
                  disabled={playState !== 'playing' || trickEnergy < 40}
                  onClick={() => triggerPlayerTrick(4)}
                  className="p-2.5 rounded-xl border border-rose-500/50 bg-[#241510] hover:bg-rose-500/15 disabled:opacity-40 text-left cursor-pointer"
                >
                  <div className="flex justify-between text-xs font-bold text-rose-300">
                    <span className="flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5" /> [4] Щит-таран
                    </span>
                    <span>40%</span>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Controls Hint + Mobile Tactile Pad */}
          {!isFullscreen && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
              <p className={mutedText}>
                {mode === 'local2p'
                  ? 'P1: WASD + Пробел (прыжок) · P2: Стрелки + Enter (прыжок)'
                  : 'WASD / Стрелки или свайп — поворот · Пробел / тап — прыжок через лазерные стены!'}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  {...makeHoldButtonProps((down) => down && queueTurn(1, 3))}
                  className="min-w-[40px] min-h-[40px] rounded-lg border border-white/15 bg-white/5 text-white font-bold cursor-pointer"
                >
                  ←
                </button>
                <button
                  type="button"
                  {...makeHoldButtonProps((down) => down && queueTurn(1, 0))}
                  className="min-w-[40px] min-h-[40px] rounded-lg border border-white/15 bg-white/5 text-white font-bold cursor-pointer"
                >
                  ↑
                </button>
                <button
                  type="button"
                  {...makeHoldButtonProps((down) => down && queueTurn(1, 2))}
                  className="min-w-[40px] min-h-[40px] rounded-lg border border-white/15 bg-white/5 text-white font-bold cursor-pointer"
                >
                  ↓
                </button>
                <button
                  type="button"
                  {...makeHoldButtonProps((down) => down && queueTurn(1, 1))}
                  className="min-w-[40px] min-h-[40px] rounded-lg border border-white/15 bg-white/5 text-white font-bold cursor-pointer"
                >
                  →
                </button>
                <button
                  type="button"
                  onClick={() => triggerJump(1)}
                  className={`min-h-[40px] px-3.5 rounded-lg border font-bold text-xs whitespace-nowrap cursor-pointer ${
                    jumpReadyPct >= 100
                      ? 'bg-amber-500 border-amber-300 text-[#14100b]'
                      : 'bg-white/5 border-white/15 text-slate-400'
                  }`}
                >
                  ⚡ Прыжок
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
