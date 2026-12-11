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

interface OrbitArenaProps {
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
const H = 580;
const SHIP_R = 17;

interface GravityWell {
  x: number;
  y: number;
  r: number;
  mass: number; // positive = black hole attraction, negative = white hole repulsion!
  color: string;
}

interface Torpedo {
  x: number;
  y: number;
  vx: number;
  vy: number;
  owner: 1 | 2;
  life: number;
  bendAccum: number;
  mega: boolean;
  trail: Array<{ x: number; y: number }>;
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

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function makeWells(roundNum: number): GravityWell[] {
  const layout = roundNum % 3;
  if (layout === 0) {
    return [
      { x: W * 0.5, y: H * 0.5, r: 34, mass: 12500000, color: '#F59E0B' },
      { x: W * 0.36, y: H * 0.25, r: 21, mass: 5200000, color: '#38BDF8' },
      { x: W * 0.64, y: H * 0.75, r: 21, mass: 5200000, color: '#34D399' },
    ];
  }
  if (layout === 1) {
    return [
      { x: W * 0.44, y: H * 0.34, r: 28, mass: 9600000, color: '#A855F7' },
      { x: W * 0.56, y: H * 0.66, r: 28, mass: 9600000, color: '#38BDF8' },
    ];
  }
  return [
    { x: W * 0.5, y: H * 0.28, r: 25, mass: 7800000, color: '#38BDF8' },
    { x: W * 0.5, y: H * 0.72, r: 25, mass: 7800000, color: '#FB7185' },
    { x: W * 0.5, y: H * 0.5, r: 19, mass: -4200000, color: '#FACC15' }, // White hole repulsor!
  ];
}

export const OrbitArena: React.FC<OrbitArenaProps> = ({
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
  const [callout, setCallout] = useState<string | null>(null);
  const [igorBanner, setIgorBanner] = useState<string | null>(null);
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [shaking, setShaking] = useState(false);

  const playStateRef = useRef<PlayState>('idle');
  const keysRef = useRef<Set<string>>(new Set());

  const p1Ref = useRef({ x: 86, y: H * 0.5, aimAngle: -0.22, power: 430, fireCd: 0 });
  const p2Ref = useRef({ x: W - 86, y: H * 0.5, aimAngle: Math.PI + 0.22, power: 430, fireCd: 0 });
  const wellsRef = useRef<GravityWell[]>(makeWells(0));
  const torpedoesRef = useRef<Torpedo[]>([]);
  const sparksRef = useRef<Spark[]>([]);

  const p1WinsRef = useRef(0);
  const p2WinsRef = useRef(0);
  const scoreRef = useRef(0);
  const slingshotHitsRef = useRef(0);
  const roundIdxRef = useRef(0);
  const trickEnergyRef = useRef(100);
  const shieldUntilRef = useRef(0);
  const igorFrozenUntilRef = useRef(0);
  const megaNextRef = useRef(false);
  const tripleUntilRef = useRef(0);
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

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 18) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 240;
      sparksRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        life: 0,
        maxLife: 240 + Math.random() * 280,
        size: 3 + Math.random() * 4,
      });
    }
  }, []);

  const fireTorpedo = useCallback((owner: 1 | 2) => {
    if (playStateRef.current !== 'playing') return;
    const ship = owner === 1 ? p1Ref.current : p2Ref.current;
    if (ship.fireCd > 0) return;
    ship.fireCd = 0.58;

    const now = Date.now();
    const isMega = owner === 1 && megaNextRef.current;
    if (isMega) megaNextRef.current = false;
    const isTriple = owner === 1 && now < tripleUntilRef.current;
    const offsets = isTriple ? [-0.14, 0, 0.14] : [0];

    for (const off of offsets) {
      const ang = ship.aimAngle + off;
      torpedoesRef.current.push({
        x: ship.x + Math.cos(ang) * (SHIP_R + 7),
        y: ship.y + Math.sin(ang) * (SHIP_R + 7),
        vx: Math.cos(ang) * ship.power,
        vy: Math.sin(ang) * ship.power,
        owner,
        life: 0,
        bendAccum: 0,
        mega: isMega,
        trail: [],
      });
    }
    soundEngine.playCurveSlice(isMega ? 2.0 : 1.1);
  }, []);

  const resetRound = useCallback(() => {
    roundIdxRef.current += 1;
    wellsRef.current = makeWells(roundIdxRef.current);
    torpedoesRef.current = [];
    p1Ref.current.y = 140 + Math.random() * (H - 280);
    p2Ref.current.y = 140 + Math.random() * (H - 280);
    p1Ref.current.fireCd = 0.25;
    p2Ref.current.fireCd = 0.65;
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
          soundEngine.speakRussian('Невероятная баллистика! Ты обогнул все мои чёрные дыры!', 0.9, 1.0);
        }
      } else {
        soundEngine.playGameOver();
        if (isIgorMode) {
          soundEngine.speakRussian('Гравитация И-И-горя сильнее тебя!', 0.78, 0.96);
        }
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode,
          cpuDifficulty,
          won: p1Won,
          maxRally: Math.max(slingshotHitsRef.current * 4, p1WinsRef.current * 10),
          playerScore: scoreRef.current,
          opponentScore: p2WinsRef.current * 300,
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
    slingshotHitsRef.current = 0;
    roundIdxRef.current = 0;
    trickEnergyRef.current = 100;
    shieldUntilRef.current = 0;
    igorFrozenUntilRef.current = 0;
    tripleUntilRef.current = 0;
    megaNextRef.current = false;
    resultRecordedRef.current = false;

    wellsRef.current = makeWells(0);
    torpedoesRef.current = [];
    sparksRef.current = [];
    p1Ref.current = { x: 86, y: H * 0.5, aimAngle: -0.22, power: 430, fireCd: 0.2 };
    p2Ref.current = { x: W - 86, y: H * 0.5, aimAngle: Math.PI + 0.22, power: 430, fireCd: 0.7 };

    setP1Wins(0);
    setP2Wins(0);
    setScore(0);
    setTrickEnergy(100);
    setCallout(null);
    setIgorBanner(null);

    if (isIgorMode) {
      soundEngine.playIgorWarning();
      flashIgorBanner('ГРАВИ-РОГАТКА И-И-ГОРЯ: ЗАКРУЧИВАЙ ПЛАЗМУ ВОКРУГ ЧЁРНЫХ ДЫР!');
    }
    playStateRef.current = 'playing';
    setPlayState('playing');
    soundEngine.setIntensity(2);
    soundEngine.startMusic();
  }, [isIgorMode, flashIgorBanner]);

  useEffect(() => {
    soundEngine.stopMusic();
    playStateRef.current = 'idle';
    setPlayState('idle');
  }, [mode, cpuDifficulty, winScore]);

  useEffect(() => () => soundEngine.stopMusic(), []);

  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (trickEnergyRef.current < 100) {
        trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 2.3);
        setTrickEnergy(Math.floor(trickEnergyRef.current));
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [isIgorMode, playState]);

  // II-Gor Boss Gravity Flips!
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (playStateRef.current !== 'playing' || Date.now() < igorFrozenUntilRef.current) return;
      const wells = wellsRef.current;
      if (wells.length > 0) {
        const w = wells[Math.floor(Math.random() * wells.length)];
        w.mass = -w.mass;
        w.color = w.mass < 0 ? '#FACC15' : '#FB7185';
        spawnBurst(w.x, w.y, w.color, 18);
        soundEngine.playTrickSfx('teleport');
        soundEngine.speakRussian(
          w.mass < 0 ? 'Включаю белую дыру!' : 'Чёрная дыра на максимум!',
          0.84,
          1.05
        );
        flashIgorBanner(
          w.mass < 0
            ? 'И-И-ГОРЬ ИНВЕРТИРОВАЛ ГРАВИТАЦИЮ В БЕЛУЮ ДЫРУ (ОТТАЛКИВАНИЕ)!'
            : 'И-И-ГОРЬ УСИЛИЛ ЧЁРНУЮ ДЫРУ!'
        );
      }
    }, 7400);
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
        shieldUntilRef.current = now + 6000;
        soundEngine.playTrickSfx('shield');
        flashCallout('ГРАВИ-ЩИТ ОТРАЖАЕТ ТОРПЕДЫ 6 СЕК!', true);
      } else if (trickId === 2) {
        tripleUntilRef.current = now + 6500;
        soundEngine.playPowerup();
        flashCallout('ТРОЙНОЙ ОРБИТАЛЬНЫЙ ВЕЕР!', true);
      } else if (trickId === 3) {
        igorFrozenUntilRef.current = now + 4500;
        soundEngine.playTrickSfx('freeze');
        flashCallout('КРЕЙСЕР И-И-ГОРЯ ЗАМОРОЖЕН НА 4.5 СЕК!', true);
      } else if (trickId === 4) {
        megaNextRef.current = true;
        soundEngine.playTrickSfx('smash');
        flashCallout('МЕГА-ТОРПЕДА С ОГРОМНЫМ РАДИУСОМ ЗАРЯЖЕНА!', true);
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
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter'].includes(e.code)) {
        e.preventDefault();
        blurActiveButton();
      }
      if (playStateRef.current === 'idle' && (e.code === 'Space' || e.code === 'Enter')) {
        startGame();
        return;
      }
      keysRef.current.add(e.code);
      if (playStateRef.current === 'playing') {
        if (e.code === 'Space') fireTorpedo(1);
        if (mode === 'local2p' && (e.code === 'Enter' || e.code === 'NumpadEnter')) {
          fireTorpedo(2);
        }
        if (e.code === 'Digit1') triggerPlayerTrick(1);
        if (e.code === 'Digit2') triggerPlayerTrick(2);
        if (e.code === 'Digit3') triggerPlayerTrick(3);
        if (e.code === 'Digit4') triggerPlayerTrick(4);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);
    const clearKeys = () => keysRef.current.clear();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
    };
  }, [
    mode,
    fireTorpedo,
    triggerPlayerTrick,
    togglePause,
    toggleFullscreen,
    exitFullscreen,
    isFullscreenRef,
    startGame,
  ]);

  const aimPointer = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    const y = ((clientY - rect.top) / rect.height) * H;
    const p1 = p1Ref.current;
    const dx = x - p1.x;
    const dy = y - p1.y;
    p1.aimAngle = clamp(Math.atan2(dy, Math.max(25, dx)), -1.25, 1.25);
    p1.power = clamp(260 + Math.hypot(dx, dy) * 0.55, 290, 560);
  }, []);

  // Main 60fps Newtonian Gravity Slingshot Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const applyGravity = (x: number, y: number, vx: number, vy: number, dt: number) => {
      let ax = 0;
      let ay = 0;
      for (const w of wellsRef.current) {
        const dx = w.x - x;
        const dy = w.y - y;
        const distSq = dx * dx + dy * dy + 900; // smooth softening
        const dist = Math.sqrt(distSq);
        const f = w.mass / distSq;
        ax += (dx / dist) * f;
        ay += (dy / dist) * f;
      }
      return {
        nvx: vx + ax * dt,
        nvy: vy + ay * dt,
        accelMag: Math.hypot(ax, ay),
      };
    };

    const frame = (nowPerf: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (nowPerf - lastTs) / 1000));
      lastTs = nowPerf;
      const nowMs = Date.now();
      const activeDesign = modernDesignRef.current;

      if (playStateRef.current === 'playing') {
        const keys = keysRef.current;
        const p1 = p1Ref.current;
        const p2 = p2Ref.current;

        p1.fireCd = Math.max(0, p1.fireCd - dt);
        p2.fireCd = Math.max(0, p2.fireCd - dt);

        // Player 1 movement + keyboard aiming
        const up1 = mode === 'local2p' ? keys.has('KeyW') : keys.has('KeyW') || keys.has('ArrowUp');
        const down1 = mode === 'local2p' ? keys.has('KeyS') : keys.has('KeyS') || keys.has('ArrowDown');
        if (up1) p1.y = clamp(p1.y - 250 * dt, 58, H - 58);
        if (down1) p1.y = clamp(p1.y + 250 * dt, 58, H - 58);
        if (keys.has('KeyA') || (mode !== 'local2p' && keys.has('ArrowLeft'))) {
          p1.aimAngle = clamp(p1.aimAngle - 1.55 * dt, -1.25, 1.25);
        }
        if (keys.has('KeyD') || (mode !== 'local2p' && keys.has('ArrowRight'))) {
          p1.aimAngle = clamp(p1.aimAngle + 1.55 * dt, -1.25, 1.25);
        }

        // Player 2 or AI Cruiser
        if (mode === 'local2p') {
          if (keys.has('ArrowUp')) p2.y = clamp(p2.y - 250 * dt, 58, H - 58);
          if (keys.has('ArrowDown')) p2.y = clamp(p2.y + 250 * dt, 58, H - 58);
          if (keys.has('ArrowLeft')) p2.aimAngle = clamp(p2.aimAngle - 1.55 * dt, Math.PI - 1.25, Math.PI + 1.25);
          if (keys.has('ArrowRight')) p2.aimAngle = clamp(p2.aimAngle + 1.55 * dt, Math.PI - 1.25, Math.PI + 1.25);
        } else if (nowMs >= igorFrozenUntilRef.current) {
          // Orbital drift & smart curved firing!
          const aiSpd =
            cpuDifficulty === 'easy' ? 110 : cpuDifficulty === 'pro' ? 165 : 210;
          const desiredY =
            H * 0.5 + Math.sin(nowPerf * 0.0014) * (H * 0.34);
          p2.y += clamp(desiredY - p2.y, -aiSpd * dt, aiSpd * dt);
          const dyToP1 = p1.y - p2.y;
          const arcBias = (p2.y < H * 0.5 ? -0.35 : 0.35);
          const targetAngle = Math.PI + clamp(Math.atan2(dyToP1, -(W - 180)) + arcBias, -1.05, 1.05);
          p2.aimAngle += (targetAngle - p2.aimAngle) * Math.min(1, dt * 4);
          p2.power = 410 + Math.sin(nowPerf * 0.002) * 55;

          const aiFirePeriod =
            cpuDifficulty === 'easy'
              ? 1.85
              : cpuDifficulty === 'pro'
                ? 1.35
                : cpuDifficulty === 'master'
                  ? 1.0
                  : 1.05;
          if (p2.fireCd <= 0) {
            fireTorpedo(2);
            p2.fireCd = aiFirePeriod;
          }
        }

        // Simulate Gravity Torpedoes!
        const aliveTorps: Torpedo[] = [];
        for (const t of torpedoesRef.current) {
          t.life += dt;
          if (t.life > 4.6) continue;

          const { nvx, nvy, accelMag } = applyGravity(t.x, t.y, t.vx, t.vy, dt);
          t.vx = nvx;
          t.vy = nvy;
          t.bendAccum += accelMag * dt * 0.0022;
          t.x += t.vx * dt;
          t.y += t.vy * dt;

          // Bounce cleanly off top/bottom space edges
          if (t.y < 12) {
            t.y = 12;
            t.vy = Math.abs(t.vy) * 0.88;
          } else if (t.y > H - 12) {
            t.y = H - 12;
            t.vy = -Math.abs(t.vy) * 0.88;
          }
          if (t.x < -40 || t.x > W + 40) continue;

          t.trail.push({ x: t.x, y: t.y });
          if (t.trail.length > 22) t.trail.shift();

          // Swallowed by gravity planet core?
          let swallowed = false;
          for (const w of wellsRef.current) {
            if (Math.hypot(t.x - w.x, t.y - w.y) < w.r + 3) {
              swallowed = true;
              spawnBurst(t.x, t.y, w.color, 10);
              soundEngine.playWallBounce();
              break;
            }
          }
          if (swallowed) continue;

          // Hit Enemy Ship?
          const hitRadius = SHIP_R + (t.mega ? 20 : 8);
          if (t.owner === 1 && Math.hypot(t.x - p2.x, t.y - p2.y) <= hitRadius) {
            const isSlingshot = t.bendAccum >= 1.1;
            const mult = isSlingshot ? 2 : 1;
            if (isSlingshot) slingshotHitsRef.current += 1;
            p1WinsRef.current += 1;
            scoreRef.current += (isIgorMode ? 400 : 280) * mult;
            setP1Wins(p1WinsRef.current);
            setScore(scoreRef.current);
            spawnBurst(p2.x, p2.y, '#FACC15', 30);
            soundEngine.playScore(true);
            flashCallout(
              isSlingshot
                ? `ГРАВИ-СЛИНГШОТ ПОПАДАНИЕ x2! +${(isIgorMode ? 400 : 280) * mult}`
                : 'ПРЯМОЕ ПОПАДАНИЕ ПО ОРБИТЕ!',
              true
            );
            if (isIgorMode) {
              trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 18);
              setTrickEnergy(Math.floor(trickEnergyRef.current));
            }
            if (p1WinsRef.current >= winScore) {
              concludeMatch(true);
            } else {
              resetRound();
            }
            break;
          }

          if (t.owner === 2 && Math.hypot(t.x - p1.x, t.y - p1.y) <= hitRadius) {
            if (nowMs < shieldUntilRef.current) {
              t.owner = 1;
              t.vx = Math.abs(t.vx) * 1.1;
              spawnBurst(p1.x + 18, p1.y, '#10B981', 14);
              soundEngine.playWallBounce();
              aliveTorps.push(t);
              continue;
            }
            p2WinsRef.current += 1;
            setP2Wins(p2WinsRef.current);
            spawnBurst(p1.x, p1.y, '#F43F5E', 30);
            soundEngine.playScore(false);
            flashCallout(
              mode === 'local2p' ? 'ИГРОК 2 ПРОБИЛ ОРБИТУ!' : 'СОПЕРНИК ЗАКРУТИЛ ТОРПЕДУ В ТЕБЯ!',
              true
            );
            if (p2WinsRef.current >= winScore) {
              concludeMatch(false);
            } else {
              resetRound();
            }
            break;
          }

          aliveTorps.push(t);
        }
        torpedoesRef.current = aliveTorps;
      }

      // --- RENDER GRAVITY SLINGSHOT ARENA ---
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
        ctx.fillStyle = isIgorMode ? '#14090b' : '#06070a';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, activeDesign, isIgorMode, nowPerf, reducedMotion);
        if (theme !== 'nano') {
          ctx.fillStyle = 'rgba(4, 6, 14, 0.24)';
          ctx.fillRect(0, 0, W, H);
        }
      }

      // Subtle Orbital Rails for P1 & P2
      ctx.save();
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(86, 40);
      ctx.lineTo(86, H - 40);
      ctx.moveTo(W - 86, 40);
      ctx.lineTo(W - 86, H - 40);
      ctx.stroke();
      ctx.restore();

      // 1. Gravity Wells (Black Holes & White Hole Repulsors!)
      for (const w of wellsRef.current) {
        const pulse = (nowPerf * 0.0012) % 1;
        ctx.save();
        // Expanding/contracting gravity contour rings
        for (let k = 0; k < 3; k++) {
          const ph = w.mass > 0 ? 1 - ((pulse + k / 3) % 1) : (pulse + k / 3) % 1;
          const ringR = w.r + ph * 85;
          ctx.strokeStyle = w.color;
          ctx.globalAlpha = (1 - ph) * 0.32;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(w.x, w.y, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Core sphere
        ctx.globalAlpha = 1;
        ctx.fillStyle = w.mass < 0 ? '#FEF08A' : '#09090b';
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 3;
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = w.color;
          ctx.shadowBlur = 18;
        }
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = w.mass < 0 ? '#14100b' : w.color;
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(w.mass < 0 ? '⊕' : '◉', w.x, w.y);
        ctx.fillStyle = w.mass < 0 ? '#FEF08A' : 'rgba(226, 232, 240, 0.78)';
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.fillText(w.mass < 0 ? 'ОТТАЛК.' : 'ПРИТЯГ.', w.x, w.y + w.r + 12);
        ctx.restore();
      }

      // 2. Live Dotted Gravity-Prediction Arc for P1 (and P2 in local2p)!
      const drawPredictionArc = (ship: typeof p1Ref.current, color: string) => {
        let px = ship.x + Math.cos(ship.aimAngle) * (SHIP_R + 7);
        let py = ship.y + Math.sin(ship.aimAngle) * (SHIP_R + 7);
        let vx = Math.cos(ship.aimAngle) * ship.power;
        let vy = Math.sin(ship.aimAngle) * ship.power;
        ctx.save();
        for (let i = 0; i < 24; i++) {
          const step = 0.045;
          const g = applyGravity(px, py, vx, vy, step);
          vx = g.nvx;
          vy = g.nvy;
          px += vx * step;
          py += vy * step;
          if (px < 0 || px > W || py < 0 || py > H) break;
          let hitW = false;
          for (const w of wellsRef.current) {
            if (Math.hypot(px - w.x, py - w.y) < w.r) {
              hitW = true;
              break;
            }
          }
          if (hitW) break;
          ctx.fillStyle = color;
          ctx.globalAlpha = (1 - i / 24) * 0.62;
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      const p1Col = theme === 'atari' && !isIgorMode ? '#FBBF24' : activeDesign.leftPaddleColor;
      const p2Col = isIgorMode
        ? '#FB7185'
        : theme === 'atari'
          ? '#38BDF8'
          : activeDesign.rightPaddleColor;

      if (playStateRef.current === 'playing' || playStateRef.current === 'paused') {
        drawPredictionArc(p1Ref.current, p1Col);
        if (mode === 'local2p') {
          drawPredictionArc(p2Ref.current, p2Col);
        }
      }

      // 3. Curved Plasma Torpedoes (ALWAYS preserve owner color so P1 & P2/AI beams never swap!)
      for (const t of torpedoesRef.current) {
        const superCurved = t.bendAccum >= 1.1;
        const ownerCol = t.owner === 1 ? p1Col : p2Col;

        if (t.trail.length > 1) {
          ctx.save();
          ctx.strokeStyle = ownerCol;
          ctx.lineWidth = t.mega ? 6 : superCurved ? 4.2 : 2.5;
          if (superCurved || t.mega) {
            ctx.shadowColor = ownerCol;
            ctx.shadowBlur = t.mega ? 18 : 12;
          }
          ctx.beginPath();
          ctx.moveTo(t.trail[0].x, t.trail[0].y);
          for (let i = 1; i < t.trail.length; i++) {
            ctx.lineTo(t.trail[i].x, t.trail[i].y);
          }
          ctx.stroke();

          // Bright white inner core on x2 slingshot-curved shots instead of changing hue!
          if (superCurved || t.mega) {
            ctx.shadowBlur = 0;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.lineWidth = t.mega ? 2.4 : 1.5;
            ctx.beginPath();
            ctx.moveTo(t.trail[0].x, t.trail[0].y);
            for (let i = 1; i < t.trail.length; i++) {
              ctx.lineTo(t.trail[i].x, t.trail[i].y);
            }
            ctx.stroke();
          }
          ctx.restore();
        }

        ctx.save();
        if (superCurved || t.mega) {
          ctx.strokeStyle = ownerCol;
          ctx.lineWidth = t.mega ? 2.6 : 1.8;
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.mega ? 14 : 9.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = ownerCol;
        ctx.shadowBlur = t.mega ? 22 : superCurved ? 16 : 12;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.mega ? 9 : superCurved ? 6.5 : 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Orbital Cruisers (P1 & P2/AI)
      const drawCruiser = (
        ship: typeof p1Ref.current,
        color: string,
        label: string,
        hasShield: boolean,
        frozen: boolean
      ) => {
        ctx.save();
        ctx.translate(ship.x, ship.y);
        if (hasShield) {
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, SHIP_R + 9, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.rotate(ship.aimAngle);
        ctx.fillStyle = frozen ? '#38BDF8' : color;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(SHIP_R + 4, 0);
        ctx.lineTo(-SHIP_R * 0.75, -SHIP_R * 0.72);
        ctx.lineTo(-SHIP_R * 0.35, 0);
        ctx.lineTo(-SHIP_R * 0.75, SHIP_R * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.fillStyle = color;
        ctx.font = 'bold 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, ship.x, ship.y - SHIP_R - 10);
        ctx.restore();
      };

      drawCruiser(
        p1Ref.current,
        p1Col,
        mode === 'local2p' ? 'P1' : 'ТЫ',
        nowMs < shieldUntilRef.current,
        false
      );
      drawCruiser(
        p2Ref.current,
        p2Col,
        mode === 'local2p' ? 'P2' : isIgorMode ? 'И-И-ГОРЬ' : 'ИИ',
        false,
        mode === 'cpu' && nowMs < igorFrozenUntilRef.current
      );

      // 5. Sparks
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
    fireTorpedo,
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

          {/* Gravity Arena Viewport */}
          <div
            className={
              isFullscreen ? 'flex-1 min-h-0 w-full flex items-center justify-center' : 'w-full'
            }
          >
            <div
              className={`relative mx-auto aspect-[960/580] overflow-hidden select-none touch-none ${
                isFullscreen ? 'max-h-full max-w-full' : 'w-full max-w-[960px]'
              } ${shaking ? 'animate-board-shake' : ''} ${
                isAtari && !isIgorMode
                  ? 'border-2 border-[#6e553b] bg-[#06070a]'
                  : 'rounded-xl border border-slate-700/80 bg-[#050812]'
              }`}
              style={
                isFullscreen
                  ? {
                      width: isIgorMode
                        ? 'min(100%, calc((100dvh - 220px) * 1.655))'
                        : 'min(100%, calc((100dvh - 110px) * 1.655))',
                    }
                  : undefined
              }
              onPointerMove={(e) => {
                if (mode === 'local2p' || playStateRef.current !== 'playing') return;
                if (e.pointerType === 'mouse' || e.buttons > 0) {
                  aimPointer(e.clientX, e.clientY);
                }
              }}
              onPointerDown={(e) => {
                if (mode === 'local2p' || playStateRef.current !== 'playing') return;
                if ((e.target as HTMLElement | null)?.closest('button')) return;
                aimPointer(e.clientX, e.clientY);
                fireTorpedo(1);
              }}
            >
              <canvas
                ref={canvasRef}
                className="w-full h-full block cursor-crosshair"
                aria-label="Грави-Рогатка И-И-горя"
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
                    {isIgorMode ? 'ГРАВИ-РОГАТКА · БОСС И-И-ГОРЬ' : 'ГРАВИ-РОГАТКА И-И-ГОРЯ (1977)'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#e0d7ca] max-w-lg leading-relaxed">
                    {mode === 'local2p'
                      ? `Орбитальная грави-дуэль до ${winScore} попаданий! P1 (жёлтый): W/S движение, A/D прицел, Пробел огонь · P2 (голубой): ↑/↓ движение, ←/→ прицел, Enter огонь.`
                      : isIgorMode
                        ? `Цель победы над И-И-горем: попади по его крейсеру ${winScore} раз раньше него! Веди прицел мышью (виден пунктир) и кликай / жми Пробел. Обвод вокруг планет даёт бонус x2!`
                        : `Орбитальная дуэль до ${winScore} попаданий! Планеты и чёрные дыры гнут траекторию выстрела — веди прицел мышью и кликай / жми Пробел, чтобы закрутить удар x2 в соперника!`}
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
                    На орбиту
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
                    {p1Wins >= winScore ? 'ОРБИТА ПОКОРЕНА!' : 'КРЕЙСЕР УНИЧТОЖЕН'}
                  </div>
                  <div className="text-sm font-mono-tabular text-[#e0d6c9]">
                    Счёт: {p1Wins} : {p2Wins} · Очки: {score}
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
                  Орбитальные финты И-И-горя (1–4)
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
                      <Shield className="w-3.5 h-3.5" /> [1] Грави-щит
                    </span>
                    <span>25%</span>
                  </div>
                  <div className="text-[11px] text-emerald-200/75 mt-0.5">
                    Отражает вражеские лучи (6с)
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
                      <Sparkles className="w-3.5 h-3.5" /> [2] Тройной веер
                    </span>
                    <span>30%</span>
                  </div>
                  <div className="text-[11px] text-amber-200/75 mt-0.5">
                    Выстрел 3 лучами веером (6.5с)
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
                      <Snowflake className="w-3.5 h-3.5" /> [3] Заморозка
                    </span>
                    <span>35%</span>
                  </div>
                  <div className="text-[11px] text-cyan-200/75 mt-0.5">
                    Стопорит И-И-горя на 4.5с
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
                      <Flame className="w-3.5 h-3.5" /> [4] Мега-торпеда
                    </span>
                    <span>40%</span>
                  </div>
                  <div className="text-[11px] text-rose-200/75 mt-0.5">
                    Следующий луч с огромным взрывом
                  </div>
                </button>
              </div>
            </div>
          )}

          {!isFullscreen && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
              <p className={mutedText}>
                {mode === 'local2p'
                  ? 'P1: W/S + A/D + Пробел · P2: ↑/↓ + ←/→ + Enter'
                  : 'W / S — сдвиг по орбите · Мышь / тап — прицел с грави-дугой и выстрел!'}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  {...makeHoldButtonProps((down) => {
                    if (down) keysRef.current.add('KeyW');
                    else keysRef.current.delete('KeyW');
                  })}
                  className="min-w-[42px] min-h-[40px] rounded-lg border border-white/15 bg-white/5 text-white font-bold cursor-pointer"
                >
                  ↑
                </button>
                <button
                  type="button"
                  {...makeHoldButtonProps((down) => {
                    if (down) keysRef.current.add('KeyS');
                    else keysRef.current.delete('KeyS');
                  })}
                  className="min-w-[42px] min-h-[40px] rounded-lg border border-white/15 bg-white/5 text-white font-bold cursor-pointer"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => fireTorpedo(1)}
                  className="min-h-[40px] px-4 rounded-lg border border-amber-400/60 bg-amber-500 text-[#14100b] font-bold cursor-pointer"
                >
                  ⚡ Огонь
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
