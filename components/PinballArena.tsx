import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InGameAvatarThumb } from './PlayerAvatar';
import {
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

interface PinballArenaProps {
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
const H = 620;
const TBL_L = 220;
const TBL_R = 740;
const TBL_T = 22;
const TBL_B = 598;
const CX = (TBL_L + TBL_R) / 2; // 480
const CY = (TBL_T + TBL_B) / 2; // 310
const BALL_R = 10.5;
const FLIP_LEN = 106;
const FLIP_R = 8;

interface PinBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fire: boolean;
  trail: Array<{ x: number; y: number }>;
}

interface Bumper {
  x: number;
  y: number;
  r: number;
  points: number;
  color: string;
  flash: number;
  isBoss?: boolean;
}

interface DropTarget {
  x: number;
  y: number;
  r: number;
  letter: string;
  lit: boolean;
  flash: number;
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

interface Flipper {
  px: number;
  py: number;
  angle: number;
  prevAngle: number;
  restAngle: number;
  activeAngle: number;
  side: 'left' | 'right';
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function makeBumpers(isIgor: boolean): Bumper[] {
  return [
    { x: CX, y: 205, r: 32, points: 150, color: isIgor ? '#F43F5E' : '#F59E0B', flash: 0, isBoss: isIgor },
    { x: CX - 108, y: 155, r: 24, points: 100, color: '#38BDF8', flash: 0 },
    { x: CX + 108, y: 155, r: 24, points: 100, color: '#38BDF8', flash: 0 },
    { x: CX - 88, y: 315, r: 22, points: 120, color: '#34D399', flash: 0 },
    { x: CX + 88, y: 315, r: 22, points: 120, color: '#34D399', flash: 0 },
  ];
}

function makeDropTargets(): DropTarget[] {
  return [
    { x: TBL_L + 16, y: 180, r: 13, letter: 'И', lit: false, flash: 0 },
    { x: TBL_L + 16, y: 245, r: 13, letter: 'И', lit: false, flash: 0 },
    { x: TBL_L + 16, y: 310, r: 13, letter: 'Г', lit: false, flash: 0 },
    { x: TBL_R - 16, y: 212, r: 13, letter: 'О', lit: false, flash: 0 },
    { x: TBL_R - 16, y: 278, r: 13, letter: 'Р', lit: false, flash: 0 },
  ];
}

export const PinballArena: React.FC<PinballArenaProps> = ({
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
  const [score, setScore] = useState(0);
  const [p1Goals, setP1Goals] = useState(0);
  const [p2Goals, setP2Goals] = useState(0);
  const [ballsLeft, setBallsLeft] = useState(3);
  const [multiplier, setMultiplier] = useState(1);
  const [combo, setCombo] = useState(0);
  const [callout, setCallout] = useState<string | null>(null);
  const [igorBanner, setIgorBanner] = useState<string | null>(null);
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [shaking, setShaking] = useState(false);
  const [matchWon, setMatchWon] = useState(false);

  const playStateRef = useRef<PlayState>('idle');
  const inputRef = useRef({
    p1Left: false,
    p1Right: false,
    p2Left: false,
    p2Right: false,
  });

  const ballsRef = useRef<PinBall[]>([]);
  const bumpersRef = useRef<Bumper[]>(makeBumpers(isIgorMode));
  const targetsRef = useRef<DropTarget[]>(makeDropTargets());
  const sparksRef = useRef<Spark[]>([]);

  // Bottom flippers (Player 1)
  const botLeftRef = useRef<Flipper>({
    px: 356,
    py: 536,
    angle: 0.44,
    prevAngle: 0.44,
    restAngle: 0.44,
    activeAngle: -0.54,
    side: 'left',
  });
  const botRightRef = useRef<Flipper>({
    px: 604,
    py: 536,
    angle: Math.PI - 0.44,
    prevAngle: Math.PI - 0.44,
    restAngle: Math.PI - 0.44,
    activeAngle: Math.PI + 0.54,
    side: 'right',
  });

  // Top flippers (Player 2 in local2p Pinball Duel!)
  const topLeftRef = useRef<Flipper>({
    px: 356,
    py: 84,
    angle: -0.44,
    prevAngle: -0.44,
    restAngle: -0.44,
    activeAngle: 0.54,
    side: 'left',
  });
  const topRightRef = useRef<Flipper>({
    px: 604,
    py: 84,
    angle: Math.PI + 0.44,
    prevAngle: Math.PI + 0.44,
    restAngle: Math.PI + 0.44,
    activeAngle: Math.PI - 0.54,
    side: 'right',
  });

  const scoreRef = useRef(0);
  const p1GoalsRef = useRef(0);
  const p2GoalsRef = useRef(0);
  const ballsLeftRef = useRef(3);
  const multiplierRef = useRef(1);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const trickEnergyRef = useRef(100);
  const shieldUntilRef = useRef(0);
  const igorFrozenUntilRef = useRef(0);
  const magnetActiveUntilRef = useRef(0);
  const magnetDirRef = useRef(1);
  const fireballUntilRef = useRef(0);
  const nudgeCooldownUntilRef = useRef(0);
  const resultRecordedRef = useRef(false);

  useEffect(() => {
    playStateRef.current = playState;
  }, [playState]);

  const triggerShake = useCallback(() => {
    if (theme === 'atari' && !isIgorMode) return;
    setShaking(true);
    window.setTimeout(() => setShaking(false), 160);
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

  const spawnSparks = useCallback((x: number, y: number, color: string, count = 14) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 230;
      sparksRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        life: 0,
        maxLife: 220 + Math.random() * 240,
        size: 2.5 + Math.random() * 3.5,
      });
    }
  }, []);

  const launchBall = useCallback(
    (fromCenter = false, fire = false) => {
      if (mode === 'local2p' || fromCenter) {
        const up = Math.random() < 0.5;
        ballsRef.current.push({
          x: CX + (Math.random() - 0.5) * 80,
          y: CY,
          vx: (Math.random() - 0.5) * 260,
          vy: up ? -320 : 320,
          fire,
          trail: [],
        });
      } else {
        ballsRef.current.push({
          x: TBL_R - 24,
          y: TBL_B - 140,
          vx: -110 - Math.random() * 90,
          vy: -760 - Math.random() * 90,
          fire,
          trail: [],
        });
      }
      soundEngine.playPaddleHit(3, true);
    },
    [mode]
  );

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
          soundEngine.speakRussian('Джекпот! Ты сломал мой пинбол-автомат!', 0.9, 1.0);
        }
      } else {
        soundEngine.playGameOver();
        if (isIgorMode) {
          soundEngine.speakRussian('Шар улетел! Автомат И-И-горя победил!', 0.78, 0.96);
        }
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode,
          cpuDifficulty,
          won,
          maxRally: Math.max(maxComboRef.current, Math.floor(scoreRef.current / 350)),
          playerScore: mode === 'local2p' ? p1GoalsRef.current : scoreRef.current,
          opponentScore: mode === 'local2p' ? p2GoalsRef.current : 0,
        });
      }
    },
    [mode, cpuDifficulty, isIgorMode, onRecordResult]
  );

  const startGame = useCallback(() => {
    soundEngine.unlock();
    scoreRef.current = 0;
    p1GoalsRef.current = 0;
    p2GoalsRef.current = 0;
    ballsLeftRef.current = isIgorMode ? 4 : 3;
    multiplierRef.current = 1;
    comboRef.current = 0;
    maxComboRef.current = 0;
    trickEnergyRef.current = 100;
    shieldUntilRef.current = 0;
    igorFrozenUntilRef.current = 0;
    magnetActiveUntilRef.current = 0;
    fireballUntilRef.current = 0;
    resultRecordedRef.current = false;

    bumpersRef.current = makeBumpers(isIgorMode);
    targetsRef.current = makeDropTargets();
    ballsRef.current = [];
    sparksRef.current = [];

    setScore(0);
    setP1Goals(0);
    setP2Goals(0);
    setBallsLeft(ballsLeftRef.current);
    setMultiplier(1);
    setCombo(0);
    setTrickEnergy(100);
    setCallout(null);
    setIgorBanner(null);
    setMatchWon(false);

    launchBall(mode === 'local2p', false);

    if (isIgorMode) {
      soundEngine.playIgorWarning();
      flashIgorBanner('ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: НАБЕРИ 12 000 ОЧКОВ (СОБИРАЙ «И-И-Г-О-Р» ДЛЯ x3)!');
    }
    playStateRef.current = 'playing';
    setPlayState('playing');
    soundEngine.setIntensity(2);
    soundEngine.startMusic();
  }, [mode, isIgorMode, launchBall, flashIgorBanner]);

  useEffect(() => {
    soundEngine.stopMusic();
    playStateRef.current = 'idle';
    setPlayState('idle');
    bumpersRef.current = makeBumpers(isIgorMode);
  }, [mode, cpuDifficulty, isIgorMode, winScore]);

  useEffect(() => () => soundEngine.stopMusic(), []);

  // Energy regen in II-Gor mode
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

  // II-Gor Boss Pinball Chaos!
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (playStateRef.current !== 'playing' || Date.now() < igorFrozenUntilRef.current) return;
      const now = Date.now();
      const roll = Math.random();
      if (roll < 0.6) {
        magnetActiveUntilRef.current = now + 4200;
        magnetDirRef.current = Math.random() < 0.5 ? -1 : 1;
        soundEngine.playTrickSfx('cheat');
        soundEngine.speakRussian('Включаю магнит!', 0.85, 1.05);
        flashIgorBanner('МАГНИТ-ВИХРЬ И-И-ГОРЯ ЗАКРУЧИВАЕТ ШАР В СТОРОНУ!');
      } else {
        // Sudden extra ball chaos!
        if (ballsRef.current.length < 3) {
          launchBall(true, false);
          soundEngine.playTrickSfx('teleport');
          soundEngine.speakRussian('Лови второй шар!', 0.88, 1.05);
          flashIgorBanner('СЮРПРИЗ И-И-ГОРЯ: ВБРОШЕН ДОПОЛНИТЕЛЬНЫЙ ШАР!');
        }
      }
    }, 7600);
    return () => window.clearInterval(id);
  }, [isIgorMode, playState, launchBall, flashIgorBanner]);

  const triggerNudge = useCallback(() => {
    if (playStateRef.current !== 'playing') return;
    const now = Date.now();
    if (now < nudgeCooldownUntilRef.current) return;
    nudgeCooldownUntilRef.current = now + 900;
    for (const ball of ballsRef.current) {
      ball.vy -= 170;
      ball.vx += (Math.random() - 0.5) * 180;
    }
    soundEngine.playWallBounce();
    triggerShake();
    flashCallout('ТОЛЧОК СТОЛА!');
  }, [triggerShake, flashCallout]);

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
        shieldUntilRef.current = now + 7500;
        soundEngine.playTrickSfx('shield');
        flashCallout('ЩИТ МЕЖДУ ФЛИППЕРАМИ НА 7.5 СЕК!', true);
      } else if (trickId === 2) {
        const toAdd = Math.max(1, 3 - ballsRef.current.length);
        for (let i = 0; i < toAdd; i++) launchBall(true, now < fireballUntilRef.current);
        soundEngine.playPowerup();
        flashCallout('ДИКИЙ МУЛЬТИБОЛ x3!', true);
      } else if (trickId === 3) {
        igorFrozenUntilRef.current = now + 6000;
        magnetActiveUntilRef.current = 0;
        soundEngine.playTrickSfx('freeze');
        flashCallout('И-И-ГОРЬ ЗАМОРОЖЕН · ОЧКИ x2!', true);
      } else if (trickId === 4) {
        fireballUntilRef.current = now + 8000;
        for (const ball of ballsRef.current) ball.fire = true;
        soundEngine.playTrickSfx('smash');
        flashCallout('ОГНЕННЫЙ ШАР! БАМПЕРЫ ДАЮТ x3 ОЧКОВ!', true);
      }
    },
    [isIgorMode, launchBall, flashCallout]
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
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter'].includes(e.code)) {
        e.preventDefault();
        blurActiveButton();
      }
      if (playStateRef.current === 'idle' && (e.code === 'Space' || e.code === 'Enter')) {
        startGame();
        return;
      }

      if (e.code === 'KeyA' || e.code === 'KeyZ' || (mode !== 'local2p' && e.code === 'ArrowLeft')) {
        if (!inputRef.current.p1Left && playStateRef.current === 'playing') {
          soundEngine.playPaddleHit(1, false);
        }
        inputRef.current.p1Left = true;
      }
      if (e.code === 'KeyD' || e.code === 'Slash' || (mode !== 'local2p' && e.code === 'ArrowRight')) {
        if (!inputRef.current.p1Right && playStateRef.current === 'playing') {
          soundEngine.playPaddleHit(2, false);
        }
        inputRef.current.p1Right = true;
      }

      if (mode === 'local2p') {
        if (e.code === 'ArrowLeft') {
          if (!inputRef.current.p2Left && playStateRef.current === 'playing') {
            soundEngine.playPaddleHit(1, false);
          }
          inputRef.current.p2Left = true;
        }
        if (e.code === 'ArrowRight') {
          if (!inputRef.current.p2Right && playStateRef.current === 'playing') {
            soundEngine.playPaddleHit(2, false);
          }
          inputRef.current.p2Right = true;
        }
      }

      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        triggerNudge();
      }
      if (playStateRef.current === 'playing') {
        if (e.code === 'Digit1') triggerPlayerTrick(1);
        if (e.code === 'Digit2') triggerPlayerTrick(2);
        if (e.code === 'Digit3') triggerPlayerTrick(3);
        if (e.code === 'Digit4') triggerPlayerTrick(4);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyA' || e.code === 'KeyZ' || (mode !== 'local2p' && e.code === 'ArrowLeft')) {
        inputRef.current.p1Left = false;
      }
      if (e.code === 'KeyD' || e.code === 'Slash' || (mode !== 'local2p' && e.code === 'ArrowRight')) {
        inputRef.current.p1Right = false;
      }
      if (mode === 'local2p') {
        if (e.code === 'ArrowLeft') inputRef.current.p2Left = false;
        if (e.code === 'ArrowRight') inputRef.current.p2Right = false;
      }
    };

    const clearInputs = () => {
      inputRef.current = { p1Left: false, p1Right: false, p2Left: false, p2Right: false };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
    };
  }, [
    mode,
    triggerNudge,
    triggerPlayerTrick,
    togglePause,
    toggleFullscreen,
    exitFullscreen,
    isFullscreenRef,
    startGame,
  ]);

  // Main Sub-Stepped Rigid-Body Pinball Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const collideSegment = (
      ball: PinBall,
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      thickness: number,
      restitution: number,
      angVel = 0,
      pivotX = x1,
      pivotY = y1
    ): boolean => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1e-4) return false;
      const t = clamp(((ball.x - x1) * dx + (ball.y - y1) * dy) / lenSq, 0, 1);
      const cx = x1 + t * dx;
      const cy = y1 + t * dy;
      const nxRaw = ball.x - cx;
      const nyRaw = ball.y - cy;
      const dist = Math.hypot(nxRaw, nyRaw);
      const minDist = BALL_R + thickness;
      if (dist < minDist && dist > 1e-4) {
        const nx = nxRaw / dist;
        const ny = nyRaw / dist;
        ball.x = cx + nx * minDist;
        ball.y = cy + ny * minDist;

        // Surface velocity from flipper rotation
        const rx = cx - pivotX;
        const ry = cy - pivotY;
        const surfVx = -angVel * ry;
        const surfVy = angVel * rx;

        const rvx = ball.vx - surfVx;
        const rvy = ball.vy - surfVy;
        const relDot = rvx * nx + rvy * ny;
        if (relDot < 0) {
          ball.vx -= (1 + restitution) * relDot * nx;
          ball.vy -= (1 + restitution) * relDot * ny;
          if (Math.abs(angVel) > 1.5) {
            ball.vx += surfVx * 0.45;
            ball.vy += surfVy * 0.55;
          }
          return true;
        }
      }
      return false;
    };

    const updateFlipper = (f: Flipper, pressed: boolean, subDt: number) => {
      f.prevAngle = f.angle;
      const target = pressed ? f.activeAngle : f.restAngle;
      const speed = pressed ? 24 : 15;
      const diff = target - f.angle;
      if (Math.abs(diff) <= speed * subDt) {
        f.angle = target;
      } else {
        f.angle += Math.sign(diff) * speed * subDt;
      }
    };

    const frame = (nowPerf: number) => {
      const rawDt = Math.min(0.032, Math.max(0.001, (nowPerf - lastTs) / 1000));
      lastTs = nowPerf;
      const nowMs = Date.now();
      const activeDesign = modernDesignRef.current;

      // Decay bumper & target flashes
      for (const bmp of bumpersRef.current) {
        if (bmp.flash > 0) bmp.flash = Math.max(0, bmp.flash - rawDt * 4.2);
      }
      for (const t of targetsRef.current) {
        if (t.flash > 0) t.flash = Math.max(0, t.flash - rawDt * 4.2);
      }

      if (playStateRef.current === 'playing') {
        const SUBSTEPS = 6;
        const subDt = rawDt / SUBSTEPS;
        const gravityBase =
          cpuDifficulty === 'easy' ? 490 : cpuDifficulty === 'master' ? 620 : 550;
        const hasShield = nowMs < shieldUntilRef.current;
        const magnetOn = isIgorMode && nowMs < magnetActiveUntilRef.current;

        // Slanted wall segments
        const walls: Array<[number, number, number, number, number]> = [
          // Top corners (angled arch)
          [TBL_L, TBL_T + 52, TBL_L + 52, TBL_T, 0.85],
          [TBL_R - 52, TBL_T, TBL_R, TBL_T + 52, 0.85],
          // Bottom inlane guides feeding flippers smoothly
          [TBL_L, 456, 356, 536, 0.78],
          [TBL_R, 456, 604, 536, 0.78],
          // Slingshot bumpers above bottom flippers
          [TBL_L + 36, 392, TBL_L + 84, 466, 1.18],
          [TBL_R - 36, 392, TBL_R - 84, 466, 1.18],
        ];
        if (mode === 'local2p') {
          // Top inlane guides for P2 in Pinball Duel
          walls.push([TBL_L, 164, 356, 84, 0.78]);
          walls.push([TBL_R, 164, 604, 84, 0.78]);
        }

        for (let step = 0; step < SUBSTEPS; step++) {
          updateFlipper(botLeftRef.current, inputRef.current.p1Left, subDt);
          updateFlipper(botRightRef.current, inputRef.current.p1Right, subDt);
          if (mode === 'local2p') {
            updateFlipper(topLeftRef.current, inputRef.current.p2Left, subDt);
            updateFlipper(topRightRef.current, inputRef.current.p2Right, subDt);
          }

          const activeFlippers: Flipper[] =
            mode === 'local2p'
              ? [botLeftRef.current, botRightRef.current, topLeftRef.current, topRightRef.current]
              : [botLeftRef.current, botRightRef.current];

          for (const ball of ballsRef.current) {
            if (mode === 'local2p') {
              // Dual-gravity Pinball Duel: pulls gently toward nearest goal!
              const gDir = ball.y >= CY ? 1 : -1;
              ball.vy += gDir * 360 * subDt;
            } else {
              ball.vy += gravityBase * subDt;
            }

            if (magnetOn) {
              ball.vx += magnetDirRef.current * 240 * subDt;
            }

            // Cap max velocity for crisp readable physics
            const spd = Math.hypot(ball.vx, ball.vy);
            if (spd > 1050) {
              ball.vx = (ball.vx / spd) * 1050;
              ball.vy = (ball.vy / spd) * 1050;
            }

            ball.x += ball.vx * subDt;
            ball.y += ball.vy * subDt;

            // Table perimeter walls
            if (ball.x - BALL_R < TBL_L) {
              ball.x = TBL_L + BALL_R;
              ball.vx = Math.abs(ball.vx) * 0.85;
            } else if (ball.x + BALL_R > TBL_R) {
              ball.x = TBL_R - BALL_R;
              ball.vx = -Math.abs(ball.vx) * 0.85;
            }
            if (mode !== 'local2p' && ball.y - BALL_R < TBL_T) {
              ball.y = TBL_T + BALL_R;
              ball.vy = Math.abs(ball.vy) * 0.85;
            }

            // Bottom center drain shield (II-Gor trick #1)
            if (hasShield && ball.y + BALL_R > 565 && ball.x > 345 && ball.x < 615 && ball.vy > 0) {
              ball.y = 565 - BALL_R;
              ball.vy = -Math.max(480, Math.abs(ball.vy) * 0.96);
              spawnSparks(ball.x, 565, '#10B981', 12);
              soundEngine.playWallBounce();
            }

            // Slanted walls & slingshots
            for (const [x1, y1, x2, y2, rest] of walls) {
              const hit = collideSegment(ball, x1, y1, x2, y2, 4, rest);
              if (hit && rest > 1.0) {
                scoreRef.current += 45 * multiplierRef.current;
                setScore(scoreRef.current);
                soundEngine.playWallBounce();
                spawnSparks(ball.x, ball.y, '#FACC15', 8);
              }
            }

            // Flippers!
            for (const fl of activeFlippers) {
              const ex = fl.px + Math.cos(fl.angle) * FLIP_LEN;
              const ey = fl.py + Math.sin(fl.angle) * FLIP_LEN;
              const angVel = (fl.angle - fl.prevAngle) / subDt;
              const hit = collideSegment(ball, fl.px, fl.py, ex, ey, FLIP_R, 0.72, angVel, fl.px, fl.py);
              if (hit && Math.abs(angVel) > 2) {
                spawnSparks(ball.x, ball.y, '#FFFFFF', 6);
              }
            }

            // Bumpers!
            for (const bmp of bumpersRef.current) {
              const dx = ball.x - bmp.x;
              const dy = ball.y - bmp.y;
              const dist = Math.hypot(dx, dy);
              const minD = BALL_R + bmp.r;
              if (dist < minD && dist > 1e-4) {
                const nx = dx / dist;
                const ny = dy / dist;
                ball.x = bmp.x + nx * minD;
                ball.y = bmp.y + ny * minD;
                const kick = bmp.isBoss ? 640 : 540;
                ball.vx = nx * kick + (Math.random() - 0.5) * 45;
                ball.vy = ny * kick + (Math.random() - 0.5) * 45;
                bmp.flash = 1.0;

                comboRef.current += 1;
                if (comboRef.current > maxComboRef.current) {
                  maxComboRef.current = comboRef.current;
                }
                setCombo(comboRef.current);

                const fireMult = ball.fire || nowMs < fireballUntilRef.current ? 3 : 1;
                const freezeMult = isIgorMode && nowMs < igorFrozenUntilRef.current ? 2 : 1;
                const pts = bmp.points * multiplierRef.current * fireMult * freezeMult;
                scoreRef.current += pts;
                setScore(scoreRef.current);

                soundEngine.playBrickBreak(Math.min(8, comboRef.current));
                spawnSparks(ball.x, ball.y, bmp.color, 14);
                if (isIgorMode) {
                  trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 5);
                  setTrickEnergy(Math.floor(trickEnergyRef.current));
                  if (scoreRef.current >= 12000) {
                    concludeMatch(true);
                  }
                }
              }
            }

            // Drop Targets («И-И-Г-О-Р» -> Multiball x3!)
            for (const t of targetsRef.current) {
              const dx = ball.x - t.x;
              const dy = ball.y - t.y;
              const dist = Math.hypot(dx, dy);
              if (dist < BALL_R + t.r && dist > 1e-4) {
                const nx = dx / dist;
                const ny = dy / dist;
                ball.x = t.x + nx * (BALL_R + t.r);
                ball.y = t.y + ny * (BALL_R + t.r);
                ball.vx = nx * 420;
                ball.vy = ny * 420;
                t.flash = 1.0;
                if (!t.lit) {
                  t.lit = true;
                  scoreRef.current += 250 * multiplierRef.current;
                  setScore(scoreRef.current);
                  soundEngine.playPowerup();
                  spawnSparks(t.x, t.y, '#FACC15', 14);

                  if (targetsRef.current.every((x) => x.lit)) {
                    multiplierRef.current = Math.min(5, multiplierRef.current + 1);
                    setMultiplier(multiplierRef.current);
                    scoreRef.current += 1000 * multiplierRef.current;
                    setScore(scoreRef.current);
                    for (const x of targetsRef.current) x.lit = false;
                    // Launch Multiball x3!
                    const needed = Math.max(1, 3 - ballsRef.current.length);
                    for (let m = 0; m < needed; m++) {
                      launchBall(true, nowMs < fireballUntilRef.current);
                    }
                    soundEngine.playVictory();
                    flashCallout(`И-И-Г-О-Р СОБРАН! МУЛЬТИБОЛ x3 · МНОЖИТЕЛЬ x${multiplierRef.current}!`, true);
                  }
                  if (isIgorMode && scoreRef.current >= 12000) {
                    concludeMatch(true);
                  }
                } else {
                  soundEngine.playWallBounce();
                }
              }
            }
          }
        }

        // Update trails & check drains / 2P goals
        const keptBalls: PinBall[] = [];
        for (const ball of ballsRef.current) {
          ball.trail.push({ x: ball.x, y: ball.y });
          if (ball.trail.length > 10) ball.trail.shift();

          if (mode === 'local2p' && ball.y < TBL_T - BALL_R * 2) {
            // Player 1 scored past P2's top flippers!
            p1GoalsRef.current += 1;
            setP1Goals(p1GoalsRef.current);
            soundEngine.playScore(true);
            flashCallout('ГОЛ ИГРОКА 1!', true);
            if (p1GoalsRef.current >= winScore) {
              concludeMatch(true);
            }
            continue;
          }

          if (ball.y > TBL_B + BALL_R * 2) {
            if (mode === 'local2p') {
              p2GoalsRef.current += 1;
              setP2Goals(p2GoalsRef.current);
              soundEngine.playScore(false);
              flashCallout('ГОЛ ИГРОКА 2!', true);
              if (p2GoalsRef.current >= winScore) {
                concludeMatch(false);
              }
            }
            continue;
          }
          keptBalls.push(ball);
        }
        ballsRef.current = keptBalls;

        if (ballsRef.current.length === 0 && playStateRef.current === 'playing') {
          if (mode === 'local2p') {
            launchBall(true, false);
          } else {
            ballsLeftRef.current -= 1;
            setBallsLeft(ballsLeftRef.current);
            comboRef.current = 0;
            setCombo(0);
            soundEngine.playScore(false);
            triggerShake();
            if (ballsLeftRef.current <= 0) {
              concludeMatch(false);
            } else {
              launchBall(false, false);
              flashCallout(`ШАР УЛЕТЕЛ · ОСТАЛОСЬ: ${ballsLeftRef.current}`);
            }
          }
        }
      }

      // --- RENDER PINBALL TABLE ---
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
        ctx.fillStyle = isIgorMode ? '#14090b' : '#080706';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, activeDesign, isIgorMode, nowPerf, reducedMotion);
        if (theme !== 'nano') {
          ctx.fillStyle = 'rgba(4, 7, 15, 0.24)';
          ctx.fillRect(0, 0, W, H);
        }
      }

      const accent = isIgorMode
        ? '#FB7185'
        : theme === 'atari'
          ? '#F59E0B'
          : activeDesign.accentHex;

      // Playfield inner deck
      ctx.save();
      ctx.fillStyle =
        theme === 'nano'
          ? 'rgba(8, 10, 18, 0.42)'
          : isIgorMode
            ? 'rgba(20, 8, 16, 0.78)'
            : 'rgba(10, 12, 18, 0.8)';
      ctx.fillRect(TBL_L, TBL_T, TBL_R - TBL_L, TBL_B - TBL_T);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(TBL_L, TBL_T, TBL_R - TBL_L, TBL_B - TBL_T);

      // Subtle pinball deck lane lines
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      for (let x = TBL_L + 65; x < TBL_R; x += 65) {
        ctx.beginPath();
        ctx.moveTo(x, TBL_T);
        ctx.lineTo(x, TBL_B);
        ctx.stroke();
      }
      ctx.restore();

      // Side Retro Telemetry Panels (Left & Right of table)
      ctx.save();
      ctx.fillStyle = 'rgba(15, 13, 12, 0.72)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(18, 28, 184, 564);
      ctx.strokeRect(18, 28, 184, 564);
      ctx.fillRect(758, 28, 184, 564);
      ctx.strokeRect(758, 28, 184, 564);

      // Left Panel Content: Letters & Multiplier
      ctx.fillStyle = accent;
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('МУЛЬТИБОЛ', 110, 64);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillText('СОБЕРИ ВСЕ 5 БУКВ', 110, 82);

      targetsRef.current.forEach((t, idx) => {
        const bx = 42 + idx * 34;
        const by = 114;
        ctx.fillStyle = t.lit ? '#FACC15' : 'rgba(255,255,255,0.08)';
        ctx.fillRect(bx - 13, by - 14, 26, 28);
        ctx.strokeStyle = t.lit ? '#FEF08A' : 'rgba(255,255,255,0.22)';
        ctx.strokeRect(bx - 13, by - 14, 26, 28);
        ctx.fillStyle = t.lit ? '#14100b' : '#94A3B8';
        ctx.font = 'bold 14px "JetBrains Mono", monospace';
        ctx.fillText(t.letter, bx, by + 5);
      });

      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillText('МНОЖИТЕЛЬ', 110, 185);
      ctx.fillStyle = '#34D399';
      ctx.font = 'bold 34px "JetBrains Mono", monospace';
      ctx.fillText(`x${multiplierRef.current}`, 110, 224);

      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillText('КОМБО УДАРОВ', 110, 286);
      ctx.fillStyle = '#FACC15';
      ctx.font = 'bold 28px "JetBrains Mono", monospace';
      ctx.fillText(`${comboRef.current}`, 110, 322);

      if (isIgorMode) {
        ctx.fillStyle = nowMs < magnetActiveUntilRef.current ? '#FB7185' : '#64748B';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.fillText(
          nowMs < magnetActiveUntilRef.current ? '⚡ МАГНИТ АКТИВЕН!' : 'МАГНИТ И-И-ГОРЯ',
          110,
          410
        );
        ctx.fillStyle = '#94A3B8';
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillText('ЦЕЛЬ БОССА: 12 000', 110, 442);
      }

      // Right Panel Content: Score & Controls
      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillText(mode === 'local2p' ? 'ДУЭЛЬ-ГОЛЫ' : 'ОЧКИ', 850, 68);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 26px "JetBrains Mono", monospace';
      ctx.fillText(
        mode === 'local2p' ? `${p1GoalsRef.current} : ${p2GoalsRef.current}` : `${scoreRef.current}`,
        850,
        104
      );

      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillText('ШАРЫ В ИГРЕ', 850, 168);
      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 28px "JetBrains Mono", monospace';
      ctx.fillText(`${ballsRef.current.length}`, 850, 204);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillText('УПРАВЛЕНИЕ', 850, 290);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillText(mode === 'local2p' ? 'P1: A / D' : 'A / ← : ЛЕВЫЙ', 850, 320);
      ctx.fillText(mode === 'local2p' ? 'P2: ← / →' : 'D / → : ПРАВЫЙ', 850, 344);
      ctx.fillText('ПРОБЕЛ: ТОЛЧОК', 850, 368);
      ctx.restore();

      // Draw Slanted Guides & Slingshots
      const drawSeg = (x1: number, y1: number, x2: number, y2: number, color: string, width = 5) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();
      };
      drawSeg(TBL_L, TBL_T + 52, TBL_L + 52, TBL_T, accent, 4);
      drawSeg(TBL_R - 52, TBL_T, TBL_R, TBL_T + 52, accent, 4);
      drawSeg(TBL_L, 456, 356, 536, accent, 5);
      drawSeg(TBL_R, 456, 604, 536, accent, 5);
      drawSeg(TBL_L + 36, 392, TBL_L + 84, 466, '#FACC15', 6);
      drawSeg(TBL_R - 36, 392, TBL_R - 84, 466, '#FACC15', 6);
      if (mode === 'local2p') {
        drawSeg(TBL_L, 164, 356, 84, '#38BDF8', 5);
        drawSeg(TBL_R, 164, 604, 84, '#38BDF8', 5);
      }

      // Center Drain Shield Bar (when active)
      if (nowMs < shieldUntilRef.current) {
        ctx.save();
        ctx.strokeStyle = '#10B981';
        ctx.shadowColor = '#10B981';
        ctx.shadowBlur = 16;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(352, 565);
        ctx.lineTo(608, 565);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Bumpers
      for (const bmp of bumpersRef.current) {
        ctx.save();
        const r = bmp.r + bmp.flash * 5;
        ctx.fillStyle = bmp.flash > 0.2 ? '#FFFFFF' : bmp.color;
        ctx.globalAlpha = 0.22 + bmp.flash * 0.6;
        ctx.beginPath();
        ctx.arc(bmp.x, bmp.y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 1;
        ctx.strokeStyle = bmp.flash > 0.35 ? '#FFFFFF' : bmp.color;
        ctx.lineWidth = 3.2;
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = bmp.color;
          ctx.shadowBlur = 14 + bmp.flash * 14;
        }
        ctx.beginPath();
        ctx.arc(bmp.x, bmp.y, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bmp.isBoss ? 'И-И' : `${bmp.points}`, bmp.x, bmp.y);
        ctx.restore();
      }

      // Draw Drop Targets
      for (const t of targetsRef.current) {
        ctx.save();
        ctx.fillStyle = t.lit ? '#FACC15' : 'rgba(255,255,255,0.12)';
        ctx.strokeStyle = t.lit ? '#FEF08A' : '#38BDF8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r + t.flash * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = t.lit ? '#14100b' : '#FFFFFF';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(t.letter, t.x, t.y + 0.5);
        ctx.restore();
      }

      // Draw Flippers
      const drawFlipper = (f: Flipper, color: string) => {
        const ex = f.px + Math.cos(f.angle) * FLIP_LEN;
        const ey = f.py + Math.sin(f.angle) * FLIP_LEN;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = FLIP_R * 2;
        ctx.lineCap = 'round';
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = color;
          ctx.shadowBlur = 14;
        }
        ctx.beginPath();
        ctx.moveTo(f.px, f.py);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(f.px, f.py, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      const p1Col = theme === 'atari' && !isIgorMode ? '#FBBF24' : activeDesign.leftPaddleColor;
      drawFlipper(botLeftRef.current, p1Col);
      drawFlipper(botRightRef.current, p1Col);
      if (mode === 'local2p') {
        const p2Col = theme === 'atari' ? '#38BDF8' : activeDesign.rightPaddleColor;
        drawFlipper(topLeftRef.current, p2Col);
        drawFlipper(topRightRef.current, p2Col);
      }

      // Draw Balls & Trails
      for (const ball of ballsRef.current) {
        const isFire = ball.fire || nowMs < fireballUntilRef.current;
        for (let i = 0; i < ball.trail.length; i++) {
          const tp = ball.trail[i];
          const ratio = (i + 1) / ball.trail.length;
          ctx.save();
          ctx.globalAlpha = ratio * 0.42;
          ctx.fillStyle = isFire ? '#F97316' : '#38BDF8';
          ctx.beginPath();
          ctx.arc(tp.x, tp.y, BALL_R * (0.4 + ratio * 0.55), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.fillStyle = isFire ? '#FEF08A' : '#FFFFFF';
        ctx.shadowColor = isFire ? '#F97316' : '#38BDF8';
        ctx.shadowBlur = isFire ? 20 : 12;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw Sparks
      const aliveSparks: Spark[] = [];
      for (const s of sparksRef.current) {
        s.life += rawDt * 1000;
        if (s.life < s.maxLife) {
          s.x += s.vx * rawDt;
          s.y += s.vy * rawDt;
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
    launchBall,
    spawnSparks,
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
                {mode === 'local2p' ? '2P Дуэль-Пинбол' : playerName}
              </span>
              {mode === 'local2p' ? (
                <span className="text-base font-bold text-white">
                  {p1Goals} : {p2Goals}{' '}
                  <span className="text-xs text-slate-400 font-normal">до {winScore}</span>
                </span>
              ) : (
                <>
                  <span>
                    Очки: <strong className="text-white">{score}</strong>
                    {isIgorMode && <span className="text-amber-300 font-bold"> / 12 000</span>}
                  </span>
                  <span>
                    Множ.: <strong className="text-emerald-300">x{multiplier}</strong>
                  </span>
                  <span>
                    Комбо: <strong className="text-amber-300">{combo}</strong>
                  </span>
                  <span>
                    Шары: <strong className="text-rose-300">{ballsLeft}</strong>
                  </span>
                </>
              )}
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

          {/* Pinball Table Viewport */}
          <div
            className={
              isFullscreen ? 'flex-1 min-h-0 w-full flex items-center justify-center' : 'w-full'
            }
          >
            <div
              className={`relative mx-auto aspect-[960/620] overflow-hidden select-none touch-none ${
                isFullscreen ? 'max-h-full max-w-full' : 'w-full max-w-[960px]'
              } ${shaking ? 'animate-board-shake' : ''} ${
                isAtari && !isIgorMode
                  ? 'border-2 border-[#6e553b] bg-[#080706]'
                  : 'rounded-xl border border-slate-700/80 bg-[#050812]'
              }`}
              style={
                isFullscreen
                  ? {
                      width: isIgorMode
                        ? 'min(100%, calc((100dvh - 220px) * 1.548))'
                        : 'min(100%, calc((100dvh - 110px) * 1.548))',
                    }
                  : undefined
              }
              onPointerDown={(e) => {
                if (playStateRef.current !== 'playing') return;
                if ((e.target as HTMLElement | null)?.closest('button')) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const isLeft = e.clientX - rect.left < rect.width / 2;
                if (isLeft) {
                  inputRef.current.p1Left = true;
                  soundEngine.playPaddleHit(1, false);
                } else {
                  inputRef.current.p1Right = true;
                  soundEngine.playPaddleHit(2, false);
                }
              }}
              onPointerUp={() => {
                inputRef.current.p1Left = false;
                inputRef.current.p1Right = false;
              }}
              onPointerCancel={() => {
                inputRef.current.p1Left = false;
                inputRef.current.p1Right = false;
              }}
              onPointerLeave={() => {
                inputRef.current.p1Left = false;
                inputRef.current.p1Right = false;
              }}
            >
              <canvas
                ref={canvasRef}
                className="w-full h-full block"
                aria-label="Глитч-Пинбол И-И-горя"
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
                    {isIgorMode ? 'ГЛИТЧ-ПИНБОЛ · БОСС И-И-ГОРЬ' : 'ГЛИТЧ-ПИНБОЛ И-И-ГОРЯ (1977)'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#e0d7ca] max-w-lg leading-relaxed">
                    {mode === 'local2p'
                      ? `Дуэль-Пинбол до ${winScore} голов! P1 управляет нижними флипперами (A / D), P2 — верхними (← / →). Забей гол мимо флипперов соперника!`
                      : isIgorMode
                        ? 'Цель победы над И-И-горем: набери 12 000 очков за 4 шара! Бей флипперами (A/D, ←/→ или клик по половинам поля), собирай буквы «И-И-Г-О-Р» ради Мультибола x3 и жми финты 1–4!'
                        : 'Безумный видео-пинбол от И-И-горя! Бей флипперами (A/D или ←/→ или тап по половинам экрана), выбивай все 5 букв «И-И-Г-О-Р» и запускай МУЛЬТИБОЛ x3!'}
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
                    Запустить шар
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
                      (mode === 'local2p' ? p1Goals >= winScore : matchWon)
                        ? 'text-amber-300'
                        : 'text-rose-300'
                    }`}
                  >
                    {mode === 'local2p'
                      ? p1Goals >= winScore
                        ? 'ПОБЕДИЛ ИГРОК 1!'
                        : 'ПОБЕДИЛ ИГРОК 2!'
                      : matchWon
                        ? 'АВТОМАТ И-И-ГОРЯ ВЗЛОМАН!'
                        : 'ИГРА ОКОНЧЕНА'}
                  </div>
                  <div className="text-sm font-mono-tabular text-[#e0d6c9]">
                    {mode === 'local2p'
                      ? `Голы: ${p1Goals} : ${p2Goals}`
                      : `Очки: ${score} · Макс. множитель: x${multiplier}`}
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
                  Финты пинбола И-И-горя (1–4)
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
                      <Shield className="w-3.5 h-3.5" /> [1] Щит-барьер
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
                      <Sparkles className="w-3.5 h-3.5" /> [2] Мультибол x3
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
                      <Snowflake className="w-3.5 h-3.5" /> [3] Лёд + x2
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
                      <Flame className="w-3.5 h-3.5" /> [4] Огненный шар
                    </span>
                    <span>40%</span>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Controls Hint + Tactile Flipper Buttons (great for mobile & mouse!) */}
          {!isFullscreen && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
              <p className={mutedText}>
                {mode === 'local2p'
                  ? 'P1 (низ): A / D · P2 (верх): ← / → · Пробел — толчок стола'
                  : 'A / ← и D / → (или тап по левой/правой половине стола) — флипперы · Пробел — толчок'}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  {...makeHoldButtonProps((down) => {
                    if (down && !inputRef.current.p1Left && playStateRef.current === 'playing') {
                      soundEngine.playPaddleHit(1, false);
                    }
                    inputRef.current.p1Left = down;
                  })}
                  className="min-h-[42px] px-4 rounded-lg border border-amber-500/50 bg-amber-500/15 text-amber-200 font-bold select-none cursor-pointer"
                >
                  ◀ ЛЕВЫЙ
                </button>
                <button
                  type="button"
                  onClick={triggerNudge}
                  className="min-h-[42px] px-3 rounded-lg border border-white/20 bg-white/5 text-slate-200 font-bold select-none cursor-pointer"
                >
                  ⚡ ТОЛЧОК
                </button>
                <button
                  type="button"
                  {...makeHoldButtonProps((down) => {
                    if (down && !inputRef.current.p1Right && playStateRef.current === 'playing') {
                      soundEngine.playPaddleHit(2, false);
                    }
                    inputRef.current.p1Right = down;
                  })}
                  className="min-h-[42px] px-4 rounded-lg border border-amber-500/50 bg-amber-500/15 text-amber-200 font-bold select-none cursor-pointer"
                >
                  ПРАВЫЙ ▶
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
