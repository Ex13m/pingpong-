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

interface LaserDuelArenaProps {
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
const DRONE_R = 19;

interface MirrorWall {
  cx: number;
  cy: number;
  halfLen: number;
  angle: number;
  spinSpeed: number;
  flashUntil: number;
}

interface DroneState {
  x: number;
  y: number;
  aimAngle: number;
  fireCooldownUntil: number;
  dashUntil: number;
  dashCooldownUntil: number;
  invulnUntil: number;
}

interface LaserBolt {
  owner: 1 | 2;
  x: number;
  y: number;
  vx: number;
  vy: number;
  bouncesLeft: number;
  bounceCount: number;
  wide: boolean;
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

function createArenaMirrors(): MirrorWall[] {
  return [
    { cx: W * 0.5, cy: H * 0.22, halfLen: 58, angle: 0.42, spinSpeed: 0.28, flashUntil: 0 },
    { cx: W * 0.5, cy: H * 0.5, halfLen: 66, angle: Math.PI * 0.5, spinSpeed: -0.35, flashUntil: 0 },
    { cx: W * 0.5, cy: H * 0.78, halfLen: 58, angle: -0.42, spinSpeed: 0.28, flashUntil: 0 },
    { cx: W * 0.3, cy: H * 0.32, halfLen: 46, angle: -0.55, spinSpeed: -0.18, flashUntil: 0 },
    { cx: W * 0.7, cy: H * 0.32, halfLen: 46, angle: 0.55, spinSpeed: 0.18, flashUntil: 0 },
    { cx: W * 0.3, cy: H * 0.68, halfLen: 46, angle: 0.55, spinSpeed: 0.18, flashUntil: 0 },
    { cx: W * 0.7, cy: H * 0.68, halfLen: 46, angle: -0.55, spinSpeed: -0.18, flashUntil: 0 },
  ];
}

export const LaserDuelArena: React.FC<LaserDuelArenaProps> = ({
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
  const [ricochets, setRicochets] = useState(0);
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [callout, setCallout] = useState<string | null>(null);
  const [igorBanner, setIgorBanner] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);

  const playStateRef = useRef<PlayState>('idle');
  const keysRef = useRef<Set<string>>(new Set());
  const mousePosRef = useRef<{ x: number; y: number; active: boolean }>({
    x: W * 0.75,
    y: H * 0.5,
    active: false,
  });

  const p1Ref = useRef<DroneState>({
    x: 130,
    y: H * 0.5,
    aimAngle: 0,
    fireCooldownUntil: 0,
    dashUntil: 0,
    dashCooldownUntil: 0,
    invulnUntil: 0,
  });
  const p2Ref = useRef<DroneState>({
    x: W - 130,
    y: H * 0.5,
    aimAngle: Math.PI,
    fireCooldownUntil: 0,
    dashUntil: 0,
    dashCooldownUntil: 0,
    invulnUntil: 0,
  });
  const mirrorsRef = useRef<MirrorWall[]>(createArenaMirrors());
  const boltsRef = useRef<LaserBolt[]>([]);
  const sparksRef = useRef<Spark[]>([]);

  const p1WinsRef = useRef(0);
  const p2WinsRef = useRef(0);
  const ricochetsRef = useRef(0);
  const trickEnergyRef = useRef(100);
  const resultRecordedRef = useRef(false);

  // Player tricks & Boss cheats timers
  const superBeamUntilRef = useRef(0);
  const reflectShieldUntilRef = useRef(0);
  const bossFrozenUntilRef = useRef(0);
  const tripleFanUntilRef = useRef(0);
  const nextBossCheatAtRef = useRef(0);
  const aiMoveTargetRef = useRef<{ x: number; y: number; nextPickAt: number }>({
    x: W - 150,
    y: H * 0.5,
    nextPickAt: 0,
  });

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
      const spd = 80 + Math.random() * 260;
      sparksRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        life: 0,
        maxLife: 200 + Math.random() * 260,
        size: 3 + Math.random() * 3.5,
      });
    }
  }, []);

  const resetRound = useCallback(() => {
    const now = Date.now();
    p1Ref.current = {
      x: 120,
      y: H * 0.5,
      aimAngle: 0,
      fireCooldownUntil: now + 350,
      dashUntil: 0,
      dashCooldownUntil: 0,
      invulnUntil: now + 900,
    };
    p2Ref.current = {
      x: W - 120,
      y: H * 0.5,
      aimAngle: Math.PI,
      fireCooldownUntil: now + 500,
      dashUntil: 0,
      dashCooldownUntil: 0,
      invulnUntil: now + 900,
    };
    boltsRef.current = [];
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
          soundEngine.speakRussian('Твои рикошеты разбили все мои призмы!', 0.9, 1.0);
        }
      } else {
        soundEngine.playGameOver();
        if (isIgorMode) {
          soundEngine.speakRussian('Лазерная сетка И-И-горя не промахивается!', 0.78, 0.96);
        }
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode,
          cpuDifficulty,
          won,
          maxRally: Math.max(ricochetsRef.current, p1WinsRef.current * 5),
          playerScore: p1WinsRef.current,
          opponentScore: p2WinsRef.current,
        });
      }
    },
    [mode, cpuDifficulty, isIgorMode, onRecordResult]
  );

  const fireLaser = useCallback((owner: 1 | 2, spreadCount = 1) => {
    if (playStateRef.current !== 'playing') return;
    const now = Date.now();
    const drone = owner === 1 ? p1Ref.current : p2Ref.current;
    if (now < drone.fireCooldownUntil) return;
    drone.fireCooldownUntil = now + (owner === 1 ? 420 : 520);

    const wide = owner === 1 && now < superBeamUntilRef.current;
    const count = owner === 1 && now < tripleFanUntilRef.current ? 3 : spreadCount;
    const speed = wide ? 780 : 650;

    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? 0 : (i - (count - 1) / 2) * 0.22;
      const a = drone.aimAngle + offset;
      boltsRef.current.push({
        owner,
        x: drone.x + Math.cos(a) * (DRONE_R + 10),
        y: drone.y + Math.sin(a) * (DRONE_R + 10),
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        bouncesLeft: 4,
        bounceCount: 0,
        wide,
        trail: [],
      });
    }
    soundEngine.playShoot(true);
  }, []);

  const triggerDash = useCallback(
    (owner: 1 | 2) => {
      if (playStateRef.current !== 'playing') return;
      const now = Date.now();
      const drone = owner === 1 ? p1Ref.current : p2Ref.current;
      if (now < drone.dashCooldownUntil) return;
      drone.dashUntil = now + 220;
      drone.invulnUntil = Math.max(drone.invulnUntil, now + 260);
      drone.dashCooldownUntil = now + 1500;
      soundEngine.playTrickSfx('teleport');
      spawnBurst(drone.x, drone.y, owner === 1 ? '#22D3EE' : '#FB7185', 14);
    },
    [spawnBurst]
  );

  const startGame = useCallback(() => {
    soundEngine.unlock();
    blurActiveButton();
    p1WinsRef.current = 0;
    p2WinsRef.current = 0;
    ricochetsRef.current = 0;
    trickEnergyRef.current = 100;
    resultRecordedRef.current = false;
    superBeamUntilRef.current = 0;
    reflectShieldUntilRef.current = 0;
    bossFrozenUntilRef.current = 0;
    tripleFanUntilRef.current = 0;
    nextBossCheatAtRef.current = Date.now() + 6500;
    mirrorsRef.current = createArenaMirrors();
    sparksRef.current = [];

    setP1Wins(0);
    setP2Wins(0);
    setRicochets(0);
    setTrickEnergy(100);
    setCallout(null);
    setIgorBanner(null);

    resetRound();
    setPlayState('playing');
    playStateRef.current = 'playing';
    soundEngine.startMusic();
    if (isIgorMode) {
      soundEngine.speakRussian('Зеркальная камера активна! Лови мой рикошет!', 0.78, 0.96);
    }
  }, [isIgorMode, resetRound]);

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

  const triggerPlayerTrick = useCallback(
    (slot: 1 | 2 | 3 | 4) => {
      if (!isIgorMode || playStateRef.current !== 'playing') return;
      const costs: Record<1 | 2 | 3 | 4, number> = { 1: 25, 2: 25, 3: 35, 4: 40 };
      if (trickEnergyRef.current < costs[slot]) return;
      trickEnergyRef.current -= costs[slot];
      setTrickEnergy(Math.floor(trickEnergyRef.current));
      const now = Date.now();
      if (slot === 1) {
        superBeamUntilRef.current = now + 5500;
        soundEngine.playTrickSfx('smash');
        flashCallout('🔥 ПЛАЗМА-ЛУЧ! (5.5с)', true);
      } else if (slot === 2) {
        reflectShieldUntilRef.current = now + 5500;
        soundEngine.playTrickSfx('shield');
        flashCallout('🛡 ЗЕРКАЛО-ЩИТ 360°! (5.5с)', false);
      } else if (slot === 3) {
        bossFrozenUntilRef.current = now + 4000;
        soundEngine.playTrickSfx('freeze');
        flashCallout('❄ ДРОН И-И-ГОРЯ ЗАМОРОЖЕН! (4с)', true);
      } else {
        tripleFanUntilRef.current = now + 5000;
        soundEngine.playTrickSfx('intercept');
        flashCallout('✨ ТРОЙНОЙ РИКОШЕТ x3! (5с)', true);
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
          fireLaser(1);
        }
        return;
      }
      if (e.code === 'ShiftLeft') {
        triggerDash(1);
      }
      if (mode === 'local2p') {
        if (e.code === 'Enter') {
          e.preventDefault();
          fireLaser(2);
        }
        if (e.code === 'ShiftRight') {
          triggerDash(2);
        }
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
    fireLaser,
    triggerDash,
    triggerPlayerTrick,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (nowPerf: number) => {
      const dt = Math.min(0.028, Math.max(0.001, (nowPerf - lastTs) / 1000));
      lastTs = nowPerf;
      const nowMs = Date.now();
      const activeDesign = modernDesignRef.current;

      const p1 = p1Ref.current;
      const p2 = p2Ref.current;

      if (playStateRef.current === 'playing') {
        if (isIgorMode && trickEnergyRef.current < 100) {
          trickEnergyRef.current = Math.min(100, trickEnergyRef.current + dt * 5.6);
          setTrickEnergy(Math.floor(trickEnergyRef.current));
        }

        // Rotate mirrors smoothly
        for (const m of mirrorsRef.current) {
          m.angle += m.spinSpeed * dt;
        }

        // Boss I-I-Gor Cheats
        if (isIgorMode && nowMs >= nextBossCheatAtRef.current) {
          nextBossCheatAtRef.current = nowMs + 8500 + Math.random() * 4000;
          const cheat = Math.floor(Math.random() * 3);
          soundEngine.playTrickSfx('cheat');
          if (cheat === 0) {
            mirrorsRef.current.forEach((m) => {
              m.angle += Math.PI * 0.35;
              m.spinSpeed = -m.spinSpeed;
              m.flashUntil = nowMs + 400;
            });
            flashIgorBanner('И-И-ГОРЬ: ПЕРЕВОРОТ ВСЕХ ЗЕРКАЛ!');
          } else if (cheat === 1) {
            p2.fireCooldownUntil = 0;
            fireLaser(2, 3);
            flashIgorBanner('И-И-ГОРЬ: ТРОЙНОЙ ПРИЗМА-ЗАЛП!');
          } else {
            p2.y = 90 + Math.random() * (H - 180);
            spawnBurst(p2.x, p2.y, '#F43F5E', 20);
            flashIgorBanner('И-И-ГОРЬ: ФАЗОВЫЙ ТЕЛЕПОРТ!');
          }
        }

        // Move P1 Drone (Left half of chamber)
        const keys = keysRef.current;
        let dx1 = 0;
        let dy1 = 0;
        if (keys.has('KeyA') || (mode !== 'local2p' && keys.has('ArrowLeft'))) dx1 -= 1;
        if (keys.has('KeyD') || (mode !== 'local2p' && keys.has('ArrowRight'))) dx1 += 1;
        if (keys.has('KeyW') || (mode !== 'local2p' && keys.has('ArrowUp'))) dy1 -= 1;
        if (keys.has('KeyS') || (mode !== 'local2p' && keys.has('ArrowDown'))) dy1 += 1;
        if (dx1 !== 0 || dy1 !== 0) {
          const len = Math.hypot(dx1, dy1);
          const spd = nowMs < p1.dashUntil ? 680 : 285;
          p1.x += (dx1 / len) * spd * dt;
          p1.y += (dy1 / len) * spd * dt;
        }
        p1.x = Math.max(36, Math.min(W * 0.44, p1.x));
        p1.y = Math.max(36, Math.min(H - 36, p1.y));

        if (mousePosRef.current.active) {
          p1.aimAngle = Math.atan2(mousePosRef.current.y - p1.y, mousePosRef.current.x - p1.x);
        } else {
          p1.aimAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        }

        // Move P2 Drone (Local 2P or Tactical AI / Boss)
        if (mode === 'local2p') {
          let dx2 = 0;
          let dy2 = 0;
          if (keys.has('ArrowLeft')) dx2 -= 1;
          if (keys.has('ArrowRight')) dx2 += 1;
          if (keys.has('ArrowUp')) dy2 -= 1;
          if (keys.has('ArrowDown')) dy2 += 1;
          if (dx2 !== 0 || dy2 !== 0) {
            const len = Math.hypot(dx2, dy2);
            const spd = nowMs < p2.dashUntil ? 680 : 285;
            p2.x += (dx2 / len) * spd * dt;
            p2.y += (dy2 / len) * spd * dt;
          }
          p2.aimAngle = Math.atan2(p1.y - p2.y, p1.x - p2.x);
        } else if (nowMs >= bossFrozenUntilRef.current) {
          const aiSpd =
            cpuDifficulty === 'easy'
              ? 165
              : cpuDifficulty === 'pro'
                ? 230
                : cpuDifficulty === 'master'
                  ? 295
                  : 330;
          if (nowMs >= aiMoveTargetRef.current.nextPickAt) {
            aiMoveTargetRef.current = {
              x: W * 0.62 + Math.random() * (W * 0.3),
              y: 75 + Math.random() * (H - 150),
              nextPickAt: nowMs + 950 + Math.random() * 900,
            };
          }
          // Dodge incoming bolts!
          for (const b of boltsRef.current) {
            if (b.owner === 1 && Math.hypot(b.x - p2.x, b.y - p2.y) < 130) {
              const perpX = -b.vy;
              const perpY = b.vx;
              const pl = Math.max(1, Math.hypot(perpX, perpY));
              aiMoveTargetRef.current.x = Math.max(W * 0.58, Math.min(W - 44, p2.x + (perpX / pl) * 120));
              aiMoveTargetRef.current.y = Math.max(44, Math.min(H - 44, p2.y + (perpY / pl) * 120));
              break;
            }
          }
          const tdx = aiMoveTargetRef.current.x - p2.x;
          const tdy = aiMoveTargetRef.current.y - p2.y;
          const td = Math.hypot(tdx, tdy);
          if (td > 6) {
            p2.x += (tdx / td) * aiSpd * dt;
            p2.y += (tdy / td) * aiSpd * dt;
          }
          // Aim directly OR off top/bottom bank shot!
          const bankBias = Math.sin(nowPerf * 0.0017) > 0.35 ? (p1.y < H * 0.5 ? -H : H) : 0;
          const targetAimY = bankBias === 0 ? p1.y : bankBias > 0 ? H * 2 - p1.y : -p1.y;
          const inaccuracy = cpuDifficulty === 'easy' ? 0.24 : cpuDifficulty === 'pro' ? 0.1 : 0.03;
          p2.aimAngle =
            Math.atan2(targetAimY - p2.y, p1.x - p2.x) + (Math.random() - 0.5) * inaccuracy;

          const fireDelay =
            cpuDifficulty === 'easy'
              ? 1350
              : cpuDifficulty === 'pro'
                ? 920
                : cpuDifficulty === 'master'
                  ? 650
                  : 580;
          if (nowMs >= p2.fireCooldownUntil) {
            fireLaser(2, 1);
            p2.fireCooldownUntil = nowMs + fireDelay;
          }
        }
        p2.x = Math.max(W * 0.56, Math.min(W - 36, p2.x));
        p2.y = Math.max(36, Math.min(H - 36, p2.y));

        // Update Laser Bolts + 4-Bounce Mirror Reflections!
        const aliveBolts: LaserBolt[] = [];
        let roundWinner: 0 | 1 | 2 = 0;

        for (const bolt of boltsRef.current) {
          bolt.x += bolt.vx * dt;
          bolt.y += bolt.vy * dt;
          bolt.trail.push({ x: bolt.x, y: bolt.y });
          if (bolt.trail.length > 18) bolt.trail.shift();

          let bounced = false;
          // Wall bounces
          if (bolt.x < 10 || bolt.x > W - 10) {
            bolt.x = Math.max(10, Math.min(W - 10, bolt.x));
            bolt.vx = -bolt.vx;
            bounced = true;
          }
          if (bolt.y < 10 || bolt.y > H - 10) {
            bolt.y = Math.max(10, Math.min(H - 10, bolt.y));
            bolt.vy = -bolt.vy;
            bounced = true;
          }

          // Mirror segment bounces
          if (!bounced) {
            for (const m of mirrorsRef.current) {
              const cos = Math.cos(m.angle);
              const sin = Math.sin(m.angle);
              const rx = bolt.x - m.cx;
              const ry = bolt.y - m.cy;
              const along = rx * cos + ry * sin;
              const perp = -rx * sin + ry * cos;
              if (Math.abs(along) <= m.halfLen + 6 && Math.abs(perp) <= 9) {
                // Reflect across mirror normal (-sin, cos)
                const nx = -sin;
                const ny = cos;
                const dot = bolt.vx * nx + bolt.vy * ny;
                bolt.vx -= 2 * dot * nx;
                bolt.vy -= 2 * dot * ny;
                // Nudge clear of mirror plane
                const sign = perp >= 0 ? 1 : -1;
                bolt.x = m.cx + along * cos + sign * 11 * nx;
                bolt.y = m.cy + along * sin + sign * 11 * ny;
                m.flashUntil = nowMs + 220;
                bounced = true;
                break;
              }
            }
          }

          if (bounced) {
            bolt.bouncesLeft -= 1;
            bolt.bounceCount += 1;
            ricochetsRef.current += 1;
            setRicochets(ricochetsRef.current);
            soundEngine.playTunnelWall(bolt.bounceCount, false);
            spawnBurst(bolt.x, bolt.y, bolt.owner === 1 ? '#22D3EE' : '#FB7185', 8);
            if (bolt.bouncesLeft < 0) continue;
          }

          // Check Drone Hits
          const hitR = DRONE_R + (bolt.wide ? 12 : 6);
          // Hit P2?
          if (
            (bolt.owner === 1 || bolt.bounceCount >= 1) &&
            nowMs >= p2.invulnUntil &&
            Math.hypot(bolt.x - p2.x, bolt.y - p2.y) < hitR
          ) {
            roundWinner = 1;
            spawnBurst(p2.x, p2.y, '#FACC15', 34);
            flashCallout(
              bolt.bounceCount >= 1
                ? `✨ РИКОШЕТ x${bolt.bounceCount}! ТОЧНО В ЦЕЛЬ!`
                : '⚡ ПОПАДАНИЕ ЛАЗЕРОМ!',
              true
            );
            break;
          }
          // Hit P1?
          if (
            (bolt.owner === 2 || bolt.bounceCount >= 1) &&
            nowMs >= p1.invulnUntil &&
            Math.hypot(bolt.x - p1.x, bolt.y - p1.y) < hitR
          ) {
            if (nowMs < reflectShieldUntilRef.current) {
              // Reflect bolt right back!
              bolt.vx = -bolt.vx * 1.15;
              bolt.vy = -bolt.vy * 1.15;
              bolt.owner = 1;
              bolt.bouncesLeft = Math.max(2, bolt.bouncesLeft);
              soundEngine.playTrickSfx('shield');
              spawnBurst(p1.x, p1.y, '#10B981', 16);
              flashCallout('🛡 ЛУЧ ОТРАЖЁН ЩИТОМ!', false);
            } else {
              roundWinner = 2;
              spawnBurst(p1.x, p1.y, '#F43F5E', 34);
              flashCallout(
                mode === 'local2p' ? 'ПОПАДАНИЕ ИГРОКА 2!' : 'И-И-ГОРЬ ПОДБИЛ ДРОН!',
                true
              );
              break;
            }
          }

          aliveBolts.push(bolt);
        }

        if (roundWinner === 1) {
          p1WinsRef.current += 1;
          setP1Wins(p1WinsRef.current);
          soundEngine.playScore(true);
          if (isIgorMode) {
            trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 22);
            setTrickEnergy(Math.floor(trickEnergyRef.current));
          }
          if (p1WinsRef.current >= winScore) {
            concludeMatch(true);
          } else {
            resetRound();
          }
        } else if (roundWinner === 2) {
          p2WinsRef.current += 1;
          setP2Wins(p2WinsRef.current);
          soundEngine.playScore(false);
          if (p2WinsRef.current >= winScore) {
            concludeMatch(false);
          } else {
            resetRound();
          }
        } else {
          boltsRef.current = aliveBolts;
        }
      }

      // --- RENDER LASER RICOCHET ARENA ---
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
        ctx.fillStyle = isIgorMode ? 'rgba(244,63,94,0.07)' : 'rgba(245,158,11,0.06)';
        for (let gx = 28; gx < W; gx += 44) {
          for (let gy = 28; gy < H; gy += 44) {
            ctx.fillRect(gx, gy, 2, 2);
          }
        }
        // Classic Atari outer pixel border
        ctx.strokeStyle = isIgorMode ? '#FB7185' : '#F59E0B';
        ctx.lineWidth = 4;
        ctx.strokeRect(8, 8, W - 16, H - 16);
      } else {
        drawModernCourtBackground(ctx, W, H, activeDesign, isIgorMode, nowPerf, reducedMotion);
        if (!isNano) {
          ctx.fillStyle = isIgorMode ? 'rgba(18, 6, 14, 0.22)' : 'rgba(5, 8, 18, 0.24)';
          ctx.fillRect(0, 0, W, H);
        }
      }

      const p1Col = isAtari ? '#FCD34D' : activeDesign.leftPaddleColor;
      const p2Col = isIgorMode
        ? '#F43F5E'
        : isAtari
          ? '#F5EFE6'
          : activeDesign.rightPaddleColor;

      // Center Laser Divider Zone
      ctx.save();
      if (isAtari) {
        ctx.fillStyle = isIgorMode ? 'rgba(251,113,133,0.4)' : 'rgba(245,158,11,0.38)';
        for (let cy = 18; cy < H - 18; cy += 22) {
          ctx.fillRect(W * 0.5 - 2, cy, 4, 10);
        }
      } else {
        ctx.strokeStyle = isNano ? activeDesign.lineColor : 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(W * 0.5, 16);
        ctx.lineTo(W * 0.5, H - 16);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();

      // Rotating Mirrors (3 visual variants)
      for (const m of mirrorsRef.current) {
        const cos = Math.cos(m.angle);
        const sin = Math.sin(m.angle);
        const x1 = m.cx - cos * m.halfLen;
        const y1 = m.cy - sin * m.halfLen;
        const x2 = m.cx + cos * m.halfLen;
        const y2 = m.cy + sin * m.halfLen;
        const flashed = nowMs < m.flashUntil;
        ctx.save();
        const mirrorCol = flashed
          ? '#FFFFFF'
          : isAtari
            ? isIgorMode
              ? '#FB7185'
              : '#F59E0B'
            : isNano
              ? activeDesign.accentHex
              : isIgorMode
                ? '#FACC15'
                : '#38BDF8';
        ctx.strokeStyle = mirrorCol;
        ctx.lineWidth = flashed ? 8 : isAtari ? 6 : 5;
        ctx.lineCap = isAtari ? 'butt' : 'round';
        if (!isAtari) {
          ctx.shadowColor = mirrorCol;
          ctx.shadowBlur = flashed ? 18 : isNano ? 14 : 10;
        }
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();
      }

      // Faint Aim Guide for P1
      if (playStateRef.current === 'playing') {
        ctx.save();
        ctx.strokeStyle = `${p1Col}66`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p1.x + Math.cos(p1.aimAngle) * 160, p1.y + Math.sin(p1.aimAngle) * 160);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Draw Drones (Atari pixel vector ship, Modern neon prism, Nano Banana 3D ship sprite)
      const shipSprite = isNano ? getNanoSprite('ship') : null;
      const drawDrone = (d: DroneState, col: string, isP1: boolean, frozen: boolean) => {
        ctx.save();
        if (isP1 && nowMs < reflectShieldUntilRef.current) {
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(d.x, d.y, DRONE_R + 10, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.translate(d.x, d.y);
        ctx.rotate(d.aimAngle);
        ctx.globalAlpha = nowMs < d.invulnUntil ? 0.65 : 1;

        if (shipSprite && !frozen) {
          // Nano Banana 3 bespoke 3D studio ship sprite + luminous team ring
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.5;
          ctx.shadowColor = col;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(0, 0, DRONE_R + 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.save();
          ctx.rotate(Math.PI / 2);
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(shipSprite, -DRONE_R * 1.25, -DRONE_R * 1.25, DRONE_R * 2.5, DRONE_R * 2.5);
          ctx.restore();
        } else if (isAtari) {
          // Crisp 1979 Atari Asteroids-style retro vector/pixel ship
          ctx.fillStyle = frozen ? '#1E3A5F' : '#0b0907';
          ctx.strokeStyle = frozen ? '#38BDF8' : col;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(DRONE_R + 4, 0);
          ctx.lineTo(-DRONE_R * 0.85, -DRONE_R * 0.9);
          ctx.lineTo(-DRONE_R * 0.45, 0);
          ctx.lineTo(-DRONE_R * 0.85, DRONE_R * 0.9);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = col;
          ctx.fillRect(-3, -3, 6, 6);
        } else {
          ctx.shadowColor = frozen ? '#38BDF8' : col;
          ctx.shadowBlur = 14;
          ctx.fillStyle = frozen ? '#1E3A5F' : '#0F172A';
          ctx.strokeStyle = frozen ? '#38BDF8' : col;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(DRONE_R + 4, 0);
          ctx.lineTo(-DRONE_R * 0.8, -DRONE_R * 0.85);
          ctx.lineTo(-DRONE_R * 0.35, 0);
          ctx.lineTo(-DRONE_R * 0.8, DRONE_R * 0.85);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(3, 0, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      drawDrone(p1, p1Col, true, false);
      drawDrone(p2, p2Col, false, nowMs < bossFrozenUntilRef.current);

      // Draw Laser Bolts & Theme-Matched Ricochet Trails
      for (const b of boltsRef.current) {
        ctx.save();
        const col =
          b.owner === 1
            ? b.wide
              ? '#FACC15'
              : isAtari
                ? '#FCD34D'
                : activeDesign.leftPaddleColor
            : isAtari && !isIgorMode
              ? '#F5EFE6'
              : '#FB7185';
        if (b.trail.length > 1) {
          ctx.strokeStyle = col;
          ctx.lineWidth = b.wide ? 7 : 3.5;
          ctx.lineCap = isAtari ? 'butt' : 'round';
          if (!isAtari) {
            ctx.shadowColor = col;
            ctx.shadowBlur = 12;
          }
          ctx.beginPath();
          b.trail.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFFFFF';
        if (isAtari) {
          const s = b.wide ? 10 : 7;
          ctx.fillRect(b.x - s / 2, b.y - s / 2, s, s);
        } else {
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.wide ? 6 : 4, 0, Math.PI * 2);
          ctx.fill();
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
    resetRound,
    fireLaser,
    spawnBurst,
    flashCallout,
    flashIgorBanner,
  ]);

  const updateAimFromClient = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    mousePosRef.current = {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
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
                {p1Wins} : {p2Wins}
              </span>
              <span className="text-xs text-slate-400">до {winScore}</span>
              <span>
                Рикошеты: <strong className="text-cyan-300">{ricochets}</strong>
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

          {/* Mirror Chamber Viewport */}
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
                  ? 'border-2 border-[#6e553b] bg-[#07070B]'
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
              onMouseMove={(e) => updateAimFromClient(e.clientX, e.clientY)}
              onMouseDown={(e) => {
                updateAimFromClient(e.clientX, e.clientY);
                if (playStateRef.current === 'playing') fireLaser(1);
              }}
              onTouchStart={(e) => {
                if (e.touches.length > 0 && playStateRef.current === 'playing') {
                  updateAimFromClient(e.touches[0].clientX, e.touches[0].clientY);
                  fireLaser(1);
                }
              }}
            >
              <canvas
                ref={canvasRef}
                className="w-full h-full block cursor-crosshair"
                aria-label="Лазер-Рикошет 84 И-И-горя"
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
                    {isIgorMode ? 'ЛАЗЕР-РИКОШЕТ · БОСС И-И-ГОРЬ' : 'ЛАЗЕР-РИКОШЕТ 84 И-И-ГОРЯ'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#e0d7ca] max-w-lg leading-relaxed">
                    {mode === 'local2p'
                      ? `Зеркальная дуэль до ${winScore} попаданий! P1 (WASD + Мышь/Пробел + Shift рывок) против P2 (Стрелки + Enter + Прав. Shift). Лучи отскакивают до 4 раз!`
                      : isIgorMode
                        ? `Порази дрон И-И-горя ${winScore} раз! Пилотируй WASD, целься мышью, стреляй ЛКМ/Пробелом, уворачивайся рывком (Shift) и бей рикошетами от вращающихся зеркал!`
                        : `Тактическая лазерная дуэль до ${winScore} побед! Стреляй рикошетами до 4 отскоков от стен и вращающихся зеркал — WASD движение, Мышь прицел, ЛКМ/Пробел выстрел, Shift рывок!`}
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
                    Включить лазеры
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
                      ? isIgorMode
                        ? 'ПРИЗМЫ И-И-ГОРЯ РАЗБИТЫ!'
                        : 'ПОБЕДА В ЛАЗЕРНОЙ ДУЭЛИ!'
                      : mode === 'local2p'
                        ? 'ПОБЕДИЛ ИГРОК 2!'
                        : isIgorMode
                          ? 'И-И-ГОРЬ ПОБЕДИЛ В КАМЕРЕ!'
                          : 'ПОРАЖЕНИЕ'}
                  </div>
                  <div className="text-sm font-mono-tabular text-[#e0d6c9]">
                    Счёт: {p1Wins} : {p2Wins} (до {winScore}) · Рикошетов: {ricochets}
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

          {/* Mobile Controls */}
          <div className="flex sm:hidden items-center justify-between gap-2 shrink-0">
            <div className="grid grid-cols-3 gap-1 w-32">
              <div />
              <button
                type="button"
                {...makeHoldButtonProps((pressed) => {
                  if (pressed) keysRef.current.add('KeyW');
                  else keysRef.current.delete('KeyW');
                })}
                className="py-2 rounded-lg bg-white/10 text-xs font-bold"
              >
                ▲
              </button>
              <div />
              <button
                type="button"
                {...makeHoldButtonProps((pressed) => {
                  if (pressed) keysRef.current.add('KeyA');
                  else keysRef.current.delete('KeyA');
                })}
                className="py-2 rounded-lg bg-white/10 text-xs font-bold"
              >
                ◀
              </button>
              <button
                type="button"
                {...makeHoldButtonProps((pressed) => {
                  if (pressed) keysRef.current.add('KeyS');
                  else keysRef.current.delete('KeyS');
                })}
                className="py-2 rounded-lg bg-white/10 text-xs font-bold"
              >
                ▼
              </button>
              <button
                type="button"
                {...makeHoldButtonProps((pressed) => {
                  if (pressed) keysRef.current.add('KeyD');
                  else keysRef.current.delete('KeyD');
                })}
                className="py-2 rounded-lg bg-white/10 text-xs font-bold"
              >
                ▶
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => triggerDash(1)}
                className="px-4 py-2.5 rounded-xl border border-cyan-400/50 bg-cyan-500/20 text-cyan-200 text-xs font-bold"
              >
                Рывок
              </button>
              <button
                type="button"
                onClick={() => fireLaser(1)}
                className="px-4 py-2.5 rounded-xl bg-amber-500 text-[#14100b] text-xs font-bold"
              >
                Лазер
              </button>
            </div>
          </div>

          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2.5 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm font-bold text-amber-300 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Финты Лазер-Рикошета И-И-горя (1–4)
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
                      <Flame className="w-3.5 h-3.5" /> [1] Плазма-луч
                    </span>
                    <span>25%</span>
                  </div>
                  <div className="text-[11px] text-amber-200/75 mt-0.5">
                    Широкий и быстрый луч (5.5с)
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
                      <Shield className="w-3.5 h-3.5" /> [2] Зеркало-щит
                    </span>
                    <span>25%</span>
                  </div>
                  <div className="text-[11px] text-emerald-200/75 mt-0.5">
                    Отражает лучи обратно в босса (5.5с)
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
                    Останавливает дрон И-И-горя (4с)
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
                      <Sparkles className="w-3.5 h-3.5" /> [4] Рикошет x3
                    </span>
                    <span>40%</span>
                  </div>
                  <div className="text-[11px] text-fuchsia-200/75 mt-0.5">
                    Веер из 3 рикошетных лучей (5с)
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
