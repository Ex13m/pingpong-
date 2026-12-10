import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InGameAvatarThumb } from './PlayerAvatar';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Crosshair,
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
import { drawModernCourtBackground } from '../game/modernCourtRenderer';
import {
  blurActiveButton,
  isP1FireCode,
  isP2FireCode,
  isTextInputFocused,
  makeHoldButtonProps,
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

interface TanksArenaProps {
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

const COLS = 20;
const ROWS = 13;
const TILE = 48;
const W = COLS * TILE; // 960
const H = ROWS * TILE; // 624

// 0 = empty, 1 = destructible brick, 2 = indestructible steel
type Cell = 0 | 1 | 2;
type Dir = 'up' | 'down' | 'left' | 'right';

interface Tank {
  id: 'p1' | 'p2' | 'enemy';
  x: number;
  y: number;
  dir: Dir;
  hp: number;
  maxHp: number;
  fireCd: number;
  shieldUntil: number;
  turboUntil: number;
  rapidUntil: number;
  frozenUntil: number;
  aiTurnTimer: number;
}

interface TankPowerUp {
  x: number;
  y: number;
  type: 'turbo' | 'rapid' | 'shield';
  until: number;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  owner: 'p1' | 'p2' | 'enemy';
  pierce: boolean;
  bounces: number;
  color: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

const DIR_VEC: Record<Dir, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

function createMaze(): Cell[][] {
  const grid: Cell[][] = Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(0));
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) {
        grid[r][c] = 2;
      }
    }
  }
  // Symmetric Battle City / Combat tactical cover blocks
  const bricks: Array<[number, number]> = [
    [2, 4], [3, 4], [4, 4], [8, 4], [9, 4], [10, 4],
    [2, 15], [3, 15], [4, 15], [8, 15], [9, 15], [10, 15],
    [4, 7], [5, 7], [7, 7], [8, 7],
    [4, 12], [5, 12], [7, 12], [8, 12],
    [6, 9], [6, 10], [2, 9], [2, 10], [10, 9], [10, 10],
    [5, 2], [7, 2], [5, 17], [7, 17],
  ];
  const steels: Array<[number, number]> = [
    [6, 5], [6, 14], [3, 9], [3, 10], [9, 9], [9, 10],
  ];
  for (const [r, c] of bricks) grid[r][c] = 1;
  for (const [r, c] of steels) grid[r][c] = 2;
  return grid;
}

const DIFF_LABELS: Record<CpuDifficulty, string> = {
  easy: 'Танк-новичок',
  pro: 'Аркадный полк',
  master: 'Танк-мастер',
  iigor: 'БОСС И-И-ГОРЬ',
};

export const TanksArena: React.FC<TanksArenaProps> = ({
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
  const [winnerSide, setWinnerSide] = useState<'left' | 'right' | null>(null);
  const [callout, setCallout] = useState<string | null>(null);
  const [igorBanner, setIgorBanner] = useState<string | null>(null);
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [shaking, setShaking] = useState(false);

  const playStateRef = useRef<PlayState>('idle');
  const keysRef = useRef<Set<string>>(new Set());
  const gridRef = useRef<Cell[][]>(createMaze());
  const p1Ref = useRef<Tank>({
    id: 'p1', x: TILE * 2.5, y: TILE * 6.5, dir: 'right', hp: 3, maxHp: 3,
    fireCd: 0, shieldUntil: 0, turboUntil: 0, rapidUntil: 0, frozenUntil: 0, aiTurnTimer: 0,
  });
  const enemiesRef = useRef<Tank[]>([]);
  const bulletsRef = useRef<Bullet[]>([]);
  const powerUpsRef = useRef<TankPowerUp[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const p1ScoreRef = useRef(0);
  const p2ScoreRef = useRef(0);
  const trickEnergyRef = useRef(100);
  const resultRecordedRef = useRef(false);

  useEffect(() => {
    playStateRef.current = playState;
  }, [playState]);

  const triggerShake = useCallback(() => {
    if (theme === 'atari' && !isIgorMode) return;
    setShaking(true);
    window.setTimeout(() => setShaking(false), 210);
  }, [theme, isIgorMode]);

  const flashCallout = useCallback((msg: string, shake = false) => {
    setCallout(msg);
    if (shake) triggerShake();
    window.setTimeout(() => setCallout((prev) => (prev === msg ? null : prev)), 1350);
  }, [triggerShake]);

  const flashIgorBanner = useCallback((msg: string) => {
    setIgorBanner(msg);
    triggerShake();
    window.setTimeout(() => setIgorBanner((prev) => (prev === msg ? null : prev)), 2400);
  }, [triggerShake]);

  const spawnExplosion = useCallback((x: number, y: number, color: string, count = 20) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 4.8;
      sparksRef.current.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        size: 3 + Math.random() * 4.5, color, life: 0, maxLife: 240 + Math.random() * 240,
      });
    }
  }, []);

  const resetRoundPositions = useCallback(() => {
    p1Ref.current = {
      id: 'p1', x: TILE * 2.5, y: TILE * 6.5, dir: 'right',
      hp: isIgorMode ? 4 : 3, maxHp: isIgorMode ? 4 : 3,
      fireCd: 0, shieldUntil: Date.now() + 1200, turboUntil: 0, rapidUntil: 0, frozenUntil: 0, aiTurnTimer: 0,
    };
    if (mode === 'local2p') {
      enemiesRef.current = [{
        id: 'p2', x: W - TILE * 2.5, y: TILE * 6.5, dir: 'left',
        hp: 3, maxHp: 3, fireCd: 0, shieldUntil: Date.now() + 1200, turboUntil: 0, rapidUntil: 0, frozenUntil: 0, aiTurnTimer: 0,
      }];
    } else if (isIgorMode) {
      enemiesRef.current = [
        {
          id: 'enemy', x: W - TILE * 2.5, y: TILE * 6.5, dir: 'left',
          hp: 5, maxHp: 5, fireCd: 0.4, shieldUntil: 0, turboUntil: 0, rapidUntil: 0, frozenUntil: 0, aiTurnTimer: 0.6,
        },
        {
          id: 'enemy', x: W - TILE * 3.5, y: TILE * 2.5, dir: 'left',
          hp: 2, maxHp: 2, fireCd: 0.9, shieldUntil: 0, turboUntil: 0, rapidUntil: 0, frozenUntil: 0, aiTurnTimer: 1.0,
        },
      ];
    } else {
      const enemyCount = cpuDifficulty === 'easy' ? 1 : cpuDifficulty === 'pro' ? 2 : 3;
      const spawns: Array<[number, number]> = [
        [W - TILE * 2.5, TILE * 6.5],
        [W - TILE * 2.5, TILE * 2.5],
        [W - TILE * 2.5, H - TILE * 2.5],
      ];
      enemiesRef.current = spawns.slice(0, enemyCount).map(([sx, sy]) => ({
        id: 'enemy', x: sx, y: sy, dir: 'left',
        hp: cpuDifficulty === 'master' ? 2 : 1,
        maxHp: cpuDifficulty === 'master' ? 2 : 1,
        fireCd: 0.6 + Math.random() * 0.7,
        shieldUntil: 0, turboUntil: 0, rapidUntil: 0, frozenUntil: 0, aiTurnTimer: 0.5 + Math.random(),
      }));
    }
    bulletsRef.current = [];
    powerUpsRef.current = [];
  }, [mode, isIgorMode, cpuDifficulty]);

  const concludeMatch = useCallback((side: 'left' | 'right') => {
    if (playStateRef.current === 'gameover') return;
    playStateRef.current = 'gameover';
    setPlayState('gameover');
    setWinnerSide(side);
    soundEngine.stopMusic();
    const won = side === 'left';
    if (won) {
      soundEngine.playVictory();
      if (isIgorMode) soundEngine.speakRussian('Вы разбили танковую армию И-И-горя!', 0.9, 1.0);
    } else {
      soundEngine.playGameOver();
      if (isIgorMode) soundEngine.speakRussian('Ха-ха! Танк И-И-горя непобедим!', 0.78, 0.95);
    }
    if (!resultRecordedRef.current) {
      resultRecordedRef.current = true;
      onRecordResult?.({
        mode, cpuDifficulty, won,
        maxRally: p1ScoreRef.current * 3,
        playerScore: p1ScoreRef.current,
        opponentScore: p2ScoreRef.current,
      });
    }
  }, [mode, cpuDifficulty, isIgorMode, onRecordResult]);

  const startGame = useCallback(() => {
    soundEngine.unlock();
    gridRef.current = createMaze();
    p1ScoreRef.current = 0;
    p2ScoreRef.current = 0;
    trickEnergyRef.current = 100;
    resultRecordedRef.current = false;
    sparksRef.current = [];
    setP1Score(0);
    setP2Score(0);
    setTrickEnergy(100);
    setWinnerSide(null);
    setCallout(null);
    setIgorBanner(null);
    resetRoundPositions();

    if (isIgorMode) {
      soundEngine.playIgorWarning();
      flashIgorBanner('ВНИМАНИЕ! ВКЛЮЧЁН РЕЖИМ И-И-ГОРЬ: ЧИТ-ТАНК С ТЕЛЕПОРТОМ!');
    }
    playStateRef.current = 'playing';
    setPlayState('playing');
    soundEngine.startMusic();
  }, [isIgorMode, resetRoundPositions, flashIgorBanner]);

  // Reset on mode/difficulty change
  useEffect(() => {
    soundEngine.stopMusic();
    playStateRef.current = 'idle';
    setPlayState('idle');
    setWinnerSide(null);
    gridRef.current = createMaze();
    resetRoundPositions();
  }, [mode, cpuDifficulty, resetRoundPositions]);

  useEffect(() => () => soundEngine.stopMusic(), []);

  // Energy regen in Igor mode
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (trickEnergyRef.current < 100) {
        trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 2.2);
        setTrickEnergy(Math.floor(trickEnergyRef.current));
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [isIgorMode, playState]);

  // Crazy II-Gor Boss Tank Cheats!
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (playStateRef.current !== 'playing') return;
      const boss = enemiesRef.current[0];
      if (!boss || Date.now() < boss.frozenUntil) return;
      const roll = Math.random();
      if (roll < 0.35) {
        // Cheat 1: Teleport behind cover + 3-way ricochet spread!
        const spots: Array<[number, number]> = [
          [W - TILE * 2.5, TILE * 2.5],
          [W - TILE * 2.5, H - TILE * 2.5],
          [W * 0.55, TILE * 2.5],
          [W * 0.55, H - TILE * 2.5],
        ];
        const [nx, ny] = spots[Math.floor(Math.random() * spots.length)];
        spawnExplosion(boss.x, boss.y, '#A855F7', 16);
        boss.x = nx;
        boss.y = ny;
        spawnExplosion(nx, ny, '#F43F5E', 22);
        soundEngine.playTrickSfx('teleport');
        soundEngine.speakRussian('Телепорт танка!', 0.85, 1.05);
        flashIgorBanner('И-И-ГОРЬ ТЕЛЕПОРТИРОВАЛ ТАНК В ЗАСАДУ!');
      } else if (roll < 0.7) {
        // Cheat 2: 5-way Ricochet Plasma Fan!
        const baseAngle = Math.atan2(p1Ref.current.y - boss.y, p1Ref.current.x - boss.x);
        for (let k = -2; k <= 2; k++) {
          const ang = baseAngle + k * 0.24;
          bulletsRef.current.push({
            x: boss.x, y: boss.y,
            vx: Math.cos(ang) * 410, vy: Math.sin(ang) * 410,
            owner: 'enemy', pierce: false, bounces: 2, color: '#F43F5E',
          });
        }
        soundEngine.playTrickSfx('smash');
        soundEngine.speakRussian('Лови рикошет!', 0.82, 1.05);
        flashIgorBanner('ЧИТ И-И-ГОРЯ: ВЕЕР РИКОШЕТНЫХ СНАРЯДОВ!');
      } else {
        // Cheat 3: Temporary Armor Shield + Brick Rebuild!
        boss.shieldUntil = Date.now() + 3400;
        boss.hp = Math.min(boss.maxHp, boss.hp + 1);
        soundEngine.playTrickSfx('cheat');
        soundEngine.speakRussian('Броня включена!', 0.8, 1.0);
        flashIgorBanner('И-И-ГОРЬ ВКЛЮЧИЛ ЧИТ-БРОНЮ НА 3 СЕК!');
      }
    }, 5800);
    return () => window.clearInterval(id);
  }, [isIgorMode, playState, flashIgorBanner, spawnExplosion]);

  const triggerPlayerTrick = useCallback((trickId: 1 | 2 | 3 | 4) => {
    if (!isIgorMode || playStateRef.current !== 'playing') return;
    const costs: Record<1 | 2 | 3 | 4, number> = { 1: 25, 2: 30, 3: 35, 4: 40 };
    const cost = costs[trickId];
    if (trickEnergyRef.current < cost) {
      flashCallout(`НУЖНО ${cost}% ЭНЕРГИИ`);
      return;
    }
    trickEnergyRef.current = Math.max(0, trickEnergyRef.current - cost);
    setTrickEnergy(Math.floor(trickEnergyRef.current));
    const p1 = p1Ref.current;

    if (trickId === 1) {
      // [1] Тройной веер-залп
      const v = DIR_VEC[p1.dir];
      const base = Math.atan2(v.dy, v.dx);
      for (let k = -1; k <= 1; k++) {
        const a = base + k * 0.22;
        bulletsRef.current.push({
          x: p1.x + Math.cos(a) * 24, y: p1.y + Math.sin(a) * 24,
          vx: Math.cos(a) * 560, vy: Math.sin(a) * 560,
          owner: 'p1', pierce: false, bounces: 1, color: '#F59E0B',
        });
      }
      soundEngine.playTrickSfx('smash');
      flashCallout('ТРОЙНОЙ МЕГА-ЗАЛП!', true);
    } else if (trickId === 2) {
      // [2] Бронебойный лазер сквозь кирпичи и щиты
      const v = DIR_VEC[p1.dir];
      bulletsRef.current.push({
        x: p1.x + v.dx * 24, y: p1.y + v.dy * 24,
        vx: v.dx * 720, vy: v.dy * 720,
        owner: 'p1', pierce: true, bounces: 0, color: '#38BDF8',
      });
      soundEngine.playShoot(true);
      flashCallout('ЛАЗЕР СКВОЗЬ СТЕНЫ!', true);
    } else if (trickId === 3) {
      // [3] Заморозка всех врагов на 4с
      const until = Date.now() + 4200;
      for (const e of enemiesRef.current) {
        e.frozenUntil = until;
        spawnExplosion(e.x, e.y, '#38BDF8', 16);
      }
      soundEngine.playTrickSfx('freeze');
      flashCallout('ВРАГИ ЗАМОРОЖЕНЫ НА 4с!', true);
    } else if (trickId === 4) {
      // [4] Энерго-щит + ремонт + снятие щита Игоря
      p1.shieldUntil = Date.now() + 5000;
      p1.hp = Math.min(p1.maxHp, p1.hp + 1);
      for (const e of enemiesRef.current) e.shieldUntil = 0;
      soundEngine.playTrickSfx('shield');
      flashCallout('ЭНЕРГО-ЩИТ + РЕМОНТ!', true);
    }
  }, [isIgorMode, flashCallout, spawnExplosion]);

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
    resetRoundPositions();
  }, [resetRoundPositions]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTextInputFocused(e.target)) return;
      if (e.code === 'KeyF' && !keysRef.current.has('KeyW') && !keysRef.current.has('KeyA') && !keysRef.current.has('KeyS') && !keysRef.current.has('KeyD')) {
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
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'NumpadEnter'].includes(e.code)
      ) {
        e.preventDefault();
        blurActiveButton();
      }
      keysRef.current.add(e.code);
      if (playStateRef.current === 'playing') {
        if (e.code === 'Digit1') triggerPlayerTrick(1);
        if (e.code === 'Digit2') triggerPlayerTrick(2);
        if (e.code === 'Digit3') triggerPlayerTrick(3);
        if (e.code === 'Digit4') triggerPlayerTrick(4);
      } else if (playStateRef.current === 'idle' && (e.code === 'Space' || e.code === 'Enter')) {
        startGame();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);
    const clearKeys = () => keysRef.current.clear();
    const onVisibility = () => {
      if (document.hidden) keysRef.current.clear();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [togglePause, toggleFullscreen, exitFullscreen, isFullscreenRef, triggerPlayerTrick, startGame]);

  // Main 60fps Tanks Loop + Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const hitsWall = (x: number, y: number, r: number): boolean => {
      const grid = gridRef.current;
      const minC = Math.max(0, Math.floor((x - r) / TILE));
      const maxC = Math.min(COLS - 1, Math.floor((x + r) / TILE));
      const minR = Math.max(0, Math.floor((y - r) / TILE));
      const maxR = Math.min(ROWS - 1, Math.floor((y + r) / TILE));
      for (let rr = minR; rr <= maxR; rr++) {
        for (let cc = minC; cc <= maxC; cc++) {
          if (grid[rr][cc] !== 0) return true;
        }
      }
      return false;
    };

    const moveTank = (tank: Tank, dx: number, dy: number, speed: number, dt: number) => {
      if (dx === 0 && dy === 0) return;
      if (Math.abs(dx) >= Math.abs(dy)) tank.dir = dx > 0 ? 'right' : 'left';
      else tank.dir = dy > 0 ? 'down' : 'up';
      const nx = tank.x + dx * speed * dt;
      const ny = tank.y + dy * speed * dt;
      if (!hitsWall(nx, tank.y, 16)) {
        tank.x = nx;
      } else if (dx !== 0) {
        const centerY = Math.floor(tank.y / TILE) * TILE + TILE / 2;
        if (Math.abs(tank.y - centerY) < 16) tank.y += Math.sign(centerY - tank.y) * speed * 0.65 * dt;
      }
      if (!hitsWall(tank.x, ny, 16)) {
        tank.y = ny;
      } else if (dy !== 0) {
        const centerX = Math.floor(tank.x / TILE) * TILE + TILE / 2;
        if (Math.abs(tank.x - centerX) < 16) tank.x += Math.sign(centerX - tank.x) * speed * 0.65 * dt;
      }
    };

    const fireFrom = (tank: Tank, color: string) => {
      const v = DIR_VEC[tank.dir];
      bulletsRef.current.push({
        x: tank.x + v.dx * 22,
        y: tank.y + v.dy * 22,
        vx: v.dx * 470,
        vy: v.dy * 470,
        owner: tank.id,
        pierce: false,
        bounces: 0,
        color,
      });
      soundEngine.playShoot(theme !== 'atari');
    };

    const drawTank = (tank: Tank, bodyColor: string, accentColor: string, nowMs: number) => {
      ctx.save();
      ctx.translate(tank.x, tank.y);
      const angle =
        tank.dir === 'right' ? 0 : tank.dir === 'down' ? Math.PI / 2 : tank.dir === 'left' ? Math.PI : -Math.PI / 2;
      ctx.rotate(angle);

      const frozen = nowMs < tank.frozenUntil;
      const shielded = nowMs < tank.shieldUntil;
      const fill = frozen ? '#7DD3FC' : bodyColor;

      if (theme === 'nano') {
        const tankImg = getNanoSprite('tank');
        if (tankImg) {
          ctx.shadowColor = fill;
          ctx.shadowBlur = 16;
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(tankImg, -26, -26, 52, 52);
          // Subtle team color ring indicator around Nano Banana tank
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = fill;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = fill;
          ctx.fillRect(-15, -11, 30, 22);
        }
      } else if (theme === 'atari' && !isIgorMode) {
        // Authentic blocky 1977 Atari Combat pixel tank
        ctx.fillStyle = '#3f382e';
        ctx.fillRect(-18, -17, 36, 7);
        ctx.fillRect(-18, 10, 36, 7);
        ctx.fillStyle = fill;
        ctx.fillRect(-15, -11, 30, 22);
        ctx.fillStyle = accentColor;
        ctx.fillRect(-6, -6, 12, 12);
        ctx.fillRect(4, -3, 18, 6);
      } else {
        ctx.shadowColor = fill;
        ctx.shadowBlur = 16;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.beginPath();
        ctx.roundRect(-19, -18, 38, 8, 3);
        ctx.roundRect(-19, 10, 38, 8, 3);
        ctx.fill();
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.roundRect(-16, -12, 32, 24, 6);
        ctx.fill();
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(4, -3, 19, 6);
      }
      ctx.restore();

      if (shielded) {
        ctx.save();
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(tank.x, tank.y, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // Small HP bar above tank when damaged or boss
      if (tank.maxHp > 1) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(tank.x - 16, tank.y - 28, 32, 4);
        ctx.fillStyle = tank.id === 'p1' ? '#10B981' : '#F43F5E';
        ctx.fillRect(tank.x - 16, tank.y - 28, 32 * Math.max(0, tank.hp / tank.maxHp), 4);
      }
    };

    const frame = (nowPerf: number) => {
      const dt = Math.min(0.032, (nowPerf - lastTs) / 1000);
      lastTs = nowPerf;
      const nowMs = Date.now();
      const activeDesign = modernDesignRef.current;

      if (playStateRef.current === 'playing') {
        const keys = keysRef.current;
        const p1 = p1Ref.current;
        p1.fireCd = Math.max(0, p1.fireCd - dt);

        // Player 1 movement (WASD, plus Arrows in solo/cpu mode)
        let dx1 = 0;
        let dy1 = 0;
        if (keys.has('KeyA') || (mode !== 'local2p' && keys.has('ArrowLeft'))) dx1 -= 1;
        if (keys.has('KeyD') || (mode !== 'local2p' && keys.has('ArrowRight'))) dx1 += 1;
        if (keys.has('KeyW') || (mode !== 'local2p' && keys.has('ArrowUp'))) dy1 -= 1;
        if (keys.has('KeyS') || (mode !== 'local2p' && keys.has('ArrowDown'))) dy1 += 1;
        if (dx1 !== 0 && dy1 !== 0) {
          dx1 *= 0.707;
          dy1 *= 0.707;
        }
        const waveBoost = 1 + (p1ScoreRef.current + p2ScoreRef.current) * 0.06;
        soundEngine.setIntensity(1 + Math.min(10, p1ScoreRef.current + p2ScoreRef.current));
        const p1Spd = (nowMs < p1.turboUntil ? 295 : 210) * Math.min(1.35, waveBoost);
        moveTank(p1, dx1, dy1, p1Spd, dt);

        if (Array.from(keys).some(isP1FireCode) && p1.fireCd <= 0) {
          p1.fireCd = nowMs < p1.rapidUntil ? 0.16 : 0.34;
          fireFrom(p1, theme === 'atari' && !isIgorMode ? '#FFF7D6' : activeDesign.leftPaddleColor);
        }

        // Collect battlefield power-ups (P1 or P2)
        powerUpsRef.current = powerUpsRef.current.filter((pu) => {
          if (nowMs > pu.until) return false;
          const allPlayers = mode === 'local2p' ? [p1, ...enemiesRef.current] : [p1];
          for (const tk of allPlayers) {
            if (Math.hypot(tk.x - pu.x, tk.y - pu.y) < 26) {
              soundEngine.playPowerup();
              if (pu.type === 'turbo') {
                tk.turboUntil = nowMs + 7000;
                flashCallout('ТУРБО-СКОРОСТЬ ТАНКА!');
              } else if (pu.type === 'rapid') {
                tk.rapidUntil = nowMs + 7000;
                flashCallout('СКОРОСТРЕЛЬНОСТЬ x2!');
              } else {
                tk.shieldUntil = nowMs + 6000;
                flashCallout('ЭНЕРГО-БРОНЯ 6с!');
              }
              return false;
            }
          }
          return true;
        });

        // Enemies or Player 2
        for (const e of enemiesRef.current) {
          e.fireCd = Math.max(0, e.fireCd - dt);
          if (mode === 'local2p' && e.id === 'p2') {
            let dx2 = 0;
            let dy2 = 0;
            if (keys.has('ArrowLeft')) dx2 -= 1;
            if (keys.has('ArrowRight')) dx2 += 1;
            if (keys.has('ArrowUp')) dy2 -= 1;
            if (keys.has('ArrowDown')) dy2 += 1;
            if (dx2 !== 0 && dy2 !== 0) {
              dx2 *= 0.707;
              dy2 *= 0.707;
            }
            const p2Spd = (nowMs < e.turboUntil ? 295 : 210) * Math.min(1.35, waveBoost);
            moveTank(e, dx2, dy2, p2Spd, dt);
            if (Array.from(keys).some(isP2FireCode) && e.fireCd <= 0) {
              e.fireCd = nowMs < e.rapidUntil ? 0.16 : 0.34;
              fireFrom(e, theme === 'atari' ? '#F4EFE6' : activeDesign.rightPaddleColor);
            }
          } else if (nowMs >= e.frozenUntil) {
            // Smart Tank AI with progressive wave speed ramp
            const baseAi =
              cpuDifficulty === 'easy' ? 100 : cpuDifficulty === 'pro' ? 145 : cpuDifficulty === 'master' ? 180 : 186;
            const aiSpeed = baseAi * Math.min(1.42, waveBoost);
            e.aiTurnTimer -= dt;
            const ddx = p1.x - e.x;
            const ddy = p1.y - e.y;
            const alignedX = Math.abs(ddx) < 28;
            const alignedY = Math.abs(ddy) < 28;

            if (alignedX || alignedY) {
              if (alignedX) e.dir = ddy > 0 ? 'down' : 'up';
              else e.dir = ddx > 0 ? 'right' : 'left';
              if (e.fireCd <= 0) {
                e.fireCd = cpuDifficulty === 'easy' ? 1.35 : cpuDifficulty === 'pro' ? 0.9 : 0.65;
                fireFrom(e, isIgorMode ? '#F43F5E' : activeDesign.rightPaddleColor);
              }
            }

            if (e.aiTurnTimer <= 0) {
              e.aiTurnTimer = 0.65 + Math.random() * 0.9;
              if (Math.random() < 0.62) {
                e.dir = Math.abs(ddx) > Math.abs(ddy) ? (ddx > 0 ? 'right' : 'left') : (ddy > 0 ? 'down' : 'up');
              } else {
                const dirs: Dir[] = ['up', 'down', 'left', 'right'];
                e.dir = dirs[Math.floor(Math.random() * dirs.length)];
              }
            }
            const v = DIR_VEC[e.dir];
            const prevX = e.x;
            const prevY = e.y;
            moveTank(e, v.dx, v.dy, aiSpeed, dt);
            if (Math.hypot(e.x - prevX, e.y - prevY) < 0.4) {
              e.aiTurnTimer = 0; // Hit wall -> pick new direction immediately
              if (e.fireCd <= 0 && Math.random() < 0.45) {
                e.fireCd = 0.9;
                fireFrom(e, isIgorMode ? '#F43F5E' : activeDesign.rightPaddleColor);
              }
            }
          }
        }

        // Update bullets & collisions
        const nextBullets: Bullet[] = [];
        const grid = gridRef.current;
        for (const b of bulletsRef.current) {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          const col = Math.floor(b.x / TILE);
          const row = Math.floor(b.y / TILE);

          if (row < 0 || row >= ROWS || col < 0 || col >= COLS) continue;

          if (grid[row][col] === 1) {
            grid[row][col] = 0;
            soundEngine.playBrickBreak(3);
            spawnExplosion(b.x, b.y, '#F59E0B', 10);
            if (Math.random() < 0.22 && powerUpsRef.current.length < 3) {
              const kinds: Array<'turbo' | 'rapid' | 'shield'> = ['turbo', 'rapid', 'shield'];
              powerUpsRef.current.push({
                x: col * TILE + TILE / 2,
                y: row * TILE + TILE / 2,
                type: kinds[Math.floor(Math.random() * kinds.length)],
                until: nowMs + 11000,
              });
            }
            if (!b.pierce) continue;
          } else if (grid[row][col] === 2) {
            if (b.bounces > 0) {
              b.bounces -= 1;
              b.vx = -b.vx;
              b.vy = -b.vy;
              soundEngine.playWallBounce();
            } else {
              spawnExplosion(b.x, b.y, '#94A3B8', 6);
              continue;
            }
          }

          let consumed = false;
          // Hit enemies / P2
          if (b.owner === 'p1') {
            for (let i = enemiesRef.current.length - 1; i >= 0; i--) {
              const e = enemiesRef.current[i];
              if (Math.hypot(b.x - e.x, b.y - e.y) < 22) {
                consumed = !b.pierce;
                if (nowMs < e.shieldUntil && !b.pierce) {
                  soundEngine.playWallBounce();
                  spawnExplosion(b.x, b.y, '#38BDF8', 8);
                } else {
                  e.hp -= 1;
                  spawnExplosion(e.x, e.y, '#F97316', 18);
                  if (e.hp <= 0) {
                    soundEngine.playExplosion(true);
                    triggerShake();
                    enemiesRef.current.splice(i, 1);
                    p1ScoreRef.current += 1;
                    setP1Score(p1ScoreRef.current);
                    if (isIgorMode) {
                      trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 22);
                      setTrickEnergy(Math.floor(trickEnergyRef.current));
                    }
                    if (p1ScoreRef.current >= winScore) {
                      concludeMatch('left');
                    } else if (enemiesRef.current.length === 0) {
                      flashCallout(mode === 'local2p' ? 'РАУНД ЗА ИГРОКОМ 1!' : 'ВОЛНА ЗАЧИЩЕНА!', true);
                      resetRoundPositions();
                    }
                  } else {
                    soundEngine.playExplosion(false);
                  }
                }
                break;
              }
            }
          } else {
            // Enemy / P2 bullet hitting P1
            if (Math.hypot(b.x - p1.x, b.y - p1.y) < 22) {
              consumed = true;
              if (nowMs < p1.shieldUntil) {
                soundEngine.playWallBounce();
                spawnExplosion(b.x, b.y, '#10B981', 10);
              } else {
                p1.hp -= 1;
                spawnExplosion(p1.x, p1.y, '#F43F5E', 20);
                triggerShake();
                if (p1.hp <= 0) {
                  soundEngine.playExplosion(true);
                  p2ScoreRef.current += 1;
                  setP2Score(p2ScoreRef.current);
                  if (p2ScoreRef.current >= winScore) {
                    concludeMatch('right');
                  } else {
                    flashCallout(mode === 'local2p' ? 'РАУНД ЗА ИГРОКОМ 2!' : 'ТАНК ПОДБИТ! НОВЫЙ РАУНД', true);
                    resetRoundPositions();
                  }
                } else {
                  soundEngine.playExplosion(false);
                }
              }
            }
          }

          if (!consumed) nextBullets.push(b);
        }
        bulletsRef.current = nextBullets;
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
        ctx.fillStyle = '#0a0a07';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, activeDesign, isIgorMode, nowPerf, reducedMotion);
      }

      // Draw Maze Bricks & Steel Walls
      const grid = gridRef.current;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = grid[r][c];
          if (cell === 0) continue;
          const x = c * TILE;
          const y = r * TILE;
          if (cell === 1) {
            ctx.fillStyle = theme === 'atari' && !isIgorMode ? '#B45309' : '#D97706';
            ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
            ctx.strokeStyle = 'rgba(0,0,0,0.45)';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
            ctx.beginPath();
            ctx.moveTo(x + 2, y + TILE / 2);
            ctx.lineTo(x + TILE - 2, y + TILE / 2);
            ctx.moveTo(x + TILE / 2, y + 2);
            ctx.lineTo(x + TILE / 2, y + TILE / 2);
            ctx.stroke();
          } else {
            ctx.fillStyle = theme === 'atari' && !isIgorMode ? '#57534E' : '#334155';
            ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
            ctx.fillStyle = theme === 'atari' && !isIgorMode ? '#78716C' : activeDesign.lineColor;
            ctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 12);
          }
        }
      }

      // Draw Battlefield Power-Ups
      for (const pu of powerUpsRef.current) {
        const col = pu.type === 'turbo' ? '#38BDF8' : pu.type === 'rapid' ? '#F59E0B' : '#10B981';
        ctx.save();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.roundRect(pu.x - 13, pu.y - 13, 26, 26, 6);
        ctx.fill();
        ctx.fillStyle = '#09090B';
        ctx.font = 'bold 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pu.type === 'turbo' ? 'S' : pu.type === 'rapid' ? 'x2' : 'B', pu.x, pu.y + 1);
        ctx.restore();
      }

      // Draw Tanks
      drawTank(
        p1Ref.current,
        theme === 'atari' && !isIgorMode ? '#F59E0B' : activeDesign.leftPaddleColor,
        '#FEF3C7',
        nowMs
      );
      for (const e of enemiesRef.current) {
        drawTank(
          e,
          isIgorMode ? '#F43F5E' : theme === 'atari' ? '#38BDF8' : activeDesign.rightPaddleColor,
          '#E0F2FE',
          nowMs
        );
      }

      // Draw Bullets
      for (const b of bulletsRef.current) {
        ctx.save();
        ctx.fillStyle = b.color;
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = b.color;
          ctx.shadowBlur = 12;
        }
        if (b.pierce) {
          ctx.fillRect(b.x - 7, b.y - 7, 14, 14);
        } else {
          ctx.beginPath();
          ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw Sparks
      const aliveSparks: Spark[] = [];
      for (const s of sparksRef.current) {
        s.life += dt * 1000;
        if (s.life < s.maxLife) {
          s.x += s.vx;
          s.y += s.vy;
          ctx.save();
          ctx.globalAlpha = 1 - s.life / s.maxLife;
          ctx.fillStyle = s.color;
          ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
          ctx.restore();
          aliveSparks.push(s);
        }
      }
      sparksRef.current = aliveSparks;

      if (playStateRef.current === 'paused' || playStateRef.current === 'gameover') {
        ctx.fillStyle = 'rgba(0,0,0,0.52)';
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [mode, theme, cpuDifficulty, isIgorMode, winScore, spawnExplosion, triggerShake, flashCallout, concludeMatch, resetRoundPositions]);

  const mutedText = isAtari ? 'text-[#b5a898]' : 'text-slate-400';

  const holdKey = (code: string, pressed: boolean) => {
    if (pressed) keysRef.current.add(code);
    else keysRef.current.delete(code);
  };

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
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm shrink-0">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-2 font-bold" style={{ color: isAtari ? '#FCD34D' : modernDesign.leftPaddleColor }}>
                <InGameAvatarThumb
                  name={playerName}
                  ringColor={isAtari ? '#FCD34D' : modernDesign.leftPaddleColor}
                />
                {mode === 'local2p' ? 'Танк 1 (WASD+Пробел)' : playerName}
              </span>
              <span className="font-mono-tabular text-base font-bold">
                {p1Score} : {p2Score}
              </span>
              <span className="font-bold" style={{ color: isIgorMode ? '#FDA4AF' : isAtari ? '#FFFFFF' : modernDesign.rightPaddleColor }}>
                {mode === 'local2p' ? 'Танк 2 (↑↓←→+Enter)' : DIFF_LABELS[cpuDifficulty]}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
              <span className={mutedText}>До {winScore} побед</span>
              {isFullscreen && !isAtari && !isIgorMode && onRegenerateModernDesign && (
                <button
                  type="button"
                  onClick={onRegenerateModernDesign}
                  className="px-2.5 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-slate-100 flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer"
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
                    className="px-3 py-1.5 rounded-lg border border-white/20 hover:border-amber-400 text-slate-100 flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer"
                  >
                    {playState === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    {playState === 'paused' ? 'Продолжить' : 'Пауза'}
                  </button>
                  <button
                    type="button"
                    onClick={stopGame}
                    className="px-3 py-1.5 rounded-lg border border-rose-500/45 bg-rose-950/35 hover:bg-rose-900/50 text-rose-200 flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer"
                    title="Остановить игру"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    Стоп
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={toggleFullscreen}
                className="px-3 py-1.5 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 text-slate-100 flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer"
                title="Во весь экран (клавиша F)"
              >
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

          {/* Canvas */}
          <div className={isFullscreen ? 'flex-1 min-h-0 w-full flex items-center justify-center' : 'w-full'}>
            <div
              className={`relative mx-auto aspect-[960/624] overflow-hidden select-none touch-none ${
                isFullscreen ? 'max-h-full max-w-full' : 'w-full max-w-[960px]'
              } ${shaking ? 'animate-board-shake' : ''} ${
                isAtari && !isIgorMode
                  ? 'border-2 border-[#6e553b] bg-[#0a0a07]'
                  : 'rounded-xl border border-slate-700/80 bg-[#060a14]'
              }`}
              style={
                isFullscreen
                  ? {
                      width: isIgorMode
                        ? 'min(100%, calc((100dvh - 220px) * 1.538))'
                        : 'min(100%, calc((100dvh - 110px) * 1.538))',
                    }
                  : undefined
              }
            >
              <canvas ref={canvasRef} className="w-full h-full block" aria-label="Танчики Atari Combat" />
              {crtScanlines && <div className="pointer-events-none absolute inset-0 crt-scanlines opacity-65" />}

              {callout && playState === 'playing' && (
                <div className="pointer-events-none absolute inset-x-0 top-10 flex justify-center z-20 px-3">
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
                    {isIgorMode ? 'ТАНЧИКИ · РЕЖИМ И-И-ГОРЬ' : 'ATARI ТАНЧИКИ (COMBAT 77)'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#d6cdc1] max-w-md leading-relaxed">
                    {mode === 'local2p'
                      ? 'Танк 1: W A S D + Пробел (выстрел) · Танк 2: Стрелки + Enter. Разрушайте кирпичные стены и победите соперника!'
                      : isIgorMode
                        ? 'Босс И-И-горь телепортируется, пускает веера рикошетных снарядов и включает чит-броню! Используйте свои финты на клавишах 1–4.'
                        : 'Двигайтесь WASD или Стрелками, стреляйте Пробелом. Разрушайте кирпичные укрытия и уничтожьте вражеские танки!'}
                  </p>
                  <button
                    type="button"
                    onClick={startGame}
                    className={`px-7 py-3 text-sm font-bold rounded-lg whitespace-nowrap cursor-pointer ${
                      isIgorMode ? 'bg-rose-500 hover:bg-rose-400 text-white' : isAtari ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]' : 'hover:brightness-110'
                    }`}
                    style={!isAtari && !isIgorMode ? { backgroundColor: modernDesign.accentHex, color: modernDesign.accentTextHex } : undefined}
                  >
                    В бой!
                  </button>
                </div>
              )}

              {playState === 'paused' && (
                <div className="absolute inset-0 z-20 bg-black/75 flex flex-col items-center justify-center gap-4">
                  <div className="text-xl font-bold font-arcade text-amber-300">ПАУЗА</div>
                  <div className="flex gap-3">
                    <button type="button" onClick={togglePause} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-amber-500 text-[#14100b] cursor-pointer">
                      Продолжить
                    </button>
                    <button type="button" onClick={startGame} className="px-4 py-2.5 text-sm font-medium rounded-lg border border-white/25 text-white cursor-pointer">
                      Заново
                    </button>
                  </div>
                </div>
              )}

              {playState === 'gameover' && (
                <div className="absolute inset-0 z-20 bg-black/82 flex flex-col items-center justify-center p-6 text-center space-y-4">
                  <Trophy className="w-10 h-10 text-amber-400" />
                  <div className={`text-lg sm:text-2xl font-bold ${winnerSide === 'left' ? 'text-amber-300' : 'text-rose-300'}`}>
                    {mode === 'local2p'
                      ? winnerSide === 'left' ? 'ПОБЕДИЛ ТАНК 1!' : 'ПОБЕДИЛ ТАНК 2!'
                      : winnerSide === 'left' ? 'ПОБЕДА!' : 'ТАНК УНИЧТОЖЕН'}
                  </div>
                  <div className="text-sm font-mono-tabular text-[#e0d6c9]">
                    Счёт: {p1Score} : {p2Score}
                  </div>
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

          {/* Player Tricks Arsenal (II-Gor Mode) */}
          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2.5 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm font-bold text-amber-300 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Ваши танковые финты (клавиши 1–4)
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
                  <div className="flex justify-between text-xs font-bold text-amber-300"><span className="flex items-center gap-1"><Flame className="w-3.5 h-3.5" /> [1] Веер-залп</span><span>25%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 30} onClick={() => triggerPlayerTrick(2)} className="p-2.5 rounded-xl border border-cyan-500/50 bg-[#141b26] hover:bg-cyan-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-cyan-300"><span className="flex items-center gap-1"><Crosshair className="w-3.5 h-3.5" /> [2] Лазер-пробой</span><span>30%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 35} onClick={() => triggerPlayerTrick(3)} className="p-2.5 rounded-xl border border-sky-500/50 bg-[#131c29] hover:bg-sky-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-sky-300"><span className="flex items-center gap-1"><Snowflake className="w-3.5 h-3.5" /> [3] Заморозка 4с</span><span>35%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 40} onClick={() => triggerPlayerTrick(4)} className="p-2.5 rounded-xl border border-emerald-500/50 bg-[#11201a] hover:bg-emerald-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-emerald-300"><span className="flex items-center gap-1"><Shield className="w-3.5 h-3.5" /> [4] Щит + ремонт</span><span>40%</span></div>
                </button>
              </div>
            </div>
          )}

          <div className={`text-xs shrink-0 ${mutedText}`}>
            {mode === 'local2p'
              ? 'Игрок 1: W A S D + Пробел / E / Левый Shift · Игрок 2: ↑ ↓ ← → + Enter / Правый Shift / Numpad 0 · Пауза: P'
              : 'Управление: WASD / Стрелки · Огонь: Пробел / E · Полный экран: F · Пауза: P · Мьют: M'}
          </div>
        </div>
      </div>

      {/* Mobile Touch Pad (pointer-captured, zero stuck keys) */}
      <div className="md:hidden flex items-center justify-between gap-4 max-w-sm mx-auto select-none touch-none">
        <div className="grid grid-cols-3 gap-1.5">
          <div />
          <button type="button" {...makeHoldButtonProps((p) => holdKey('KeyW', p))} className="w-12 h-12 rounded-lg border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowUp className="w-5 h-5" /></button>
          <div />
          <button type="button" {...makeHoldButtonProps((p) => holdKey('KeyA', p))} className="w-12 h-12 rounded-lg border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowLeft className="w-5 h-5" /></button>
          <button type="button" {...makeHoldButtonProps((p) => holdKey('KeyS', p))} className="w-12 h-12 rounded-lg border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowDown className="w-5 h-5" /></button>
          <button type="button" {...makeHoldButtonProps((p) => holdKey('KeyD', p))} className="w-12 h-12 rounded-lg border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowRight className="w-5 h-5" /></button>
        </div>
        <button
          type="button"
          {...makeHoldButtonProps((p) => holdKey('Space', p))}
          className="h-16 px-6 rounded-xl bg-amber-500 text-[#14100b] font-bold text-sm active:scale-95 touch-none select-none"
        >
          ОГОНЬ
        </button>
      </div>
    </div>
  );
};
