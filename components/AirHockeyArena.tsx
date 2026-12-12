import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InGameAvatarThumb } from './PlayerAvatar';
import {
  Flame,
  Magnet,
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

interface AirHockeyArenaProps {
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
const MARGIN = 26;
const GOAL_HALF_DEFAULT = 104;
const STRIKER_R = 32;
const PUCK_R = 20;

interface Striker {
  x: number;
  y: number;
  vx: number;
  vy: number;
  slapUntil: number;
  slapCooldownUntil: number;
}

interface Puck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  isDecoy?: boolean;
  expiresAt?: number;
  trail: Array<{ x: number; y: number }>;
}

interface BumperOrb {
  x: number;
  y: number;
  kind: 'turbo' | 'shield' | 'double';
  expiresAt: number;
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

export const AirHockeyArena: React.FC<AirHockeyArenaProps> = ({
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
  const [rally, setRally] = useState(0);
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [callout, setCallout] = useState<string | null>(null);
  const [igorBanner, setIgorBanner] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);

  const playStateRef = useRef<PlayState>('idle');
  const keysRef = useRef<Set<string>>(new Set());
  const pointerTargetRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 170,
    y: H * 0.5,
    active: false,
  });

  const p1Ref = useRef<Striker>({
    x: 160,
    y: H * 0.5,
    vx: 0,
    vy: 0,
    slapUntil: 0,
    slapCooldownUntil: 0,
  });
  const p2Ref = useRef<Striker>({
    x: W - 160,
    y: H * 0.5,
    vx: 0,
    vy: 0,
    slapUntil: 0,
    slapCooldownUntil: 0,
  });
  const pucksRef = useRef<Puck[]>([
    { x: W * 0.5, y: H * 0.5, vx: 0, vy: 0, trail: [] },
  ]);
  const orbsRef = useRef<BumperOrb[]>([]);
  const sparksRef = useRef<Spark[]>([]);

  const p1ScoreRef = useRef(0);
  const p2ScoreRef = useRef(0);
  const rallyRef = useRef(0);
  const maxRallyRef = useRef(0);
  const trickEnergyRef = useRef(100);
  const resultRecordedRef = useRef(false);
  const serveFreezeUntilRef = useRef(0);

  // Active status timers
  const megaShotUntilRef = useRef(0);
  const goalShieldUntilRef = useRef(0);
  const enemyFrozenUntilRef = useRef(0);
  const magnetPullUntilRef = useRef(0);
  const doubleGoalUntilRef = useRef(0);

  // Boss I-I-Gor Cheats
  const bossGoalShrinkUntilRef = useRef(0);
  const bossIcePlayerUntilRef = useRef(0);
  const bossRepulsorUntilRef = useRef(0);
  const nextBossCheatAtRef = useRef(0);
  const nextOrbAtRef = useRef(0);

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
      window.setTimeout(() => setIgorBanner((prev) => (prev === msg ? null : prev)), 2600);
    },
    [triggerShake]
  );

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 18) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 290;
      sparksRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        life: 0,
        maxLife: 220 + Math.random() * 260,
        size: 3 + Math.random() * 4,
      });
    }
  }, []);

  const resetFaceoff = useCallback((serveTo: 1 | 2) => {
    p1Ref.current = {
      x: 165,
      y: H * 0.5,
      vx: 0,
      vy: 0,
      slapUntil: 0,
      slapCooldownUntil: 0,
    };
    p2Ref.current = {
      x: W - 165,
      y: H * 0.5,
      vx: 0,
      vy: 0,
      slapUntil: 0,
      slapCooldownUntil: 0,
    };
    pucksRef.current = [
      {
        x: serveTo === 1 ? W * 0.42 : W * 0.58,
        y: H * 0.5,
        vx: serveTo === 1 ? -140 : 140,
        vy: (Math.random() - 0.5) * 140,
        trail: [],
      },
    ];
    rallyRef.current = 0;
    setRally(0);
    serveFreezeUntilRef.current = Date.now() + 450;
  }, []);

  const concludeMatch = useCallback(
    (won: boolean) => {
      if (playStateRef.current === 'gameover') return;
      playStateRef.current = 'gameover';
      setPlayState('gameover');
      soundEngine.stopMusic();
      if (won) {
        soundEngine.playVictory();
        if (isIgorMode) {
          soundEngine.speakRussian('Невероятно! Ты пробил мой кибер-лёд!', 0.9, 1.0);
        }
      } else {
        soundEngine.playGameOver();
        if (isIgorMode) {
          soundEngine.speakRussian('Шайба в сетке! Лёд принадлежит И-И-горю!', 0.78, 0.96);
        }
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode,
          cpuDifficulty,
          won,
          maxRally: Math.max(maxRallyRef.current, p1ScoreRef.current * 4),
          playerScore: p1ScoreRef.current,
          opponentScore: p2ScoreRef.current,
        });
      }
    },
    [mode, cpuDifficulty, isIgorMode, onRecordResult]
  );

  const startGame = useCallback(() => {
    soundEngine.unlock();
    blurActiveButton();
    p1ScoreRef.current = 0;
    p2ScoreRef.current = 0;
    rallyRef.current = 0;
    maxRallyRef.current = 0;
    trickEnergyRef.current = 100;
    resultRecordedRef.current = false;
    megaShotUntilRef.current = 0;
    goalShieldUntilRef.current = 0;
    enemyFrozenUntilRef.current = 0;
    magnetPullUntilRef.current = 0;
    doubleGoalUntilRef.current = 0;
    bossGoalShrinkUntilRef.current = 0;
    bossIcePlayerUntilRef.current = 0;
    bossRepulsorUntilRef.current = 0;
    nextBossCheatAtRef.current = Date.now() + 6500;
    nextOrbAtRef.current = Date.now() + 5200;
    orbsRef.current = [];
    sparksRef.current = [];

    setP1Score(0);
    setP2Score(0);
    setRally(0);
    setTrickEnergy(100);
    setCallout(null);
    setIgorBanner(null);

    resetFaceoff(Math.random() < 0.5 ? 1 : 2);
    setPlayState('playing');
    playStateRef.current = 'playing';
    soundEngine.startMusic();
    if (isIgorMode) {
      soundEngine.speakRussian('Выходи на кибер-лёд! Проверим твою реакцию!', 0.78, 0.96);
    }
  }, [isIgorMode, resetFaceoff]);

  const togglePause = useCallback(() => {
    blurActiveButton();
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
    blurActiveButton();
    soundEngine.stopMusic();
    playStateRef.current = 'idle';
    setPlayState('idle');
    setCallout(null);
    setIgorBanner(null);
  }, []);

  const triggerSlapshot = useCallback((who: 1 | 2) => {
    if (playStateRef.current !== 'playing') return;
    const now = Date.now();
    const s = who === 1 ? p1Ref.current : p2Ref.current;
    if (now < s.slapCooldownUntil) return;
    s.slapUntil = now + 260;
    s.slapCooldownUntil = now + 950;
    soundEngine.playShoot(true);
    spawnBurst(s.x, s.y, who === 1 ? '#22D3EE' : '#FB7185', 10);
  }, [spawnBurst]);

  const triggerPlayerTrick = useCallback(
    (slot: 1 | 2 | 3 | 4) => {
      if (!isIgorMode || playStateRef.current !== 'playing') return;
      const costs: Record<1 | 2 | 3 | 4, number> = { 1: 25, 2: 25, 3: 35, 4: 40 };
      if (trickEnergyRef.current < costs[slot]) return;
      trickEnergyRef.current -= costs[slot];
      setTrickEnergy(Math.floor(trickEnergyRef.current));
      const now = Date.now();
      if (slot === 1) {
        megaShotUntilRef.current = now + 5500;
        soundEngine.playTrickSfx('smash');
        flashCallout('🔥 МЕГА-БРОСОК x2! (5.5с)', true);
      } else if (slot === 2) {
        goalShieldUntilRef.current = now + 6000;
        soundEngine.playTrickSfx('shield');
        flashCallout('🛡 ЭНЕРГО-СТЕНА ВОРОТ! (6с)', false);
      } else if (slot === 3) {
        enemyFrozenUntilRef.current = now + 4000;
        soundEngine.playTrickSfx('freeze');
        flashCallout('❄ И-И-ГОРЬ ЗАМОРОЖЕН! (4с)', true);
      } else {
        magnetPullUntilRef.current = now + 4500;
        soundEngine.playTrickSfx('intercept');
        flashCallout('🧲 МАГНИТ В ВОРОТА БОССА! (4.5с)', true);
      }
    },
    [isIgorMode, flashCallout]
  );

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
      if (e.code === 'KeyP') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (playStateRef.current === 'idle' || playStateRef.current === 'gameover') {
          startGame();
        } else {
          triggerSlapshot(1);
        }
        return;
      }
      if (e.code === 'Enter' && mode === 'local2p') {
        e.preventDefault();
        triggerSlapshot(2);
        return;
      }
      if (e.code === 'Digit1') triggerPlayerTrick(1);
      if (e.code === 'Digit2') triggerPlayerTrick(2);
      if (e.code === 'Digit3') triggerPlayerTrick(3);
      if (e.code === 'Digit4') triggerPlayerTrick(4);
      keysRef.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);
    const onBlur = () => keysRef.current.clear();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    mode,
    startGame,
    togglePause,
    toggleFullscreen,
    exitFullscreen,
    isFullscreenRef,
    triggerSlapshot,
    triggerPlayerTrick,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let p2StuckTime = 0;
    let p2RetreatUntil = 0;
    let puckStallTime = 0;

    const frame = (nowPerf: number) => {
      const dt = Math.min(0.028, Math.max(0.001, (nowPerf - lastTs) / 1000));
      lastTs = nowPerf;
      const nowMs = Date.now();
      const activeDesign = modernDesignRef.current;

      const p1 = p1Ref.current;
      const p2 = p2Ref.current;
      const goalHalfLeft =
        isIgorMode && nowMs < bossGoalShrinkUntilRef.current ? 132 : GOAL_HALF_DEFAULT;
      const goalHalfRight =
        isIgorMode && nowMs < bossGoalShrinkUntilRef.current ? 72 : GOAL_HALF_DEFAULT;

      if (playStateRef.current === 'playing') {
        // Regenerate trick energy
        if (isIgorMode && trickEnergyRef.current < 100) {
          trickEnergyRef.current = Math.min(100, trickEnergyRef.current + dt * 5.4);
          setTrickEnergy(Math.floor(trickEnergyRef.current));
        }

        // Boss I-I-Gor periodic cheats
        if (isIgorMode && nowMs >= nextBossCheatAtRef.current) {
          nextBossCheatAtRef.current = nowMs + 9500 + Math.random() * 4000;
          const cheat = Math.floor(Math.random() * 4);
          soundEngine.playTrickSfx('cheat');
          if (cheat === 0 && pucksRef.current.length < 2) {
            const mainPuck = pucksRef.current[0];
            pucksRef.current.push({
              x: mainPuck.x,
              y: mainPuck.y,
              vx: mainPuck.vx * 0.9,
              vy: -mainPuck.vy * 1.15 + (Math.random() - 0.5) * 260,
              isDecoy: true,
              expiresAt: nowMs + 5500,
              trail: [],
            });
            flashIgorBanner('И-И-ГОРЬ: ФАНТОМНАЯ ШАЙБА-ДВОЙНИК!');
          } else if (cheat === 1) {
            bossGoalShrinkUntilRef.current = nowMs + 5500;
            flashIgorBanner('И-И-ГОРЬ: СУЖЕНИЕ СВОИХ ВОРОТ!');
          } else if (cheat === 2) {
            bossRepulsorUntilRef.current = nowMs + 4500;
            flashIgorBanner('И-И-ГОРЬ: ОТТАЛКИВАЮЩИЙ МАГНИТ!');
          } else {
            bossIcePlayerUntilRef.current = nowMs + 4200;
            flashIgorBanner('И-И-ГОРЬ: КРИО-ТОРМОЗ ТВОЕЙ БИТЫ!');
          }
        }

        // Spawn bonus bumper orbs periodically
        if (nowMs >= nextOrbAtRef.current && orbsRef.current.length < 2) {
          nextOrbAtRef.current = nowMs + 7500 + Math.random() * 3500;
          const kinds: Array<'turbo' | 'shield' | 'double'> = ['turbo', 'shield', 'double'];
          orbsRef.current.push({
            x: W * 0.34 + Math.random() * W * 0.32,
            y: MARGIN + 85 + Math.random() * (H - MARGIN * 2 - 170),
            kind: kinds[Math.floor(Math.random() * kinds.length)],
            expiresAt: nowMs + 9000,
          });
        }
        orbsRef.current = orbsRef.current.filter((o) => nowMs < o.expiresAt);

        // Move P1 Striker (Pointer or WASD)
        const keys = keysRef.current;
        const p1SpeedMult = isIgorMode && nowMs < bossIcePlayerUntilRef.current ? 0.62 : 1.0;
        const prevP1X = p1.x;
        const prevP1Y = p1.y;
        const p1MaxX = W * 0.5 - STRIKER_R - 6;
        const p1MinX = MARGIN + STRIKER_R;
        const p1MinY = MARGIN + STRIKER_R;
        const p1MaxY = H - MARGIN - STRIKER_R;

        let kbDx = 0;
        let kbDy = 0;
        if (keys.has('KeyA') || (mode !== 'local2p' && keys.has('ArrowLeft'))) kbDx -= 1;
        if (keys.has('KeyD') || (mode !== 'local2p' && keys.has('ArrowRight'))) kbDx += 1;
        if (keys.has('KeyW') || (mode !== 'local2p' && keys.has('ArrowUp'))) kbDy -= 1;
        if (keys.has('KeyS') || (mode !== 'local2p' && keys.has('ArrowDown'))) kbDy += 1;

        if (kbDx !== 0 || kbDy !== 0) {
          pointerTargetRef.current.active = false;
          const len = Math.hypot(kbDx, kbDy);
          const spd = 560 * p1SpeedMult;
          p1.x += (kbDx / len) * spd * dt;
          p1.y += (kbDy / len) * spd * dt;
        } else if (pointerTargetRef.current.active) {
          const lerp = Math.min(1, dt * (20 * p1SpeedMult));
          p1.x += (pointerTargetRef.current.x - p1.x) * lerp;
          p1.y += (pointerTargetRef.current.y - p1.y) * lerp;
        }
        p1.x = Math.max(p1MinX, Math.min(p1MaxX, p1.x));
        p1.y = Math.max(p1MinY, Math.min(p1MaxY, p1.y));
        p1.vx = (p1.x - prevP1X) / dt;
        p1.vy = (p1.y - prevP1Y) / dt;

        // Move P2 Striker (Local 2P or AI / Boss)
        const prevP2X = p2.x;
        const prevP2Y = p2.y;
        const p2MinX = W * 0.5 + STRIKER_R + 6;
        const p2MaxX = W - MARGIN - STRIKER_R;

        if (mode === 'local2p') {
          let p2Dx = 0;
          let p2Dy = 0;
          if (keys.has('ArrowLeft')) p2Dx -= 1;
          if (keys.has('ArrowRight')) p2Dx += 1;
          if (keys.has('ArrowUp')) p2Dy -= 1;
          if (keys.has('ArrowDown')) p2Dy += 1;
          if (p2Dx !== 0 || p2Dy !== 0) {
            const len = Math.hypot(p2Dx, p2Dy);
            p2.x += (p2Dx / len) * 560 * dt;
            p2.y += (p2Dy / len) * 560 * dt;
          }
        } else if (nowMs >= enemyFrozenUntilRef.current) {
          const mainPuck = pucksRef.current[0];
          const aiSpd =
            cpuDifficulty === 'easy'
              ? 330
              : cpuDifficulty === 'pro'
                ? 460
                : cpuDifficulty === 'master'
                  ? 580
                  : 630;
          const puckSpd = Math.hypot(mainPuck.vx, mainPuck.vy);
          const distToPuck = Math.hypot(mainPuck.x - p2.x, mainPuck.y - p2.y);

          // Detect corner / wall pin or puck stall on right half so AI backs off & resets cleanly
          if (mainPuck.x > W * 0.48 && puckSpd < 130 && distToPuck < STRIKER_R + PUCK_R + 48) {
            p2StuckTime += dt;
            if (p2StuckTime > 0.35) {
              p2RetreatUntil = nowMs + 420;
              p2StuckTime = 0;
            }
          } else {
            p2StuckTime = Math.max(0, p2StuckTime - dt * 2);
          }

          let targetX = W - 125;
          let targetY = H * 0.5;

          if (nowMs < p2RetreatUntil) {
            // Brief retreat toward center-right open lane to unpin puck and set up a clean strike
            targetX = Math.max(p2MinX + 45, W - 135);
            targetY = mainPuck.y < H * 0.5 ? Math.min(H - MARGIN - 90, H * 0.62) : Math.max(MARGIN + 90, H * 0.38);
          } else if (mainPuck.x > W * 0.48) {
            if (mainPuck.x > p2.x + 6) {
              // Puck is behind AI: arc around vertically instead of pinning it into own corner/goal
              const goBelow = mainPuck.y < H * 0.5;
              targetX = Math.min(p2MaxX - 10, mainPuck.x + 42);
              targetY = Math.max(
                p1MinY + 24,
                Math.min(p1MaxY - 24, mainPuck.y + (goBelow ? 78 : -78))
              );
            } else {
              // Clean strike-through from the right toward P1's side
              targetX = Math.max(p2MinX, Math.min(p2MaxX - 16, mainPuck.x - 14));
              targetY = mainPuck.y;
            }
            if (distToPuck < 75 && mainPuck.x <= p2.x + 8 && nowMs >= p2.slapCooldownUntil) {
              if (cpuDifficulty === 'master' || isIgorMode) {
                p2.slapUntil = nowMs + 220;
                p2.slapCooldownUntil = nowMs + 1800;
              }
            }
          } else {
            // Guard goal proactively with smooth tracking
            targetX = W - 118;
            targetY = H * 0.5 + (mainPuck.y - H * 0.5) * 0.68;
          }

          const ddx = targetX - p2.x;
          const ddy = targetY - p2.y;
          const dd = Math.hypot(ddx, ddy);
          if (dd > 2) {
            const step = Math.min(dd, aiSpd * dt);
            p2.x += (ddx / dd) * step;
            p2.y += (ddy / dd) * step;
          }
        }
        p2.x = Math.max(p2MinX, Math.min(p2MaxX, p2.x));
        p2.y = Math.max(p1MinY, Math.min(p1MaxY, p2.y));
        p2.vx = (p2.x - prevP2X) / dt;
        p2.vy = (p2.y - prevP2Y) / dt;

        // Update Pucks Physics
        const nextPucks: Puck[] = [];
        let scoredSide: 0 | 1 | 2 = 0;

        for (const puck of pucksRef.current) {
          if (puck.isDecoy && puck.expiresAt && nowMs >= puck.expiresAt) continue;

          if (nowMs >= serveFreezeUntilRef.current) {
            // Magnet player trick pulls real puck toward boss goal
            if (!puck.isDecoy && nowMs < magnetPullUntilRef.current && puck.vx > -120) {
              const gx = W - MARGIN;
              const gy = H * 0.5;
              const mdx = gx - puck.x;
              const mdy = gy - puck.y;
              const md = Math.max(1, Math.hypot(mdx, mdy));
              puck.vx += (mdx / md) * 520 * dt;
              puck.vy += (mdy / md) * 520 * dt;
            }
            // Boss repulsor pushes puck away from right goal
            if (!puck.isDecoy && isIgorMode && nowMs < bossRepulsorUntilRef.current && puck.x > W * 0.58) {
              puck.vx -= 420 * dt;
            }

            puck.x += puck.vx * dt;
            puck.y += puck.vy * dt;

            // Gentle air-table friction
            const friction = Math.pow(0.992, dt * 60);
            puck.vx *= friction;
            puck.vy *= friction;

            // Top/bottom wall bounce
            if (puck.y - PUCK_R < MARGIN) {
              puck.y = MARGIN + PUCK_R;
              puck.vy = Math.abs(puck.vy) * 0.96;
              soundEngine.playWallBounce();
              spawnBurst(puck.x, MARGIN, '#38BDF8', 6);
            } else if (puck.y + PUCK_R > H - MARGIN) {
              puck.y = H - MARGIN - PUCK_R;
              puck.vy = -Math.abs(puck.vy) * 0.96;
              soundEngine.playWallBounce();
              spawnBurst(puck.x, H - MARGIN, '#38BDF8', 6);
            }

            // Left wall / P1 Goal check
            const inLeftGoal = Math.abs(puck.y - H * 0.5) < goalHalfLeft - PUCK_R * 0.4;
            if (puck.x - PUCK_R < MARGIN) {
              if (inLeftGoal && !puck.isDecoy && nowMs >= goalShieldUntilRef.current) {
                scoredSide = 2;
              } else {
                puck.x = MARGIN + PUCK_R;
                puck.vx = Math.abs(puck.vx) * 1.02 + 80;
                soundEngine.playWallBounce();
                spawnBurst(MARGIN, puck.y, nowMs < goalShieldUntilRef.current ? '#10B981' : '#FACC15', 10);
              }
            }

            // Right wall / P2 Goal check
            const inRightGoal = Math.abs(puck.y - H * 0.5) < goalHalfRight - PUCK_R * 0.4;
            if (puck.x + PUCK_R > W - MARGIN) {
              if (inRightGoal && !puck.isDecoy) {
                scoredSide = 1;
              } else {
                puck.x = W - MARGIN - PUCK_R;
                puck.vx = -Math.abs(puck.vx) * 0.98 - 65;
                if (Math.abs(puck.vy) < 40) {
                  puck.vy += puck.y < H * 0.5 ? 75 : -75;
                }
                soundEngine.playWallBounce();
                spawnBurst(W - MARGIN, puck.y, '#FB7185', 8);
              }
            }

            // Anti-stall air-table jet if main puck stops dead on the center line or corner
            if (!puck.isDecoy) {
              if (Math.hypot(puck.vx, puck.vy) < 35) {
                puckStallTime += dt;
                if (puckStallTime > 0.65) {
                  puck.vx += puck.x >= W * 0.5 ? -210 : 210;
                  puck.vy += (puck.y < H * 0.5 ? 1 : -1) * 140;
                  puckStallTime = 0;
                }
              } else {
                puckStallTime = 0;
              }
            }

            // Striker Collisions
            const resolveStrikerHit = (s: Striker, isP1: boolean) => {
              const dx = puck.x - s.x;
              const dy = puck.y - s.y;
              const dist = Math.hypot(dx, dy);
              const minDist = STRIKER_R + PUCK_R;
              if (dist < minDist) {
                const nx = dist > 0.001 ? dx / dist : isP1 ? 1 : -1;
                const ny = dist > 0.001 ? dy / dist : 0;
                puck.x = Math.max(
                  MARGIN + PUCK_R,
                  Math.min(W - MARGIN - PUCK_R, s.x + nx * (minDist + 2))
                );
                puck.y = Math.max(
                  MARGIN + PUCK_R,
                  Math.min(H - MARGIN - PUCK_R, s.y + ny * (minDist + 2))
                );

                const isSlap = nowMs < s.slapUntil;
                const isMega = isP1 && nowMs < megaShotUntilRef.current;
                const boost = (isSlap ? 1.48 : 1.08) * (isMega ? 1.38 : 1.0);
                const relVx = puck.vx - s.vx;
                const relVy = puck.vy - s.vy;
                const dot = relVx * nx + relVy * ny;
                if (dot < 0) {
                  puck.vx = (puck.vx - 2 * dot * nx + s.vx * 0.55) * boost;
                  puck.vy = (puck.vy - 2 * dot * ny + s.vy * 0.55) * boost;
                } else {
                  puck.vx = (nx * 460 + s.vx * 0.65) * boost;
                  puck.vy = (ny * 460 + s.vy * 0.65) * boost;
                }

                // Clamp max speed
                const spd = Math.hypot(puck.vx, puck.vy);
                const maxSpd = isMega ? 1280 : isSlap ? 1120 : 940;
                if (spd > maxSpd) {
                  puck.vx = (puck.vx / spd) * maxSpd;
                  puck.vy = (puck.vy / spd) * maxSpd;
                } else if (spd < 280) {
                  puck.vx = nx * 360;
                  puck.vy = ny * 360;
                }

                if (!puck.isDecoy) {
                  rallyRef.current += 1;
                  maxRallyRef.current = Math.max(maxRallyRef.current, rallyRef.current);
                  setRally(rallyRef.current);
                }
                soundEngine.playPaddleHit(rallyRef.current, isSlap || isMega);
                spawnBurst(
                  puck.x - nx * PUCK_R,
                  puck.y - ny * PUCK_R,
                  isSlap || isMega ? '#FACC15' : isP1 ? '#22D3EE' : '#FB7185',
                  isSlap || isMega ? 18 : 10
                );
                if (isSlap || isMega) triggerShake();
              }
            };

            resolveStrikerHit(p1, true);
            resolveStrikerHit(p2, false);

            // Bonus Bumper Orbs collision
            if (!puck.isDecoy) {
              for (let oi = orbsRef.current.length - 1; oi >= 0; oi--) {
                const orb = orbsRef.current[oi];
                if (Math.hypot(puck.x - orb.x, puck.y - orb.y) < PUCK_R + 18) {
                  orbsRef.current.splice(oi, 1);
                  soundEngine.playPowerup();
                  spawnBurst(orb.x, orb.y, '#FACC15', 18);
                  if (orb.kind === 'turbo') {
                    puck.vx *= 1.38;
                    puck.vy *= 1.38;
                    flashCallout('⚡ ТУРБО-ШАЙБА!', true);
                  } else if (orb.kind === 'shield') {
                    goalShieldUntilRef.current = nowMs + 5000;
                    flashCallout('🛡 ЩИТ ВОРОТ НА 5с!', false);
                  } else {
                    doubleGoalUntilRef.current = nowMs + 7000;
                    flashCallout('🔥 СЛЕДУЮЩИЙ ГОЛ = x2!', true);
                  }
                }
              }
            }
          }

          puck.trail.push({ x: puck.x, y: puck.y });
          if (puck.trail.length > 14) puck.trail.shift();
          nextPucks.push(puck);
        }

        if (scoredSide !== 0) {
          const pts = nowMs < doubleGoalUntilRef.current ? 2 : 1;
          doubleGoalUntilRef.current = 0;
          if (scoredSide === 1) {
            p1ScoreRef.current = Math.min(winScore, p1ScoreRef.current + pts);
            setP1Score(p1ScoreRef.current);
            soundEngine.playScore(true);
            spawnBurst(W - MARGIN, H * 0.5, '#22D3EE', 32);
            flashCallout(pts > 1 ? '🔥 ДВОЙНОЙ ГОЛ! +2' : 'ГОООЛ! +1', true);
            if (isIgorMode) {
              trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 20);
              setTrickEnergy(Math.floor(trickEnergyRef.current));
            }
            if (p1ScoreRef.current >= winScore) {
              concludeMatch(true);
            } else {
              resetFaceoff(2);
            }
          } else {
            p2ScoreRef.current = Math.min(winScore, p2ScoreRef.current + pts);
            setP2Score(p2ScoreRef.current);
            soundEngine.playScore(false);
            spawnBurst(MARGIN, H * 0.5, '#FB7185', 32);
            flashCallout(
              mode === 'local2p' ? 'ГОЛ ИГРОКА 2!' : isIgorMode ? 'И-И-ГОРЬ ЗАБИЛ!' : 'ГОЛ CPU!',
              true
            );
            if (p2ScoreRef.current >= winScore) {
              concludeMatch(false);
            } else {
              resetFaceoff(1);
            }
          }
        } else {
          pucksRef.current = nextPucks;
        }
      }

      // --- RENDER AIR HOCKEY RINK ---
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

      const isNano = theme === 'nano';

      // 3 distinct visual themes: Atari 1972 (default!), Modern 2026, Nano Banana 3
      if (isAtari) {
        ctx.fillStyle = isIgorMode ? '#14090b' : '#0b0907';
        ctx.fillRect(0, 0, W, H);
        // Subtle warm CRT pixel scan grid
        ctx.fillStyle = isIgorMode ? 'rgba(244,63,94,0.06)' : 'rgba(245,158,11,0.05)';
        for (let gx = MARGIN + 24; gx < W - MARGIN; gx += 48) {
          for (let gy = MARGIN + 24; gy < H - MARGIN; gy += 48) {
            ctx.fillRect(gx, gy, 2, 2);
          }
        }
      } else {
        drawModernCourtBackground(ctx, W, H, activeDesign, isIgorMode, nowPerf, reducedMotion);
        // Keep Modern patterns & Nano Banana artwork crisp and vibrant
        if (!isNano) {
          ctx.fillStyle = isIgorMode ? 'rgba(18, 6, 14, 0.22)' : 'rgba(4, 10, 22, 0.22)';
          ctx.fillRect(0, 0, W, H);
        }
      }

      const p1Col = isAtari ? '#FCD34D' : activeDesign.leftPaddleColor;
      const p2Col = isIgorMode
        ? '#F43F5E'
        : isAtari
          ? '#F5EFE6'
          : activeDesign.rightPaddleColor;

      // Rink Markings (distinct per theme)
      ctx.save();
      if (isAtari) {
        // Authentic 1972 Atari stepped dashed center line & blocky pixel creases
        ctx.fillStyle = isIgorMode ? 'rgba(251,113,133,0.45)' : 'rgba(245,158,11,0.45)';
        for (let cy = MARGIN + 8; cy < H - MARGIN - 10; cy += 22) {
          ctx.fillRect(W * 0.5 - 3, cy, 6, 12);
        }
        ctx.strokeStyle = isIgorMode ? 'rgba(251,113,133,0.45)' : 'rgba(245,158,11,0.45)';
        ctx.lineWidth = 3;
        ctx.strokeRect(W * 0.5 - 64, H * 0.5 - 64, 128, 128);
        ctx.strokeRect(MARGIN, H * 0.5 - goalHalfLeft, 72, goalHalfLeft * 2);
        ctx.strokeRect(W - MARGIN - 72, H * 0.5 - goalHalfRight, 72, goalHalfRight * 2);
      } else {
        ctx.strokeStyle = isIgorMode
          ? 'rgba(244,63,94,0.42)'
          : isNano
            ? activeDesign.lineColor
            : 'rgba(56,189,248,0.34)';
        ctx.lineWidth = isNano ? 3 : 2.5;
        // Center line
        ctx.beginPath();
        ctx.moveTo(W * 0.5, MARGIN);
        ctx.lineTo(W * 0.5, H - MARGIN);
        ctx.stroke();
        // Center faceoff circle
        ctx.beginPath();
        ctx.arc(W * 0.5, H * 0.5, 76, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(W * 0.5, H * 0.5, 10, 0, Math.PI * 2);
        ctx.fillStyle = isIgorMode ? 'rgba(244,63,94,0.45)' : activeDesign.accentHex;
        ctx.fill();

        // Goal creases
        ctx.beginPath();
        ctx.arc(MARGIN, H * 0.5, goalHalfLeft, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(W - MARGIN, H * 0.5, goalHalfRight, Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();
      }

      // Rink outer border (leaving goal mouths open!)
      ctx.strokeStyle = isAtari
        ? isIgorMode
          ? '#FB7185'
          : '#F59E0B'
        : isIgorMode
          ? '#FB7185'
          : activeDesign.accentHex;
      ctx.lineWidth = isAtari ? 6 : 4;
      if (!isAtari) {
        ctx.shadowColor = ctx.strokeStyle as string;
        ctx.shadowBlur = isNano ? 14 : 10;
      }
      ctx.beginPath();
      ctx.moveTo(MARGIN, MARGIN);
      ctx.lineTo(W - MARGIN, MARGIN);
      ctx.moveTo(MARGIN, H - MARGIN);
      ctx.lineTo(W - MARGIN, H - MARGIN);
      ctx.moveTo(MARGIN, MARGIN);
      ctx.lineTo(MARGIN, H * 0.5 - goalHalfLeft);
      ctx.moveTo(MARGIN, H * 0.5 + goalHalfLeft);
      ctx.lineTo(MARGIN, H - MARGIN);
      ctx.moveTo(W - MARGIN, MARGIN);
      ctx.lineTo(W - MARGIN, H * 0.5 - goalHalfRight);
      ctx.moveTo(W - MARGIN, H * 0.5 + goalHalfRight);
      ctx.lineTo(W - MARGIN, H - MARGIN);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Goal mouth energy glow
      ctx.strokeStyle =
        nowMs < goalShieldUntilRef.current
          ? '#10B981'
          : isAtari
            ? 'rgba(252,211,77,0.55)'
            : 'rgba(34,211,238,0.6)';
      ctx.lineWidth = nowMs < goalShieldUntilRef.current ? 7 : 3;
      ctx.beginPath();
      ctx.moveTo(MARGIN, H * 0.5 - goalHalfLeft);
      ctx.lineTo(MARGIN, H * 0.5 + goalHalfLeft);
      ctx.stroke();

      ctx.strokeStyle = isAtari ? 'rgba(244,63,94,0.6)' : 'rgba(244,63,94,0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(W - MARGIN, H * 0.5 - goalHalfRight);
      ctx.lineTo(W - MARGIN, H * 0.5 + goalHalfRight);
      ctx.stroke();
      ctx.restore();

      // Bonus Bumper Orbs
      for (const orb of orbsRef.current) {
        ctx.save();
        const col = orb.kind === 'turbo' ? '#FACC15' : orb.kind === 'shield' ? '#10B981' : '#FB7185';
        if (isAtari) {
          ctx.fillStyle = `${col}33`;
          ctx.strokeStyle = col;
          ctx.lineWidth = 3;
          ctx.fillRect(orb.x - 16, orb.y - 16, 32, 32);
          ctx.strokeRect(orb.x - 16, orb.y - 16, 32, 32);
        } else {
          ctx.fillStyle = `${col}33`;
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.5;
          ctx.shadowColor = col;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(orb.x, orb.y, 17 + Math.sin(nowPerf * 0.008) * 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(orb.kind === 'turbo' ? '⚡' : orb.kind === 'shield' ? '🛡' : 'x2', orb.x, orb.y);
        ctx.restore();
      }

      // Draw Strikers (3 distinct styles: Atari pixel mallet, Modern neon disc, Nano Banana studio core)
      const orbSprite = isNano ? getNanoSprite('orb') : null;
      const drawStriker = (s: Striker, col: string, isP1: boolean, frozen: boolean) => {
        const slapActive = nowMs < s.slapUntil;
        ctx.save();
        if (isAtari) {
          if (slapActive || (isP1 && nowMs < megaShotUntilRef.current)) {
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 3;
            ctx.strokeRect(s.x - STRIKER_R - 5, s.y - STRIKER_R - 5, (STRIKER_R + 5) * 2, (STRIKER_R + 5) * 2);
          }
          // Chunky 8-bit octagonal/pixel Atari mallet
          ctx.fillStyle = frozen ? '#1E3A5F' : '#1b140d';
          ctx.fillRect(s.x - STRIKER_R + 6, s.y - STRIKER_R, (STRIKER_R - 6) * 2, STRIKER_R * 2);
          ctx.fillRect(s.x - STRIKER_R, s.y - STRIKER_R + 6, STRIKER_R * 2, (STRIKER_R - 6) * 2);
          ctx.strokeStyle = frozen ? '#38BDF8' : col;
          ctx.lineWidth = 4;
          ctx.strokeRect(s.x - STRIKER_R + 2, s.y - STRIKER_R + 2, STRIKER_R * 2 - 4, STRIKER_R * 2 - 4);
          ctx.fillStyle = frozen ? '#BAE6FD' : col;
          ctx.fillRect(s.x - 10, s.y - 10, 20, 20);
          ctx.fillStyle = '#0b0907';
          ctx.fillRect(s.x - 4, s.y - 4, 8, 8);
        } else {
          if (slapActive || (isP1 && nowMs < megaShotUntilRef.current)) {
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 3;
            ctx.shadowColor = '#FACC15';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.arc(s.x, s.y, STRIKER_R + 7, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.shadowColor = frozen ? '#38BDF8' : col;
          ctx.shadowBlur = isNano ? 18 : 12;
          ctx.fillStyle = frozen ? '#1E3A5F' : isNano ? 'rgba(12, 10, 18, 0.88)' : '#0F172A';
          ctx.strokeStyle = frozen ? '#38BDF8' : col;
          ctx.lineWidth = isNano ? 5 : 4.5;
          ctx.beginPath();
          ctx.arc(s.x, s.y, STRIKER_R, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          if (isNano) {
            ctx.strokeStyle = 'rgba(255,255,255,0.45)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(s.x, s.y, STRIKER_R - 8, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.shadowBlur = 0;
          ctx.fillStyle = frozen ? '#BAE6FD' : col;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      drawStriker(p1, p1Col, true, isIgorMode && nowMs < bossIcePlayerUntilRef.current);
      drawStriker(p2, p2Col, false, nowMs < enemyFrozenUntilRef.current);

      // Draw Pucks + Theme-Matched Trails
      for (const puck of pucksRef.current) {
        ctx.save();
        puck.trail.forEach((pt, i) => {
          const alpha = ((i + 1) / puck.trail.length) * (puck.isDecoy ? 0.25 : 0.45);
          ctx.fillStyle = puck.isDecoy
            ? '#A855F7'
            : nowMs < doubleGoalUntilRef.current
              ? '#FB7185'
              : isAtari
                ? '#F59E0B'
                : activeDesign.trailColor;
          ctx.globalAlpha = alpha;
          if (isAtari) {
            const sz = PUCK_R * 1.4 * ((i + 3) / (puck.trail.length + 3));
            ctx.fillRect(pt.x - sz / 2, pt.y - sz / 2, sz, sz);
          } else {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, PUCK_R * ((i + 4) / (puck.trail.length + 4)), 0, Math.PI * 2);
            ctx.fill();
          }
        });
        ctx.globalAlpha = puck.isDecoy ? 0.65 : 1;
        if (orbSprite && !puck.isDecoy) {
          ctx.save();
          ctx.translate(puck.x, puck.y);
          ctx.rotate(nowPerf * 0.009);
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(orbSprite, -PUCK_R * 1.35, -PUCK_R * 1.35, PUCK_R * 2.7, PUCK_R * 2.7);
          ctx.restore();
          ctx.strokeStyle = nowMs < doubleGoalUntilRef.current ? '#FB7185' : activeDesign.accentHex;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(puck.x, puck.y, PUCK_R, 0, Math.PI * 2);
          ctx.stroke();
        } else if (isAtari) {
          // Authentic square Atari 1972 pixel puck
          ctx.fillStyle = puck.isDecoy ? '#C084FC' : '#FFF9EC';
          ctx.strokeStyle = puck.isDecoy ? '#7E22CE' : '#F59E0B';
          ctx.lineWidth = 3;
          ctx.fillRect(puck.x - PUCK_R * 0.85, puck.y - PUCK_R * 0.85, PUCK_R * 1.7, PUCK_R * 1.7);
          ctx.strokeRect(puck.x - PUCK_R * 0.85, puck.y - PUCK_R * 0.85, PUCK_R * 1.7, PUCK_R * 1.7);
        } else {
          ctx.shadowColor = puck.isDecoy ? '#A855F7' : activeDesign.ballGlowColor;
          ctx.shadowBlur = 16;
          ctx.fillStyle = puck.isDecoy ? '#C084FC' : activeDesign.ballCoreColor;
          ctx.strokeStyle = puck.isDecoy ? '#7E22CE' : activeDesign.ballGlowColor;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(puck.x, puck.y, PUCK_R, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Sparks
      const aliveSparks: Spark[] = [];
      for (const sp of sparksRef.current) {
        sp.life += dt * 1000;
        if (sp.life < sp.maxLife) {
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          ctx.save();
          ctx.globalAlpha = 1 - sp.life / sp.maxLife;
          ctx.fillStyle = sp.color;
          ctx.fillRect(sp.x - sp.size * 0.5, sp.y - sp.size * 0.5, sp.size, sp.size);
          ctx.restore();
          aliveSparks.push(sp);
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
    cpuDifficulty,
    isIgorMode,
    winScore,
    concludeMatch,
    resetFaceoff,
    spawnBurst,
    triggerShake,
    flashCallout,
    flashIgorBanner,
    isAtari,
  ]);

  const updatePointerFromClient = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((clientX - rect.left) / rect.width) * W;
    const y = ((clientY - rect.top) / rect.height) * H;
    pointerTargetRef.current = {
      x: Math.max(MARGIN + STRIKER_R, Math.min(W * 0.5 - STRIKER_R - 6, x)),
      y: Math.max(MARGIN + STRIKER_R, Math.min(H - MARGIN - STRIKER_R, y)),
      active: true,
    };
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
          isAtari
            ? isFullscreen
              ? 'atari-woodgrain'
              : isIgorMode
                ? 'atari-woodgrain border-2 border-rose-500/80'
                : 'atari-woodgrain border-2 border-[#6a482c]'
            : isIgorMode
              ? isFullscreen
                ? 'bg-gradient-to-br from-[#2a1119] via-[#12080f] to-[#24160c]'
                : 'bg-gradient-to-br from-[#2a1119] via-[#1a0d14] to-[#24160c] border-2 border-rose-500/70'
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
            isAtari
              ? isIgorMode
                ? 'bg-[#140d0c] border border-rose-500/45'
                : 'bg-[#120e0b] border border-[#3d2f21]'
              : isIgorMode
                ? 'bg-[#120a0f] border border-rose-500/35'
                : 'border border-white/10'
          }`}
          style={!isAtari && !isIgorMode ? { backgroundColor: modernDesign.innerBg } : undefined}
        >
          {/* Top HUD */}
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
                {p1Score} : {p2Score}
              </span>
              <span className="text-xs text-slate-400">до {winScore}</span>
              <span>
                Серия: <strong className="text-amber-300">{rally}</strong>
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

          {/* Rink Viewport */}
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
                  ? 'border-2 border-[#6e553b] bg-[#09090D]'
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
              onMouseMove={(e) => {
                if (playStateRef.current === 'playing') {
                  updatePointerFromClient(e.clientX, e.clientY);
                }
              }}
              onMouseDown={() => {
                if (playStateRef.current === 'playing') triggerSlapshot(1);
              }}
              onTouchStart={(e) => {
                if (e.touches.length > 0 && playStateRef.current === 'playing') {
                  updatePointerFromClient(e.touches[0].clientX, e.touches[0].clientY);
                }
              }}
              onTouchMove={(e) => {
                if (e.touches.length > 0 && playStateRef.current === 'playing') {
                  updatePointerFromClient(e.touches[0].clientX, e.touches[0].clientY);
                }
              }}
            >
              <canvas
                ref={canvasRef}
                className="w-full h-full block cursor-crosshair"
                aria-label="Кибер-Аэрохоккей И-И-горя"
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
                    {isIgorMode ? 'КИБЕР-АЭРОХОККЕЙ · БОСС И-И-ГОРЬ' : 'КИБЕР-АЭРОХОККЕЙ И-И-ГОРЯ'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#e0d7ca] max-w-lg leading-relaxed">
                    {mode === 'local2p'
                      ? `Неоновый аэрохоккей 1 на 1! P1 (Мышь / WASD + Пробел) против P2 (Стрелки + Enter). Забей ${winScore} шайб быстрее соперника!`
                      : isIgorMode
                        ? `Забей И-И-горю ${winScore} шайб! Управляй битой мышью или WASD, жми ЛКМ / Пробел для плазма-броска и используй финты 1–4 против читов босса!`
                        : `Скоростной кибер-аэрохоккей до ${winScore} голов! Веди биту мышью, пальцем или WASD, бей плазма-броском (ЛКМ / Пробел) и лови бонус-сферы на льду!`}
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
                    Выйти на лёд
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
                      p1Score >= winScore ? 'text-amber-300' : 'text-rose-300'
                    }`}
                  >
                    {p1Score >= winScore
                      ? isIgorMode
                        ? 'ТЫ ОБЫГРАЛ И-И-ГОРЯ НА ЛЬДУ!'
                        : 'ПОБЕДА В АЭРОХОККЕЕ!'
                      : mode === 'local2p'
                        ? 'ПОБЕДИЛ ИГРОК 2!'
                        : isIgorMode
                          ? 'И-И-ГОРЬ ЗАБРАЛ МАТЧ!'
                          : 'ПОРАЖЕНИЕ'}
                  </div>
                  <div className="text-sm font-mono-tabular text-[#e0d6c9]">
                    Счёт: {p1Score} : {p2Score} (до {winScore}) · Макс. серия: {maxRallyRef.current}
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

          {/* Mobile quick Slapshot button */}
          <div className="flex sm:hidden items-center justify-center gap-2 shrink-0">
            <button
              type="button"
              {...makeHoldButtonProps((pressed) => {
                if (pressed) triggerSlapshot(1);
              })}
              className="px-5 py-2.5 rounded-xl bg-amber-500 text-[#14100b] text-xs font-bold"
            >
              ⚡ Плазма-бросок
            </button>
          </div>

          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2.5 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm font-bold text-amber-300 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Финты Аэрохоккея И-И-горя (1–4)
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
                  className="p-2.5 rounded-xl border border-amber-500/50 bg-[#211316] hover:bg-amber-500/15 disabled:opacity-40 text-left cursor-pointer"
                >
                  <div className="flex justify-between text-xs font-bold text-amber-300">
                    <span className="flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" /> [1] Мега-бросок
                    </span>
                    <span>25%</span>
                  </div>
                  <div className="text-[11px] text-amber-200/75 mt-0.5">
                    Шайба летит в x2 быстрее (5.5с)
                  </div>
                </button>
                <button
                  type="button"
                  disabled={playState !== 'playing' || trickEnergy < 25}
                  onClick={() => triggerPlayerTrick(2)}
                  className="p-2.5 rounded-xl border border-emerald-500/50 bg-[#11201a] hover:bg-emerald-500/15 disabled:opacity-40 text-left cursor-pointer"
                >
                  <div className="flex justify-between text-xs font-bold text-emerald-300">
                    <span className="flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5" /> [2] Стена ворот
                    </span>
                    <span>25%</span>
                  </div>
                  <div className="text-[11px] text-emerald-200/75 mt-0.5">
                    Щит закрывает твои ворота (6с)
                  </div>
                </button>
                <button
                  type="button"
                  disabled={playState !== 'playing' || trickEnergy < 35}
                  onClick={() => triggerPlayerTrick(3)}
                  className="p-2.5 rounded-xl border border-cyan-500/50 bg-[#0f1d28] hover:bg-cyan-500/15 disabled:opacity-40 text-left cursor-pointer"
                >
                  <div className="flex justify-between text-xs font-bold text-cyan-300">
                    <span className="flex items-center gap-1">
                      <Snowflake className="w-3.5 h-3.5" /> [3] Заморозка
                    </span>
                    <span>35%</span>
                  </div>
                  <div className="text-[11px] text-cyan-200/75 mt-0.5">
                    Замораживает биту босса (4с)
                  </div>
                </button>
                <button
                  type="button"
                  disabled={playState !== 'playing' || trickEnergy < 40}
                  onClick={() => triggerPlayerTrick(4)}
                  className="p-2.5 rounded-xl border border-fuchsia-500/50 bg-[#22112b] hover:bg-fuchsia-500/15 disabled:opacity-40 text-left cursor-pointer"
                >
                  <div className="flex justify-between text-xs font-bold text-fuchsia-300">
                    <span className="flex items-center gap-1">
                      <Magnet className="w-3.5 h-3.5" /> [4] Магнит гола
                    </span>
                    <span>40%</span>
                  </div>
                  <div className="text-[11px] text-fuchsia-200/75 mt-0.5">
                    Тянет шайбу в ворота И-И-горя (4.5с)
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
