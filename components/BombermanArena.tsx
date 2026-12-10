import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InGameAvatarThumb } from './PlayerAvatar';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bomb,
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

interface BombermanArenaProps {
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

const COLS = 15;
const ROWS = 11;
const TILE = 56;
const W = COLS * TILE; // 840
const H = ROWS * TILE; // 616

// 0 = empty, 1 = steel pillar, 2 = destructible crate
type TileCell = 0 | 1 | 2;
type PowerType = 'bomb' | 'flame' | 'speed';

interface Bomber {
  id: 'p1' | 'p2' | 'bot';
  x: number;
  y: number;
  alive: boolean;
  maxBombs: number;
  range: number;
  speed: number;
  shieldUntil: number;
  frozenUntil: number;
  aiTimer: number;
  aiDir: { dx: number; dy: number };
}

interface ActiveBomb {
  col: number;
  row: number;
  owner: 'p1' | 'p2' | 'bot';
  range: number;
  fuseAt: number;
  isDecoy?: boolean;
}

interface BlastCell {
  col: number;
  row: number;
  until: number;
  color: string;
}

interface PowerUp {
  col: number;
  row: number;
  type: PowerType;
}

function buildBomberMap(): TileCell[][] {
  const g: TileCell[][] = Array.from({ length: ROWS }, () => Array<TileCell>(COLS).fill(0));
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) {
        g[r][c] = 1;
      } else if (r % 2 === 0 && c % 2 === 0) {
        g[r][c] = 1;
      } else {
        // Keep spawn corners open
        const nearP1 = r <= 2 && c <= 2;
        const nearP2 = r >= ROWS - 3 && c >= COLS - 3;
        const nearBot2 = r <= 2 && c >= COLS - 3;
        const nearBot3 = r >= ROWS - 3 && c <= 2;
        if (!nearP1 && !nearP2 && !nearBot2 && !nearBot3 && Math.random() < 0.62) {
          g[r][c] = 2;
        }
      }
    }
  }
  return g;
}

const DIFF_LABELS: Record<CpuDifficulty, string> = {
  easy: 'Бомбер-новичок',
  pro: 'Аркадные боты',
  master: 'Подрывники',
  iigor: 'БОСС И-И-ГОРЬ',
};

export const BombermanArena: React.FC<BombermanArenaProps> = ({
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
  const gridRef = useRef<TileCell[][]>(buildBomberMap());
  const bombersRef = useRef<Bomber[]>([]);
  const bombsRef = useRef<ActiveBomb[]>([]);
  const blastsRef = useRef<BlastCell[]>([]);
  const powerUpsRef = useRef<PowerUp[]>([]);
  const p1ScoreRef = useRef(0);
  const p2ScoreRef = useRef(0);
  const trickEnergyRef = useRef(100);
  const resultRecordedRef = useRef(false);
  const roundEndingRef = useRef(false);
  const roundStartMsRef = useRef(Date.now());
  const hurryUpRef = useRef(false);
  const [hurryUp, setHurryUp] = useState(false);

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

  const initRound = useCallback(() => {
    gridRef.current = buildBomberMap();
    bombsRef.current = [];
    blastsRef.current = [];
    powerUpsRef.current = [];
    roundEndingRef.current = false;
    roundStartMsRef.current = Date.now();
    hurryUpRef.current = false;
    setHurryUp(false);
    const roundIdx = p1ScoreRef.current + p2ScoreRef.current;
    const roundSpeedBoost = 1 + Math.min(0.42, roundIdx * 0.08);
    soundEngine.setIntensity(1 + roundIdx * 2);

    const p1: Bomber = {
      id: 'p1', x: TILE * 1.5, y: TILE * 1.5, alive: true,
      maxBombs: 2, range: 2, speed: Math.round(185 * roundSpeedBoost), shieldUntil: Date.now() + 900, frozenUntil: 0,
      aiTimer: 0, aiDir: { dx: 0, dy: 0 },
    };

    if (mode === 'local2p') {
      bombersRef.current = [
        p1,
        {
          id: 'p2', x: TILE * (COLS - 1.5), y: TILE * (ROWS - 1.5), alive: true,
          maxBombs: 2, range: 2, speed: Math.round(185 * roundSpeedBoost), shieldUntil: Date.now() + 900, frozenUntil: 0,
          aiTimer: 0, aiDir: { dx: 0, dy: 0 },
        },
      ];
    } else {
      const botCount = isIgorMode ? 2 : cpuDifficulty === 'easy' ? 1 : cpuDifficulty === 'pro' ? 2 : 3;
      const spawns: Array<[number, number]> = [
        [TILE * (COLS - 1.5), TILE * (ROWS - 1.5)],
        [TILE * (COLS - 1.5), TILE * 1.5],
        [TILE * 1.5, TILE * (ROWS - 1.5)],
      ];
      bombersRef.current = [
        p1,
        ...spawns.slice(0, botCount).map(([bx, by]) => ({
          id: 'bot' as const,
          x: bx, y: by, alive: true,
          maxBombs: isIgorMode ? 3 : 2,
          range: isIgorMode ? 4 : cpuDifficulty === 'master' ? 3 : 2,
          speed: Math.round((isIgorMode ? 172 : cpuDifficulty === 'easy' ? 112 : cpuDifficulty === 'pro' ? 148 : 168) * roundSpeedBoost),
          shieldUntil: 0, frozenUntil: 0,
          aiTimer: 0.4, aiDir: { dx: -1, dy: 0 },
        })),
      ];
    }
  }, [mode, isIgorMode, cpuDifficulty]);

  const placeBomb = useCallback((bomber: Bomber, overrideRange?: number) => {
    if (!bomber.alive) return;
    const col = Math.floor(bomber.x / TILE);
    const row = Math.floor(bomber.y / TILE);
    const activeCount = bombsRef.current.filter((b) => b.owner === bomber.id && !b.isDecoy).length;
    if (activeCount >= bomber.maxBombs) return;
    if (bombsRef.current.some((b) => b.col === col && b.row === row)) return;
    const fuseDuration = hurryUpRef.current ? 1400 : 2150;
    bombsRef.current.push({
      col, row, owner: bomber.id, range: overrideRange ?? bomber.range, fuseAt: Date.now() + fuseDuration,
    });
    soundEngine.playBombPlace();
  }, []);

  const detonateBomb = useCallback((bomb: ActiveBomb, nowMs: number) => {
    if (bomb.isDecoy) return;
    const grid = gridRef.current;
    const blastUntil = nowMs + 420;
    const color = bomb.owner === 'p1' ? '#F59E0B' : '#F43F5E';
    blastsRef.current.push({ col: bomb.col, row: bomb.row, until: blastUntil, color });

    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dc, dr] of dirs) {
      for (let step = 1; step <= bomb.range; step++) {
        const nc = bomb.col + dc * step;
        const nr = bomb.row + dr * step;
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) break;
        if (grid[nr][nc] === 1) break;
        blastsRef.current.push({ col: nc, row: nr, until: blastUntil, color });
        if (grid[nr][nc] === 2) {
          grid[nr][nc] = 0;
          if (Math.random() < 0.34) {
            const types: PowerType[] = ['bomb', 'flame', 'speed'];
            powerUpsRef.current.push({
              col: nc, row: nr, type: types[Math.floor(Math.random() * types.length)],
            });
          }
          break;
        }
        // Chain reaction with other bombs!
        const chain = bombsRef.current.find((other) => other.col === nc && other.row === nr && other !== bomb);
        if (chain) chain.fuseAt = Math.min(chain.fuseAt, nowMs + 60);
      }
    }
    soundEngine.playExplosion(bomb.range >= 4);
    triggerShake();
  }, [triggerShake]);

  const concludeMatch = useCallback((side: 'left' | 'right') => {
    if (playStateRef.current === 'gameover') return;
    playStateRef.current = 'gameover';
    setPlayState('gameover');
    setWinnerSide(side);
    soundEngine.stopMusic();
    const won = side === 'left';
    if (won) {
      soundEngine.playVictory();
      if (isIgorMode) soundEngine.speakRussian('Вы взорвали арену И-И-горя!', 0.9, 1.0);
    } else {
      soundEngine.playGameOver();
      if (isIgorMode) soundEngine.speakRussian('Ха-ха! Мои бомбы круче!', 0.78, 0.94);
    }
    if (!resultRecordedRef.current) {
      resultRecordedRef.current = true;
      onRecordResult?.({
        mode, cpuDifficulty, won,
        maxRally: p1ScoreRef.current * 4,
        playerScore: p1ScoreRef.current,
        opponentScore: p2ScoreRef.current,
      });
    }
  }, [mode, cpuDifficulty, isIgorMode, onRecordResult]);

  const startGame = useCallback(() => {
    soundEngine.unlock();
    p1ScoreRef.current = 0;
    p2ScoreRef.current = 0;
    trickEnergyRef.current = 100;
    resultRecordedRef.current = false;
    setP1Score(0);
    setP2Score(0);
    setTrickEnergy(100);
    setWinnerSide(null);
    setCallout(null);
    setIgorBanner(null);
    initRound();
    if (isIgorMode) {
      soundEngine.playIgorWarning();
      flashIgorBanner('ВНИМАНИЕ! ВКЛЮЧЁН РЕЖИМ И-И-ГОРЬ: МЕГА-БОМБЫ И ТЕЛЕПОРТЫ!');
    }
    playStateRef.current = 'playing';
    setPlayState('playing');
    soundEngine.startMusic();
  }, [isIgorMode, initRound, flashIgorBanner]);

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
        trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 2.2);
        setTrickEnergy(Math.floor(trickEnergyRef.current));
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [isIgorMode, playState]);

  // II-Gor Boss Bomberman Cheats!
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (playStateRef.current !== 'playing') return;
      const boss = bombersRef.current.find((b) => b.id === 'bot' && b.alive);
      if (!boss || Date.now() < boss.frozenUntil) return;
      const roll = Math.random();
      if (roll < 0.4) {
        // Cheat 1: Drop a Mega-Bomb with cross-map range!
        placeBomb(boss, 7);
        soundEngine.playTrickSfx('smash');
        soundEngine.speakRussian('Лови мега-бомбу!', 0.82, 1.04);
        flashIgorBanner('И-И-ГОРЬ ПОСТАВИЛ МЕГА-БОМБУ ЧЕРЕЗ ВСЮ КАРТУ!');
      } else if (roll < 0.72) {
        // Cheat 2: Spawn 3 phantom fake bombs near player!
        const p1 = bombersRef.current[0];
        if (p1) {
          const pc = Math.floor(p1.x / TILE);
          const pr = Math.floor(p1.y / TILE);
          for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1]]) {
            const nc = Math.max(1, Math.min(COLS - 2, pc + dc));
            const nr = Math.max(1, Math.min(ROWS - 2, pr + dr));
            if (gridRef.current[nr][nc] === 0 && !bombsRef.current.some((b) => b.col === nc && b.row === nr)) {
              bombsRef.current.push({
                col: nc, row: nr, owner: 'bot', range: 1, fuseAt: Date.now() + 2000, isDecoy: true,
              });
            }
          }
          soundEngine.playTrickSfx('teleport');
          soundEngine.speakRussian('Бомбы-обманки!', 0.88, 1.06);
          flashIgorBanner('ФИНТ И-И-ГОРЯ: ПОЯВИЛИСЬ ФАНТОМНЫЕ БОМБЫ-ОБМАНКИ!');
        }
      } else {
        // Cheat 3: Teleport to safety + shield
        boss.shieldUntil = Date.now() + 3000;
        soundEngine.playTrickSfx('cheat');
        soundEngine.speakRussian('Не достанешь!', 0.84, 1.05);
        flashIgorBanner('И-И-ГОРЬ ВКЛЮЧИЛ ОГНЕУПОРНЫЙ ЩИТ!');
      }
    }, 5600);
    return () => window.clearInterval(id);
  }, [isIgorMode, playState, placeBomb, flashIgorBanner]);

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
    const p1 = bombersRef.current[0];
    if (!p1 || !p1.alive) return;

    if (trickId === 1) {
      // [1] Мега-бомба через всю карту
      placeBomb(p1, 9);
      soundEngine.playTrickSfx('smash');
      flashCallout('МЕГА-БОМБА НА ВСЮ ЛИНИЮ!', true);
    } else if (trickId === 2) {
      // [2] Мгновенный детонатор всех ваших бомб!
      const now = Date.now();
      for (const b of bombsRef.current) {
        if (b.owner === 'p1') b.fuseAt = now;
      }
      soundEngine.playTrickSfx('intercept');
      flashCallout('ДИСТАНЦИОННЫЙ ПОДРЫВ!', true);
    } else if (trickId === 3) {
      // [3] Заморозка врагов на 4с
      const until = Date.now() + 4200;
      for (const b of bombersRef.current) {
        if (b.id !== 'p1') b.frozenUntil = until;
      }
      soundEngine.playTrickSfx('freeze');
      flashCallout('И-И-ГОРЬ ЗАМОРОЖЕН НА 4с!', true);
    } else if (trickId === 4) {
      // [4] Огнеупорный щит + +1 бомба навсегда в раунде
      p1.shieldUntil = Date.now() + 4800;
      p1.maxBombs = Math.min(6, p1.maxBombs + 1);
      p1.range = Math.min(7, p1.range + 1);
      soundEngine.playTrickSfx('shield');
      flashCallout('БРОНЯ 5с + УСИЛЕНИЕ БОМБ!', true);
    }
  }, [isIgorMode, flashCallout, placeBomb]);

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
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'NumpadEnter'].includes(e.code)) {
        e.preventDefault();
        blurActiveButton();
      }
      keysRef.current.add(e.code);

      if (playStateRef.current === 'playing' && !e.repeat) {
        if (isP1FireCode(e.code)) {
          const p1 = bombersRef.current[0];
          if (p1) placeBomb(p1);
        }
        if (isP2FireCode(e.code) && mode === 'local2p') {
          const p2 = bombersRef.current.find((b) => b.id === 'p2');
          if (p2) placeBomb(p2);
        }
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
  }, [mode, togglePause, toggleFullscreen, exitFullscreen, isFullscreenRef, placeBomb, triggerPlayerTrick, startGame]);

  // 60fps Bomberman Loop + Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const blocked = (x: number, y: number, selfCol: number, selfRow: number): boolean => {
      const r = 17;
      const grid = gridRef.current;
      const minC = Math.max(0, Math.floor((x - r) / TILE));
      const maxC = Math.min(COLS - 1, Math.floor((x + r) / TILE));
      const minR = Math.max(0, Math.floor((y - r) / TILE));
      const maxR = Math.min(ROWS - 1, Math.floor((y + r) / TILE));
      for (let rr = minR; rr <= maxR; rr++) {
        for (let cc = minC; cc <= maxC; cc++) {
          if (grid[rr][cc] !== 0) return true;
          // Allow walking off a bomb you are currently standing on
          if ((cc !== selfCol || rr !== selfRow) && bombsRef.current.some((b) => b.col === cc && b.row === rr && !b.isDecoy)) {
            return true;
          }
        }
      }
      return false;
    };

    const moveBomber = (b: Bomber, dx: number, dy: number, dt: number) => {
      if (dx === 0 && dy === 0) return;
      const selfC = Math.floor(b.x / TILE);
      const selfR = Math.floor(b.y / TILE);
      const nx = b.x + dx * b.speed * dt;
      const ny = b.y + dy * b.speed * dt;
      if (!blocked(nx, b.y, selfC, selfR)) {
        b.x = nx;
      } else if (dx !== 0) {
        // Classic Bomberman smooth corner assist
        const centerY = selfR * TILE + TILE / 2;
        if (Math.abs(b.y - centerY) < 16) b.y += Math.sign(centerY - b.y) * b.speed * 0.7 * dt;
      }
      if (!blocked(b.x, ny, selfC, selfR)) {
        b.y = ny;
      } else if (dy !== 0) {
        const centerX = selfC * TILE + TILE / 2;
        if (Math.abs(b.x - centerX) < 16) b.x += Math.sign(centerX - b.x) * b.speed * 0.7 * dt;
      }
    };

    const isDangerCell = (c: number, r: number): boolean =>
      bombsRef.current.some(
        (bm) =>
          !bm.isDecoy &&
          ((bm.col === c && Math.abs(bm.row - r) <= bm.range) ||
            (bm.row === r && Math.abs(bm.col - c) <= bm.range))
      );

    const frame = (nowPerf: number) => {
      const dt = Math.min(0.032, (nowPerf - lastTs) / 1000);
      lastTs = nowPerf;
      const nowMs = Date.now();
      const activeDesign = modernDesignRef.current;

      if (playStateRef.current === 'playing') {
        const keys = keysRef.current;

        // Classic Bomberman Hurry-Up Overdrive after 25s in a round
        if (!hurryUpRef.current && nowMs - roundStartMsRef.current > 25000) {
          hurryUpRef.current = true;
          setHurryUp(true);
          for (const bm of bombersRef.current) {
            bm.speed = Math.min(285, Math.round(bm.speed * 1.24));
          }
          soundEngine.setIntensity(9);
          flashCallout('ТУРБО-РАУНД! УСКОРЕНИЕ И БЫСТРЫЙ ФИТИЛЬ!', true);
        }

        for (const b of bombersRef.current) {
          if (!b.alive) continue;
          if (b.id === 'p1') {
            let dx = 0;
            let dy = 0;
            if (keys.has('KeyA') || (mode !== 'local2p' && keys.has('ArrowLeft'))) dx -= 1;
            if (keys.has('KeyD') || (mode !== 'local2p' && keys.has('ArrowRight'))) dx += 1;
            if (keys.has('KeyW') || (mode !== 'local2p' && keys.has('ArrowUp'))) dy -= 1;
            if (keys.has('KeyS') || (mode !== 'local2p' && keys.has('ArrowDown'))) dy += 1;
            moveBomber(b, dx, dy, dt);
          } else if (b.id === 'p2') {
            let dx = 0;
            let dy = 0;
            if (keys.has('ArrowLeft')) dx -= 1;
            if (keys.has('ArrowRight')) dx += 1;
            if (keys.has('ArrowUp')) dy -= 1;
            if (keys.has('ArrowDown')) dy += 1;
            moveBomber(b, dx, dy, dt);
          } else if (nowMs >= b.frozenUntil) {
            // Bot AI: evade bomb lines & drop bombs near crates or player
            const bc = Math.floor(b.x / TILE);
            const br = Math.floor(b.y / TILE);
            b.aiTimer -= dt;
            if (b.aiTimer <= 0) {
              b.aiTimer = 0.42 + Math.random() * 0.45;
              const dirs = [
                { dx: 1, dy: 0 },
                { dx: -1, dy: 0 },
                { dx: 0, dy: 1 },
                { dx: 0, dy: -1 },
              ];
              const valid = dirs.filter((d) => {
                const nc = bc + d.dx;
                const nr = br + d.dy;
                return nr > 0 && nr < ROWS - 1 && nc > 0 && nc < COLS - 1 && gridRef.current[nr][nc] === 0;
              });
              const safe = valid.filter((d) => !isDangerCell(bc + d.dx, br + d.dy));
              if (safe.length > 0) {
                b.aiDir = safe[Math.floor(Math.random() * safe.length)];
              } else if (valid.length > 0) {
                b.aiDir = valid[Math.floor(Math.random() * valid.length)];
              }

              // Drop bomb near crate or player when safe escape exists
              const p1 = bombersRef.current[0];
              const nearCrate = dirs.some((d) => gridRef.current[br + d.dy]?.[bc + d.dx] === 2);
              const nearP1 = p1 && Math.hypot(p1.x - b.x, p1.y - b.y) < TILE * 2.5;
              if ((nearCrate || nearP1) && !isDangerCell(bc, br) && Math.random() < (cpuDifficulty === 'easy' ? 0.3 : 0.62)) {
                placeBomb(b);
              }
            }
            moveBomber(b, b.aiDir.dx, b.aiDir.dy, dt);
          }

          // Collect powerups
          const bc = Math.floor(b.x / TILE);
          const br = Math.floor(b.y / TILE);
          for (let i = powerUpsRef.current.length - 1; i >= 0; i--) {
            const p = powerUpsRef.current[i];
            if (p.col === bc && p.row === br) {
              if (p.type === 'bomb') b.maxBombs = Math.min(6, b.maxBombs + 1);
              if (p.type === 'flame') b.range = Math.min(7, b.range + 1);
              if (p.type === 'speed') b.speed = Math.min(255, b.speed + 24);
              soundEngine.playPowerup();
              if (b.id === 'p1') {
                flashCallout(p.type === 'bomb' ? '+1 БОМБА!' : p.type === 'flame' ? '+РАДИУС ВЗРЫВА!' : '+СКОРОСТЬ!');
              }
              powerUpsRef.current.splice(i, 1);
            }
          }
        }

        // Detonate due bombs
        const remainingBombs: ActiveBomb[] = [];
        for (const bomb of bombsRef.current) {
          if (nowMs >= bomb.fuseAt) {
            detonateBomb(bomb, nowMs);
          } else {
            remainingBombs.push(bomb);
          }
        }
        bombsRef.current = remainingBombs;

        // Filter expired blasts & check damage
        blastsRef.current = blastsRef.current.filter((bl) => nowMs < bl.until);
        for (const b of bombersRef.current) {
          if (!b.alive || nowMs < b.shieldUntil) continue;
          const bc = Math.floor(b.x / TILE);
          const br = Math.floor(b.y / TILE);
          if (blastsRef.current.some((bl) => bl.col === bc && bl.row === br)) {
            b.alive = false;
            soundEngine.playExplosion(true);
            triggerShake();
          }
        }

        // Check round end
        if (!roundEndingRef.current) {
          const p1Alive = bombersRef.current[0]?.alive ?? false;
          const enemiesAlive = bombersRef.current.slice(1).some((b) => b.alive);
          if (!p1Alive || !enemiesAlive) {
            roundEndingRef.current = true;
            if (!p1Alive) {
              p2ScoreRef.current += 1;
              setP2Score(p2ScoreRef.current);
              if (p2ScoreRef.current >= winScore) {
                concludeMatch('right');
              } else {
                flashCallout(mode === 'local2p' ? 'РАУНД ЗА ИГРОКОМ 2!' : 'ВЫ ПОПАЛИ ПОД ВЗРЫВ!', true);
                window.setTimeout(() => {
                  if (playStateRef.current === 'playing') initRound();
                }, 1100);
              }
            } else {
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
            }
          }
        }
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
        ctx.fillStyle = '#14331b';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, activeDesign, isIgorMode, nowPerf, reducedMotion);
      }

      // Draw Grid Pillars & Destructible Crates
      const grid = gridRef.current;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = grid[r][c];
          const x = c * TILE;
          const y = r * TILE;
          if (cell === 1) {
            ctx.fillStyle = theme === 'atari' && !isIgorMode ? '#57534E' : '#1E293B';
            ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
            ctx.fillStyle = theme === 'atari' && !isIgorMode ? '#A8A29E' : activeDesign.lineColor;
            ctx.fillRect(x + 8, y + 8, TILE - 16, TILE - 16);
          } else if (cell === 2) {
            ctx.fillStyle = theme === 'atari' && !isIgorMode ? '#B45309' : '#92400E';
            ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
            ctx.strokeStyle = theme === 'atari' && !isIgorMode ? '#FDE68A' : activeDesign.accentHex;
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 6, y + 6, TILE - 12, TILE - 12);
          }
        }
      }

      // Draw PowerUps
      for (const p of powerUpsRef.current) {
        const cx = p.col * TILE + TILE / 2;
        const cy = p.row * TILE + TILE / 2;
        ctx.save();
        ctx.fillStyle = p.type === 'bomb' ? '#38BDF8' : p.type === 'flame' ? '#F97316' : '#10B981';
        ctx.beginPath();
        ctx.roundRect(cx - 14, cy - 14, 28, 28, 6);
        ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.font = 'bold 14px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.type === 'bomb' ? '+B' : p.type === 'flame' ? '+F' : '+S', cx, cy + 1);
        ctx.restore();
      }

      // Draw Bombs
      for (const bm of bombsRef.current) {
        const cx = bm.col * TILE + TILE / 2;
        const cy = bm.row * TILE + TILE / 2;
        const pulse = 1 + Math.sin(nowPerf * 0.018) * 0.14;
        ctx.save();
        if (bm.isDecoy) ctx.globalAlpha = 0.55;
        const orbImg = theme === 'nano' ? getNanoSprite('orb') : null;
        if (orbImg) {
          ctx.translate(cx, cy);
          ctx.rotate(nowPerf * 0.005);
          ctx.globalCompositeOperation = 'screen';
          const sz = 42 * pulse;
          ctx.drawImage(orbImg, -sz / 2, -sz / 2, sz, sz);
        } else {
          ctx.fillStyle = bm.isDecoy ? '#C084FC' : '#0F172A';
          ctx.strokeStyle = bm.owner === 'p1' ? '#F59E0B' : '#F43F5E';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, 16 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Sparking fuse
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(cx + 8, cy - 12, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw Blasts
      for (const bl of blastsRef.current) {
        const x = bl.col * TILE;
        const y = bl.row * TILE;
        ctx.save();
        ctx.fillStyle = bl.color;
        ctx.shadowColor = bl.color;
        ctx.shadowBlur = 18;
        ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
        ctx.fillStyle = '#FEF9C3';
        ctx.fillRect(x + 14, y + 14, TILE - 28, TILE - 28);
        ctx.restore();
      }

      // Draw Bombers
      for (const b of bombersRef.current) {
        if (!b.alive) continue;
        const frozen = nowMs < b.frozenUntil;
        const shielded = nowMs < b.shieldUntil;
        const bodyCol = frozen
          ? '#7DD3FC'
          : b.id === 'p1'
            ? (theme === 'atari' && !isIgorMode ? '#F8FAFC' : activeDesign.leftPaddleColor)
            : isIgorMode
              ? '#F43F5E'
              : (theme === 'atari' ? '#38BDF8' : activeDesign.rightPaddleColor);

        ctx.save();
        ctx.fillStyle = bodyCol;
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = bodyCol;
          ctx.shadowBlur = 14;
        }
        ctx.beginPath();
        ctx.arc(b.x, b.y, 17, 0, Math.PI * 2);
        ctx.fill();
        // Visor
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(b.x - 10, b.y - 6, 20, 8);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(b.x - 6, b.y - 4, 4, 4);
        ctx.fillRect(b.x + 2, b.y - 4, 4, 4);
        if (shielded) {
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 23, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (playStateRef.current === 'paused' || playStateRef.current === 'gameover') {
        ctx.fillStyle = 'rgba(0,0,0,0.52)';
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [mode, theme, cpuDifficulty, isIgorMode, winScore, placeBomb, detonateBomb, triggerShake, flashCallout, concludeMatch, initRound]);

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
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-2 font-bold" style={{ color: isAtari ? '#FCD34D' : modernDesign.leftPaddleColor }}>
                <InGameAvatarThumb
                  name={playerName}
                  ringColor={isAtari ? '#FCD34D' : modernDesign.leftPaddleColor}
                />
                {mode === 'local2p' ? 'Игрок 1 (WASD+Пробел)' : playerName}
              </span>
              <span className="font-mono-tabular text-base font-bold">{p1Score} : {p2Score}</span>
              <span className="font-bold" style={{ color: isIgorMode ? '#FDA4AF' : isAtari ? '#FFFFFF' : modernDesign.rightPaddleColor }}>
                {mode === 'local2p' ? 'Игрок 2 (↑↓←→+Enter)' : DIFF_LABELS[cpuDifficulty]}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
              {hurryUp && (
                <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-rose-300 font-bold animate-pulse">
                  ТУРБО 1.5x
                </span>
              )}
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
              className={`relative mx-auto aspect-[840/616] overflow-hidden select-none touch-none ${
                isFullscreen ? 'max-h-full max-w-full' : 'w-full max-w-[900px]'
              } ${shaking ? 'animate-board-shake' : ''} ${
                isAtari && !isIgorMode ? 'border-2 border-[#6e553b] bg-[#14331b]' : 'rounded-xl border border-slate-700/80 bg-[#060a14]'
              }`}
              style={
                isFullscreen
                  ? { width: isIgorMode ? 'min(100%, calc((100dvh - 220px) * 1.363))' : 'min(100%, calc((100dvh - 110px) * 1.363))' }
                  : undefined
              }
            >
              <canvas ref={canvasRef} className="w-full h-full block" aria-label="Бомбермен" />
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
                    {isIgorMode ? 'БОМБЕРМЕН · РЕЖИМ И-И-ГОРЬ' : 'БОМБЕРМЕН (ARCADE 83)'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#d6cdc1] max-w-md leading-relaxed">
                    {mode === 'local2p'
                      ? 'Игрок 1: W A S D + Пробел (бомба) · Игрок 2: Стрелки + Enter. Взрывайте ящики, собирайте бонусы +B / +F / +S!'
                      : 'Ставьте бомбы Пробелом, собирайте бонусы из ящиков (+Бомба, +Пламя, +Скорость) и взорвите соперников!'}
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
                  Ваши взрывные финты (клавиши 1–4)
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
                  <div className="flex justify-between text-xs font-bold text-amber-300"><span className="flex items-center gap-1"><Flame className="w-3.5 h-3.5" /> [1] Мега-бомба</span><span>25%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 30} onClick={() => triggerPlayerTrick(2)} className="p-2.5 rounded-xl border border-purple-500/50 bg-[#1e1326] hover:bg-purple-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-purple-300"><span className="flex items-center gap-1"><Bomb className="w-3.5 h-3.5" /> [2] Детонатор</span><span>30%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 35} onClick={() => triggerPlayerTrick(3)} className="p-2.5 rounded-xl border border-cyan-500/50 bg-[#131c29] hover:bg-cyan-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-cyan-300"><span className="flex items-center gap-1"><Snowflake className="w-3.5 h-3.5" /> [3] Заморозка 4с</span><span>35%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 40} onClick={() => triggerPlayerTrick(4)} className="p-2.5 rounded-xl border border-emerald-500/50 bg-[#11201a] hover:bg-emerald-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-emerald-300"><span className="flex items-center gap-1"><Shield className="w-3.5 h-3.5" /> [4] Броня + мощь</span><span>40%</span></div>
                </button>
              </div>
            </div>
          )}

          <div className={`text-xs shrink-0 ${mutedText}`}>
            {mode === 'local2p'
              ? 'Игрок 1: W A S D + Пробел / E / Левый Shift · Игрок 2: ↑ ↓ ← → + Enter / Правый Shift / Numpad 0 · Пауза: P'
              : 'Управление: WASD / Стрелки · Бомба: Пробел / E · Полный экран: F · Пауза: P · Мьют: M'}
          </div>
        </div>
      </div>

      {/* Mobile Touch Pad */}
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
          {...makeTapButtonProps(() => {
            const p1 = bombersRef.current[0];
            if (p1 && playStateRef.current === 'playing') placeBomb(p1);
          })}
          className="h-16 px-6 rounded-xl bg-amber-500 text-[#14100b] font-bold text-sm active:scale-95 touch-none select-none"
        >
          БОМБА
        </button>
      </div>
    </div>
  );
};
