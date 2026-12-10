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

interface TempestArenaProps {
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
const H = 600;
const CX = W / 2;
const CY = H / 2;
const LANES = 16;
const RIM_RX = 340;
const RIM_RY = 250;
const CORE_RX = 48;
const CORE_RY = 35;

interface Bolt {
  lane: number;
  depth: number; // 0 = rim, 1 = deep core
  owner: 1 | 2;
  triple?: boolean;
}

interface TubeEnemy {
  id: number;
  lane: number;
  depth: number; // spawns at 1.0, climbs toward 0.0
  speed: number;
  kind: 'flipper' | 'spiker' | 'pulsar';
  flipCooldown: number;
  hp: number;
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

function projectLanePoint(
  laneIndex: number,
  depth: number,
  rotRad: number
): { x: number; y: number } {
  // Exponential perspective for dramatic deep Atari 3D well!
  const k = Math.pow(1 - depth, 1.55);
  const rx = CORE_RX + (RIM_RX - CORE_RX) * k;
  const ry = CORE_RY + (RIM_RY - CORE_RY) * k;
  const angle = (laneIndex / LANES) * Math.PI * 2 + rotRad;
  return {
    x: CX + Math.cos(angle) * rx,
    y: CY + Math.sin(angle) * ry,
  };
}

function wrapLane(l: number): number {
  return ((l % LANES) + LANES) % LANES;
}

export const TempestArena: React.FC<TempestArenaProps> = ({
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
  const [wave, setWave] = useState(1);
  const [lives, setLives] = useState(3);
  const [zapperCharges, setZapperCharges] = useState(1);
  const [callout, setCallout] = useState<string | null>(null);
  const [igorBanner, setIgorBanner] = useState<string | null>(null);
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [shaking, setShaking] = useState(false);
  const [kills, setKills] = useState(0);
  const [matchWon, setMatchWon] = useState(false);

  const playStateRef = useRef<PlayState>('idle');
  const keysRef = useRef<Set<string>>(new Set());
  const p1LaneRef = useRef(4);
  const p2LaneRef = useRef(12);
  const p1MoveCdRef = useRef(0);
  const p2MoveCdRef = useRef(0);
  const p1FireCdRef = useRef(0);
  const p2FireCdRef = useRef(0);
  const warpCdRef = useRef(0);

  const boltsRef = useRef<Bolt[]>([]);
  const enemiesRef = useRef<TubeEnemy[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const nextEnemyIdRef = useRef(1);
  const spawnAccRef = useRef(0);
  const tubeRotRef = useRef(0);
  const zapperFlashRef = useRef(0);

  const scoreRef = useRef(0);
  const p2ScoreRef = useRef(0);
  const waveRef = useRef(1);
  const killsRef = useRef(0);
  const livesRef = useRef(3);
  const zapperRef = useRef(1);
  const trickEnergyRef = useRef(100);
  const shieldUntilRef = useRef(0);
  const slowMoUntilRef = useRef(0);
  const tripleUntilRef = useRef(0);
  const igorFrozenUntilRef = useRef(0);
  const spinChaosUntilRef = useRef(0);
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

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 14) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 230;
      sparksRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        life: 0,
        maxLife: 200 + Math.random() * 260,
        size: 3 + Math.random() * 4,
      });
    }
  }, []);

  const fireBolt = useCallback((owner: 1 | 2) => {
    const lane = owner === 1 ? p1LaneRef.current : p2LaneRef.current;
    const isTriple = owner === 1 && Date.now() < tripleUntilRef.current;
    boltsRef.current.push({ lane, depth: 0.04, owner });
    if (isTriple) {
      boltsRef.current.push({ lane: wrapLane(lane - 1), depth: 0.04, owner, triple: true });
      boltsRef.current.push({ lane: wrapLane(lane + 1), depth: 0.04, owner, triple: true });
    }
    soundEngine.playShoot(true);
  }, []);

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
          soundEngine.speakRussian('Ты зачистил весь мой 3D-колодец!', 0.9, 1.0);
        }
      } else {
        soundEngine.playGameOver();
        if (isIgorMode) {
          soundEngine.speakRussian('Вирусы захватили твой обод! Ха-ха!', 0.78, 0.96);
        }
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode,
          cpuDifficulty,
          won,
          maxRally: Math.max(killsRef.current, waveRef.current * 8),
          playerScore: scoreRef.current,
          opponentScore: mode === 'local2p' ? p2ScoreRef.current : 0,
        });
      }
    },
    [mode, cpuDifficulty, isIgorMode, onRecordResult]
  );

  const checkWaveProgress = useCallback(() => {
    setKills(killsRef.current);
    if (isIgorMode && killsRef.current >= 56) {
      waveRef.current = 4;
      setWave(4);
      concludeMatch(true);
      return;
    }
    const nextWave = 1 + Math.floor(killsRef.current / 14);
    if (nextWave > waveRef.current) {
      waveRef.current = nextWave;
      setWave(nextWave);
      zapperRef.current = Math.min(3, zapperRef.current + 1);
      setZapperCharges(zapperRef.current);
      soundEngine.playPowerup();
      flashCallout(
        isIgorMode
          ? `ВОЛНА ${nextWave} / 4! +1 СУПЕР-ЗАППЕР!`
          : `ВОЛНА ${nextWave}! +1 СУПЕР-ЗАППЕР!`,
        true
      );
    }
  }, [isIgorMode, concludeMatch, flashCallout]);

  const triggerSuperZapper = useCallback(() => {
    if (playStateRef.current !== 'playing') return;
    if (zapperRef.current <= 0) return;
    zapperRef.current -= 1;
    setZapperCharges(zapperRef.current);
    zapperFlashRef.current = 1.0;

    let cleared = 0;
    for (const e of enemiesRef.current) {
      const pt = projectLanePoint(e.lane + 0.5, e.depth, tubeRotRef.current);
      spawnBurst(pt.x, pt.y, '#FACC15', 14);
      cleared++;
    }
    enemiesRef.current = [];
    const bonus = cleared * 120;
    scoreRef.current += bonus;
    killsRef.current += cleared;
    setScore(scoreRef.current);
    soundEngine.playTrickSfx('smash');
    flashCallout(`СУПЕР-ЗАППЕР! УНИЧТОЖЕНО: ${cleared} (+${bonus})`, true);
    checkWaveProgress();
  }, [spawnBurst, flashCallout, checkWaveProgress]);

  const triggerQuantumWarp = useCallback(() => {
    if (playStateRef.current !== 'playing') return;
    const now = Date.now();
    if (now < warpCdRef.current) return;
    warpCdRef.current = now + 900;
    const oldPt = projectLanePoint(p1LaneRef.current + 0.5, 0, tubeRotRef.current);
    spawnBurst(oldPt.x, oldPt.y, '#38BDF8', 12);
    p1LaneRef.current = wrapLane(p1LaneRef.current + LANES / 2);
    const newPt = projectLanePoint(p1LaneRef.current + 0.5, 0, tubeRotRef.current);
    spawnBurst(newPt.x, newPt.y, '#FACC15', 14);
    soundEngine.playCurveSlice(1.5);
    flashCallout('180° КВАНТ-ПРЫЖОК!');
  }, [spawnBurst, flashCallout]);

  const startGame = useCallback(() => {
    soundEngine.unlock();
    scoreRef.current = 0;
    p2ScoreRef.current = 0;
    waveRef.current = 1;
    killsRef.current = 0;
    livesRef.current = isIgorMode ? 4 : 3;
    zapperRef.current = 1;
    trickEnergyRef.current = 100;
    p1LaneRef.current = 4;
    p2LaneRef.current = 12;
    boltsRef.current = [];
    enemiesRef.current = [];
    sparksRef.current = [];
    tubeRotRef.current = 0;
    zapperFlashRef.current = 0;
    shieldUntilRef.current = 0;
    slowMoUntilRef.current = 0;
    tripleUntilRef.current = 0;
    igorFrozenUntilRef.current = 0;
    spinChaosUntilRef.current = 0;
    resultRecordedRef.current = false;

    setScore(0);
    setP2Score(0);
    setWave(1);
    setKills(0);
    setLives(livesRef.current);
    setZapperCharges(1);
    setTrickEnergy(100);
    setCallout(null);
    setIgorBanner(null);
    setMatchWon(false);

    if (isIgorMode) {
      soundEngine.playIgorWarning();
      flashIgorBanner('ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: ПРОЙДИ 4 ВОЛНЫ (56 ВИРУСОВ) ЗА 4 ЖИЗНИ!');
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
  }, [mode, cpuDifficulty]);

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

  // II-Gor Boss Tube Chaos
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (playStateRef.current !== 'playing' || Date.now() < igorFrozenUntilRef.current) return;
      const roll = Math.random();
      if (roll < 0.5) {
        spinChaosUntilRef.current = Date.now() + 4500;
        soundEngine.playTrickSfx('teleport');
        soundEngine.speakRussian('Раскручиваю колодец!', 0.84, 1.05);
        flashIgorBanner('И-И-ГОРЬ РАСКРУТИЛ 3D-ТРУБУ! ДЕРЖИ ПРИЦЕЛ!');
      } else {
        const baseLane = Math.floor(Math.random() * LANES);
        for (let i = 0; i < 3; i++) {
          enemiesRef.current.push({
            id: nextEnemyIdRef.current++,
            lane: wrapLane(baseLane + i * 2),
            depth: 1.0,
            speed: 0.24,
            kind: 'pulsar',
            flipCooldown: 1.5,
            hp: 1,
          });
        }
        soundEngine.playTrickSfx('cheat');
        soundEngine.speakRussian('Лови тройной десант!', 0.86, 1.05);
        flashIgorBanner('ВИРУСНЫЙ ДЕСАНТ И-И-ГОРЯ ИЗ ГЛУБИНЫ!');
      }
    }, 7200);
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
        shieldUntilRef.current = now + 6500;
        soundEngine.playTrickSfx('shield');
        flashCallout('ЭНЕРГО-ЩИТ ОБОДА НА 6.5 СЕК!', true);
      } else if (trickId === 2) {
        tripleUntilRef.current = now + 7000;
        soundEngine.playPowerup();
        flashCallout('ТРОЙНОЙ ЗАЛП ПО 3 ДОРОЖКАМ!', true);
      } else if (trickId === 3) {
        slowMoUntilRef.current = now + 5500;
        igorFrozenUntilRef.current = now + 5500;
        spinChaosUntilRef.current = 0;
        soundEngine.playTrickSfx('freeze');
        flashCallout('СЛОУ-МО КОЛОДЕЦ + ЗАМОРОЗКА И-И-ГОРЯ!', true);
      } else if (trickId === 4) {
        zapperRef.current += 1;
        setZapperCharges(zapperRef.current);
        triggerSuperZapper();
      }
    },
    [isIgorMode, triggerSuperZapper, flashCallout]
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
      keysRef.current.add(e.code);
      if (playStateRef.current === 'playing') {
        if (e.code === 'Space') triggerSuperZapper();
        if (e.code === 'KeyW' || e.code === 'ShiftLeft' || (mode !== 'local2p' && e.code === 'ArrowUp')) {
          triggerQuantumWarp();
        }
        if (e.code === 'Digit1') triggerPlayerTrick(1);
        if (e.code === 'Digit2') triggerPlayerTrick(2);
        if (e.code === 'Digit3') triggerPlayerTrick(3);
        if (e.code === 'Digit4') triggerPlayerTrick(4);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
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
    triggerSuperZapper,
    triggerQuantumWarp,
    triggerPlayerTrick,
    togglePause,
    toggleFullscreen,
    exitFullscreen,
    isFullscreenRef,
    startGame,
  ]);

  // Pointer aim around the 360° rim!
  const aimFromPointer = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W - CX;
    const y = ((clientY - rect.top) / rect.height) * H - CY;
    let ang = Math.atan2(y / (RIM_RY / RIM_RX), x) - tubeRotRef.current;
    while (ang < 0) ang += Math.PI * 2;
    const lane = Math.floor((ang / (Math.PI * 2)) * LANES) % LANES;
    p1LaneRef.current = wrapLane(lane);
  }, []);

  // Main 60fps 3D Vector Tube Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (nowPerf: number) => {
      const rawDt = Math.min(0.034, Math.max(0.001, (nowPerf - lastTs) / 1000));
      lastTs = nowPerf;
      const nowMs = Date.now();
      const activeDesign = modernDesignRef.current;
      const slow = nowMs < slowMoUntilRef.current ? 0.52 : 1.0;
      const dt = rawDt * slow;

      if (zapperFlashRef.current > 0) {
        zapperFlashRef.current = Math.max(0, zapperFlashRef.current - rawDt * 2.8);
      }

      if (playStateRef.current === 'playing') {
        const keys = keysRef.current;
        const spinRate =
          nowMs < spinChaosUntilRef.current
            ? 0.65
            : isIgorMode
              ? 0.14
              : 0.06;
        tubeRotRef.current += spinRate * dt;

        // Player 1 smooth stepped rim rotation
        p1MoveCdRef.current = Math.max(0, p1MoveCdRef.current - rawDt);
        const left1 = mode === 'local2p' ? keys.has('KeyA') : keys.has('KeyA') || keys.has('ArrowLeft');
        const right1 = mode === 'local2p' ? keys.has('KeyD') : keys.has('KeyD') || keys.has('ArrowRight');
        if (p1MoveCdRef.current <= 0) {
          if (left1) {
            p1LaneRef.current = wrapLane(p1LaneRef.current - 1);
            p1MoveCdRef.current = 0.075;
          } else if (right1) {
            p1LaneRef.current = wrapLane(p1LaneRef.current + 1);
            p1MoveCdRef.current = 0.075;
          }
        }

        // Player 2 rim rotation in local2p
        if (mode === 'local2p') {
          p2MoveCdRef.current = Math.max(0, p2MoveCdRef.current - rawDt);
          if (p2MoveCdRef.current <= 0) {
            if (keys.has('ArrowLeft')) {
              p2LaneRef.current = wrapLane(p2LaneRef.current - 1);
              p2MoveCdRef.current = 0.075;
            } else if (keys.has('ArrowRight')) {
              p2LaneRef.current = wrapLane(p2LaneRef.current + 1);
              p2MoveCdRef.current = 0.075;
            }
          }
        }

        // Auto-fire rapid Atari vector pulses so gameplay feels blazingly responsive!
        p1FireCdRef.current -= rawDt;
        if (p1FireCdRef.current <= 0) {
          fireBolt(1);
          p1FireCdRef.current = 0.16;
        }
        if (mode === 'local2p') {
          p2FireCdRef.current -= rawDt;
          if (p2FireCdRef.current <= 0) {
            fireBolt(2);
            p2FireCdRef.current = 0.16;
          }
        }

        // Spawn climbing tube enemies
        const diffRate =
          cpuDifficulty === 'easy'
            ? 1.25
            : cpuDifficulty === 'pro'
              ? 0.96
              : cpuDifficulty === 'master'
                ? 0.74
                : 0.82;
        const spawnEvery = Math.max(0.38, diffRate - (waveRef.current - 1) * 0.06);
        spawnAccRef.current += dt;
        if (spawnAccRef.current >= spawnEvery) {
          spawnAccRef.current = 0;
          const kindRoll = Math.random();
          const kind: TubeEnemy['kind'] =
            kindRoll < 0.55 ? 'flipper' : kindRoll < 0.82 ? 'spiker' : 'pulsar';
          const baseSpd =
            (cpuDifficulty === 'easy' ? 0.15 : cpuDifficulty === 'master' ? 0.24 : 0.2) +
            (waveRef.current - 1) * 0.018;
          enemiesRef.current.push({
            id: nextEnemyIdRef.current++,
            lane: Math.floor(Math.random() * LANES),
            depth: 1.0,
            speed: kind === 'spiker' ? baseSpd * 1.15 : baseSpd,
            kind,
            flipCooldown: 1.2 + Math.random() * 1.4,
            hp: kind === 'pulsar' ? 2 : 1,
          });
        }

        // Update Bolts
        const aliveBolts: Bolt[] = [];
        for (const bolt of boltsRef.current) {
          bolt.depth += 2.35 * rawDt;
          if (bolt.depth <= 1.02) {
            aliveBolts.push(bolt);
          }
        }
        boltsRef.current = aliveBolts;

        // Update Enemies & Check Bolt Hits!
        const aliveEnemies: TubeEnemy[] = [];
        for (const e of enemiesRef.current) {
          e.depth -= e.speed * dt;
          if (e.kind === 'flipper' && e.depth < 0.65 && e.depth > 0.08) {
            e.flipCooldown -= dt;
            if (e.flipCooldown <= 0) {
              e.lane = wrapLane(e.lane + (Math.random() < 0.5 ? -1 : 1));
              e.flipCooldown = 1.3;
            }
          }

          // Check bolt collision in same lane
          let destroyed = false;
          for (let bi = boltsRef.current.length - 1; bi >= 0; bi--) {
            const bolt = boltsRef.current[bi];
            if (bolt.lane === e.lane && Math.abs(bolt.depth - e.depth) < 0.085) {
              boltsRef.current.splice(bi, 1);
              e.hp -= 1;
              const pt = projectLanePoint(e.lane + 0.5, e.depth, tubeRotRef.current);
              if (e.hp <= 0) {
                destroyed = true;
                killsRef.current += 1;
                const pts = e.kind === 'pulsar' ? 220 : e.kind === 'spiker' ? 160 : 120;
                if (bolt.owner === 2 && mode === 'local2p') {
                  p2ScoreRef.current += pts;
                  setP2Score(p2ScoreRef.current);
                } else {
                  scoreRef.current += pts;
                  setScore(scoreRef.current);
                }
                spawnBurst(
                  pt.x,
                  pt.y,
                  e.kind === 'pulsar' ? '#F43F5E' : e.kind === 'spiker' ? '#34D399' : '#FACC15',
                  14
                );
                soundEngine.playBrickBreak(Math.min(8, waveRef.current + 2));

                // Wave progression every 14 kills (4 waves / 56 kills beats II-Gor!)
                checkWaveProgress();
                if (isIgorMode) {
                  trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 6);
                  setTrickEnergy(Math.floor(trickEnergyRef.current));
                }
              } else {
                spawnBurst(pt.x, pt.y, '#FFFFFF', 8);
                soundEngine.playWallBounce();
              }
              break;
            }
          }
          if (destroyed) continue;

          // Reached the outer rim!
          if (e.depth <= 0.02) {
            const pt = projectLanePoint(e.lane + 0.5, 0, tubeRotRef.current);
            if (nowMs < shieldUntilRef.current) {
              spawnBurst(pt.x, pt.y, '#10B981', 16);
              soundEngine.playWallBounce();
              continue;
            }
            const hitPlayer =
              e.lane === p1LaneRef.current || (mode === 'local2p' && e.lane === p2LaneRef.current);
            spawnBurst(pt.x, pt.y, '#F43F5E', 24);
            livesRef.current -= 1;
            setLives(livesRef.current);
            soundEngine.playScore(false);
            triggerShake();
            if (livesRef.current <= 0) {
              concludeMatch(false);
            } else {
              flashCallout(
                hitPlayer
                  ? `ПРЯМОЕ ПОПАДАНИЕ! ЖИЗНЕЙ: ${livesRef.current}`
                  : `ПРОРЫВ ОБОДА! ЖИЗНЕЙ: ${livesRef.current}`,
                true
              );
            }
            continue;
          }

          aliveEnemies.push(e);
        }
        enemiesRef.current = aliveEnemies;
      }

      // --- RENDER 3D ROTATING TEMPEST VECTOR TUBE ---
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

      if (theme === 'atari' && !isIgorMode) {
        ctx.fillStyle = '#060608';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, activeDesign, isIgorMode, nowPerf, reducedMotion);
        ctx.fillStyle = 'rgba(4, 6, 14, 0.62)';
        ctx.fillRect(0, 0, W, H);
      }

      const wireColor = isIgorMode
        ? '#FB7185'
        : theme === 'atari'
          ? '#38BDF8'
          : activeDesign.accentHex;
      const rot = tubeRotRef.current;

      // 1. Highlight active player lane(s) down the entire 3D tube!
      const highlightLane = (lane: number, color: string) => {
        const a0 = projectLanePoint(lane, 0, rot);
        const a1 = projectLanePoint(lane + 1, 0, rot);
        const b1 = projectLanePoint(lane + 1, 1, rot);
        const b0 = projectLanePoint(lane, 1, rot);
        ctx.save();
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.16;
        ctx.beginPath();
        ctx.moveTo(a0.x, a0.y);
        ctx.lineTo(a1.x, a1.y);
        ctx.lineTo(b1.x, b1.y);
        ctx.lineTo(b0.x, b0.y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      const p1Col = theme === 'atari' && !isIgorMode ? '#FACC15' : activeDesign.leftPaddleColor;
      highlightLane(p1LaneRef.current, p1Col);
      if (mode === 'local2p') {
        highlightLane(p2LaneRef.current, '#38BDF8');
      }

      // 2. Depth Rings (Core to Rim)
      ctx.save();
      const ringDepths = [1.0, 0.82, 0.62, 0.4, 0.18, 0.0];
      for (const d of ringDepths) {
        ctx.strokeStyle =
          d === 0 && nowMs < shieldUntilRef.current
            ? '#10B981'
            : d === 0
              ? '#FFFFFF'
              : wireColor;
        ctx.globalAlpha = d === 0 ? 0.9 : 0.2 + (1 - d) * 0.4;
        ctx.lineWidth = d === 0 ? 2.6 : 1.2;
        ctx.beginPath();
        for (let i = 0; i <= LANES; i++) {
          const p = projectLanePoint(i, d, rot);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
        ctx.stroke();
      }

      // 3. Radial 3D Lane Rails
      for (let i = 0; i < LANES; i++) {
        const near = projectLanePoint(i, 0, rot);
        const far = projectLanePoint(i, 1, rot);
        ctx.strokeStyle = wireColor;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(near.x, near.y);
        ctx.lineTo(far.x, far.y);
        ctx.stroke();
      }
      // 3b. Center Boss II-Gor Core Eye (shows boss presence & freeze state clearly!)
      if (isIgorMode) {
        const frozen = nowMs < igorFrozenUntilRef.current;
        const spinning = nowMs < spinChaosUntilRef.current;
        const pulse = 0.85 + Math.sin(nowPerf * 0.008) * 0.15;
        ctx.save();
        ctx.fillStyle = frozen ? 'rgba(56, 189, 248, 0.25)' : 'rgba(244, 63, 94, 0.28)';
        ctx.strokeStyle = frozen ? '#38BDF8' : spinning ? '#FACC15' : '#FB7185';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(CX, CY, 24 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = frozen ? '#BAE6FD' : '#FFFFFF';
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(frozen ? 'ЛЁД' : 'И-И-ГОРЬ', CX, CY);
        ctx.restore();
      }
      ctx.restore();

      // 4. Bolts zooming down the lanes
      for (const bolt of boltsRef.current) {
        const pHead = projectLanePoint(bolt.lane + 0.5, bolt.depth, rot);
        const pTail = projectLanePoint(bolt.lane + 0.5, Math.max(0, bolt.depth - 0.08), rot);
        ctx.save();
        ctx.strokeStyle = bolt.owner === 2 ? '#38BDF8' : '#FEF08A';
        ctx.lineWidth = Math.max(2, 4.5 * (1 - bolt.depth * 0.65));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pTail.x, pTail.y);
        ctx.lineTo(pHead.x, pHead.y);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Climbing Atari Vector Enemies
      for (const e of enemiesRef.current) {
        const pt = projectLanePoint(e.lane + 0.5, e.depth, rot);
        const sz = Math.max(5, 22 * Math.pow(1 - e.depth, 1.15));
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(nowPerf * 0.004 * (e.kind === 'pulsar' ? -1.4 : 1));
        const col =
          e.kind === 'pulsar' ? '#F43F5E' : e.kind === 'spiker' ? '#34D399' : '#FB923C';
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.lineWidth = 2.2;
        if (e.kind === 'flipper') {
          // Iconic Tempest bowtie!
          ctx.beginPath();
          ctx.moveTo(-sz, -sz * 0.6);
          ctx.lineTo(sz, sz * 0.6);
          ctx.lineTo(sz, -sz * 0.6);
          ctx.lineTo(-sz, sz * 0.6);
          ctx.closePath();
          ctx.stroke();
        } else if (e.kind === 'spiker') {
          ctx.beginPath();
          ctx.moveTo(0, -sz);
          ctx.lineTo(sz * 0.8, 0);
          ctx.lineTo(0, sz);
          ctx.lineTo(-sz * 0.8, 0);
          ctx.closePath();
          ctx.stroke();
        } else {
          ctx.strokeRect(-sz * 0.75, -sz * 0.75, sz * 1.5, sz * 1.5);
          ctx.beginPath();
          ctx.arc(0, 0, sz * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 6. Player Claw Ship(s) on the Outer Rim!
      const drawClaw = (lane: number, color: string, label?: string) => {
        const lA = projectLanePoint(lane + 0.12, 0, rot);
        const lB = projectLanePoint(lane + 0.88, 0, rot);
        const tip = projectLanePoint(lane + 0.5, 0.08, rot);
        const outer = projectLanePoint(lane + 0.5, -0.055, rot);
        ctx.save();
        ctx.fillStyle = color;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = color;
          ctx.shadowBlur = 16;
        }
        ctx.beginPath();
        ctx.moveTo(lA.x, lA.y);
        ctx.lineTo(tip.x, tip.y);
        ctx.lineTo(lB.x, lB.y);
        ctx.lineTo(outer.x, outer.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (label) {
          ctx.shadowBlur = 0;
          ctx.fillStyle = color;
          ctx.font = 'bold 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(label, outer.x, outer.y - 8);
        }
        ctx.restore();
      };

      drawClaw(p1LaneRef.current, p1Col, mode === 'local2p' ? 'P1' : undefined);
      if (mode === 'local2p') {
        drawClaw(p2LaneRef.current, '#38BDF8', 'P2');
      }

      // 7. Sparks & Zapper Flash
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

      if (zapperFlashRef.current > 0.01) {
        ctx.fillStyle = `rgba(250, 204, 21, ${zapperFlashRef.current * 0.42})`;
        ctx.fillRect(0, 0, W, H);
      }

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
    fireBolt,
    spawnBurst,
    triggerShake,
    flashCallout,
    concludeMatch,
    checkWaveProgress,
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
                {mode === 'local2p' ? '2P Обод-Темпест' : playerName}
              </span>
              <span>
                Очки: <strong className="text-white">{score}</strong>
                {mode === 'local2p' && <span className="text-cyan-300 ml-2">P2: {p2Score}</span>}
              </span>
              <span>
                Волна:{' '}
                <strong className="text-emerald-300">
                  {wave}
                  {isIgorMode ? '/4' : ''}
                </strong>
                {isIgorMode && (
                  <span className="text-amber-300 ml-1.5 font-semibold">({Math.min(56, kills)}/56)</span>
                )}
              </span>
              <span>
                Заппер: <strong className="text-amber-300">⚡{zapperCharges}</strong>
              </span>
              <span>
                Жизни: <strong className="text-rose-300">{lives}</strong>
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

          {/* 3D Tempest Tube Viewport */}
          <div
            className={
              isFullscreen ? 'flex-1 min-h-0 w-full flex items-center justify-center' : 'w-full'
            }
          >
            <div
              className={`relative mx-auto aspect-[960/600] overflow-hidden select-none touch-none ${
                isFullscreen ? 'max-h-full max-w-full' : 'w-full max-w-[960px]'
              } ${shaking ? 'animate-board-shake' : ''} ${
                isAtari && !isIgorMode
                  ? 'border-2 border-[#6e553b] bg-[#060608]'
                  : 'rounded-xl border border-slate-700/80 bg-[#050812]'
              }`}
              style={
                isFullscreen
                  ? {
                      width: isIgorMode
                        ? 'min(100%, calc((100dvh - 220px) * 1.6))'
                        : 'min(100%, calc((100dvh - 110px) * 1.6))',
                    }
                  : undefined
              }
              onPointerMove={(e) => {
                if (mode === 'local2p' || playStateRef.current !== 'playing') return;
                if (e.pointerType === 'mouse' || e.buttons > 0) {
                  aimFromPointer(e.clientX, e.clientY);
                }
              }}
              onPointerDown={(e) => {
                if (mode === 'local2p' || playStateRef.current !== 'playing') return;
                if ((e.target as HTMLElement | null)?.closest('button')) return;
                aimFromPointer(e.clientX, e.clientY);
              }}
            >
              <canvas
                ref={canvasRef}
                className="w-full h-full block cursor-crosshair"
                aria-label="Туннель-Темпест 3D И-И-горя"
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
                    {isIgorMode ? 'ТЕМПЕСТ 3D · БОСС И-И-ГОРЬ' : 'ТУННЕЛЬ-ТЕМПЕСТ 3D И-И-ГОРЯ'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#e0d7ca] max-w-lg leading-relaxed">
                    {mode === 'local2p'
                      ? 'Кооп-оборона на 360°! P1: A/D · P2: ←/→. Авто-лазер бьёт в глубину 3D-колодца — жмите Пробел для Супер-Заппера!'
                      : isIgorMode
                        ? 'Цель победы над И-И-горем: отрази 4 волны вирусов (уничтожь 56 врагов) за 4 жизни! Веди корабль по ободу мышью / A-D, W — прыжок 180°, Пробел — Супер-Заппер, 1–4 — финты!'
                        : 'Вращающийся 3D вектор-колодец на 16 дорожек! Ведите корабль по кругу мышью, пальцем или A/D — авто-лазер бьёт вниз, W прыгает на 180° через край, Пробел жжёт всех Супер-Заппером!'}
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
                    Начать зачистку 3D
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
                      matchWon ? 'text-amber-300' : 'text-rose-300'
                    }`}
                  >
                    {matchWon ? 'КОЛОДЕЦ И-И-ГОРЯ ЗАЧИЩЕН!' : 'ОБОД ПРОРВАН'}
                  </div>
                  <div className="text-sm font-mono-tabular text-[#e0d6c9]">
                    Очки: {score}
                    {mode === 'local2p' ? ` · P2: ${p2Score}` : ''} · Волна: {wave}
                    {isIgorMode ? '/4' : ''}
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
                  Финты 3D-колодца И-И-горя (1–4)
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
                      <Shield className="w-3.5 h-3.5" /> [1] Щит обода
                    </span>
                    <span>25%</span>
                  </div>
                  <div className="text-[11px] text-emerald-200/75 mt-0.5">
                    Блокирует прорыв на 6.5с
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
                      <Flame className="w-3.5 h-3.5" /> [2] Тройной залп
                    </span>
                    <span>30%</span>
                  </div>
                  <div className="text-[11px] text-amber-200/75 mt-0.5">
                    Огонь сразу по 3 дорожкам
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
                      <Snowflake className="w-3.5 h-3.5" /> [3] Слоу-мо
                    </span>
                    <span>35%</span>
                  </div>
                  <div className="text-[11px] text-cyan-200/75 mt-0.5">
                    Тормоз + лёд боссу (5.5с)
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
                      <Zap className="w-3.5 h-3.5" /> [4] Супер-Заппер
                    </span>
                    <span>40%</span>
                  </div>
                  <div className="text-[11px] text-rose-200/75 mt-0.5">
                    Мгновенно сжигает всех врагов
                  </div>
                </button>
              </div>
            </div>
          )}

          {!isFullscreen && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
              <p className={mutedText}>
                Мышь / палец или A / D — вращение по кругу · W — прыжок 180° · Пробел — Супер-Заппер!
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  {...makeHoldButtonProps((down) => {
                    if (down) keysRef.current.add('KeyA');
                    else keysRef.current.delete('KeyA');
                  })}
                  className="min-w-[42px] min-h-[40px] rounded-lg border border-white/15 bg-white/5 text-white font-bold cursor-pointer"
                >
                  ↺
                </button>
                <button
                  type="button"
                  {...makeHoldButtonProps((down) => {
                    if (down) keysRef.current.add('KeyD');
                    else keysRef.current.delete('KeyD');
                  })}
                  className="min-w-[42px] min-h-[40px] rounded-lg border border-white/15 bg-white/5 text-white font-bold cursor-pointer"
                >
                  ↻
                </button>
                <button
                  type="button"
                  onClick={triggerQuantumWarp}
                  className="min-h-[40px] px-3 rounded-lg border border-cyan-500/50 bg-cyan-500/15 text-cyan-200 font-bold cursor-pointer"
                >
                  180° Прыжок
                </button>
                <button
                  type="button"
                  onClick={triggerSuperZapper}
                  className={`min-h-[40px] px-3.5 rounded-lg border font-bold cursor-pointer ${
                    zapperCharges > 0
                      ? 'bg-amber-500 border-amber-300 text-[#14100b]'
                      : 'bg-white/5 border-white/15 text-slate-400'
                  }`}
                >
                  ⚡ Заппер ({zapperCharges})
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
