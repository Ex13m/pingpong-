import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InGameAvatarThumb } from './PlayerAvatar';
import {
  ArrowUpCircle,
  Bot,
  Flame,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Scissors,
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

interface QixArenaProps {
  mode: 'cpu' | 'local2p';
  theme: VisualTheme;
  modernDesign: ModernDesignConfig;
  crtScanlines: boolean;
  cpuDifficulty: CpuDifficulty;
  playerName: string;
  myTokens?: number;
  onSpendTokens?: (amount: number, label: string) => boolean;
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
const TARGET_PCT = 75;

interface QixRibbon {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface QixMonster {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  ribbons: QixRibbon[];
}

interface SlicerPlayer {
  gx: number;
  gy: number;
  safeGx: number;
  safeGy: number;
  drawing: boolean;
  trail: Array<{ gx: number; gy: number }>;
  claimedCells: number;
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

interface HelperDrone {
  owner: 1 | 2;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  level: number;
  nextPulseAt: number;
  stunnedUntil: number;
  pulseVisualUntil: number;
  pulseRadius: number;
}

interface DisruptorMine {
  owner: 1 | 2;
  x: number;
  y: number;
  expiresAt: number;
}

const QIX_P1_HELPER_KEY = 'atari_qix_p1_helper_lvl_v1';
const QIX_P2_HELPER_KEY = 'atari_qix_p2_helper_lvl_v1';
const MAX_HELPER_LEVEL = 5;

function loadStoredHelperLevel(key: string): number {
  try {
    const raw = parseInt(localStorage.getItem(key) || '1', 10);
    return Number.isFinite(raw) ? Math.max(1, Math.min(MAX_HELPER_LEVEL, raw)) : 1;
  } catch {
    return 1;
  }
}

function inBounds(gx: number, gy: number): boolean {
  return gx >= 0 && gx < COLS && gy >= 0 && gy < ROWS;
}

export const QixArena: React.FC<QixArenaProps> = ({
  mode,
  theme,
  modernDesign,
  crtScanlines,
  cpuDifficulty,
  playerName,
  myTokens = 0,
  onSpendTokens,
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
  const [score, setScore] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [capturedPct, setCapturedPct] = useState(0);
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(3);
  const [p2Lives, setP2Lives] = useState(3);
  const [callout, setCallout] = useState<string | null>(null);
  const [igorBanner, setIgorBanner] = useState<string | null>(null);
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [shaking, setShaking] = useState(false);
  const [matchWon, setMatchWon] = useState(false);
  const [p1HelperLevel, setP1HelperLevel] = useState<number>(() =>
    loadStoredHelperLevel(QIX_P1_HELPER_KEY)
  );
  const [p2HelperLevel, setP2HelperLevel] = useState<number>(() =>
    loadStoredHelperLevel(QIX_P2_HELPER_KEY)
  );

  const playStateRef = useRef<PlayState>('idle');
  const keysRef = useRef<Set<string>>(new Set());
  // Grid: 0=void, 1=claimed(P1/border), 2=P1 active trail, 3=P2 active trail, 4=claimed(P2)
  const gridRef = useRef<Uint8Array>(new Uint8Array(COLS * ROWS));
  const p1Ref = useRef<SlicerPlayer>({
    gx: Math.floor(COLS / 2),
    gy: ROWS - 1,
    safeGx: Math.floor(COLS / 2),
    safeGy: ROWS - 1,
    drawing: false,
    trail: [],
    claimedCells: 0,
  });
  const p2Ref = useRef<SlicerPlayer>({
    gx: Math.floor(COLS / 2),
    gy: 0,
    safeGx: Math.floor(COLS / 2),
    safeGy: 0,
    drawing: false,
    trail: [],
    claimedCells: 0,
  });
  const monsterRef = useRef<QixMonster>({
    x: W * 0.5,
    y: H * 0.5,
    vx: 165,
    vy: 135,
    angle: 0,
    ribbons: [],
  });
  const p1HelperRef = useRef<HelperDrone>({
    owner: 1,
    x: W * 0.25,
    y: H * 0.72,
    vx: 0,
    vy: 0,
    angle: 0,
    level: p1HelperLevel,
    nextPulseAt: 0,
    stunnedUntil: 0,
    pulseVisualUntil: 0,
    pulseRadius: 68,
  });
  const p2HelperRef = useRef<HelperDrone>({
    owner: 2,
    x: W * 0.75,
    y: H * 0.28,
    vx: 0,
    vy: 0,
    angle: 0,
    level: p2HelperLevel,
    nextPulseAt: 0,
    stunnedUntil: 0,
    pulseVisualUntil: 0,
    pulseRadius: 68,
  });
  const minesRef = useRef<DisruptorMine[]>([]);
  const sparksRef = useRef<Spark[]>([]);

  const moveAcc1Ref = useRef(0);
  const moveAcc2Ref = useRef(0);
  const scoreRef = useRef(0);
  const p2ScoreRef = useRef(0);
  const levelRef = useRef(1);
  const livesRef = useRef(3);
  const p2LivesRef = useRef(3);
  const capturedPctRef = useRef(0);
  const trickEnergyRef = useRef(100);
  const lineShieldUntilRef = useRef(0);
  const monsterFrozenUntilRef = useRef(0);
  const monsterSlowedUntilRef = useRef(0);
  const p1SlowedUntilRef = useRef(0);
  const p2SlowedUntilRef = useRef(0);
  const turboCutUntilRef = useRef(0);
  const bossSurgeUntilRef = useRef(0);
  const resultRecordedRef = useRef(false);
  const touchDirRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const effectiveEnemyHelperLevel =
    mode === 'local2p'
      ? p2HelperLevel
      : Math.min(
          MAX_HELPER_LEVEL,
          (cpuDifficulty === 'easy'
            ? 1
            : cpuDifficulty === 'pro'
              ? 2
              : cpuDifficulty === 'master'
                ? 3
                : 4) + (level > 1 ? 1 : 0)
        );

  useEffect(() => {
    p1HelperRef.current.level = p1HelperLevel;
    try {
      localStorage.setItem(QIX_P1_HELPER_KEY, String(p1HelperLevel));
    } catch {
      // Ignore storage errors
    }
  }, [p1HelperLevel]);

  useEffect(() => {
    p2HelperRef.current.level = effectiveEnemyHelperLevel;
    if (mode === 'local2p') {
      try {
        localStorage.setItem(QIX_P2_HELPER_KEY, String(p2HelperLevel));
      } catch {
        // Ignore storage errors
      }
    }
  }, [p2HelperLevel, effectiveEnemyHelperLevel, mode]);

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
      window.setTimeout(() => setCallout((prev) => (prev === msg ? null : prev)), 1450);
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

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 16) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 210;
      sparksRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        life: 0,
        maxLife: 220 + Math.random() * 240,
        size: 3 + Math.random() * 3.5,
      });
    }
  }, []);

  const recalcCapturedPct = useCallback(() => {
    const grid = gridRef.current;
    let innerTotal = 0;
    let innerClaimed = 0;
    for (let gy = 1; gy < ROWS - 1; gy++) {
      for (let gx = 1; gx < COLS - 1; gx++) {
        innerTotal++;
        const v = grid[gy * COLS + gx];
        if (v === 1 || v === 4) innerClaimed++;
      }
    }
    const pct = Math.round((innerClaimed / Math.max(1, innerTotal)) * 100);
    capturedPctRef.current = pct;
    setCapturedPct(pct);
    return pct;
  }, []);

  const initBoard = useCallback(
    (lvl: number) => {
      const grid = gridRef.current;
      grid.fill(0);
      for (let gx = 0; gx < COLS; gx++) {
        grid[gx] = 1;
        grid[(ROWS - 1) * COLS + gx] = 1;
      }
      for (let gy = 0; gy < ROWS; gy++) {
        grid[gy * COLS] = 1;
        grid[gy * COLS + (COLS - 1)] = 1;
      }

      p1Ref.current = {
        gx: Math.floor(COLS / 2),
        gy: ROWS - 1,
        safeGx: Math.floor(COLS / 2),
        safeGy: ROWS - 1,
        drawing: false,
        trail: [],
        claimedCells: 0,
      };
      p2Ref.current = {
        gx: Math.floor(COLS / 2),
        gy: 0,
        safeGx: Math.floor(COLS / 2),
        safeGy: 0,
        drawing: false,
        trail: [],
        claimedCells: 0,
      };

      const spd =
        (cpuDifficulty === 'easy' ? 125 : cpuDifficulty === 'master' ? 205 : 165) +
        (lvl - 1) * 24;
      monsterRef.current = {
        x: W * 0.5,
        y: H * 0.5,
        vx: (Math.random() < 0.5 ? -1 : 1) * spd,
        vy: (Math.random() < 0.5 ? -1 : 1) * spd * 0.85,
        angle: 0,
        ribbons: [],
      };
      const enemyLvl =
        mode === 'local2p'
          ? p2HelperLevel
          : Math.min(
              MAX_HELPER_LEVEL,
              (cpuDifficulty === 'easy'
                ? 1
                : cpuDifficulty === 'pro'
                  ? 2
                  : cpuDifficulty === 'master'
                    ? 3
                    : 4) + (lvl > 1 ? 1 : 0)
            );
      const nowInit = Date.now();
      p1HelperRef.current = {
        owner: 1,
        x: W * 0.28,
        y: H * 0.72,
        vx: 0,
        vy: 0,
        angle: 0,
        level: p1HelperLevel,
        nextPulseAt: nowInit + 1800,
        stunnedUntil: 0,
        pulseVisualUntil: 0,
        pulseRadius: 68 + p1HelperLevel * 14,
      };
      p2HelperRef.current = {
        owner: 2,
        x: W * 0.72,
        y: H * 0.28,
        vx: 0,
        vy: 0,
        angle: Math.PI,
        level: enemyLvl,
        nextPulseAt: nowInit + 2400,
        stunnedUntil: 0,
        pulseVisualUntil: 0,
        pulseRadius: 68 + enemyLvl * 14,
      };
      minesRef.current = [];
      monsterSlowedUntilRef.current = 0;
      p1SlowedUntilRef.current = 0;
      p2SlowedUntilRef.current = 0;
      recalcCapturedPct();
    },
    [cpuDifficulty, mode, p1HelperLevel, p2HelperLevel, recalcCapturedPct]
  );

  const upgradeP1Helper = useCallback(
    (useTokens: boolean) => {
      if (p1HelperLevel >= MAX_HELPER_LEVEL) return;
      const scoreCost = p1HelperLevel * 350;
      const tokenCost = p1HelperLevel * 200;
      if (useTokens) {
        if (!onSpendTokens || myTokens < tokenCost) return;
        const ok = onSpendTokens(
          tokenCost,
          `Прокачка помощника P1 (Свет-Крой) до ур. ${p1HelperLevel + 1}`
        );
        if (!ok) return;
      } else {
        if (scoreRef.current < scoreCost) return;
        scoreRef.current -= scoreCost;
        setScore(scoreRef.current);
      }
      const nextLvl = Math.min(MAX_HELPER_LEVEL, p1HelperLevel + 1);
      setP1HelperLevel(nextLvl);
      p1HelperRef.current.level = nextLvl;
      p1HelperRef.current.pulseRadius = 68 + nextLvl * 14;
      soundEngine.playPowerup();
      flashCallout(`ПОМОЩНИК P1 ПРОКАЧАН ДО LV.${nextLvl}!`, true);
    },
    [p1HelperLevel, myTokens, onSpendTokens, flashCallout]
  );

  const upgradeP2Helper = useCallback(() => {
    if (mode !== 'local2p' || p2HelperLevel >= MAX_HELPER_LEVEL) return;
    const scoreCost = p2HelperLevel * 350;
    if (p2ScoreRef.current < scoreCost) return;
    p2ScoreRef.current -= scoreCost;
    setP2Score(p2ScoreRef.current);
    const nextLvl = Math.min(MAX_HELPER_LEVEL, p2HelperLevel + 1);
    setP2HelperLevel(nextLvl);
    p2HelperRef.current.level = nextLvl;
    p2HelperRef.current.pulseRadius = 68 + nextLvl * 14;
    soundEngine.playPowerup();
    flashCallout(`ПОМОЩНИК P2 ПРОКАЧАН ДО LV.${nextLvl}!`, true);
  }, [mode, p2HelperLevel, flashCallout]);

  const concludeMatch = useCallback(
    (won: boolean) => {
      if (playStateRef.current === 'gameover') return;
      playStateRef.current = 'gameover';
      setMatchWon(won);
      setPlayState('gameover');
      soundEngine.stopMusic();
      if (won) {
        soundEngine.playVictory();
        if (isIgorMode) {
          soundEngine.speakRussian('Ты отрезал почти весь мой полигон!', 0.9, 1.0);
        }
      } else {
        soundEngine.playGameOver();
        if (isIgorMode) {
          soundEngine.speakRussian('Квантовый вихрь перерезал твой луч!', 0.78, 0.96);
        }
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode,
          cpuDifficulty,
          won,
          maxRally: Math.max(capturedPctRef.current, levelRef.current * 25),
          playerScore: scoreRef.current,
          opponentScore: mode === 'local2p' ? p2ScoreRef.current : 0,
        });
      }
    },
    [mode, cpuDifficulty, isIgorMode, onRecordResult]
  );

  const startGame = useCallback(() => {
    soundEngine.unlock();
    scoreRef.current = 0;
    p2ScoreRef.current = 0;
    levelRef.current = 1;
    livesRef.current = isIgorMode ? 4 : 3;
    p2LivesRef.current = 3;
    trickEnergyRef.current = 100;
    lineShieldUntilRef.current = 0;
    monsterFrozenUntilRef.current = 0;
    turboCutUntilRef.current = 0;
    bossSurgeUntilRef.current = 0;
    resultRecordedRef.current = false;
    sparksRef.current = [];
    touchDirRef.current = { dx: 0, dy: 0 };

    setScore(0);
    setP2Score(0);
    setLevel(1);
    setLives(livesRef.current);
    setP2Lives(3);
    setTrickEnergy(100);
    setCallout(null);
    setIgorBanner(null);
    setMatchWon(false);

    initBoard(1);

    if (isIgorMode) {
      soundEngine.playIgorWarning();
      flashIgorBanner('ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: ЗАХВАТИ 75% ПОЛЯ НА 2 УРОВНЯХ (УР. 1/2 И 2/2)!');
    }
    playStateRef.current = 'playing';
    setPlayState('playing');
    soundEngine.setIntensity(2);
    soundEngine.startMusic();
  }, [isIgorMode, initBoard, flashIgorBanner]);

  useEffect(() => {
    soundEngine.stopMusic();
    playStateRef.current = 'idle';
    setPlayState('idle');
  }, [mode, cpuDifficulty]);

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

  // II-Gor Boss Qix Surge & Taunts (makes Boss mode unmistakably alive & readable!)
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (playStateRef.current !== 'playing' || Date.now() < monsterFrozenUntilRef.current) return;
      bossSurgeUntilRef.current = Date.now() + 3400;
      const m = monsterRef.current;
      spawnBurst(m.x, m.y, '#F43F5E', 18);
      soundEngine.playTrickSfx('cheat');
      soundEngine.speakRussian('Вихрь И-И-горя ускоряется! Береги луч!', 0.84, 1.05);
      flashIgorBanner('И-И-ГОРЬ РАЗГОНЯЕТ ВИХРЬ НА 3.4 СЕК — ЗАМЫКАЙ ЛИНИЮ ИЛИ ЖМИ [3] ЛЁД!');
    }, 8200);
    return () => window.clearInterval(id);
  }, [isIgorMode, playState, spawnBurst, flashIgorBanner]);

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
        lineShieldUntilRef.current = now + 5500;
        soundEngine.playTrickSfx('shield');
        flashCallout('НЕПРОБИВАЕМАЯ ЛАЗЕРНАЯ ЛИНИЯ НА 5.5 СЕК!', true);
      } else if (trickId === 2) {
        turboCutUntilRef.current = now + 5500;
        soundEngine.playPowerup();
        flashCallout('ТУРБО-РЕЗ x2 СКОРОСТЬ!', true);
      } else if (trickId === 3) {
        monsterFrozenUntilRef.current = now + 4500;
        soundEngine.playTrickSfx('freeze');
        flashCallout('ВИХРЬ И-И-ГОРЯ ЗАМОРОЖЕН НА 4.5 СЕК!', true);
      } else if (trickId === 4) {
        // Instant corner slice bonus!
        const grid = gridRef.current;
        const m = monsterRef.current;
        const mgx = Math.floor(m.x / CELL);
        const mgy = Math.floor(m.y / CELL);
        const targetSideX = mgx > COLS / 2 ? 1 : COLS - 12;
        let grabbed = 0;
        for (let gy = 1; gy < ROWS - 1; gy++) {
          for (let gx = targetSideX; gx < targetSideX + 11; gx++) {
            if (inBounds(gx, gy) && grid[gy * COLS + gx] === 0) {
              grid[gy * COLS + gx] = 1;
              grabbed++;
            }
          }
        }
        scoreRef.current += grabbed * 12;
        setScore(scoreRef.current);
        const pct = recalcCapturedPct();
        soundEngine.playTrickSfx('smash');
        flashCallout(`АВТО-ЗАХВАТ СЕКТОРА! ПОЛЕ: ${pct}%`, true);
        if (pct >= TARGET_PCT) {
          if (levelRef.current >= 2) {
            concludeMatch(true);
          } else {
            levelRef.current += 1;
            setLevel(levelRef.current);
            scoreRef.current += 800;
            setScore(scoreRef.current);
            soundEngine.playVictory();
            flashCallout(`УРОВЕНЬ ${levelRef.current} / 2! ВИХРЬ УСКОРИЛСЯ! +800`, true);
            initBoard(levelRef.current);
          }
        }
      }
    },
    [isIgorMode, recalcCapturedPct, initBoard, concludeMatch, flashCallout]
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
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter'].includes(e.code)) {
        e.preventDefault();
        blurActiveButton();
      }
      if (playStateRef.current === 'idle' && (e.code === 'Space' || e.code === 'Enter')) {
        startGame();
        return;
      }
      keysRef.current.add(e.code);
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        touchDirRef.current = { dx: 0, dy: 0 };
      }
      if (playStateRef.current === 'playing') {
        if (e.code === 'Digit1') triggerPlayerTrick(1);
        if (e.code === 'Digit2') triggerPlayerTrick(2);
        if (e.code === 'Digit3') triggerPlayerTrick(3);
        if (e.code === 'Digit4') triggerPlayerTrick(4);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);
    const clearKeys = () => {
      keysRef.current.clear();
      touchDirRef.current = { dx: 0, dy: 0 };
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
    };
  }, [
    triggerPlayerTrick,
    togglePause,
    toggleFullscreen,
    exitFullscreen,
    isFullscreenRef,
    startGame,
  ]);

  // Main Qix Light-Slice Loop + BFS Territory Capture!
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const completeSlice = (player: SlicerPlayer, owner: 1 | 2) => {
      const grid = gridRef.current;
      const claimVal = owner === 1 ? 1 : 4;

      // 1. Solidify the active cut-line
      let solidCount = 0;
      for (const pt of player.trail) {
        grid[pt.gy * COLS + pt.gx] = claimVal;
        solidCount++;
      }
      player.trail = [];
      player.drawing = false;

      // 2. Flood-fill from the Qix monster's cell to see which void cells remain open
      const m = monsterRef.current;
      let startGx = Math.max(1, Math.min(COLS - 2, Math.floor(m.x / CELL)));
      let startGy = Math.max(1, Math.min(ROWS - 2, Math.floor(m.y / CELL)));
      if (grid[startGy * COLS + startGx] !== 0) {
        // Find nearest void cell if monster is right on the edge
        outer: for (let r = 1; r <= 6; r++) {
          for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
              const nx = startGx + dx;
              const ny = startGy + dy;
              if (inBounds(nx, ny) && grid[ny * COLS + nx] === 0) {
                startGx = nx;
                startGy = ny;
                break outer;
              }
            }
          }
        }
      }

      const visited = new Uint8Array(COLS * ROWS);
      if (grid[startGy * COLS + startGx] === 0) {
        const qx: number[] = [startGx];
        const qy: number[] = [startGy];
        visited[startGy * COLS + startGx] = 1;
        let head = 0;
        while (head < qx.length) {
          const cx = qx[head];
          const cy = qy[head];
          head++;
          const neighbors = [
            [cx + 1, cy],
            [cx - 1, cy],
            [cx, cy + 1],
            [cx, cy - 1],
          ];
          for (const [nx, ny] of neighbors) {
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
      }

      // 3. Every unvisited void cell is cleanly CAPTURED!
      let captured = solidCount;
      let sumX = 0;
      let sumY = 0;
      for (let gy = 1; gy < ROWS - 1; gy++) {
        for (let gx = 1; gx < COLS - 1; gx++) {
          const idx = gy * COLS + gx;
          if (grid[idx] === 0 && !visited[idx]) {
            grid[idx] = claimVal;
            captured++;
            sumX += gx * CELL;
            sumY += gy * CELL;
          }
        }
      }

      player.claimedCells += captured;
      const pts = captured * (captured > 180 ? 24 : 16);
      if (owner === 2 && mode === 'local2p') {
        p2ScoreRef.current += pts;
        setP2Score(p2ScoreRef.current);
      } else {
        scoreRef.current += pts;
        setScore(scoreRef.current);
      }
      if (isIgorMode && owner === 1) {
        trickEnergyRef.current = Math.min(100, trickEnergyRef.current + Math.min(28, Math.floor(captured / 12)));
        setTrickEnergy(Math.floor(trickEnergyRef.current));
      }

      const pct = recalcCapturedPct();
      soundEngine.playPowerup();
      if (captured > 20) {
        spawnBurst(
          sumX / Math.max(1, captured - solidCount) || player.gx * CELL,
          sumY / Math.max(1, captured - solidCount) || player.gy * CELL,
          owner === 1 ? '#FACC15' : '#38BDF8',
          22
        );
      }
      if (captured >= 160) {
        flashCallout(`МЕГА-КРОЙ! +${pts} (${pct}%)`, true);
      } else if (captured >= 55) {
        flashCallout(`ЗАХВАТ! +${pts}`);
      }

      if (pct >= TARGET_PCT) {
        if (mode === 'local2p') {
          concludeMatch(scoreRef.current >= p2ScoreRef.current);
        } else if (isIgorMode && levelRef.current >= 2) {
          concludeMatch(true);
        } else {
          levelRef.current += 1;
          setLevel(levelRef.current);
          scoreRef.current += 800;
          setScore(scoreRef.current);
          soundEngine.playVictory();
          flashCallout(`УРОВЕНЬ ${levelRef.current}! ВИХРЬ УСКОРИЛСЯ! +800`, true);
          initBoard(levelRef.current);
        }
      }
    };

    const failPlayerLine = (player: SlicerPlayer, owner: 1 | 2) => {
      const grid = gridRef.current;
      for (const pt of player.trail) {
        if (grid[pt.gy * COLS + pt.gx] === (owner === 1 ? 2 : 3)) {
          grid[pt.gy * COLS + pt.gx] = 0;
        }
      }
      spawnBurst(player.gx * CELL, player.gy * CELL, '#F43F5E', 24);
      player.trail = [];
      player.drawing = false;
      player.gx = player.safeGx;
      player.gy = player.safeGy;

      if (mode === 'local2p' && owner === 2) {
        p2LivesRef.current -= 1;
        setP2Lives(p2LivesRef.current);
        soundEngine.playScore(true);
        triggerShake();
        if (p2LivesRef.current <= 0) {
          concludeMatch(true);
        } else {
          flashCallout(`ЛИНИЯ P2 ПЕРЕРЕЗАНА! ЖИЗНЕЙ P2: ${p2LivesRef.current}`, true);
        }
      } else {
        livesRef.current -= 1;
        setLives(livesRef.current);
        soundEngine.playScore(false);
        triggerShake();
        if (livesRef.current <= 0) {
          concludeMatch(false);
        } else {
          flashCallout(
            mode === 'local2p'
              ? `ЛИНИЯ P1 ПЕРЕРЕЗАНА! ЖИЗНЕЙ P1: ${livesRef.current}`
              : `ЛИНИЯ ПЕРЕРЕЗАНА! ЖИЗНЕЙ: ${livesRef.current}`,
            true
          );
        }
      }
    };

    const stepPlayer = (player: SlicerPlayer, dx: number, dy: number, owner: 1 | 2) => {
      if (dx === 0 && dy === 0) return;
      const nx = player.gx + dx;
      const ny = player.gy + dy;
      if (!inBounds(nx, ny)) return;

      const grid = gridRef.current;
      const trailVal = owner === 1 ? 2 : 3;
      const dest = grid[ny * COLS + nx];

      // Cannot cross own active trail
      if (dest === trailVal) return;

      const isDestClaimed = dest === 1 || dest === 4;
      if (!player.drawing) {
        if (isDestClaimed) {
          // Move safely along claimed territory
          player.gx = nx;
          player.gy = ny;
          player.safeGx = nx;
          player.safeGy = ny;
        } else if (dest === 0) {
          // Venture out into void to start slicing!
          player.drawing = true;
          player.gx = nx;
          player.gy = ny;
          grid[ny * COLS + nx] = trailVal;
          player.trail.push({ gx: nx, gy: ny });
          soundEngine.playTunnelWall(1, false);
        }
      } else {
        if (dest === 0) {
          player.gx = nx;
          player.gy = ny;
          grid[ny * COLS + nx] = trailVal;
          player.trail.push({ gx: nx, gy: ny });
        } else if (isDestClaimed) {
          // Returned to safe claimed edge — COMPLETE THE SLICE!
          player.gx = nx;
          player.gy = ny;
          player.safeGx = nx;
          player.safeGy = ny;
          completeSlice(player, owner);
        }
      }
    };

    const frame = (nowPerf: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (nowPerf - lastTs) / 1000));
      lastTs = nowPerf;
      const nowMs = Date.now();
      const activeDesign = modernDesignRef.current;

      if (playStateRef.current === 'playing') {
        const keys = keysRef.current;
        const p1BaseStep = nowMs < turboCutUntilRef.current ? 0.036 : 0.055;
        const p1Step = nowMs < p1SlowedUntilRef.current ? p1BaseStep * 1.68 : p1BaseStep;
        moveAcc1Ref.current += dt;
        if (moveAcc1Ref.current >= p1Step) {
          moveAcc1Ref.current = 0;
          let dx = 0;
          let dy = 0;
          const up = mode === 'local2p' ? keys.has('KeyW') : keys.has('KeyW') || keys.has('ArrowUp');
          const down = mode === 'local2p' ? keys.has('KeyS') : keys.has('KeyS') || keys.has('ArrowDown');
          const left = mode === 'local2p' ? keys.has('KeyA') : keys.has('KeyA') || keys.has('ArrowLeft');
          const right = mode === 'local2p' ? keys.has('KeyD') : keys.has('KeyD') || keys.has('ArrowRight');
          if (left) dx = -1;
          else if (right) dx = 1;
          else if (up) dy = -1;
          else if (down) dy = 1;
          else if (touchDirRef.current.dx !== 0 || touchDirRef.current.dy !== 0) {
            dx = touchDirRef.current.dx;
            dy = touchDirRef.current.dy;
          }
          stepPlayer(p1Ref.current, dx, dy, 1);
        }

        if (mode === 'local2p') {
          const p2Step = nowMs < p2SlowedUntilRef.current ? 0.092 : 0.055;
          moveAcc2Ref.current += dt;
          if (moveAcc2Ref.current >= p2Step) {
            moveAcc2Ref.current = 0;
            let dx = 0;
            let dy = 0;
            if (keys.has('ArrowLeft')) dx = -1;
            else if (keys.has('ArrowRight')) dx = 1;
            else if (keys.has('ArrowUp')) dy = -1;
            else if (keys.has('ArrowDown')) dy = 1;
            stepPlayer(p2Ref.current, dx, dy, 2);
          }
        }

        // --- UPDATE UPGRADEABLE HELPER DRONES (INTERFERING WITH OPPONENTS!) ---
        const h1 = p1HelperRef.current;
        const h2 = p2HelperRef.current;
        const qixM = monsterRef.current;
        const p1PosX = p1Ref.current.gx * CELL + CELL * 0.5;
        const p1PosY = p1Ref.current.gy * CELL + CELL * 0.5;
        const p2PosX = p2Ref.current.gx * CELL + CELL * 0.5;
        const p2PosY = p2Ref.current.gy * CELL + CELL * 0.5;

        const snipTrailSoft = (target: SlicerPlayer, owner: 1 | 2, byLabel: string) => {
          const grid = gridRef.current;
          const trailVal = owner === 1 ? 2 : 3;
          for (const pt of target.trail) {
            if (grid[pt.gy * COLS + pt.gx] === trailVal) grid[pt.gy * COLS + pt.gx] = 0;
          }
          spawnBurst(target.gx * CELL + CELL * 0.5, target.gy * CELL + CELL * 0.5, '#F43F5E', 18);
          target.trail = [];
          target.drawing = false;
          target.gx = target.safeGx;
          target.gy = target.safeGy;
          soundEngine.playTrickSfx('cheat');
          flashCallout(byLabel, true);
        };

        // Helper 1 (Player 1's upgraded helper interferes with Opponent / Boss / P2!)
        h1.angle += dt * (2.6 + h1.level * 0.45);
        if (nowMs >= h1.stunnedUntil) {
          // Target: in 2P mode hunt P2; in CPU/Boss mode intercept Boss Helper or Qix Monster
          const enemyThreatDist = Math.hypot(h2.x - p1PosX, h2.y - p1PosY);
          const targetX =
            mode === 'local2p'
              ? p2PosX
              : enemyThreatDist < 220 && nowMs >= h2.stunnedUntil
                ? h2.x
                : qixM.x;
          const targetY =
            mode === 'local2p'
              ? p2PosY
              : enemyThreatDist < 220 && nowMs >= h2.stunnedUntil
                ? h2.y
                : qixM.y;
          const dx1 = targetX - h1.x;
          const dy1 = targetY - h1.y;
          const dist1 = Math.max(1, Math.hypot(dx1, dy1));
          const speed1 = 105 + h1.level * 26;
          h1.vx += ((dx1 / dist1) * speed1 - h1.vx) * Math.min(1, dt * 4.2);
          h1.vy += ((dy1 / dist1) * speed1 - h1.vy) * Math.min(1, dt * 4.2);
          h1.x = Math.max(24, Math.min(W - 24, h1.x + h1.vx * dt));
          h1.y = Math.max(24, Math.min(H - 24, h1.y + h1.vy * dt));

          if (nowMs >= h1.nextPulseAt && dist1 < 130 + h1.level * 18) {
            const cooldown = Math.max(2000, 4800 - h1.level * 520);
            h1.nextPulseAt = nowMs + cooldown;
            h1.pulseVisualUntil = nowMs + 420;
            h1.pulseRadius = 72 + h1.level * 15;
            soundEngine.playTrickSfx('freeze');
            spawnBurst(h1.x, h1.y, '#22D3EE', 14);

            if (mode === 'local2p') {
              p2SlowedUntilRef.current = nowMs + 1700 + h1.level * 320;
              if (h1.level >= 2 && minesRef.current.length < 6) {
                minesRef.current.push({
                  owner: 1,
                  x: h1.x,
                  y: h1.y,
                  expiresAt: nowMs + 5000,
                });
              }
              if (h1.level >= 3 && p2Ref.current.drawing && p2Ref.current.trail.length > 3) {
                const hitP2Trail = p2Ref.current.trail.some(
                  (pt) => Math.hypot(pt.gx * CELL + 7.5 - h1.x, pt.gy * CELL + 7.5 - h1.y) < h1.pulseRadius * 0.72
                );
                if (hitP2Trail) {
                  scoreRef.current += 150;
                  setScore(scoreRef.current);
                  snipTrailSoft(p2Ref.current, 2, 'ПОМОЩНИК P1 СБИЛ ЛУЧ P2! +150');
                }
              }
            } else {
              // Disrupt Qix Monster & Stun Enemy Helper Drone!
              monsterSlowedUntilRef.current = nowMs + 1800 + h1.level * 380;
              // Push Qix away from P1!
              const pushX = qixM.x - p1PosX;
              const pushY = qixM.y - p1PosY;
              const pushD = Math.max(1, Math.hypot(pushX, pushY));
              qixM.vx += (pushX / pushD) * (60 + h1.level * 22);
              qixM.vy += (pushY / pushD) * (60 + h1.level * 22);
              if (Math.hypot(h2.x - h1.x, h2.y - h1.y) < h1.pulseRadius + 30) {
                h2.stunnedUntil = nowMs + 2200 + h1.level * 420;
                spawnBurst(h2.x, h2.y, '#38BDF8', 16);
                scoreRef.current += 60 * h1.level;
                setScore(scoreRef.current);
              }
            }
          }
        }

        // Helper 2 (Opponent / Boss I-I-Gor / P2's upgraded helper interferes with Player 1!)
        h2.angle -= dt * (2.6 + h2.level * 0.45);
        if (nowMs >= h2.stunnedUntil) {
          // Hunt Player 1 (and target active trail when P1 is slicing!)
          let tx2 = p1PosX;
          let ty2 = p1PosY;
          if (p1Ref.current.drawing && p1Ref.current.trail.length > 0) {
            const midPt = p1Ref.current.trail[Math.floor(p1Ref.current.trail.length / 2)];
            tx2 = midPt.gx * CELL + CELL * 0.5;
            ty2 = midPt.gy * CELL + CELL * 0.5;
          }
          const dx2 = tx2 - h2.x;
          const dy2 = ty2 - h2.y;
          const dist2 = Math.max(1, Math.hypot(dx2, dy2));
          const speed2 = 96 + h2.level * 23;
          h2.vx += ((dx2 / dist2) * speed2 - h2.vx) * Math.min(1, dt * 3.8);
          h2.vy += ((dy2 / dist2) * speed2 - h2.vy) * Math.min(1, dt * 3.8);
          h2.x = Math.max(24, Math.min(W - 24, h2.x + h2.vx * dt));
          h2.y = Math.max(24, Math.min(H - 24, h2.y + h2.vy * dt));

          if (nowMs >= h2.nextPulseAt && dist2 < 120 + h2.level * 16) {
            const cooldown2 = Math.max(2300, 5400 - h2.level * 500);
            h2.nextPulseAt = nowMs + cooldown2;
            h2.pulseVisualUntil = nowMs + 420;
            h2.pulseRadius = 66 + h2.level * 13;
            spawnBurst(h2.x, h2.y, '#FB7185', 12);

            if (nowMs >= lineShieldUntilRef.current) {
              p1SlowedUntilRef.current = nowMs + 1450 + h2.level * 260;
              if (h2.level >= 2 && minesRef.current.length < 6) {
                minesRef.current.push({
                  owner: 2,
                  x: h2.x,
                  y: h2.y,
                  expiresAt: nowMs + 4800,
                });
              }
              if (h2.level >= 3 && p1Ref.current.drawing && p1Ref.current.trail.length > 4) {
                const hitP1Trail = p1Ref.current.trail.some(
                  (pt) => Math.hypot(pt.gx * CELL + 7.5 - h2.x, pt.gy * CELL + 7.5 - h2.y) < h2.pulseRadius * 0.62
                );
                if (hitP1Trail) {
                  if (mode === 'local2p') {
                    p2ScoreRef.current += 150;
                    setP2Score(p2ScoreRef.current);
                    snipTrailSoft(p1Ref.current, 1, 'ПОМОЩНИК P2 СБИЛ ЛУЧ P1! +150');
                  } else {
                    snipTrailSoft(
                      p1Ref.current,
                      1,
                      isIgorMode ? 'ДРОН И-И-ГОРЯ СБИЛ ТВОЙ ЛУЧ!' : 'ДРОН СОПЕРНИКА СБИЛ ЛУЧ!'
                    );
                  }
                }
              }
            }
          }
        }

        // Update Disruptor Mines (slow opponent who touches them!)
        const aliveMines: DisruptorMine[] = [];
        for (const mine of minesRef.current) {
          if (nowMs >= mine.expiresAt) continue;
          if (mine.owner === 2 && Math.hypot(p1PosX - mine.x, p1PosY - mine.y) < 22) {
            if (nowMs >= lineShieldUntilRef.current) {
              p1SlowedUntilRef.current = nowMs + 1600;
              spawnBurst(mine.x, mine.y, '#FB7185', 10);
            }
            continue;
          }
          if (mode === 'local2p' && mine.owner === 1 && Math.hypot(p2PosX - mine.x, p2PosY - mine.y) < 22) {
            p2SlowedUntilRef.current = nowMs + 1600;
            spawnBurst(mine.x, mine.y, '#22D3EE', 10);
            continue;
          }
          aliveMines.push(mine);
        }
        minesRef.current = aliveMines;

        // Update Living Qix Monster!
        const m = monsterRef.current;
        if (nowMs >= monsterFrozenUntilRef.current) {
          // In II-Gor mode, gently hunts toward active cut-line!
          if (isIgorMode && p1Ref.current.drawing) {
            const tx = p1Ref.current.gx * CELL + CELL * 0.5;
            const ty = p1Ref.current.gy * CELL + CELL * 0.5;
            const ddx = tx - m.x;
            const ddy = ty - m.y;
            const d = Math.max(1, Math.hypot(ddx, ddy));
            m.vx += (ddx / d) * 140 * dt;
            m.vy += (ddy / d) * 140 * dt;
            const maxS = 220 + (levelRef.current - 1) * 20;
            const curS = Math.hypot(m.vx, m.vy);
            if (curS > maxS) {
              m.vx = (m.vx / curS) * maxS;
              m.vy = (m.vy / curS) * maxS;
            }
          }

          const surgeMult = isIgorMode && nowMs < bossSurgeUntilRef.current ? 1.38 : 1.0;
          const helperSlowMult =
            nowMs < monsterSlowedUntilRef.current
              ? Math.max(0.38, 0.68 - p1HelperRef.current.level * 0.06)
              : 1.0;
          const grid = gridRef.current;
          const nextX = m.x + m.vx * dt * surgeMult * helperSlowMult;
          const nextY = m.y + m.vy * dt * surgeMult * helperSlowMult;
          const gxNext = Math.floor(nextX / CELL);
          const gyCur = Math.floor(m.y / CELL);
          const gxCur = Math.floor(m.x / CELL);
          const gyNext = Math.floor(nextY / CELL);

          const isSolid = (gx: number, gy: number) =>
            !inBounds(gx, gy) || grid[gy * COLS + gx] === 1 || grid[gy * COLS + gx] === 4;

          if (isSolid(gxNext, gyCur)) {
            m.vx = -m.vx;
          } else {
            m.x = nextX;
          }
          if (isSolid(gxCur, gyNext)) {
            m.vy = -m.vy;
          } else {
            m.y = nextY;
          }

          m.angle += dt * 2.8;
          const rad = 24;
          m.ribbons.push({
            x1: m.x + Math.cos(m.angle) * rad,
            y1: m.y + Math.sin(m.angle) * rad,
            x2: m.x + Math.cos(m.angle + 2.2) * rad,
            y2: m.y + Math.sin(m.angle + 2.2) * rad,
          });
          if (m.ribbons.length > 9) m.ribbons.shift();

          // Check if monster slices any active player laser trail!
          if (nowMs >= lineShieldUntilRef.current) {
            const hitCheck = (player: SlicerPlayer, owner: 1 | 2) => {
              if (!player.drawing) return;
              for (const pt of player.trail) {
                const px = pt.gx * CELL + CELL * 0.5;
                const py = pt.gy * CELL + CELL * 0.5;
                if (Math.hypot(px - m.x, py - m.y) < 22) {
                  failPlayerLine(player, owner);
                  break;
                }
              }
            };
            hitCheck(p1Ref.current, 1);
            if (mode === 'local2p') hitCheck(p2Ref.current, 2);
          }
        }
      }

      // --- RENDER QIX LIGHT-SLICE ARENA ---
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
        ctx.fillStyle = isIgorMode ? '#14090b' : '#070709';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, activeDesign, isIgorMode, nowPerf, reducedMotion);
        if (theme !== 'nano') {
          ctx.fillStyle = 'rgba(4, 6, 14, 0.28)';
          ctx.fillRect(0, 0, W, H);
        }
      }

      const p1Col = theme === 'atari' ? '#F59E0B' : activeDesign.leftPaddleColor;
      const p2Col = theme === 'atari' ? '#38BDF8' : activeDesign.rightPaddleColor;

      // Render Territory Grid & Active Laser Lines
      const grid = gridRef.current;
      for (let gy = 0; gy < ROWS; gy++) {
        for (let gx = 0; gx < COLS; gx++) {
          const v = grid[gy * COLS + gx];
          if (v === 0) continue;
          const x = gx * CELL;
          const y = gy * CELL;
          if (v === 1) {
            ctx.fillStyle = isIgorMode
              ? 'rgba(244, 63, 94, 0.28)'
              : theme === 'atari'
                ? 'rgba(245, 158, 11, 0.28)'
                : 'rgba(56, 189, 248, 0.28)';
            ctx.fillRect(x, y, CELL, CELL);
            ctx.strokeStyle = isIgorMode
              ? 'rgba(251, 113, 133, 0.4)'
              : theme === 'atari'
                ? 'rgba(251, 191, 36, 0.35)'
                : 'rgba(125, 211, 252, 0.35)';
            ctx.lineWidth = 0.7;
            ctx.strokeRect(x + 0.5, y + 0.5, CELL - 1, CELL - 1);
          } else if (v === 4) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.30)';
            ctx.fillRect(x, y, CELL, CELL);
          } else if (v === 2) {
            ctx.fillStyle = nowMs < lineShieldUntilRef.current ? '#10B981' : '#FEF08A';
            ctx.fillRect(x + 3, y + 3, CELL - 6, CELL - 6);
          } else if (v === 3) {
            ctx.fillStyle = '#38BDF8';
            ctx.fillRect(x + 3, y + 3, CELL - 6, CELL - 6);
          }
        }
      }

      // Render Living Atari Vector Qix Monster!
      const m = monsterRef.current;
      ctx.save();
      const frozen = nowMs < monsterFrozenUntilRef.current;
      m.ribbons.forEach((rb, idx) => {
        const ratio = (idx + 1) / m.ribbons.length;
        ctx.strokeStyle = frozen
          ? '#38BDF8'
          : isIgorMode
            ? idx % 2 === 0
              ? '#F43F5E'
              : '#FACC15'
            : idx % 2 === 0
              ? '#FB7185'
              : '#38BDF8';
        ctx.globalAlpha = ratio * 0.92;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(rb.x1, rb.y1);
        ctx.lineTo(rb.x2, rb.y2);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = frozen ? '#BAE6FD' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(m.x, m.y, 5, 0, Math.PI * 2);
      ctx.fill();
      if (isIgorMode) {
        const surging = nowMs < bossSurgeUntilRef.current;
        ctx.fillStyle = frozen ? '#38BDF8' : surging ? '#FACC15' : '#FB7185';
        ctx.font = 'bold 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(frozen ? 'И-И-ГОРЬ (ЛЁД)' : surging ? 'И-И-ГОРЬ ⚡' : 'И-И-ГОРЬ', m.x, m.y - 28);
      }
      ctx.restore();

      // Render Player Cutter Marker(s)
      const drawSlicer = (p: SlicerPlayer, col: string, label?: string) => {
        const cx = p.gx * CELL + CELL * 0.5;
        const cy = p.gy * CELL + CELL * 0.5;
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx + 8, cy);
        ctx.lineTo(cx, cy + 8);
        ctx.lineTo(cx - 8, cy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (label) {
          ctx.fillStyle = col;
          ctx.font = 'bold 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(label, cx, cy - 12);
        }
        ctx.restore();
      };

      drawSlicer(p1Ref.current, p1Col, mode === 'local2p' ? 'P1' : undefined);
      if (mode === 'local2p') {
        drawSlicer(p2Ref.current, p2Col, 'P2');
      }

      // Render Disruptor Mines
      for (const mine of minesRef.current) {
        ctx.save();
        ctx.strokeStyle = mine.owner === 1 ? '#22D3EE' : '#FB7185';
        ctx.fillStyle = mine.owner === 1 ? 'rgba(34,211,238,0.22)' : 'rgba(251,113,133,0.22)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(mine.x, mine.y, 8 + Math.sin(nowPerf * 0.01) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Render Both Players' Upgraded Helper Drones!
      const drawHelperDrone = (drone: HelperDrone, col: string, label: string) => {
        const stunned = nowMs < drone.stunnedUntil;
        ctx.save();
        // EMP Pulse wave
        if (nowMs < drone.pulseVisualUntil) {
          const progress = 1 - (drone.pulseVisualUntil - nowMs) / 420;
          ctx.strokeStyle = col;
          ctx.globalAlpha = Math.max(0, 1 - progress) * 0.85;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(drone.x, drone.y, 14 + drone.pulseRadius * progress, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        // Rotating orbital shield ring
        ctx.translate(drone.x, drone.y);
        ctx.save();
        ctx.rotate(drone.angle);
        ctx.strokeStyle = stunned ? '#94A3B8' : col;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 15 + drone.level * 1.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        // Hexagonal chassis
        ctx.fillStyle = stunned ? '#334155' : '#0F172A';
        ctx.strokeStyle = stunned ? '#CBD5E1' : col;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const r = 9.5 + drone.level * 0.6;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Core eye
        ctx.fillStyle = stunned ? '#94A3B8' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // Level pips & label
        ctx.fillStyle = stunned ? '#CBD5E1' : col;
        ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(stunned ? `${label} ⚡` : `${label} Lv.${drone.level}`, 0, -22);
        ctx.restore();
      };

      drawHelperDrone(p1HelperRef.current, '#22D3EE', 'P1 ДРОН');
      drawHelperDrone(
        p2HelperRef.current,
        '#FB7185',
        mode === 'local2p' ? 'P2 ДРОН' : isIgorMode ? 'ДРОН И-И-ГОРЯ' : 'ДРОН CPU'
      );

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
    recalcCapturedPct,
    initBoard,
    spawnBurst,
    triggerShake,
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
                {mode === 'local2p' ? '2P Битва за поле' : playerName}
              </span>
              <span>
                Захват:{' '}
                <strong className="text-emerald-300">
                  {capturedPct}% / {TARGET_PCT}%
                </strong>
              </span>
              <span>
                Очки: <strong className="text-white">{score}</strong>
                {mode === 'local2p' && <span className="text-cyan-300 ml-2">P2: {p2Score}</span>}
              </span>
              <span>
                Ур.:{' '}
                <strong className="text-amber-300">
                  {level}
                  {isIgorMode ? '/2' : ''}
                </strong>
              </span>
              <span>
                {mode === 'local2p' ? (
                  <>
                    Жизни P1: <strong className="text-rose-300">{lives}</strong> · P2:{' '}
                    <strong className="text-cyan-300">{p2Lives}</strong>
                  </>
                ) : (
                  <>
                    Жизни: <strong className="text-rose-300">{lives}</strong>
                  </>
                )}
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

          {/* Upgradeable Interfering Helper Drones Strip (Each Player Has Their Own!) */}
          <div className="px-3 py-2 rounded-xl border border-cyan-500/30 bg-black/40 flex flex-wrap items-center justify-between gap-2.5 text-xs shrink-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 font-bold text-cyan-300">
                <Bot className="w-4 h-4" />
                Помощник P1: <span className="font-mono-tabular text-white">Lv.{p1HelperLevel}/{MAX_HELPER_LEVEL}</span>
              </span>
              {p1HelperLevel < MAX_HELPER_LEVEL ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={score < p1HelperLevel * 350}
                    onClick={() => upgradeP1Helper(false)}
                    className="px-2.5 py-1 rounded-lg border border-cyan-400/50 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-40 text-cyan-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    Апгрейд ({p1HelperLevel * 350} очк.)
                  </button>
                  {onSpendTokens && (
                    <button
                      type="button"
                      disabled={myTokens < p1HelperLevel * 200}
                      onClick={() => upgradeP1Helper(true)}
                      className="px-2.5 py-1 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-40 text-amber-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" />
                      За {p1HelperLevel * 200} 🪙
                    </button>
                  )}
                </div>
              ) : (
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                  MAX
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 font-bold text-rose-300">
                <Bot className="w-4 h-4" />
                {mode === 'local2p' ? 'Помощник P2:' : isIgorMode ? 'Дрон И-И-горя:' : 'Дрон соперника:'}{' '}
                <span className="font-mono-tabular text-white">
                  Lv.{effectiveEnemyHelperLevel}/{MAX_HELPER_LEVEL}
                </span>
              </span>
              {mode === 'local2p' && p2HelperLevel < MAX_HELPER_LEVEL && (
                <button
                  type="button"
                  disabled={p2Score < p2HelperLevel * 350}
                  onClick={upgradeP2Helper}
                  className="px-2.5 py-1 rounded-lg border border-rose-400/50 bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-40 text-rose-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowUpCircle className="w-3.5 h-3.5" />
                  Апгрейд P2 ({p2HelperLevel * 350} очк.)
                </button>
              )}
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                Глушит врага ЭМИ-импульсом и сбивает луч с Lv.3
              </span>
            </div>
          </div>

          {/* Qix Viewport */}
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
                  ? 'border-2 border-[#6e553b] bg-[#070709]'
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
              onTouchMove={(e) => {
                const start = touchStartRef.current;
                if (!start || e.touches.length === 0) return;
                const dx = e.touches[0].clientX - start.x;
                const dy = e.touches[0].clientY - start.y;
                if (Math.hypot(dx, dy) > 14) {
                  if (Math.abs(dx) > Math.abs(dy)) {
                    touchDirRef.current = { dx: dx > 0 ? 1 : -1, dy: 0 };
                  } else {
                    touchDirRef.current = { dx: 0, dy: dy > 0 ? 1 : -1 };
                  }
                }
              }}
              onTouchEnd={() => {
                touchStartRef.current = null;
                touchDirRef.current = { dx: 0, dy: 0 };
              }}
            >
              <canvas
                ref={canvasRef}
                className="w-full h-full block"
                aria-label="Свет-Крой 81 И-И-горя"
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
                    {isIgorMode ? 'СВЕТ-КРОЙ · БОСС И-И-ГОРЬ' : 'СВЕТ-КРОЙ 81 И-И-ГОРЯ (QIX)'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#e0d7ca] max-w-lg leading-relaxed">
                    {mode === 'local2p'
                      ? 'Битва за территорию! P1 (WASD) и P2 (Стрелки) вырезают лазерные куски поля — набери больше очков к моменту захвата 75% поля!'
                      : isIgorMode
                        ? 'Цель победы над И-И-горем: захвати 75% поля на 2 уровнях подряд (Ур. 1/2 и Ур. 2/2) за 4 жизни! Выходи с рамки (WASD / Стрелки), замыкай петлю и жми финты 1–4!'
                        : 'Лазерный раскрой территории! Выходи с рамки в пустоту (WASD / Стрелки), замыкай петлю — и отрезанный кусок сразу твой! Захвати 75% поля, не дав живому вихрю коснуться твоей линии!'}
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
                    Начать раскрой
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
                      mode === 'local2p'
                        ? matchWon
                          ? 'text-amber-300'
                          : 'text-cyan-300'
                        : matchWon
                          ? 'text-amber-300'
                          : 'text-rose-300'
                    }`}
                  >
                    {mode === 'local2p'
                      ? matchWon
                        ? 'ПОБЕДИЛ ИГРОК 1!'
                        : 'ПОБЕДИЛ ИГРОК 2!'
                      : matchWon
                        ? 'ТЕРРИТОРИЯ И-И-ГОРЯ ЗАХВАЧЕНА!'
                        : 'ЛАЗЕР ПЕРЕРЕЗАН'}
                  </div>
                  <div className="text-sm font-mono-tabular text-[#e0d6c9]">
                    Очки: {score}
                    {mode === 'local2p' ? ` · P2: ${p2Score}` : ''} · Захват: {capturedPct}% · Ур.{' '}
                    {level}
                    {isIgorMode ? '/2' : ''}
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

          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2.5 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm font-bold text-amber-300 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Финты Свет-Кроя И-И-горя (1–4)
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
                      <Shield className="w-3.5 h-3.5" /> [1] Щит линии
                    </span>
                    <span>25%</span>
                  </div>
                  <div className="text-[11px] text-emerald-200/75 mt-0.5">
                    Вихрь не режет твой луч (5.5с)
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
                      <Flame className="w-3.5 h-3.5" /> [2] Турбо-рез
                    </span>
                    <span>30%</span>
                  </div>
                  <div className="text-[11px] text-amber-200/75 mt-0.5">
                    Скорость резки x2 на 5.5с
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
                      <Snowflake className="w-3.5 h-3.5" /> [3] Лёд вихрю
                    </span>
                    <span>35%</span>
                  </div>
                  <div className="text-[11px] text-cyan-200/75 mt-0.5">
                    Замораживает И-И-горя на 4.5с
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
                      <Scissors className="w-3.5 h-3.5" /> [4] Авто-захват
                    </span>
                    <span>40%</span>
                  </div>
                  <div className="text-[11px] text-rose-200/75 mt-0.5">
                    Сразу отрезает безопасный край
                  </div>
                </button>
              </div>
            </div>
          )}

          {!isFullscreen && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
              <p className={mutedText}>
                {mode === 'local2p'
                  ? 'P1: WASD · P2: Стрелки — вырезайте куски поля быстрее соперника!'
                  : 'WASD / Стрелки или свайп — выходи с рамки и замыкай контур, чтобы отрезать территорию!'}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  {...makeHoldButtonProps((down) => {
                    if (down) keysRef.current.add('KeyA');
                    else keysRef.current.delete('KeyA');
                  })}
                  className="min-w-[40px] min-h-[40px] rounded-lg border border-white/15 bg-white/5 text-white font-bold cursor-pointer"
                >
                  ←
                </button>
                <button
                  type="button"
                  {...makeHoldButtonProps((down) => {
                    if (down) keysRef.current.add('KeyW');
                    else keysRef.current.delete('KeyW');
                  })}
                  className="min-w-[40px] min-h-[40px] rounded-lg border border-white/15 bg-white/5 text-white font-bold cursor-pointer"
                >
                  ↑
                </button>
                <button
                  type="button"
                  {...makeHoldButtonProps((down) => {
                    if (down) keysRef.current.add('KeyS');
                    else keysRef.current.delete('KeyS');
                  })}
                  className="min-w-[40px] min-h-[40px] rounded-lg border border-white/15 bg-white/5 text-white font-bold cursor-pointer"
                >
                  ↓
                </button>
                <button
                  type="button"
                  {...makeHoldButtonProps((down) => {
                    if (down) keysRef.current.add('KeyD');
                    else keysRef.current.delete('KeyD');
                  })}
                  className="min-w-[40px] min-h-[40px] rounded-lg border border-white/15 bg-white/5 text-white font-bold cursor-pointer"
                >
                  →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
