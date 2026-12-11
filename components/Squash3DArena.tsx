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

interface Squash3DArenaProps {
  mode: 'cpu' | 'local2p';
  theme: VisualTheme;
  modernDesign: ModernDesignConfig;
  crtScanlines: boolean;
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
const Z_MAX = 15.0;
const CAM_DIST = 2.65;
const HALF_W = 420;
const HALF_H = 272;
const BALL_R = 0.085;

type WallSide = 'left' | 'right' | 'top' | 'bottom' | 'back';

interface TrailPoint {
  x: number;
  y: number;
  z: number;
  smear: number;
}

interface WallRipple {
  side: WallSide;
  x: number;
  y: number;
  z: number;
  color: string;
  life: number;
  maxLife: number;
}

interface Spark3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function project3D(
  x: number,
  y: number,
  z: number,
  rollRad: number,
  camX: number,
  camY: number
): { sx: number; sy: number; scale: number } {
  const cosR = Math.cos(rollRad);
  const sinR = Math.sin(rollRad);
  const rx = x * cosR - y * sinR - camX * 0.14;
  const ry = x * sinR + y * cosR - camY * 0.14;
  const safeZ = Math.max(-CAM_DIST + 0.35, z);
  const scale = CAM_DIST / (CAM_DIST + safeZ);
  return {
    sx: W * 0.5 + rx * HALF_W * scale,
    sy: H * 0.5 + ry * HALF_H * scale,
    scale,
  };
}

export const Squash3DArena: React.FC<Squash3DArenaProps> = ({
  mode,
  theme,
  modernDesign,
  crtScanlines,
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
  const [p2Score, setP2Score] = useState(0);
  const [rally, setRally] = useState(0);
  const [bestRally, setBestRally] = useState(0);
  const [lives, setLives] = useState(3);
  const [speedMult, setSpeedMult] = useState(1.0);
  const [spinMeter, setSpinMeter] = useState(0);
  const [wallCombo, setWallCombo] = useState(0);
  const [callout, setCallout] = useState<string | null>(null);
  const [igorBanner, setIgorBanner] = useState<string | null>(null);
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [sliceBoostHeld, setSliceBoostHeld] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [tunnelFlyEffect, setTunnelFlyEffect] = useState(false);
  const [matchWon, setMatchWon] = useState(false);

  const playStateRef = useRef<PlayState>('idle');
  const keysRef = useRef<Set<string>>(new Set());
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const sliceBoostRef = useRef(false);
  const tunnelFlyEffectRef = useRef(false);

  useEffect(() => {
    tunnelFlyEffectRef.current = tunnelFlyEffect;
  }, [tunnelFlyEffect]);

  // Player 1 & Player 2 front glass paddles (x, y in [-1, 1])
  const p1Ref = useRef({ x: 0, y: 0, vx: 0, vy: 0, prevX: 0, prevY: 0 });
  const p2Ref = useRef({ x: 0.42, y: 0, vx: 0, vy: 0, prevX: 0.42, prevY: 0 });

  // Far-wall virtual opponent paddle (active in all CPU modes including II-Gor)
  const bossPadRef = useRef({ x: 0, y: 0, active: mode === 'cpu', hitFlash: 0 });

  // 3D Ball state
  const ballRef = useRef({
    x: 0,
    y: 0,
    z: 2.0,
    vx: 0.55,
    vy: -0.35,
    vz: 9.6,
    spinX: 0,
    spinY: 0,
    smearPower: 0,
    superShot: false,
    shotWallBounces: 0,
    lastHitter: 1 as 1 | 2,
  });

  const trailRef = useRef<TrailPoint[]>([]);
  const ripplesRef = useRef<WallRipple[]>([]);
  const sparksRef = useRef<Spark3D[]>([]);
  const wallFlashRef = useRef<Record<WallSide, number>>({
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    back: 0,
  });

  // Tunnel dynamic camera & crazy effects
  const tunnelRollRef = useRef(0);
  const targetRollRef = useRef(0);
  const rollSpinModeUntilRef = useRef(0);
  const stealthBallUntilRef = useRef(0);
  const megaPaddleUntilRef = useRef(0);
  const shrinkPaddleUntilRef = useRef(0);
  const magnetCatchUntilRef = useRef(0);
  const slowMoUntilRef = useRef(0);
  const igorFrozenUntilRef = useRef(0);
  const hyperSliceArmedRef = useRef(false);

  const scoreRef = useRef(0);
  const p2ScoreRef = useRef(0);
  const rallyRef = useRef(0);
  const bestRallyRef = useRef(0);
  const livesRef = useRef(3);
  const speedScaleRef = useRef(1.0);
  const trickEnergyRef = useRef(100);
  const resultRecordedRef = useRef(false);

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
      window.setTimeout(() => setCallout((prev) => (prev === msg ? null : prev)), 1350);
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

  const spawnSparks3D = useCallback(
    (x: number, y: number, z: number, color: string, count = 14) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 0.8 + Math.random() * 2.4;
        sparksRef.current.push({
          x,
          y,
          z,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          vz: (Math.random() - 0.5) * 6.5,
          size: 3.5 + Math.random() * 4.5,
          color,
          life: 0,
          maxLife: 240 + Math.random() * 220,
        });
      }
    },
    []
  );

  const addRipple = useCallback(
    (side: WallSide, x: number, y: number, z: number, color: string) => {
      wallFlashRef.current[side] = 1.0;
      ripplesRef.current.push({
        side,
        x,
        y,
        z,
        color,
        life: 0,
        maxLife: 340,
      });
    },
    []
  );

  const baseTunnelSpeed = useCallback(() => {
    if (cpuDifficulty === 'easy') return 8.2;
    if (cpuDifficulty === 'pro') return 9.6;
    if (cpuDifficulty === 'master') return 11.2;
    return 10.6; // iigor — matches Ping Pong pacing
  }, [cpuDifficulty]);

  const serveBall = useCallback(() => {
    const vz = baseTunnelSpeed();
    const angle = (Math.random() - 0.5) * 1.4;
    ballRef.current = {
      x: p1Ref.current.x * 0.45,
      y: p1Ref.current.y * 0.45,
      z: 0.65,
      vx: Math.sin(angle) * 1.15,
      vy: (Math.random() - 0.5) * 1.1,
      vz,
      spinX: 0,
      spinY: 0,
      smearPower: 0,
      superShot: false,
      shotWallBounces: 0,
      lastHitter: 1,
    };
    trailRef.current = [];
    speedScaleRef.current = 1.0;
    setSpeedMult(1.0);
    setSpinMeter(0);
    setWallCombo(0);
  }, [baseTunnelSpeed]);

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
          soundEngine.speakRussian('Невероятно! Ты порвал туннель И-И-горя!', 0.9, 1.0);
        }
      } else {
        soundEngine.playGameOver();
        if (isIgorMode) {
          soundEngine.speakRussian('Ха-ха-ха! Туннель И-И-горя слишком быстрый для тебя!', 0.78, 0.96);
        }
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode,
          cpuDifficulty,
          won,
          maxRally: Math.max(bestRallyRef.current, Math.floor(scoreRef.current / 200)),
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
    rallyRef.current = 0;
    bestRallyRef.current = 0;
    livesRef.current = isIgorMode ? 4 : 3;
    speedScaleRef.current = 1.0;
    trickEnergyRef.current = 100;
    resultRecordedRef.current = false;

    p1Ref.current = {
      x: mode === 'local2p' ? -0.35 : 0,
      y: 0,
      vx: 0,
      vy: 0,
      prevX: mode === 'local2p' ? -0.35 : 0,
      prevY: 0,
    };
    p2Ref.current = { x: 0.35, y: 0, vx: 0, vy: 0, prevX: 0.35, prevY: 0 };
    bossPadRef.current = { x: 0, y: 0, active: mode === 'cpu', hitFlash: 0 };
    ripplesRef.current = [];
    sparksRef.current = [];
    tunnelRollRef.current = 0;
    targetRollRef.current = 0;
    rollSpinModeUntilRef.current = 0;
    stealthBallUntilRef.current = 0;
    megaPaddleUntilRef.current = 0;
    shrinkPaddleUntilRef.current = 0;
    magnetCatchUntilRef.current = 0;
    slowMoUntilRef.current = 0;
    igorFrozenUntilRef.current = 0;
    hyperSliceArmedRef.current = false;

    setScore(0);
    setP2Score(0);
    setRally(0);
    setBestRally(0);
    setLives(livesRef.current);
    setSpeedMult(1.0);
    setSpinMeter(0);
    setWallCombo(0);
    setTrickEnergy(100);
    setCallout(null);
    setIgorBanner(null);
    setMatchWon(false);

    serveBall();

    if (isIgorMode) {
      soundEngine.playIgorWarning();
      flashIgorBanner('ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: НАБЕРИ 3 500 ОЧКОВ В 3D-ТУННЕЛЕ (4 ЖИЗНИ)!');
    }
    playStateRef.current = 'playing';
    setPlayState('playing');
    soundEngine.setIntensity(2);
    soundEngine.startMusic();
  }, [mode, isIgorMode, serveBall, flashIgorBanner]);

  useEffect(() => {
    soundEngine.stopMusic();
    playStateRef.current = 'idle';
    setPlayState('idle');
    bossPadRef.current.active = mode === 'cpu';
    bossPadRef.current.hitFlash = 0;
  }, [mode, cpuDifficulty, isIgorMode]);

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

  // Crazy II-Gor Boss Tunnel Mutations!
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (playStateRef.current !== 'playing' || Date.now() < igorFrozenUntilRef.current) return;
      const roll = Math.random();
      const now = Date.now();
      if (roll < 0.3) {
        rollSpinModeUntilRef.current = now + 4800;
        targetRollRef.current = (Math.random() < 0.5 ? -1 : 1) * 0.58;
        soundEngine.playTrickSfx('teleport');
        soundEngine.speakRussian('Кручу туннель! Держись!', 0.82, 1.05);
        flashIgorBanner('И-И-ГОРЬ КРУТИТ ТУННЕЛЬ! ГРАВИТАЦИЯ СМЕСТИЛАСЬ!');
      } else if (roll < 0.58) {
        const b = ballRef.current;
        b.spinX += (Math.random() < 0.5 ? -1 : 1) * 1.45;
        b.spinY += (Math.random() < 0.5 ? -1 : 1) * 1.15;
        b.smearPower = Math.max(b.smearPower, 1.8);
        soundEngine.playCurveSlice(2.0);
        soundEngine.speakRussian('Лови дикий смаз!', 0.84, 1.06);
        flashIgorBanner('И-И-ГОРЬ ЗАКРУТИЛ МЯЧ ПО ДУГЕ В СТИЛЕ АТАРИ!');
      } else if (roll < 0.8) {
        stealthBallUntilRef.current = now + 3800;
        soundEngine.playTrickSfx('cheat');
        soundEngine.speakRussian('Призрачный шар!', 0.88, 1.04);
        flashIgorBanner('ЧИТ И-И-ГОРЯ: МЯЧ МЕРЦАЕТ КАК СТАРЫЙ КИНЕСКОП!');
      } else {
        shrinkPaddleUntilRef.current = now + 4200;
        soundEngine.playTrickSfx('intercept');
        soundEngine.speakRussian('Уменьшаю ракетку!', 0.9, 1.04);
        flashIgorBanner('ПРОКЛЯТИЕ И-И-ГОРЯ: СТЕКЛЯННАЯ РАКЕТКА СЖАЛАСЬ!');
      }
    }, 6400);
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
      const now = Date.now();

      if (trickId === 1) {
        megaPaddleUntilRef.current = now + 6500;
        shrinkPaddleUntilRef.current = 0;
        soundEngine.playTrickSfx('shield');
        flashCallout('МЕГА-РАКЕТКА НА ПОЛТУННЕЛЯ!', true);
      } else if (trickId === 2) {
        magnetCatchUntilRef.current = now + 5200;
        soundEngine.playTrickSfx('intercept');
        flashCallout('АВТО-МАГНИТ ПРИТЯГИВАЕТ МЯЧ К РАКЕТКЕ!', true);
      } else if (trickId === 3) {
        slowMoUntilRef.current = now + 4800;
        igorFrozenUntilRef.current = now + 5500;
        rollSpinModeUntilRef.current = 0;
        targetRollRef.current = 0;
        soundEngine.playTrickSfx('freeze');
        flashCallout('СЛОУ-МО + ЗАМОРОЗКА И-И-ГОРЯ!', true);
      } else if (trickId === 4) {
        hyperSliceArmedRef.current = true;
        soundEngine.playTrickSfx('smash');
        flashCallout('ГИПЕР-СМАЗ x3 ЗАРЯЖЕН НА СЛЕДУЮЩИЙ УДАР!', true);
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
    trailRef.current = [];
    ripplesRef.current = [];
  }, []);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTextInputFocused(e.target)) return;
      if (e.code === 'KeyF' && !keysRef.current.has('KeyA') && !keysRef.current.has('KeyD')) {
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
      keysRef.current.add(e.code);
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        pointerPosRef.current = null;
      }
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        sliceBoostRef.current = true;
        setSliceBoostHeld(true);
      }
      if (playStateRef.current === 'playing') {
        if (e.code === 'Digit1') triggerPlayerTrick(1);
        if (e.code === 'Digit2') triggerPlayerTrick(2);
        if (e.code === 'Digit3') triggerPlayerTrick(3);
        if (e.code === 'Digit4') triggerPlayerTrick(4);
      } else if (playStateRef.current === 'idle' && (e.code === 'Space' || e.code === 'Enter')) {
        startGame();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        sliceBoostRef.current = false;
        setSliceBoostHeld(false);
      }
    };
    const clearKeys = () => {
      keysRef.current.clear();
      sliceBoostRef.current = false;
      setSliceBoostHeld(false);
    };
    const onVisibility = () => {
      if (document.hidden) clearKeys();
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

  const updatePointerPos = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((clientX - rect.left) / rect.width) * W;
    const cy = ((clientY - rect.top) / rect.height) * H;
    const nx = clamp((cx - W * 0.5) / (HALF_W * 0.96), -0.96, 0.96);
    const ny = clamp((cy - H * 0.5) / (HALF_H * 0.96), -0.96, 0.96);
    pointerPosRef.current = { x: nx, y: ny };
  }, []);

  // Main 60fps Pseudo-3D Tunnel Squash Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (nowPerf: number) => {
      const rawDt = Math.min(0.032, Math.max(0.001, (nowPerf - lastTs) / 1000));
      lastTs = nowPerf;
      const nowMs = Date.now();
      const activeDesign = modernDesignRef.current;

      const slowFactor = nowMs < slowMoUntilRef.current ? 0.58 : 1.0;
      const dt = rawDt * slowFactor;

      const baseHalfW =
        mode === 'local2p' ? 0.24 : cpuDifficulty === 'easy' ? 0.34 : 0.28;
      const baseHalfH =
        mode === 'local2p' ? 0.22 : cpuDifficulty === 'easy' ? 0.3 : 0.25;
      const p1Scale =
        nowMs < megaPaddleUntilRef.current
          ? 1.52
          : nowMs < shrinkPaddleUntilRef.current
            ? 0.72
            : 1.0;
      const p1HalfW = Math.min(0.56, baseHalfW * p1Scale);
      const p1HalfH = Math.min(0.48, baseHalfH * p1Scale);

      // Update Tunnel Roll smoothly
      if (nowMs >= rollSpinModeUntilRef.current) {
        targetRollRef.current = 0;
      } else {
        targetRollRef.current = Math.sin(nowPerf * 0.0022) * 0.52;
      }
      tunnelRollRef.current += (targetRollRef.current - tunnelRollRef.current) * Math.min(1, rawDt * 4.5);

      // Decay wall flashes
      (['left', 'right', 'top', 'bottom', 'back'] as WallSide[]).forEach((s) => {
        wallFlashRef.current[s] = Math.max(0, wallFlashRef.current[s] - rawDt * 3.4);
      });

      if (playStateRef.current === 'playing') {
        const keys = keysRef.current;
        const p1 = p1Ref.current;
        const p2 = p2Ref.current;
        p1.prevX = p1.x;
        p1.prevY = p1.y;
        p2.prevX = p2.x;
        p2.prevY = p2.y;

        const keySpeed = 2.65;
        if (mode !== 'local2p' && pointerPosRef.current) {
          const lerp = Math.min(1, rawDt * 24);
          p1.x += (pointerPosRef.current.x - p1.x) * lerp;
          p1.y += (pointerPosRef.current.y - p1.y) * lerp;
        } else {
          const left = mode === 'local2p' ? keys.has('KeyA') : keys.has('KeyA') || keys.has('ArrowLeft');
          const right = mode === 'local2p' ? keys.has('KeyD') : keys.has('KeyD') || keys.has('ArrowRight');
          const up = mode === 'local2p' ? keys.has('KeyW') : keys.has('KeyW') || keys.has('ArrowUp');
          const down = mode === 'local2p' ? keys.has('KeyS') : keys.has('KeyS') || keys.has('ArrowDown');
          if (left) p1.x -= keySpeed * rawDt;
          if (right) p1.x += keySpeed * rawDt;
          if (up) p1.y -= keySpeed * rawDt;
          if (down) p1.y += keySpeed * rawDt;
        }
        p1.x = clamp(p1.x, -1 + p1HalfW * 0.55, 1 - p1HalfW * 0.55);
        p1.y = clamp(p1.y, -1 + p1HalfH * 0.55, 1 - p1HalfH * 0.55);

        // Smooth instantaneous paddle velocity for tactile Atari Slice/Smear!
        const instVx1 = (p1.x - p1.prevX) / rawDt;
        const instVy1 = (p1.y - p1.prevY) / rawDt;
        p1.vx = p1.vx * 0.52 + instVx1 * 0.48;
        p1.vy = p1.vy * 0.52 + instVy1 * 0.48;

        if (mode === 'local2p') {
          if (keys.has('ArrowLeft')) p2.x -= keySpeed * rawDt;
          if (keys.has('ArrowRight')) p2.x += keySpeed * rawDt;
          if (keys.has('ArrowUp')) p2.y -= keySpeed * rawDt;
          if (keys.has('ArrowDown')) p2.y += keySpeed * rawDt;
          p2.x = clamp(p2.x, -1 + baseHalfW * 0.55, 1 - baseHalfW * 0.55);
          p2.y = clamp(p2.y, -1 + baseHalfH * 0.55, 1 - baseHalfH * 0.55);
          const instVx2 = (p2.x - p2.prevX) / rawDt;
          const instVy2 = (p2.y - p2.prevY) / rawDt;
          p2.vx = p2.vx * 0.52 + instVx2 * 0.48;
          p2.vy = p2.vy * 0.52 + instVy2 * 0.48;
        }

        // Update Far-Wall Virtual Opponent Paddle in CPU / II-Gor Mode
        const boss = bossPadRef.current;
        const b = ballRef.current;
        if (boss.hitFlash > 0) {
          boss.hitFlash = Math.max(0, boss.hitFlash - rawDt * 3.8);
        }
        if (boss.active && nowMs >= igorFrozenUntilRef.current) {
          const trackAttack =
            cpuDifficulty === 'easy'
              ? 1.45
              : cpuDifficulty === 'pro'
                ? 2.25
                : cpuDifficulty === 'master'
                  ? 3.05
                  : 3.15;
          const bossTrack = b.vz > 0 ? trackAttack : trackAttack * 0.45;
          const targetX = b.vz > 0 ? b.x : 0;
          const targetY = b.vz > 0 ? b.y : 0;
          boss.x += clamp(targetX - boss.x, -bossTrack * dt, bossTrack * dt);
          boss.y += clamp(targetY - boss.y, -bossTrack * dt, bossTrack * dt);
          boss.x = clamp(boss.x, -0.66, 0.66);
          boss.y = clamp(boss.y, -0.62, 0.62);
        }

        // Magnet auto-pull toward P1 paddle when active & ball approaching
        if (nowMs < magnetCatchUntilRef.current && b.vz < 0 && b.z < 5.5) {
          b.vx += (p1.x - b.x) * 4.2 * dt;
          b.vy += (p1.y - b.y) * 4.2 * dt;
        }

        // Apply Magnus Curve Spin Force during flight!
        const MAGNUS_FORCE = 2.55;
        b.vx += b.spinX * MAGNUS_FORCE * dt;
        b.vy += b.spinY * MAGNUS_FORCE * dt;
        const spinDecay = Math.pow(0.84, dt);
        b.spinX *= spinDecay;
        b.spinY *= spinDecay;

        // Integrate 3D Ball Position
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;

        // Record 3D Trail for Atari phosphor smear!
        trailRef.current.push({ x: b.x, y: b.y, z: b.z, smear: b.smearPower });
        const maxTrail = b.smearPower > 0.6 ? 18 : 10;
        while (trailRef.current.length > maxTrail) {
          trailRef.current.shift();
        }

        // ALL-WALL RICOCHET COLLISIONS (Left, Right, Ceiling, Floor!)
        const wallColor =
          isIgorMode
            ? '#FB7185'
            : theme === 'atari'
              ? '#FBBF24'
              : activeDesign.wallSparkColor;
        let hitSideWall = false;

        if (b.x < -1 + BALL_R) {
          b.x = -1 + BALL_R;
          b.vx = Math.abs(b.vx);
          // Wall English: vertical spin kicks ball sharper vertically on wall impact
          b.vy += b.spinY * 0.35;
          b.spinX *= -0.78;
          b.shotWallBounces += 1;
          hitSideWall = true;
          addRipple('left', -1, b.y, b.z, wallColor);
          spawnSparks3D(-0.96, b.y, b.z, wallColor, 10);
        } else if (b.x > 1 - BALL_R) {
          b.x = 1 - BALL_R;
          b.vx = -Math.abs(b.vx);
          b.vy += b.spinY * 0.35;
          b.spinX *= -0.78;
          b.shotWallBounces += 1;
          hitSideWall = true;
          addRipple('right', 1, b.y, b.z, wallColor);
          spawnSparks3D(0.96, b.y, b.z, wallColor, 10);
        }

        if (b.y < -1 + BALL_R) {
          b.y = -1 + BALL_R;
          b.vy = Math.abs(b.vy);
          b.vx += b.spinX * 0.35;
          b.spinY *= -0.78;
          b.shotWallBounces += 1;
          hitSideWall = true;
          addRipple('top', b.x, -1, b.z, wallColor);
          spawnSparks3D(b.x, -0.96, b.z, wallColor, 10);
        } else if (b.y > 1 - BALL_R) {
          b.y = 1 - BALL_R;
          b.vy = -Math.abs(b.vy);
          b.vx += b.spinX * 0.35;
          b.spinY *= -0.78;
          b.shotWallBounces += 1;
          hitSideWall = true;
          addRipple('bottom', b.x, 1, b.z, wallColor);
          spawnSparks3D(b.x, 0.96, b.z, wallColor, 10);
        }

        if (hitSideWall) {
          setWallCombo(b.shotWallBounces);
          soundEngine.playTunnelWall(b.shotWallBounces, false);
          const bounceBonus = 25 * b.shotWallBounces;
          if (b.lastHitter === 2 && mode === 'local2p') {
            p2ScoreRef.current += bounceBonus;
            setP2Score(p2ScoreRef.current);
          } else {
            scoreRef.current += bounceBonus;
            setScore(scoreRef.current);
          }
          if (b.shotWallBounces === 3) {
            flashCallout('3 СТЕНЫ ПОДРЯД! РИКОШЕТ-МАСТЕР!');
          } else if (b.shotWallBounces >= 4) {
            flashCallout(`${b.shotWallBounces} СТЕНЫ! БЕЗУМНЫЙ СКВОШ!`, true);
          }
        }

        // FAR BACK WALL COLLISION (z >= Z_MAX)
        if (b.z >= Z_MAX - BALL_R && b.vz > 0) {
          b.z = Z_MAX - BALL_R;
          b.vz = -Math.abs(b.vz);
          addRipple('back', b.x, b.y, Z_MAX, isIgorMode ? '#F43F5E' : '#38BDF8');

          const hitOpponentPaddle =
            boss.active &&
            nowMs >= igorFrozenUntilRef.current &&
            Math.abs(b.x - boss.x) <= 0.34 + BALL_R &&
            Math.abs(b.y - boss.y) <= 0.29 + BALL_R;

          if (hitOpponentPaddle) {
            boss.hitFlash = 1.0;
            const relOx = clamp((b.x - boss.x) / 0.34, -1, 1);
            const relOy = clamp((b.y - boss.y) / 0.29, -1, 1);
            b.vx = relOx * 1.45 + b.vx * 0.35;
            b.vy = relOy * 1.25 + b.vy * 0.35;
            spawnSparks3D(
              b.x,
              b.y,
              Z_MAX - 0.12,
              isIgorMode ? '#FB7185' : '#38BDF8',
              18
            );
            if (isIgorMode) {
              const maxVz = baseTunnelSpeed() * 2.0;
              b.spinX += (Math.random() < 0.5 ? -1 : 1) * 1.05;
              b.spinY += (Math.random() - 0.5) * 0.85;
              b.smearPower = Math.max(b.smearPower, 1.35);
              b.vz = -Math.min(maxVz, Math.abs(b.vz) * 1.02);
              soundEngine.playTrickSfx('smash');
              flashCallout('И-И-ГОРЬ ОТБИЛ С ЗАКРУТКОЙ!', true);
            } else {
              soundEngine.playPaddleHit(rallyRef.current, false);
            }
            scoreRef.current += 40 + b.shotWallBounces * 25;
            setScore(scoreRef.current);
          } else {
            soundEngine.playTunnelWall(b.shotWallBounces + 1, true);
            spawnSparks3D(b.x, b.y, Z_MAX - 0.1, isIgorMode ? '#FB7185' : '#FDE047', 20);
            const passBonus = boss.active ? (isIgorMode ? 200 : 150) : 40;
            const totalBackBonus = passBonus + b.shotWallBounces * 25;
            if (b.lastHitter === 2 && mode === 'local2p') {
              p2ScoreRef.current += totalBackBonus;
              setP2Score(p2ScoreRef.current);
            } else {
              scoreRef.current += totalBackBonus;
              setScore(scoreRef.current);
            }
            if (boss.active) {
              soundEngine.playBrickBreak(4);
              flashCallout(
                isIgorMode
                  ? `ПРОБИЛ И-И-ГОРЯ! +${totalBackBonus}`
                  : `МИМО РАКЕТКИ ИИ! +${totalBackBonus}`,
                true
              );
            }
          }

          if (isIgorMode) {
            trickEnergyRef.current = Math.min(100, trickEnergyRef.current + (hitOpponentPaddle ? 6 : 14));
            setTrickEnergy(Math.floor(trickEnergyRef.current));
          }

          // Mildly keep ball heading within reachable corridor on return
          b.vx = clamp(b.vx, -2.4, 2.4);
          b.vy = clamp(b.vy, -2.1, 2.1);
        }

        // FRONT GLASS PLANE (z <= 0) — PLAYER PADDLE HIT & ATARI SMEAR!
        if (b.z <= 0.08 && b.vz < 0) {
          const checkHit = (
            pad: { x: number; y: number; vx: number; vy: number },
            hw: number,
            hh: number,
            hitter: 1 | 2
          ): boolean => {
            const dx = b.x - pad.x;
            const dy = b.y - pad.y;
            if (Math.abs(dx) <= hw + BALL_R * 1.25 && Math.abs(dy) <= hh + BALL_R * 1.25) {
              b.z = 0.1;
              rallyRef.current += 1;
              if (rallyRef.current > bestRallyRef.current) {
                bestRallyRef.current = rallyRef.current;
                setBestRally(bestRallyRef.current);
              }
              setRally(rallyRef.current);

              // Escalate tunnel speed smoothly like Ping Pong (~4.2% per hit, capped at 2.0x base)
              const baseSpd = baseTunnelSpeed();
              const maxVz = baseSpd * 2.0;
              const nextVz = Math.min(maxVz, Math.max(baseSpd, Math.abs(b.vz) * 1.042));
              const isHyper = hyperSliceArmedRef.current;
              hyperSliceArmedRef.current = false;
              b.vz = isHyper ? Math.min(maxVz * 1.08, nextVz * 1.08) : nextVz;
              speedScaleRef.current = b.vz / baseSpd;
              setSpeedMult(Number(speedScaleRef.current.toFixed(2)));
              soundEngine.setIntensity(1 + Math.min(11, Math.floor(rallyRef.current / 2)));

              // Directional aim from paddle offset (edge cuts shoot steeper into walls!)
              const normDx = clamp(dx / hw, -1, 1);
              const normDy = clamp(dy / hh, -1, 1);
              b.vx = normDx * 1.55 + pad.vx * 0.28;
              b.vy = normDy * 1.35 + pad.vy * 0.28;

              // ATARI SMEAR / SLICE SPIN PHYSICS!
              // Swiping/moving the paddle at contact (or holding Slice Boost / Space / Click) bends the ball!
              const boost = sliceBoostRef.current ? 1.65 : 1.0;
              const hyperMult = isHyper ? 2.1 : 1.0;
              const rawSpinX = (pad.vx * 0.56 + normDx * 0.42) * boost * hyperMult;
              const rawSpinY = (pad.vy * 0.56 + normDy * 0.36) * boost * hyperMult;
              b.spinX = clamp(rawSpinX, -2.5, 2.5);
              b.spinY = clamp(rawSpinY, -2.3, 2.3);
              const spinMag = Math.hypot(b.spinX, b.spinY);
              b.smearPower = spinMag;
              b.superShot = isHyper || spinMag > 1.35;
              b.shotWallBounces = 0;
              b.lastHitter = hitter;
              setWallCombo(0);
              setSpinMeter(Math.min(100, Math.round((spinMag / 2.2) * 100)));

              const basePts = 50 + Math.round(spinMag * 45) + (isHyper ? 150 : 0);
              if (hitter === 2 && mode === 'local2p') {
                p2ScoreRef.current += basePts;
                setP2Score(p2ScoreRef.current);
              } else {
                scoreRef.current += basePts;
                setScore(scoreRef.current);
              }

              if (isHyper) {
                soundEngine.playCurveSlice(2.2);
                spawnSparks3D(b.x, b.y, 0.2, '#F43F5E', 24);
                flashCallout('ГИПЕР-СМАЗ x3! МЯЧ РЕЖЕТ ПРОСТРАНСТВО!', true);
              } else if (spinMag > 1.25) {
                soundEngine.playCurveSlice(spinMag);
                spawnSparks3D(b.x, b.y, 0.2, '#FACC15', 18);
                flashCallout(`АТАРИ-СМАЗ! КРУЧЁНЫЙ ${Math.min(100, Math.round((spinMag / 2.2) * 100))}%`, true);
              } else if (spinMag > 0.65) {
                soundEngine.playCurveSlice(spinMag);
                spawnSparks3D(b.x, b.y, 0.2, activeDesign.leftPaddleColor, 12);
                if (Math.abs(normDx) > 0.72 || Math.abs(normDy) > 0.72) {
                  flashCallout('РЕЗАНЫЙ КРАЕМ РАКЕТКИ!');
                }
              } else {
                soundEngine.playPaddleHit(rallyRef.current, false);
                spawnSparks3D(b.x, b.y, 0.2, '#FFFFFF', 10);
              }

              if (isIgorMode) {
                trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 9);
                setTrickEnergy(Math.floor(trickEnergyRef.current));
                // Win boss duel if you reach 3500 pts in II-Gor mode!
                if (scoreRef.current >= 3500) {
                  concludeMatch(true);
                }
              }
              return true;
            }
            return false;
          };

          const hit =
            checkHit(p1, p1HalfW, p1HalfH, 1) ||
            (mode === 'local2p' && checkHit(p2, baseHalfW, baseHalfH, 2));

          if (!hit && b.z < -0.55) {
            // Missed the ball!
            livesRef.current -= 1;
            setLives(livesRef.current);
            rallyRef.current = 0;
            setRally(0);
            soundEngine.playScore(false);
            triggerShake();
            if (livesRef.current <= 0) {
              concludeMatch(false);
            } else {
              serveBall();
              flashCallout(`ПРОПУСК! ОСТАЛОСЬ ЖИЗНЕЙ: ${livesRef.current}`, true);
            }
          }
        }
      }

      // --- RENDER PSEUDO-3D ATARI SQUASH TUNNEL ---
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
      const flyActive = tunnelFlyEffectRef.current && !reducedMotion;
      const roll = reducedMotion ? 0 : tunnelRollRef.current;
      const camX = flyActive ? p1Ref.current.x : 0;
      const camY = flyActive ? p1Ref.current.y : 0;

      // Backdrop: 3 distinct variants (Atari 1972 first, Modern 2026, Nano Banana 3)
      if (theme === 'atari') {
        ctx.fillStyle = isIgorMode ? '#12080a' : '#070605';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, activeDesign, isIgorMode, nowPerf, reducedMotion);
        if (theme !== 'nano') {
          ctx.fillStyle = 'rgba(4, 6, 12, 0.24)';
          ctx.fillRect(0, 0, W, H);
        }
      }

      const primaryWire = isIgorMode
        ? '#F43F5E'
        : theme === 'atari'
          ? '#F59E0B'
          : activeDesign.accentHex;
      const secondaryWire = isIgorMode
        ? '#FBBF24'
        : theme === 'atari'
          ? '#D97706'
          : activeDesign.lineColor;

      // Helper to get 4 projected corners of tunnel slice at depth z
      const sliceCorners = (z: number) => ({
        tl: project3D(-1, -1, z, roll, camX, camY),
        tr: project3D(1, -1, z, roll, camX, camY),
        br: project3D(1, 1, z, roll, camX, camY),
        bl: project3D(-1, 1, z, roll, camX, camY),
      });

      const nearC = sliceCorners(0);
      const farC = sliceCorners(Z_MAX);

      // 1. Subtle illuminated wall surfaces + bright Impact Wall Flashes!
      const drawWallQuad = (
        pA: { sx: number; sy: number },
        pB: { sx: number; sy: number },
        pC: { sx: number; sy: number },
        pD: { sx: number; sy: number },
        baseAlpha: number,
        flash: number,
        flashHex: string
      ) => {
        ctx.beginPath();
        ctx.moveTo(pA.sx, pA.sy);
        ctx.lineTo(pB.sx, pB.sy);
        ctx.lineTo(pC.sx, pC.sy);
        ctx.lineTo(pD.sx, pD.sy);
        ctx.closePath();
        if (baseAlpha > 0) {
          ctx.fillStyle = isIgorMode
            ? `rgba(244, 63, 94, ${baseAlpha})`
            : theme === 'atari'
              ? `rgba(245, 158, 11, ${baseAlpha})`
              : `rgba(56, 189, 248, ${baseAlpha})`;
          ctx.fill();
        }
        if (flash > 0.01) {
          ctx.save();
          ctx.globalAlpha = flash * 0.38;
          ctx.fillStyle = flashHex;
          ctx.fill();
          ctx.restore();
        }
      };

      const wf = wallFlashRef.current;
      // Left wall
      drawWallQuad(nearC.tl, farC.tl, farC.bl, nearC.bl, 0.035, wf.left, primaryWire);
      // Right wall
      drawWallQuad(nearC.tr, farC.tr, farC.br, nearC.br, 0.035, wf.right, primaryWire);
      // Ceiling
      drawWallQuad(nearC.tl, nearC.tr, farC.tr, farC.tl, 0.02, wf.top, secondaryWire);
      // Floor
      drawWallQuad(nearC.bl, nearC.br, farC.br, farC.bl, 0.045, wf.bottom, secondaryWire);
      // Far Back Wall
      drawWallQuad(farC.tl, farC.tr, farC.br, farC.bl, 0.09, wf.back, '#FDE047');

      // 2. Longitudinal Atari Perspective Rails along all 4 walls!
      ctx.save();
      ctx.lineWidth = 1.25;
      const railSteps = [-1, -0.5, 0, 0.5, 1];
      for (const s of railSteps) {
        const isCorner = Math.abs(s) === 1;
        ctx.strokeStyle = isCorner ? primaryWire : secondaryWire;
        ctx.globalAlpha = isCorner ? 0.85 : 0.24;

        // Top & Bottom rails
        const tNear = project3D(s, -1, 0, roll, camX, camY);
        const tFar = project3D(s, -1, Z_MAX, roll, camX, camY);
        ctx.beginPath();
        ctx.moveTo(tNear.sx, tNear.sy);
        ctx.lineTo(tFar.sx, tFar.sy);
        ctx.stroke();

        const bNear = project3D(s, 1, 0, roll, camX, camY);
        const bFar = project3D(s, 1, Z_MAX, roll, camX, camY);
        ctx.beginPath();
        ctx.moveTo(bNear.sx, bNear.sy);
        ctx.lineTo(bFar.sx, bFar.sy);
        ctx.stroke();

        if (!isCorner) {
          // Left & Right rails
          const lNear = project3D(-1, s, 0, roll, camX, camY);
          const lFar = project3D(-1, s, Z_MAX, roll, camX, camY);
          ctx.beginPath();
          ctx.moveTo(lNear.sx, lNear.sy);
          ctx.lineTo(lFar.sx, lFar.sy);
          ctx.stroke();

          const rNear = project3D(1, s, 0, roll, camX, camY);
          const rFar = project3D(1, s, Z_MAX, roll, camX, camY);
          ctx.beginPath();
          ctx.moveTo(rNear.sx, rNear.sy);
          ctx.lineTo(rFar.sx, rFar.sy);
          ctx.stroke();
        }
      }
      ctx.restore();

      // 3. Depth Ribs receding down the tunnel (optional fly scroll pulse!)
      const scrollPhase = flyActive ? ((nowPerf * 0.0028 * speedScaleRef.current) % 1) : 0;
      ctx.save();
      for (let i = 0; i <= Z_MAX; i++) {
        const z = i === Z_MAX ? Z_MAX : i + scrollPhase * 0.99;
        if (z > Z_MAX) continue;
        const c = sliceCorners(z);
        const depthFade = 1 - (z / Z_MAX) * 0.62;
        ctx.strokeStyle = i === Z_MAX ? '#FFFFFF' : primaryWire;
        ctx.globalAlpha = i === Z_MAX ? 0.8 : depthFade * 0.5;
        ctx.lineWidth = i === Z_MAX ? 2.2 : 1.1 + depthFade * 0.9;
        ctx.beginPath();
        ctx.moveTo(c.tl.sx, c.tl.sy);
        ctx.lineTo(c.tr.sx, c.tr.sy);
        ctx.lineTo(c.br.sx, c.br.sy);
        ctx.lineTo(c.bl.sx, c.bl.sy);
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();

      // 4. Far Back Wall: Visible Virtual Opponent Paddle (CPU / II-Gor)
      if (bossPadRef.current.active) {
        const opp = bossPadRef.current;
        const oppHw = 0.34;
        const oppHh = 0.29;
        const zOpp = Z_MAX - 0.12;
        const otl = project3D(opp.x - oppHw, opp.y - oppHh, zOpp, roll, camX, camY);
        const otr = project3D(opp.x + oppHw, opp.y - oppHh, zOpp, roll, camX, camY);
        const obr = project3D(opp.x + oppHw, opp.y + oppHh, zOpp, roll, camX, camY);
        const obl = project3D(opp.x - oppHw, opp.y + oppHh, zOpp, roll, camX, camY);
        const oc = project3D(opp.x, opp.y, zOpp, roll, camX, camY);

        const frozen = nowMs < igorFrozenUntilRef.current;
        const oppColor = frozen
          ? '#38BDF8'
          : isIgorMode
            ? '#FB7185'
            : theme === 'atari'
              ? '#38BDF8'
              : activeDesign.rightPaddleColor;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(otl.sx, otl.sy);
        ctx.lineTo(otr.sx, otr.sy);
        ctx.lineTo(obr.sx, obr.sy);
        ctx.lineTo(obl.sx, obl.sy);
        ctx.closePath();

        // Translucent glowing opponent glass paddle (flashes bright on return!)
        ctx.fillStyle = oppColor;
        ctx.globalAlpha = 0.18 + opp.hitFlash * 0.42;
        ctx.fill();

        ctx.globalAlpha = 0.94;
        ctx.strokeStyle = opp.hitFlash > 0.3 ? '#FFFFFF' : oppColor;
        ctx.lineWidth = 2.2 + opp.hitFlash * 1.4;
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = oppColor;
          ctx.shadowBlur = 12 + opp.hitFlash * 14;
        }
        ctx.stroke();

        // Inner virtual crosshair
        ctx.shadowBlur = 0;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.moveTo(oc.sx - 6, oc.sy);
        ctx.lineTo(oc.sx + 6, oc.sy);
        ctx.moveTo(oc.sx, oc.sy - 6);
        ctx.lineTo(oc.sx, oc.sy + 6);
        ctx.stroke();

        // Crisp opponent tag above the far paddle
        ctx.globalAlpha = 0.88;
        ctx.fillStyle = oppColor;
        ctx.font = 'bold 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(isIgorMode ? 'И-И-ГОРЬ' : 'ИИ', oc.sx, Math.min(otl.sy, otr.sy) - 5);
        ctx.restore();
      }

      // 6. Expanding 3D Wall Impact Shockwave Ripples!
      const aliveRipples: WallRipple[] = [];
      for (const rip of ripplesRef.current) {
        rip.life += rawDt * 1000;
        if (rip.life < rip.maxLife) {
          const prog = rip.life / rip.maxLife;
          const sz = 0.08 + prog * 0.42;
          const rp = project3D(rip.x, rip.y, rip.z, roll, camX, camY);
          ctx.save();
          ctx.strokeStyle = rip.color;
          ctx.globalAlpha = (1 - prog) * 0.9;
          ctx.lineWidth = 2.4;
          const rpx = sz * HALF_W * rp.scale;
          const rpy = sz * HALF_H * rp.scale;
          if (rip.side === 'left' || rip.side === 'right') {
            ctx.strokeRect(rp.sx - rpx * 0.22, rp.sy - rpy, rpx * 0.44, rpy * 2);
          } else if (rip.side === 'top' || rip.side === 'bottom') {
            ctx.strokeRect(rp.sx - rpx, rp.sy - rpy * 0.22, rpx * 2, rpy * 0.44);
          } else {
            ctx.strokeRect(rp.sx - rpx, rp.sy - rpy, rpx * 2, rpy * 2);
          }
          ctx.restore();
          aliveRipples.push(rip);
        }
      }
      ripplesRef.current = aliveRipples;

      // 7. Dynamic Ball Depth-Tracker Ring (crucial for instant 3D depth judgment!)
      const b = ballRef.current;
      if (playStateRef.current === 'playing' || playStateRef.current === 'paused') {
        const dc = sliceCorners(clamp(b.z, 0, Z_MAX));
        ctx.save();
        const approaching = b.vz < 0;
        ctx.strokeStyle = b.superShot
          ? '#FACC15'
          : approaching
            ? '#34D399'
            : '#38BDF8';
        ctx.globalAlpha = approaching ? 0.92 : 0.62;
        ctx.lineWidth = approaching ? 2.6 : 1.7;
        ctx.beginPath();
        ctx.moveTo(dc.tl.sx, dc.tl.sy);
        ctx.lineTo(dc.tr.sx, dc.tr.sy);
        ctx.lineTo(dc.br.sx, dc.br.sy);
        ctx.lineTo(dc.bl.sx, dc.bl.sy);
        ctx.closePath();
        ctx.stroke();

        // When ball flies toward you, draw crisp Atari target pip on the Z=0 front glass!
        if (approaching) {
          const frontTarget = project3D(b.x, b.y, 0, roll, camX, camY);
          ctx.strokeStyle = b.smearPower > 0.7 ? '#FACC15' : '#34D399';
          ctx.globalAlpha = clamp(1 - b.z / Z_MAX, 0.18, 0.75);
          ctx.lineWidth = 1.6;
          const cross = 10 + (1 - b.z / Z_MAX) * 10;
          ctx.beginPath();
          ctx.moveTo(frontTarget.sx - cross, frontTarget.sy);
          ctx.lineTo(frontTarget.sx + cross, frontTarget.sy);
          ctx.moveTo(frontTarget.sx, frontTarget.sy - cross);
          ctx.lineTo(frontTarget.sx, frontTarget.sy + cross);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 8. Atari Phosphor Smeared Ball Trail (curves in 3D perspective!)
      const stealthHide =
        nowMs < stealthBallUntilRef.current && Math.floor(nowPerf / 95) % 2 === 0;
      if (!stealthHide && (playStateRef.current === 'playing' || playStateRef.current === 'paused')) {
        for (let i = 0; i < trailRef.current.length; i++) {
          const tp = trailRef.current[i];
          const p = project3D(tp.x, tp.y, tp.z, roll, camX, camY);
          const ratio = (i + 1) / trailRef.current.length;
          const rPx = Math.max(2.5, BALL_R * HALF_W * p.scale * (0.45 + ratio * 0.65));
          ctx.save();
          ctx.globalAlpha = ratio * (tp.smear > 0.6 ? 0.58 : 0.34);
          ctx.fillStyle =
            tp.smear > 1.25
              ? '#FACC15'
              : tp.smear > 0.6
                ? '#FB923C'
                : theme === 'atari' && !isIgorMode
                  ? '#FDE68A'
                  : activeDesign.trailColor;
          if (theme === 'atari' && !isIgorMode) {
            ctx.fillRect(p.sx - rPx, p.sy - rPx, rPx * 2, rPx * 2);
          } else {
            ctx.beginPath();
            ctx.arc(p.sx, p.sy, rPx, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // 9. The 3D Ball itself (with spin smear ring!)
        const bp = project3D(b.x, b.y, b.z, roll, camX, camY);
        const brPx = Math.max(4, BALL_R * HALF_W * bp.scale);
        ctx.save();
        const orbImg = theme === 'nano' && !b.superShot ? getNanoSprite('orb') : null;
        if (orbImg) {
          ctx.translate(bp.sx, bp.sy);
          ctx.rotate(nowPerf * 0.012);
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(orbImg, -brPx * 1.45, -brPx * 1.45, brPx * 2.9, brPx * 2.9);
        } else if (theme === 'atari' && !isIgorMode) {
          // Iconic chunky Atari pixel square ball + smear glow if spinning!
          if (b.smearPower > 0.65) {
            ctx.strokeStyle = b.superShot ? '#FACC15' : '#FB923C';
            ctx.lineWidth = 2;
            ctx.strokeRect(bp.sx - brPx * 1.35, bp.sy - brPx * 1.35, brPx * 2.7, brPx * 2.7);
          }
          ctx.fillStyle = b.superShot ? '#FEF08A' : '#FFFBEB';
          ctx.fillRect(bp.sx - brPx, bp.sy - brPx, brPx * 2, brPx * 2);
        } else {
          ctx.shadowColor = b.superShot ? '#FACC15' : activeDesign.ballGlowColor;
          ctx.shadowBlur = b.superShot ? 26 : 16;
          ctx.fillStyle = b.superShot ? '#FEF08A' : activeDesign.ballCoreColor;
          ctx.beginPath();
          ctx.arc(bp.sx, bp.sy, brPx, 0, Math.PI * 2);
          ctx.fill();
          if (b.smearPower > 0.65) {
            ctx.strokeStyle = '#FB923C';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(bp.sx, bp.sy, brPx * 1.45, nowPerf * 0.015, nowPerf * 0.015 + Math.PI * 1.3);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 10. 3D Pixel Sparks
      const aliveSparks: Spark3D[] = [];
      for (const s of sparksRef.current) {
        s.life += rawDt * 1000;
        if (s.life < s.maxLife) {
          s.x += s.vx * rawDt;
          s.y += s.vy * rawDt;
          s.z = clamp(s.z + s.vz * rawDt, 0.1, Z_MAX);
          const sp = project3D(s.x, s.y, s.z, roll, camX, camY);
          const sz = Math.max(1.5, s.size * sp.scale);
          ctx.save();
          ctx.globalAlpha = 1 - s.life / s.maxLife;
          ctx.fillStyle = s.color;
          ctx.fillRect(sp.sx - sz * 0.5, sp.sy - sz * 0.5, sz, sz);
          ctx.restore();
          aliveSparks.push(s);
        }
      }
      sparksRef.current = aliveSparks;

      // 11. Front Glass Translucent Wireframe Paddle(s) at Z = 0!
      const drawGlassPaddle = (
        pad: { x: number; y: number; vx: number; vy: number },
        hw: number,
        hh: number,
        color: string,
        label?: string
      ) => {
        const tl = project3D(pad.x - hw, pad.y - hh, 0, roll, camX, camY);
        const tr = project3D(pad.x + hw, pad.y - hh, 0, roll, camX, camY);
        const br = project3D(pad.x + hw, pad.y + hh, 0, roll, camX, camY);
        const bl = project3D(pad.x - hw, pad.y + hh, 0, roll, camX, camY);
        const c = project3D(pad.x, pad.y, 0, roll, camX, camY);

        ctx.save();
        // Translucent smoked glass fill
        ctx.beginPath();
        ctx.moveTo(tl.sx, tl.sy);
        ctx.lineTo(tr.sx, tr.sy);
        ctx.lineTo(br.sx, br.sy);
        ctx.lineTo(bl.sx, bl.sy);
        ctx.closePath();
        ctx.fillStyle = sliceBoostRef.current || hyperSliceArmedRef.current
          ? 'rgba(250, 204, 21, 0.20)'
          : 'rgba(255, 255, 255, 0.08)';
        ctx.fill();

        // Glowing Atari vector frame
        ctx.strokeStyle =
          hyperSliceArmedRef.current
            ? '#F43F5E'
            : sliceBoostRef.current
              ? '#FACC15'
              : color;
        ctx.lineWidth = sliceBoostRef.current || hyperSliceArmedRef.current ? 3.2 : 2.3;
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = ctx.strokeStyle;
          ctx.shadowBlur = 14;
        }
        ctx.stroke();

        // Inner center crosshair & live Spin Smear Vector!
        ctx.shadowBlur = 0;
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(c.sx - 9, c.sy);
        ctx.lineTo(c.sx + 9, c.sy);
        ctx.moveTo(c.sx, c.sy - 9);
        ctx.lineTo(c.sx, c.sy + 9);
        ctx.stroke();

        // Live smear velocity indicator arrow so player FEELS their slice angle!
        const vMag = Math.hypot(pad.vx, pad.vy);
        if (vMag > 0.35) {
          const arrowScale = Math.min(52, vMag * 18);
          const ax = (pad.vx / vMag) * arrowScale;
          const ay = (pad.vy / vMag) * arrowScale;
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2.6;
          ctx.globalAlpha = 0.9;
          ctx.beginPath();
          ctx.moveTo(c.sx, c.sy);
          ctx.lineTo(c.sx + ax, c.sy + ay);
          ctx.stroke();
        }

        if (label) {
          ctx.fillStyle = color;
          ctx.font = 'bold 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(label, c.sx, tl.sy - 6);
        }
        ctx.restore();
      };

      const p1Col =
        nowMs < megaPaddleUntilRef.current
          ? '#10B981'
          : nowMs < shrinkPaddleUntilRef.current
            ? '#FB7185'
            : theme === 'atari' && !isIgorMode
              ? '#FBBF24'
              : activeDesign.leftPaddleColor;

      drawGlassPaddle(
        p1Ref.current,
        p1HalfW,
        p1HalfH,
        p1Col,
        mode === 'local2p' ? 'P1' : undefined
      );
      if (mode === 'local2p') {
        drawGlassPaddle(
          p2Ref.current,
          baseHalfW,
          baseHalfH,
          theme === 'atari' ? '#38BDF8' : activeDesign.rightPaddleColor,
          'P2'
        );
      }

      if (playStateRef.current === 'paused' || playStateRef.current === 'gameover') {
        ctx.fillStyle = 'rgba(0,0,0,0.56)';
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
    baseTunnelSpeed,
    serveBall,
    spawnSparks3D,
    addRipple,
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
          {/* Compact Top Telemetry HUD */}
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
                {mode === 'local2p' ? '2P Сквош-туннель' : playerName}
              </span>
              <span>
                Очки: <strong className="text-white">{score}</strong>
                {isIgorMode && <span className="text-amber-300 font-bold"> / 3 500</span>}
                {mode === 'local2p' && (
                  <span className="text-cyan-300 ml-2">P2: {p2Score}</span>
                )}
              </span>
              <span>
                Ралли: <strong className="text-emerald-300">{rally}</strong>
              </span>
              <span>
                Скор.: <strong className="text-amber-300">x{speedMult.toFixed(2)}</strong>
              </span>
              <span>
                Смаз: <strong className="text-orange-300">{spinMeter}%</strong>
              </span>
              {wallCombo > 0 && (
                <span>
                  Стены: <strong className="text-cyan-300">x{wallCombo}</strong>
                </span>
              )}
              <span>
                Жизни: <strong className="text-rose-300">{lives}</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setTunnelFlyEffect((v) => !v)}
                className={`px-3 py-1.5 rounded-lg border font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  tunnelFlyEffect
                    ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                    : 'border-white/20 bg-white/5 hover:bg-white/10 text-slate-300'
                }`}
                title="Включить или выключить эффект полёта по туннелю"
              >
                Полёт: {tunnelFlyEffect ? 'ВКЛ' : 'ВЫКЛ'}
              </button>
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

          {/* Pseudo-3D Squash Tunnel Viewport */}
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
                  ? 'border-2 border-[#6e553b] bg-[#070605]'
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
              onPointerMove={(e) => {
                if (mode === 'local2p' || playStateRef.current !== 'playing') return;
                if (e.pointerType === 'mouse' || e.buttons > 0) {
                  updatePointerPos(e.clientX, e.clientY);
                }
              }}
              onPointerDown={(e) => {
                if (mode === 'local2p' || playStateRef.current !== 'playing') return;
                if ((e.target as HTMLElement | null)?.closest('button')) return;
                updatePointerPos(e.clientX, e.clientY);
                if (e.pointerType === 'mouse') {
                  sliceBoostRef.current = true;
                  setSliceBoostHeld(true);
                }
              }}
              onPointerUp={() => {
                sliceBoostRef.current = false;
                setSliceBoostHeld(false);
              }}
              onPointerLeave={() => {
                sliceBoostRef.current = false;
                setSliceBoostHeld(false);
              }}
            >
              <canvas
                ref={canvasRef}
                className="w-full h-full block cursor-crosshair"
                aria-label="Гипер-сквош И-И-горя 3D Туннель"
              />
              {crtScanlines && (
                <div className="pointer-events-none absolute inset-0 crt-scanlines opacity-65" />
              )}

              {callout && playState === 'playing' && (
                <div className="pointer-events-none absolute inset-x-0 top-8 flex justify-center z-20 px-3">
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
                <div className="absolute inset-0 z-20 bg-black/78 flex flex-col items-center justify-center p-5 sm:p-6 text-center space-y-4">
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
                    {isIgorMode
                      ? 'ГИПЕР-СКВОШ · БОСС И-И-ГОРЬ'
                      : 'ГИПЕР-СКВОШ И-И-ГОРЯ (3D ATARI)'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#e0d7ca] max-w-lg leading-relaxed">
                    {mode === 'local2p'
                      ? 'Игрок 1: W A S D · Игрок 2: Стрелки. Играйте вдвоём в длинном 3D-туннеле обо все 5 стен — резко дёрните ракеткой при ударе, чтобы смазать и закрутить мяч!'
                      : isIgorMode
                        ? 'Цель победы над И-И-горем: набери 3 500 очков, пока не кончились 4 жизни! Веди ракетку мышью / WASD, зажимай ЛКМ или Пробел для смаза и жми финты 1–4!'
                        : 'Псевдо-3D сквош в длинном туннеле обо все 5 стен! Ведите ракетку мышью, пальцем или WASD. Резко махните при ударе (или зажмите ЛКМ / Пробел), чтобы смазать удар по дуге в стиле Атари!'}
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
                    Влететь в туннель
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
                        ? score >= p2Score
                          ? 'text-amber-300'
                          : 'text-cyan-300'
                        : matchWon
                          ? 'text-amber-300'
                          : 'text-rose-300'
                    }`}
                  >
                    {mode === 'local2p'
                      ? score >= p2Score
                        ? 'ПОБЕДИЛ ИГРОК 1!'
                        : 'ПОБЕДИЛ ИГРОК 2!'
                      : matchWon
                        ? 'ТУННЕЛЬ И-И-ГОРЯ ПОКОРЁН!'
                        : 'РАУНД ОКОНЧЕН'}
                  </div>
                  <div className="text-sm font-mono-tabular text-[#e0d6c9]">
                    Очки: {score}
                    {mode === 'local2p' ? ` · P2: ${p2Score}` : ''} · Лучшее ралли: {bestRally} · Макс. скор.: x
                    {speedMult.toFixed(2)}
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

          {/* II-Gor Boss Mode Tactical Tricks (Keys 1-4) */}
          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2.5 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm font-bold text-amber-300 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Финты в туннеле И-И-горя (клавиши 1–4)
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
                      <Shield className="w-3.5 h-3.5" /> [1] Мега-ракетка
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
                      <Sparkles className="w-3.5 h-3.5" /> [2] Авто-магнит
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
                      <Snowflake className="w-3.5 h-3.5" /> [3] Слоу-мо + лёд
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
                      <Flame className="w-3.5 h-3.5" /> [4] Гипер-смаз x3
                    </span>
                    <span>40%</span>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Footer Controls Hint + Mobile Slice Boost Button */}
          {!isFullscreen && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
              <p className={mutedText}>
                {mode === 'local2p'
                  ? 'P1: W A S D · P2: ↑ ↓ ← → · Зажмите Пробел/Shift для усиленного смаза (кручёного удара)!'
                  : 'Мышь / палец или WASD — движение · Махните при ударе или зажмите ЛКМ / Пробел для смазанного кручёного удара в стиле Атари!'}
              </p>
              <button
                type="button"
                {...makeHoldButtonProps((pressed) => {
                  sliceBoostRef.current = pressed;
                  setSliceBoostHeld(pressed);
                })}
                className={`min-h-[40px] px-4 py-2 rounded-lg border font-bold text-xs transition-colors whitespace-nowrap select-none cursor-pointer ${
                  sliceBoostHeld
                    ? 'bg-amber-500 border-amber-300 text-[#14100b]'
                    : 'bg-white/5 border-amber-500/50 text-amber-300 hover:bg-amber-500/15'
                }`}
              >
                ⚡ Смаз-турбо (удерживай при ударе)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
