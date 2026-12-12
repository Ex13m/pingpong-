import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InGameAvatarThumb } from './PlayerAvatar';
import {
  Crosshair,
  Flame,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Rocket,
  Shield,
  Shuffle,
  Snowflake,
  Square,
  Trophy,
  Wind,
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

interface CyberTowersArenaProps {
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

const VIEW_W = 960;
const VIEW_H = 570;
const WORLD_W = 2400;
const WORLD_H = 660;
const TERRAIN_STEP = 6;
const TERRAIN_LEN = Math.ceil(WORLD_W / TERRAIN_STEP) + 1;
const GRAVITY = 560;
const MECH_HALF_W = 18;
const MECH_HEIGHT = 44;

interface MechState {
  x: number;
  y: number; // feet Y
  vx: number;
  vy: number;
  facing: 1 | -1;
  aimAngle: number;
  hp: number;
  fuel: number; // 0..100 jetpack fuel
  rockets: number; // 0..4
  rocketRegen: number;
  jetpackActive: boolean;
  hoverMode: boolean;
  onGround: boolean;
  walkCycle: number;
  laserCd: number;
  rocketCd: number;
  shieldHits: number;
  overchargeUntil: number;
  jammedUntil: number;
}

interface Projectile {
  kind: 'laser' | 'rocket';
  x: number;
  y: number;
  vx: number;
  vy: number;
  owner: 1 | 2;
  damage: number;
  craterR: number;
  life: number;
  homing: boolean;
  mega: boolean;
  trail: { x: number; y: number }[];
}

interface SupplyCrate {
  x: number;
  y: number;
  vy: number;
  landed: boolean;
  kind: 'ammo' | 'repair';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  gravity?: number;
}

function generateRuggedTerrain(): number[] {
  const arr = new Array<number>(TERRAIN_LEN);
  const p1 = Math.random() * Math.PI * 2;
  const p2 = Math.random() * Math.PI * 2;
  const p3 = Math.random() * Math.PI * 2;
  for (let i = 0; i < TERRAIN_LEN; i++) {
    const x = i * TERRAIN_STEP;
    const norm = x / WORLD_W;
    // Wide rugged battlefield: twin canyons, central jagged mountain ridge, side mesas
    const macro =
      Math.sin(norm * Math.PI * 3.1 + p1) * 78 +
      Math.cos(norm * Math.PI * 7.4 + p2) * 44 +
      Math.sin(norm * Math.PI * 15.2 + p3) * 18;
    const centerPeak = Math.exp(-Math.pow((norm - 0.5) / 0.14, 2)) * 96;
    const valleyDip =
      Math.exp(-Math.pow((norm - 0.28) / 0.08, 2)) * -58 +
      Math.exp(-Math.pow((norm - 0.72) / 0.08, 2)) * -58;
    // Smooth spawn plateaus near x=260 and x=2140
    const spawnFlat = Math.min(
      1,
      Math.min(Math.abs(x - 260), Math.abs(x - (WORLD_W - 260))) / 130
    );
    const y = 475 - (macro * 0.75 + centerPeak + valleyDip) * spawnFlat;
    arr[i] = Math.max(220, Math.min(WORLD_H - 42, y));
  }
  return arr;
}

export const CyberTowersArena: React.FC<CyberTowersArenaProps> = ({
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
  const isIgorMode = mode === 'cpu' && cpuDifficulty === 'iigor';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { containerRef, isFullscreen, toggleFullscreen, exitFullscreen } =
    useArcadeFullscreen();
  const isFullscreenRef = useRef(isFullscreen);
  isFullscreenRef.current = isFullscreen;

  const [playState, setPlayState] = useState<PlayState>('idle');
  const [scores, setScores] = useState({ p1: 0, p2: 0 });
  const [winnerText, setWinnerText] = useState('');
  const [callout, setCallout] = useState('');
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [countdownText, setCountdownText] = useState('');
  const [hoverJetpackUi, setHoverJetpackUi] = useState(false);

  const playStateRef = useRef<PlayState>('idle');
  const scoresRef = useRef({ p1: 0, p2: 0 });
  const themeRef = useRef(theme);
  const modernDesignRef = useRef(modernDesign);
  const winScoreRef = useRef(winScore);
  const modeRef = useRef(mode);
  const difficultyRef = useRef(cpuDifficulty);
  const playerNameRef = useRef(playerName);
  const resultRecordedRef = useRef(false);

  themeRef.current = theme;
  modernDesignRef.current = modernDesign;
  winScoreRef.current = winScore;
  modeRef.current = mode;
  difficultyRef.current = cpuDifficulty;
  playerNameRef.current = playerName;

  const keysRef = useRef<Set<string>>(new Set());
  const terrainRef = useRef<number[]>(generateRuggedTerrain());
  const p1Ref = useRef<MechState>({
    x: 260,
    y: 450,
    vx: 0,
    vy: 0,
    facing: 1,
    aimAngle: -0.18,
    hp: 100,
    fuel: 100,
    rockets: 4,
    rocketRegen: 0,
    jetpackActive: false,
    hoverMode: false,
    onGround: true,
    walkCycle: 0,
    laserCd: 0,
    rocketCd: 0,
    shieldHits: 0,
    overchargeUntil: 0,
    jammedUntil: 0,
  });
  const p2Ref = useRef<MechState>({
    x: WORLD_W - 260,
    y: 450,
    vx: 0,
    vy: 0,
    facing: -1,
    aimAngle: Math.PI + 0.18,
    hp: 100,
    fuel: 100,
    rockets: 4,
    rocketRegen: 0,
    jetpackActive: false,
    hoverMode: false,
    onGround: true,
    walkCycle: 0,
    laserCd: 0,
    rocketCd: 0,
    shieldHits: 0,
    overchargeUntil: 0,
    jammedUntil: 0,
  });

  const projectilesRef = useRef<Projectile[]>([]);
  const cratesRef = useRef<SupplyCrate[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const cameraRef = useRef({ x: 0, y: 40, zoom: 1, shake: 0 });
  const pointerRef = useRef<{
    active: boolean;
    screenX: number;
    screenY: number;
    lmbDown: boolean;
    rmbDown: boolean;
  }>({ active: false, screenX: VIEW_W * 0.65, screenY: VIEW_H * 0.45, lmbDown: false, rmbDown: false });

  const shotsRef = useRef(0);
  const energyRef = useRef(100);
  const roundPauseUntilRef = useRef(0);
  const nextCrateAtRef = useRef(0);
  const nextCheatAtRef = useRef(0);
  const aiBrainRef = useRef({ dir: -1, changeDirAt: 0, jetUntil: 0 });

  const nanoArtImgRef = useRef<HTMLImageElement | null>(null);
  const nanoArtUrlRef = useRef<string | undefined>(undefined);
  const calloutTimerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const url = modernDesign.artworkUrl;
    if (theme === 'nano' && url && url !== nanoArtUrlRef.current) {
      nanoArtUrlRef.current = url;
      const img = new Image();
      img.src = url;
      img.onload = () => {
        nanoArtImgRef.current = img;
      };
    }
  }, [theme, modernDesign.artworkUrl]);

  const flashCallout = useCallback((msg: string, isBoss = false) => {
    setCallout(msg);
    if (calloutTimerRef.current) window.clearTimeout(calloutTimerRef.current);
    calloutTimerRef.current = window.setTimeout(
      () => setCallout(''),
      isBoss ? 2400 : 1600
    );
  }, []);

  const spawnBurst = useCallback(
    (x: number, y: number, color: string, count = 16, speed = 220, grav = 320) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 40 + Math.random() * speed;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 30,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          color,
          size: 2.5 + Math.random() * 4.5,
          gravity: grav,
        });
      }
    },
    []
  );

  const terrainYAt = useCallback((x: number): number => {
    const clampedX = Math.max(0, Math.min(WORLD_W, x));
    const exact = clampedX / TERRAIN_STEP;
    const idx = Math.floor(exact);
    const frac = exact - idx;
    const arr = terrainRef.current;
    const a = arr[Math.max(0, Math.min(TERRAIN_LEN - 1, idx))] ?? 470;
    const b = arr[Math.max(0, Math.min(TERRAIN_LEN - 1, idx + 1))] ?? a;
    return a + (b - a) * frac;
  }, []);

  const carveCrater = useCallback((cx: number, cy: number, r: number) => {
    const arr = terrainRef.current;
    const startIdx = Math.max(0, Math.floor((cx - r) / TERRAIN_STEP));
    const endIdx = Math.min(TERRAIN_LEN - 1, Math.ceil((cx + r) / TERRAIN_STEP));
    for (let i = startIdx; i <= endIdx; i++) {
      const x = i * TERRAIN_STEP;
      const dx = x - cx;
      if (Math.abs(dx) < r) {
        const dy = Math.sqrt(r * r - dx * dx);
        const craterFloor = cy + dy * 0.85;
        if (craterFloor > arr[i]) {
          arr[i] = Math.min(WORLD_H - 22, craterFloor);
        }
      }
    }
  }, []);

  const resetRound = useCallback(() => {
    terrainRef.current = generateRuggedTerrain();
    projectilesRef.current = [];
    cratesRef.current = [];
    particlesRef.current = [];
    const p1x = 260;
    const p2x = WORLD_W - 260;
    p1Ref.current = {
      x: p1x,
      y: terrainYAt(p1x),
      vx: 0,
      vy: 0,
      facing: 1,
      aimAngle: -0.15,
      hp: 100,
      fuel: 100,
      rockets: 4,
      rocketRegen: 0,
      jetpackActive: false,
      hoverMode: hoverJetpackUi,
      onGround: true,
      walkCycle: 0,
      laserCd: 0,
      rocketCd: 0,
      shieldHits: 0,
      overchargeUntil: 0,
      jammedUntil: 0,
    };
    p2Ref.current = {
      x: p2x,
      y: terrainYAt(p2x),
      vx: 0,
      vy: 0,
      facing: -1,
      aimAngle: Math.PI + 0.15,
      hp: 100,
      fuel: 100,
      rockets: 4,
      rocketRegen: 0,
      jetpackActive: false,
      hoverMode: false,
      onGround: true,
      walkCycle: 0,
      laserCd: 0,
      rocketCd: 0,
      shieldHits: 0,
      overchargeUntil: 0,
      jammedUntil: 0,
    };
    cameraRef.current = {
      x: Math.max(0, p1x - VIEW_W * 0.35),
      y: 55,
      zoom: modeRef.current === 'local2p' ? 0.45 : 1,
      shake: 0,
    };
    const now = performance.now();
    nextCrateAtRef.current = now + 7500;
    nextCheatAtRef.current = now + 7500;
    aiBrainRef.current = { dir: -1, changeDirAt: now + 1500, jetUntil: 0 };
  }, [hoverJetpackUi, terrainYAt]);

  const fireLaser = useCallback(
    (who: 1 | 2) => {
      if (playStateRef.current !== 'playing') return;
      const now = performance.now();
      const m = who === 1 ? p1Ref.current : p2Ref.current;
      if (now < m.jammedUntil || m.laserCd > 0) return;
      const isOver = now < m.overchargeUntil;
      m.laserCd = isOver ? 0.14 : 0.24;

      const gunX = m.x + Math.cos(m.aimAngle) * 26;
      const gunY = m.y - 28 + Math.sin(m.aimAngle) * 26;
      const speed = isOver ? 980 : 840;
      projectilesRef.current.push({
        kind: 'laser',
        x: gunX,
        y: gunY,
        vx: Math.cos(m.aimAngle) * speed,
        vy: Math.sin(m.aimAngle) * speed,
        owner: who,
        damage: isOver ? 18 : 13,
        craterR: 12,
        life: 1.6,
        homing: false,
        mega: isOver,
        trail: [{ x: gunX, y: gunY }],
      });
      shotsRef.current += 1;
      soundEngine.playShoot(true);
      spawnBurst(gunX, gunY, who === 1 ? '#fde047' : '#38bdf8', 5, 110, 60);
    },
    [spawnBurst]
  );

  const fireRocket = useCallback(
    (who: 1 | 2, volley = false) => {
      if (playStateRef.current !== 'playing') return;
      // Rockets are exclusive to Boss I-I-Gor mode
      if (!(modeRef.current === 'cpu' && difficultyRef.current === 'iigor')) return;
      const now = performance.now();
      const m = who === 1 ? p1Ref.current : p2Ref.current;
      if (!volley && (now < m.jammedUntil || m.rocketCd > 0 || m.rockets <= 0)) return;
      if (!volley) {
        m.rockets = Math.max(0, m.rockets - 1);
        m.rocketCd = 0.62;
      }

      const podX = m.x + Math.cos(m.aimAngle) * 20;
      const podY = m.y - 36 + Math.sin(m.aimAngle) * 14;
      const angles = volley ? [m.aimAngle - 0.18, m.aimAngle, m.aimAngle + 0.18] : [m.aimAngle];

      for (const a of angles) {
        projectilesRef.current.push({
          kind: 'rocket',
          x: podX,
          y: podY,
          vx: Math.cos(a) * (volley ? 520 : 480) + m.vx * 0.25,
          vy: Math.sin(a) * (volley ? 520 : 480) - 30,
          owner: who,
          damage: volley ? 24 : 32,
          craterR: volley ? 38 : 46,
          life: 3.4,
          homing: true,
          mega: volley,
          trail: [{ x: podX, y: podY }],
        });
      }
      shotsRef.current += 1;
      soundEngine.playExplosion(false);
      spawnBurst(podX, podY, '#fb923c', 10, 150, 100);
    },
    [spawnBurst]
  );

  const toggleHoverMode = useCallback(() => {
    blurActiveButton();
    setHoverJetpackUi((prev) => {
      const next = !prev;
      p1Ref.current.hoverMode = next;
      soundEngine.playPowerup();
      flashCallout(next ? '🚀 РЕЖИМ РАНЦА: АВТО-ПОЛЁТ ВКЛ!' : '🚀 РЕЖИМ РАНЦА: РУЧНОЙ (УДЕРЖ. W)');
      return next;
    });
  }, [flashCallout]);

  const triggerTrick = useCallback(
    (slot: 1 | 2 | 3 | 4) => {
      if (!isIgorMode || playStateRef.current !== 'playing') return;
      const costs: Record<1 | 2 | 3 | 4, number> = { 1: 35, 2: 35, 3: 45, 4: 40 };
      const cost = costs[slot];
      if (energyRef.current < cost) {
        flashCallout(`НУЖНО ${cost}% ЭНЕРГИИ`);
        return;
      }
      energyRef.current = Math.max(0, energyRef.current - cost);
      setTrickEnergy(Math.round(energyRef.current));
      const now = performance.now();

      if (slot === 1) {
        fireRocket(1, true);
        soundEngine.playTrickSfx('smash');
        flashCallout('🚀 ВЕЕРНЫЙ ЗАЛП x3 РАКЕТ!', true);
      } else if (slot === 2) {
        p1Ref.current.shieldHits = 3;
        soundEngine.playTrickSfx('shield');
        flashCallout('🛡 ЭНЕРГОБРОНЯ МЕХА (+3 ХИТА)!', true);
      } else if (slot === 3) {
        p2Ref.current.jammedUntil = now + 3800;
        p2Ref.current.fuel = Math.max(0, p2Ref.current.fuel - 55);
        soundEngine.playTrickSfx('freeze');
        flashCallout('❄ ЭМИ-УДАР: МЕХ И-И-ГОРЯ ОБЕЗДВИЖЕН!', true);
      } else {
        p1Ref.current.fuel = 100;
        p1Ref.current.rockets = 4;
        p1Ref.current.overchargeUntil = now + 4500;
        soundEngine.playTrickSfx('intercept');
        flashCallout('⚡ ФОРСАЖ РАНЦА + ГИПЕР-ЛАЗЕР (4.5с)!', true);
      }
    },
    [fireRocket, flashCallout, isIgorMode]
  );

  const finishMatch = useCallback(
    (playerWon: boolean) => {
      playStateRef.current = 'gameover';
      setPlayState('gameover');
      const isBoss = modeRef.current === 'cpu' && difficultyRef.current === 'iigor';
      if (modeRef.current === 'local2p') {
        setWinnerText(playerWon ? 'ПОБЕДИЛ МЕХ ИГРОКА 1!' : 'ПОБЕДИЛ МЕХ ИГРОКА 2!');
      } else if (playerWon) {
        setWinnerText(isBoss ? 'ТИТАН-МЕХ И-И-ГОРЯ ПОВЕРЖЕН!' : 'ПОБЕДА В БИТВЕ МЕХОВ!');
      } else {
        setWinnerText(isBoss ? 'МЕХ И-И-ГОРЯ РАЗГРОМИЛ ТЕБЯ!' : 'ВАШ МЕХ УНИЧТОЖЕН!');
      }
      if (playerWon) {
        soundEngine.playVictory();
        if (isBoss) soundEngine.speakRussian('Мой боевой мех горит! Это невозможно!');
      } else {
        soundEngine.playGameOver();
        if (isBoss) soundEngine.speakRussian('Ракеты и ранец И-И-горя непобедимы!');
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode: modeRef.current,
          cpuDifficulty: difficultyRef.current,
          won: playerWon,
          maxRally: Math.max(shotsRef.current, 1),
          playerScore: scoresRef.current.p1,
          opponentScore: scoresRef.current.p2,
        });
      }
    },
    [onRecordResult]
  );

  const startMatch = useCallback(() => {
    blurActiveButton();
    soundEngine.unlock();
    soundEngine.startMusic();
    if (countdownTimerRef.current) window.clearTimeout(countdownTimerRef.current);
    resultRecordedRef.current = false;
    scoresRef.current = { p1: 0, p2: 0 };
    shotsRef.current = 0;
    setScores({ p1: 0, p2: 0 });
    setWinnerText('');
    energyRef.current = 100;
    setTrickEnergy(100);
    resetRound();
    onRematchStart?.();

    playStateRef.current = 'countdown';
    setPlayState('countdown');
    setCountdownText('3');
    soundEngine.playCountdownBeep(false);
    countdownTimerRef.current = window.setTimeout(() => {
      setCountdownText('2');
      soundEngine.playCountdownBeep(false);
      countdownTimerRef.current = window.setTimeout(() => {
        setCountdownText('1');
        soundEngine.playCountdownBeep(false);
        countdownTimerRef.current = window.setTimeout(() => {
          setCountdownText('');
          playStateRef.current = 'playing';
          setPlayState('playing');
          soundEngine.playCountdownBeep(true);
          if (modeRef.current === 'cpu' && difficultyRef.current === 'iigor') {
            soundEngine.speakRussian('Боевые мехи на взлёт! Ракеты и лазеры к бою!');
          }
        }, 550);
      }, 550);
    }, 550);
  }, [onRematchStart, resetRound]);

  const togglePause = useCallback(() => {
    blurActiveButton();
    if (playStateRef.current === 'playing') {
      playStateRef.current = 'paused';
      setPlayState('paused');
    } else if (playStateRef.current === 'paused') {
      playStateRef.current = 'playing';
      setPlayState('playing');
    }
  }, []);

  const stopGame = useCallback(() => {
    blurActiveButton();
    if (countdownTimerRef.current) window.clearTimeout(countdownTimerRef.current);
    setCountdownText('');
    playStateRef.current = 'idle';
    setPlayState('idle');
    scoresRef.current = { p1: 0, p2: 0 };
    setScores({ p1: 0, p2: 0 });
    resetRound();
  }, [resetRound]);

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
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (playStateRef.current === 'idle' || playStateRef.current === 'gameover') {
        if (e.code === 'Space' || e.code === 'Enter') startMatch();
        return;
      }
      if (playStateRef.current !== 'playing') return;

      keysRef.current.add(e.code);

      if (e.code === 'KeyQ') {
        toggleHoverMode();
      }
      if (e.code === 'Space') fireLaser(1);
      if (e.code === 'KeyE' || e.code === 'ShiftLeft') fireRocket(1);

      if (modeRef.current === 'local2p') {
        if (e.code === 'Enter' || e.code === 'NumpadEnter') fireLaser(2);
        if (e.code === 'ShiftRight' || e.code === 'ControlRight' || e.code === 'Numpad0') {
          fireRocket(2);
        }
      }
      if (isIgorMode) {
        if (e.code === 'Digit1') triggerTrick(1);
        if (e.code === 'Digit2') triggerTrick(2);
        if (e.code === 'Digit3') triggerTrick(3);
        if (e.code === 'Digit4') triggerTrick(4);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    exitFullscreen,
    fireLaser,
    fireRocket,
    isIgorMode,
    startMatch,
    toggleFullscreen,
    toggleHoverMode,
    togglePause,
    triggerTrick,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();

    const updateMechPhysics = (
      m: MechState,
      moveDir: number,
      jetPressed: boolean,
      dt: number,
      now: number
    ) => {
      const jammed = now < m.jammedUntil;
      const isOver = now < m.overchargeUntil;
      m.laserCd = Math.max(0, m.laserCd - dt);
      m.rocketCd = Math.max(0, m.rocketCd - dt);

      // Recharge rockets over time
      if (m.rockets < 4) {
        m.rocketRegen += dt * (isOver ? 1.0 : 0.45);
        if (m.rocketRegen >= 1) {
          m.rocketRegen = 0;
          m.rockets = Math.min(4, m.rockets + 1);
        }
      }

      const maxRun = isOver ? 350 : 275;
      if (!jammed && moveDir !== 0) {
        m.vx += moveDir * (m.onGround ? 1450 : 880) * dt;
        m.vx = Math.max(-maxRun, Math.min(maxRun, m.vx));
        if (!pointerRef.current.active || m !== p1Ref.current) {
          m.facing = moveDir > 0 ? 1 : -1;
        }
      } else {
        m.vx *= m.onGround ? Math.pow(0.001, dt) : Math.pow(0.25, dt);
      }

      // Jetpack flight & hover mode
      const wantJet = !jammed && (jetPressed || (m.hoverMode && !m.onGround));
      if (wantJet && m.fuel > 2) {
        m.jetpackActive = true;
        const thrust = jetPressed ? (isOver ? 1280 : 1040) : 575; // hover cancels gravity!
        m.vy -= thrust * dt;
        m.vy = Math.max(-340, m.vy);
        m.fuel = Math.max(0, m.fuel - (jetPressed ? 26 : 11) * dt);
        m.onGround = false;

        // Jetpack exhaust plasma flames
        if (Math.random() < 0.78) {
          particlesRef.current.push({
            x: m.x - m.facing * 10 + (Math.random() - 0.5) * 6,
            y: m.y - 14,
            vx: -m.vx * 0.2 + (Math.random() - 0.5) * 55,
            vy: 140 + Math.random() * 120,
            life: 0.22 + Math.random() * 0.14,
            maxLife: 0.36,
            color: isOver ? '#38bdf8' : Math.random() < 0.5 ? '#fbbf24' : '#f97316',
            size: 3.5 + Math.random() * 3,
            gravity: 40,
          });
        }
      } else {
        m.jetpackActive = false;
        const recharge = m.onGround ? 38 : 7;
        m.fuel = Math.min(100, m.fuel + recharge * dt);
      }

      // Apply gravity
      m.vy += GRAVITY * dt;
      m.vy = Math.min(540, m.vy);

      // Horizontal step + terrain slope handling
      const nextX = Math.max(42, Math.min(WORLD_W - 42, m.x + m.vx * dt));
      const curGround = terrainYAt(m.x);
      const nextGround = terrainYAt(nextX);
      const climbDelta = curGround - nextGround; // positive when going uphill

      if (m.onGround && climbDelta > 26 && !m.jetpackActive) {
        // Steep cliff: slow down and encourage jetpack boost
        m.vx *= 0.35;
      } else {
        m.x = nextX;
      }

      m.y += m.vy * dt;
      const groundHere = terrainYAt(m.x);

      // Ceiling & ground collision
      if (m.y < 60) {
        m.y = 60;
        m.vy = Math.max(0, m.vy);
      }
      if (m.y >= groundHere) {
        m.y = groundHere;
        m.vy = 0;
        m.onGround = true;
      } else if (m.onGround && groundHere - m.y < 14 && !m.jetpackActive) {
        // Stick smoothly when running downhill
        m.y = groundHere;
        m.vy = 0;
      } else {
        m.onGround = false;
      }

      if (m.onGround && Math.abs(m.vx) > 25) {
        m.walkCycle += dt * Math.abs(m.vx) * 0.045;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;
      const curTheme = themeRef.current;
      const curDesign = modernDesignRef.current;
      const playing = playStateRef.current === 'playing';
      const paused = now < roundPauseUntilRef.current;

      const p1 = p1Ref.current;
      const p2 = p2Ref.current;
      const cam = cameraRef.current;

      if (playing && !paused) {
        const keys = keysRef.current;
        const is2p = modeRef.current === 'local2p';

        // Boss I-I-Gor Energy & Cheats
        if (modeRef.current === 'cpu' && difficultyRef.current === 'iigor') {
          energyRef.current = Math.min(100, energyRef.current + dt * 9);
          if (Math.floor(now / 150) !== Math.floor((now - dt * 1000) / 150)) {
            setTrickEnergy(Math.round(energyRef.current));
          }
          if (now >= nextCheatAtRef.current) {
            nextCheatAtRef.current = now + 8000 + Math.random() * 4000;
            const roll = Math.floor(Math.random() * 3);
            soundEngine.playTrickSfx('cheat');
            if (roll === 0) {
              fireRocket(2, true);
              flashCallout('И-И-ГОРЬ: РОЙ МИКРО-РАКЕТ x3!', true);
            } else if (roll === 1) {
              p2.shieldHits = 2;
              p2.fuel = 100;
              flashCallout('И-И-ГОРЬ: РЕАКТИВНЫЙ ЩИТ ТИТАНА!', true);
            } else {
              p2.overchargeUntil = now + 3600;
              p2.vy = -310;
              flashCallout('И-И-ГОРЬ: НЕБЕСНЫЙ ГИПЕР-ЛАЗЕР!', true);
            }
          }
        }

        // Spawn Parachute Supply Crates on the rugged mountains
        const rocketsUnlocked = modeRef.current === 'cpu' && difficultyRef.current === 'iigor';
        if (now >= nextCrateAtRef.current && cratesRef.current.length < 2) {
          nextCrateAtRef.current = now + 11500 + Math.random() * 5000;
          cratesRef.current.push({
            x: 360 + Math.random() * (WORLD_W - 720),
            y: 40,
            vy: 65,
            landed: false,
            kind: rocketsUnlocked && Math.random() < 0.5 ? 'ammo' : 'repair',
          });
        }

        // --- P1 Controls (Keyboard + Native Mouse Aim/Fire) ---
        let p1Dir = 0;
        if (keys.has('KeyA') || (!is2p && keys.has('ArrowLeft'))) p1Dir -= 1;
        if (keys.has('KeyD') || (!is2p && keys.has('ArrowRight'))) p1Dir += 1;
        const p1Jet =
          keys.has('KeyW') ||
          keys.has('KeyC') ||
          (!is2p && keys.has('ArrowUp')) ||
          (!is2p && !rocketsUnlocked && pointerRef.current.rmbDown);

        updateMechPhysics(p1, p1Dir, p1Jet, dt, now);

        // Aim P1 with mouse cursor (in 1P) or keyboard
        if (!is2p && pointerRef.current.active) {
          const worldMouseX = cam.x + pointerRef.current.screenX / cam.zoom;
          const worldMouseY = cam.y + pointerRef.current.screenY / cam.zoom;
          const dx = worldMouseX - p1.x;
          const dy = worldMouseY - (p1.y - 28);
          p1.aimAngle = Math.atan2(dy, dx);
          p1.facing = dx >= 0 ? 1 : -1;
        } else {
          // Aim toward opponent or pitch up/down with S
          const targetDx = p2.x - p1.x;
          const targetDy = p2.y - 28 - (p1.y - 28);
          const autoAngle = Math.atan2(targetDy, targetDx);
          if (p1Dir !== 0) {
            p1.aimAngle = p1Dir > 0 ? -0.14 : Math.PI + 0.14;
          } else {
            p1.aimAngle = autoAngle;
            p1.facing = targetDx >= 0 ? 1 : -1;
          }
        }

        if (keys.has('Space') || (!is2p && pointerRef.current.lmbDown)) {
          fireLaser(1);
        }
        if (keys.has('KeyE') || keys.has('ShiftLeft')) {
          fireRocket(1);
        }

        // --- P2 / Combat AI Mech ---
        if (is2p) {
          let p2Dir = 0;
          if (keys.has('ArrowLeft')) p2Dir -= 1;
          if (keys.has('ArrowRight')) p2Dir += 1;
          const p2Jet = keys.has('ArrowUp');
          updateMechPhysics(p2, p2Dir, p2Jet, dt, now);

          const dx = p1.x - p2.x;
          const dy = p1.y - 28 - (p2.y - 28);
          p2.aimAngle = Math.atan2(dy, dx);
          if (p2Dir !== 0) p2.facing = p2Dir > 0 ? 1 : -1;
          else p2.facing = dx >= 0 ? 1 : -1;

          if (keys.has('Enter') || keys.has('NumpadEnter')) fireLaser(2);
        } else {
          const brain = aiBrainRef.current;
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dist = Math.hypot(dx, dy);
          const skill =
            difficultyRef.current === 'easy'
              ? 0.48
              : difficultyRef.current === 'pro'
                ? 0.72
                : difficultyRef.current === 'master'
                  ? 0.88
                  : 0.96;

          if (now >= brain.changeDirAt) {
            brain.changeDirAt = now + 900 + Math.random() * 1400;
            if (dist > 620) brain.dir = dx > 0 ? 1 : -1;
            else if (dist < 220) brain.dir = dx > 0 ? -1 : 1;
            else brain.dir = Math.random() < 0.5 ? 1 : -1;
          }

          // Check terrain ahead — ignite jetpack to leap ridges or dodge rockets!
          const aheadGround = terrainYAt(p2.x + brain.dir * 45);
          const cliffAhead = terrainYAt(p2.x) - aheadGround > 20;
          const incomingRocket = projectilesRef.current.some(
            (pr) =>
              pr.owner === 1 &&
              pr.kind === 'rocket' &&
              Math.hypot(pr.x - p2.x, pr.y - (p2.y - 24)) < 170
          );
          if ((cliffAhead || incomingRocket || (dy < -90 && dist < 560)) && p2.fuel > 25) {
            brain.jetUntil = Math.max(brain.jetUntil, now + 520);
          }

          const aiJet = now < brain.jetUntil && p2.fuel > 12;
          updateMechPhysics(p2, brain.dir, aiJet, dt, now);

          // Lead target accurately according to skill
          const leadT = Math.min(0.6, dist / 900) * skill;
          const aimX = p1.x + p1.vx * leadT;
          const aimY = p1.y - 26 + p1.vy * leadT * 0.5;
          const spread = (1 - skill) * 0.24;
          p2.aimAngle = Math.atan2(aimY - (p2.y - 28), aimX - p2.x) + (Math.random() - 0.5) * spread;
          p2.facing = aimX >= p2.x ? 1 : -1;

          // Shoot laser when line-of-sight is clear, or arc rockets over hills!
          if (dist < 880 && Math.random() < dt * (1.8 + skill * 2.6)) {
            fireLaser(2);
          }
          if (p2.rockets > 0 && dist < 1100 && Math.random() < dt * (0.45 + skill * 0.85)) {
            fireRocket(2);
          }
        }

        // --- Supply Crates Physics & Pickup ---
        for (let i = cratesRef.current.length - 1; i >= 0; i--) {
          const cr = cratesRef.current[i];
          if (!cr.landed) {
            cr.y += cr.vy * dt;
            const gy = terrainYAt(cr.x);
            if (cr.y >= gy - 10) {
              cr.y = gy - 10;
              cr.landed = true;
            }
          }
          let picked = false;
          for (const [idx, m] of [
            [1, p1],
            [2, p2],
          ] as const) {
            if (Math.hypot(cr.x - m.x, cr.y - (m.y - 22)) < 34) {
              if (cr.kind === 'repair') {
                m.hp = Math.min(100, m.hp + 25);
                m.fuel = 100;
                if (idx === 1) flashCallout('💚 РЕМКОМПЛЕКТ: +25 HP И ПОЛНЫЙ РАНЕЦ!');
              } else {
                m.rockets = 4;
                m.fuel = 100;
                if (idx === 1) flashCallout('🚀 БОЕКОМПЛЕКТ: 4 РАКЕТЫ + ТОПЛИВО!');
              }
              soundEngine.playPowerup();
              spawnBurst(cr.x, cr.y, cr.kind === 'repair' ? '#4ade80' : '#fbbf24', 14, 160, 80);
              cratesRef.current.splice(i, 1);
              picked = true;
              break;
            }
          }
          if (picked) continue;
        }

        // --- Projectiles (Lasers & Homing Rockets) ---
        for (let i = projectilesRef.current.length - 1; i >= 0; i--) {
          const pr = projectilesRef.current[i];
          pr.life -= dt;
          if (pr.life <= 0 || pr.x < -30 || pr.x > WORLD_W + 30 || pr.y > WORLD_H + 40) {
            projectilesRef.current.splice(i, 1);
            continue;
          }

          if (pr.kind === 'rocket') {
            pr.vy += GRAVITY * 0.28 * dt;
            // Subtle heat-seeking turn toward opponent mech
            if (pr.homing) {
              const target = pr.owner === 1 ? p2 : p1;
              const tx = target.x;
              const ty = target.y - 26;
              const desired = Math.atan2(ty - pr.y, tx - pr.x);
              const cur = Math.atan2(pr.vy, pr.vx);
              let diff = desired - cur;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              const speed = Math.min(620, Math.hypot(pr.vx, pr.vy) + 140 * dt);
              const nextA = cur + Math.max(-1.6 * dt, Math.min(1.6 * dt, diff));
              pr.vx = Math.cos(nextA) * speed;
              pr.vy = Math.sin(nextA) * speed;
            }
            if (Math.random() < 0.7) {
              particlesRef.current.push({
                x: pr.x,
                y: pr.y,
                vx: (Math.random() - 0.5) * 28,
                vy: (Math.random() - 0.5) * 28,
                life: 0.3,
                maxLife: 0.3,
                color: Math.random() < 0.4 ? '#fb923c' : '#94a3b8',
                size: 3 + Math.random() * 2.5,
                gravity: -20,
              });
            }
          }

          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;
          pr.trail.push({ x: pr.x, y: pr.y });
          if (pr.trail.length > (pr.kind === 'laser' ? 8 : 14)) pr.trail.shift();

          // Hit Mech check
          let hitMech = false;
          for (const [targetIdx, target] of [
            [1, p1],
            [2, p2],
          ] as const) {
            if (pr.owner === targetIdx) continue;
            if (
              Math.abs(pr.x - target.x) < MECH_HALF_W + 9 &&
              pr.y >= target.y - MECH_HEIGHT - 6 &&
              pr.y <= target.y + 4
            ) {
              if (target.shieldHits > 0) {
                target.shieldHits -= 1;
                soundEngine.playTrickSfx('shield');
                spawnBurst(target.x, target.y - 24, '#34d399', 16, 190, 120);
                flashCallout('🛡 ЭНЕРГОБРОНЯ ОТРАЗИЛА УДАР!');
              } else {
                target.hp = Math.max(0, target.hp - pr.damage);
                target.vx += Math.sign(pr.vx) * (pr.kind === 'rocket' ? 180 : 65);
                if (pr.kind === 'rocket') target.vy -= 130;
                cam.shake = Math.max(cam.shake, pr.kind === 'rocket' ? 11 : 4);
                soundEngine.playExplosion(pr.kind === 'rocket');
                spawnBurst(
                  pr.x,
                  pr.y,
                  pr.kind === 'rocket' ? '#f97316' : '#38bdf8',
                  pr.kind === 'rocket' ? 24 : 10,
                  250,
                  260
                );
              }
              projectilesRef.current.splice(i, 1);
              hitMech = true;
              break;
            }
          }

          if (hitMech) {
            if (p1.hp <= 0 || p2.hp <= 0) {
              const p1Won = p2.hp <= 0;
              const loser = p1Won ? p2 : p1;
              spawnBurst(loser.x, loser.y - 24, '#f43f5e', 42, 340, 280);
              spawnBurst(loser.x, loser.y - 24, '#fde047', 26, 260, 220);
              cam.shake = 18;
              soundEngine.playExplosion(true);
              if (p1Won) {
                scoresRef.current.p1 += 1;
                soundEngine.playScore(true);
              } else {
                scoresRef.current.p2 += 1;
                soundEngine.playScore(false);
              }
              setScores({ ...scoresRef.current });
              if (scoresRef.current.p1 >= winScoreRef.current) finishMatch(true);
              else if (scoresRef.current.p2 >= winScoreRef.current) finishMatch(false);
              else {
                roundPauseUntilRef.current = now + 1150;
                window.setTimeout(() => {
                  if (playStateRef.current === 'playing') resetRound();
                }, 1050);
              }
            }
            continue;
          }

          // Terrain impact + splash damage
          const gy = terrainYAt(pr.x);
          if (pr.y >= gy) {
            carveCrater(pr.x, gy, pr.craterR);
            if (pr.kind === 'rocket') {
              cam.shake = Math.max(cam.shake, 9);
              soundEngine.playExplosion(pr.mega);
              spawnBurst(pr.x, gy, '#fb923c', 22, 240, 280);
              for (const m of [p1, p2]) {
                const d = Math.hypot(pr.x - m.x, gy - (m.y - 20));
                if (d < pr.craterR + 30 && m.shieldHits === 0) {
                  const splash = Math.round(pr.damage * 0.48 * (1 - d / (pr.craterR + 34)));
                  if (splash > 0) m.hp = Math.max(0, m.hp - splash);
                }
              }
            } else {
              spawnBurst(pr.x, gy, '#fde047', 6, 120, 140);
            }
            projectilesRef.current.splice(i, 1);
          }
        }
      }

      // Particles update
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const pt = particlesRef.current[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += (pt.gravity ?? 260) * dt;
        pt.life -= dt;
        if (pt.life <= 0) particlesRef.current.splice(i, 1);
      }

      // --- Dynamic Smart Camera ---
      if (modeRef.current === 'local2p') {
        const midX = (p1.x + p2.x) * 0.5;
        const midY = (p1.y + p2.y) * 0.5 - 35;
        const spanX = Math.abs(p1.x - p2.x) + 380;
        const targetZoom = Math.max(VIEW_W / WORLD_W, Math.min(0.95, VIEW_W / spanX));
        cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 4.5);
        const visW = VIEW_W / cam.zoom;
        const visH = VIEW_H / cam.zoom;
        const targetX = Math.max(0, Math.min(WORLD_W - visW, midX - visW * 0.5));
        const targetY = Math.max(0, Math.min(WORLD_H - visH, midY - visH * 0.55));
        cam.x += (targetX - cam.x) * Math.min(1, dt * 6);
        cam.y += (targetY - cam.y) * Math.min(1, dt * 6);
      } else {
        cam.zoom += (1 - cam.zoom) * Math.min(1, dt * 5);
        const lookAhead = Math.cos(p1.aimAngle) * 145;
        const targetX = Math.max(0, Math.min(WORLD_W - VIEW_W, p1.x + lookAhead - VIEW_W * 0.5));
        const targetY = Math.max(0, Math.min(WORLD_H - VIEW_H, p1.y - VIEW_H * 0.62));
        cam.x += (targetX - cam.x) * Math.min(1, dt * 5.5);
        cam.y += (targetY - cam.y) * Math.min(1, dt * 5.5);
      }
      cam.shake = Math.max(0, cam.shake - dt * 28);
      const shakeX = (Math.random() - 0.5) * cam.shake;
      const shakeY = (Math.random() - 0.5) * cam.shake;

      // === RENDER SCENE ===
      if (curTheme === 'atari') {
        ctx.fillStyle = '#07090f';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      } else if (curTheme === 'nano' && nanoArtImgRef.current) {
        ctx.drawImage(nanoArtImgRef.current, 0, 0, VIEW_W, VIEW_H);
        ctx.fillStyle = 'rgba(5, 8, 18, 0.42)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      } else {
        drawModernCourtBackground(
          ctx,
          VIEW_W,
          VIEW_H,
          curDesign,
          modeRef.current === 'cpu' && difficultyRef.current === 'iigor',
          now,
          false
        );
      }

      // Parallax Distant Mountain Range Silhouette
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, VIEW_H);
      const parOffset = cam.x * 0.22;
      for (let sx = 0; sx <= VIEW_W + 40; sx += 40) {
        const wx = sx + parOffset;
        const mh =
          230 +
          Math.sin(wx * 0.0042) * 58 +
          Math.cos(wx * 0.011) * 28;
        ctx.lineTo(sx, mh);
      }
      ctx.lineTo(VIEW_W, VIEW_H);
      ctx.closePath();
      ctx.fillStyle =
        curTheme === 'atari' ? 'rgba(64, 47, 28, 0.35)' : 'rgba(15, 23, 42, 0.45)';
      ctx.fill();
      ctx.restore();

      // World-Space Camera Transform
      ctx.save();
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x + shakeX, -cam.y + shakeY);

      // Draw Rugged Destructible Terrain
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, WORLD_H + 80);
      for (let i = 0; i < TERRAIN_LEN; i++) {
        ctx.lineTo(i * TERRAIN_STEP, terrainRef.current[i]);
      }
      ctx.lineTo(WORLD_W, WORLD_H + 80);
      ctx.closePath();

      if (curTheme === 'atari') {
        ctx.fillStyle = '#241b12';
        ctx.fill();
        // Retro horizontal strata bands inside terrain
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.14)';
        ctx.lineWidth = 2;
        for (let sy = 240; sy < WORLD_H; sy += 24) {
          ctx.beginPath();
          ctx.moveTo(0, sy);
          ctx.lineTo(WORLD_W, sy);
          ctx.stroke();
        }
        ctx.restore();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3.2;
        ctx.stroke();
      } else {
        const tg = ctx.createLinearGradient(0, 220, 0, WORLD_H);
        tg.addColorStop(0, curTheme === 'nano' ? '#334155' : '#1e293b');
        tg.addColorStop(1, '#070b14');
        ctx.fillStyle = tg;
        ctx.fill();
        ctx.strokeStyle = curDesign.accentHex;
        ctx.lineWidth = 3.2;
        ctx.shadowColor = curDesign.accentHex;
        ctx.shadowBlur = 10;
        ctx.stroke();
      }
      ctx.restore();

      // Draw Parachute Supply Crates
      for (const cr of cratesRef.current) {
        ctx.save();
        if (!cr.landed) {
          // Retro Parachute canopy
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(cr.x - 14, cr.y - 26);
          ctx.lineTo(cr.x - 7, cr.y - 8);
          ctx.moveTo(cr.x + 14, cr.y - 26);
          ctx.lineTo(cr.x + 7, cr.y - 8);
          ctx.stroke();
          ctx.fillStyle = cr.kind === 'repair' ? '#22c55e' : '#f59e0b';
          ctx.beginPath();
          ctx.arc(cr.x, cr.y - 26, 15, Math.PI, 0);
          ctx.fill();
        }
        ctx.fillStyle = cr.kind === 'repair' ? '#16a34a' : '#d97706';
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 2;
        ctx.fillRect(cr.x - 10, cr.y - 10, 20, 20);
        ctx.strokeRect(cr.x - 10, cr.y - 10, 20, 20);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(cr.kind === 'repair' ? '+' : 'R', cr.x, cr.y + 4);
        ctx.restore();
      }

      // Draw Articulated Combat Mechs
      const drawMech = (m: MechState, color: string, label: string) => {
        ctx.save();
        const isJammed = now < m.jammedUntil;
        const isOver = now < m.overchargeUntil;
        const bodyColor = isJammed ? '#38bdf8' : color;
        const cx = m.x;
        const footY = m.y;

        // Animated Articulated Mech Legs
        const stride = m.onGround ? Math.sin(m.walkCycle) * 9 : 4;
        const kneeLift = m.onGround ? Math.abs(Math.cos(m.walkCycle)) * 4 : 6;
        ctx.strokeStyle = bodyColor;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        // Back leg
        ctx.beginPath();
        ctx.moveTo(cx - 5, footY - 18);
        ctx.lineTo(cx - 7 - stride * 0.5, footY - 9 - kneeLift * 0.4);
        ctx.lineTo(cx - 6 - stride, footY - 2);
        ctx.stroke();
        // Front leg
        ctx.beginPath();
        ctx.moveTo(cx + 5, footY - 18);
        ctx.lineTo(cx + 7 + stride * 0.5, footY - 9 - kneeLift * 0.4);
        ctx.lineTo(cx + 6 + stride, footY - 2);
        ctx.stroke();

        // Jetpack Thruster Pack on back
        const packX = cx - m.facing * 14;
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = m.jetpackActive ? '#fbbf24' : '#94a3b8';
        ctx.lineWidth = 2;
        ctx.fillRect(packX - 5, footY - 36, 10, 20);
        ctx.strokeRect(packX - 5, footY - 36, 10, 20);
        if (m.jetpackActive) {
          ctx.fillStyle = isOver ? '#38bdf8' : '#fde047';
          ctx.beginPath();
          ctx.moveTo(packX - 4, footY - 15);
          ctx.lineTo(packX + 4, footY - 15);
          ctx.lineTo(packX, footY + 3 + Math.random() * 10);
          ctx.closePath();
          ctx.fill();
        }

        // Armored Mech Torso & Cockpit
        ctx.fillStyle = bodyColor;
        ctx.shadowColor = bodyColor;
        ctx.shadowBlur = curTheme === 'atari' ? 0 : 12;
        ctx.fillRect(cx - 13, footY - 38, 26, 22);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx - 9, footY - 34, 18, 10);
        // Glowing Visor Eye
        ctx.fillStyle = isOver ? '#38bdf8' : '#fef08a';
        ctx.fillRect(cx + (m.facing > 0 ? 1 : -8), footY - 32, 7, 5);

        // Shoulder Rocket Pod
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#475569';
        ctx.fillRect(cx - m.facing * 6 - 7, footY - 45, 14, 8);
        ctx.fillStyle = m.rockets > 0 ? '#f43f5e' : '#334155';
        for (let r = 0; r < m.rockets; r++) {
          ctx.fillRect(cx - m.facing * 6 - 5 + r * 3, footY - 44, 2, 5);
        }

        // Articulated Laser Arm Cannon
        const shoulderX = cx;
        const shoulderY = footY - 28;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(shoulderX, shoulderY);
        ctx.lineTo(
          shoulderX + Math.cos(m.aimAngle) * 26,
          shoulderY + Math.sin(m.aimAngle) * 26
        );
        ctx.stroke();

        // Laser barrel glowing tip
        ctx.fillStyle = isOver ? '#38bdf8' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(
          shoulderX + Math.cos(m.aimAngle) * 27,
          shoulderY + Math.sin(m.aimAngle) * 27,
          3.2,
          0,
          Math.PI * 2
        );
        ctx.fill();

        // Energy Shield Bubble
        if (m.shieldHits > 0) {
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(cx, footY - 24, 30, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Compact overhead HP + Jetpack Fuel + Label
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(cx - 26, footY - 60, 52, 6);
        ctx.fillStyle = m.hp > 40 ? '#4ade80' : '#f43f5e';
        ctx.fillRect(cx - 25, footY - 59, (50 * m.hp) / 100, 4);

        // Jetpack Fuel thin cyan bar right beneath HP
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(cx - 26, footY - 53, 52, 4);
        ctx.fillStyle = m.hoverMode ? '#a855f7' : '#38bdf8';
        ctx.fillRect(cx - 25, footY - 52, (50 * m.fuel) / 100, 2);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, cx, footY - 64);
        ctx.restore();
      };

      drawMech(
        p1,
        curTheme === 'atari' ? '#fbbf24' : curDesign.leftPaddleColor,
        modeRef.current === 'local2p' ? 'MECH P1' : playerNameRef.current.slice(0, 9)
      );
      drawMech(
        p2,
        curTheme === 'atari' ? '#38bdf8' : curDesign.rightPaddleColor,
        modeRef.current === 'local2p'
          ? 'MECH P2'
          : difficultyRef.current === 'iigor'
            ? 'МЕХ И-И-ГОРЯ'
            : 'CPU MECH'
      );

      // Draw Lasers & Rockets
      for (const pr of projectilesRef.current) {
        ctx.save();
        if (pr.kind === 'laser') {
          const tail = pr.trail[0] ?? { x: pr.x, y: pr.y };
          ctx.strokeStyle = pr.mega ? '#38bdf8' : pr.owner === 1 ? '#fde047' : '#fb7185';
          ctx.shadowColor = ctx.strokeStyle;
          ctx.shadowBlur = curTheme === 'atari' ? 4 : 12;
          ctx.lineWidth = pr.mega ? 5 : 3.2;
          ctx.beginPath();
          ctx.moveTo(tail.x, tail.y);
          ctx.lineTo(pr.x, pr.y);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        } else {
          // Rocket flame trail
          for (let t = 0; t < pr.trail.length; t++) {
            const pt = pr.trail[t];
            ctx.fillStyle = '#fb923c';
            ctx.globalAlpha = ((t + 1) / pr.trail.length) * 0.45;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          const ang = Math.atan2(pr.vy, pr.vx);
          ctx.translate(pr.x, pr.y);
          ctx.rotate(ang);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(-8, -3, 14, 6);
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.moveTo(6, -3.5);
          ctx.lineTo(12, 0);
          ctx.lineTo(6, 3.5);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Particles
      for (const pt of particlesRef.current) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
        ctx.restore();
      }

      ctx.restore(); // End world-space transform

      // === SCREEN-SPACE HUD: Score, Tactical Minimap, Off-Screen Enemy Radar & Aim Crosshair ===
      // 1. Tactical Terrain Minimap (top-center)
      const mmW = 220;
      const mmH = 40;
      const mmX = (VIEW_W - mmW) / 2;
      const mmY = 44;
      ctx.save();
      ctx.fillStyle = 'rgba(6, 10, 18, 0.78)';
      ctx.strokeStyle = curTheme === 'atari' ? '#fbbf24' : 'rgba(56, 189, 248, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(mmX, mmY, mmW, mmH);
      ctx.strokeRect(mmX, mmY, mmW, mmH);

      // Terrain polyline on minimap
      ctx.beginPath();
      ctx.moveTo(mmX, mmY + mmH);
      for (let i = 0; i < TERRAIN_LEN; i += 4) {
        const mx = mmX + ((i * TERRAIN_STEP) / WORLD_W) * mmW;
        const my = mmY + (terrainRef.current[i] / WORLD_H) * mmH;
        ctx.lineTo(mx, my);
      }
      ctx.lineTo(mmX + mmW, mmY + mmH);
      ctx.closePath();
      ctx.fillStyle = curTheme === 'atari' ? 'rgba(245, 158, 11, 0.35)' : 'rgba(56, 189, 248, 0.3)';
      ctx.fill();

      // Viewport camera bracket on minimap
      const camLeft = mmX + (cam.x / WORLD_W) * mmW;
      const camWidth = Math.min(mmW, ((VIEW_W / cam.zoom) / WORLD_W) * mmW);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(camLeft, mmY + 1, camWidth, mmH - 2);

      // Mech dots on minimap
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(mmX + (p1.x / WORLD_W) * mmW, mmY + ((p1.y - 20) / WORLD_H) * mmH, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(mmX + (p2.x / WORLD_W) * mmW, mmY + ((p2.y - 20) / WORLD_H) * mmH, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2. Top Score & P1 Arsenal HUD
      ctx.save();
      ctx.fillStyle = curTheme === 'atari' ? '#fbbf24' : '#f8fafc';
      ctx.font = '900 24px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${scoresRef.current.p1}  :  ${scoresRef.current.p2}`, VIEW_W / 2, 32);

      // P1 Fuel & Arsenal readout (top-left)
      const isBossRockets = modeRef.current === 'cpu' && difficultyRef.current === 'iigor';
      ctx.textAlign = 'left';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(
        `РАНЕЦ ${Math.round(p1.fuel)}% ${p1.hoverMode ? '[ХОВЕР]' : ''}`,
        14,
        24
      );
      if (isBossRockets) {
        ctx.fillStyle = '#fb923c';
        ctx.fillText(`РАКЕТЫ: ${'▲'.repeat(p1.rockets)}${'·'.repeat(4 - p1.rockets)}`, 14, 42);
      } else {
        ctx.fillStyle = '#fde047';
        ctx.fillText('ЛАЗЕР: АКТИВЕН', 14, 42);
      }

      // P2 HP readout (top-right)
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fb7185';
      ctx.fillText(`ВРАГ HP: ${Math.round(p2.hp)}%`, VIEW_W - 14, 24);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`ДИСТ: ${Math.round(Math.abs(p2.x - p1.x) / 10)}м`, VIEW_W - 14, 42);
      ctx.restore();

      // 3. Off-Screen Enemy Indicator Arrow (in 1P wide-world mode)
      if (modeRef.current !== 'local2p') {
        const p2ScreenX = (p2.x - cam.x) * cam.zoom;
        const p2ScreenY = Math.max(70, Math.min(VIEW_H - 50, (p2.y - 26 - cam.y) * cam.zoom));
        if (p2ScreenX < 10 || p2ScreenX > VIEW_W - 10) {
          const onRight = p2ScreenX > VIEW_W - 10;
          const ax = onRight ? VIEW_W - 22 : 22;
          ctx.save();
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.moveTo(ax + (onRight ? 10 : -10), p2ScreenY);
          ctx.lineTo(ax - (onRight ? 6 : -6), p2ScreenY - 9);
          ctx.lineTo(ax - (onRight ? 6 : -6), p2ScreenY + 9);
          ctx.closePath();
          ctx.fill();
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.textAlign = onRight ? 'right' : 'left';
          ctx.fillText(
            `${Math.round(Math.abs(p2.x - p1.x) / 10)}м`,
            ax + (onRight ? -12 : 12),
            p2ScreenY + 4
          );
          ctx.restore();
        }
      }

      // 4. Crisp Atari Aim Crosshair at Mouse Cursor (1P)
      if (modeRef.current !== 'local2p' && pointerRef.current.active && playing) {
        const mx = pointerRef.current.screenX;
        const my = pointerRef.current.screenY;
        ctx.save();
        ctx.strokeStyle = curTheme === 'atari' ? '#fbbf24' : '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(mx, my, 10, 0, Math.PI * 2);
        ctx.moveTo(mx - 15, my);
        ctx.lineTo(mx - 6, my);
        ctx.moveTo(mx + 6, my);
        ctx.lineTo(mx + 15, my);
        ctx.moveTo(mx, my - 15);
        ctx.lineTo(mx, my - 6);
        ctx.moveTo(mx, my + 6);
        ctx.lineTo(mx, my + 15);
        ctx.stroke();
        ctx.restore();
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [carveCrater, finishMatch, fireLaser, fireRocket, flashCallout, resetRound, spawnBurst, terrainYAt]);

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerRef.current.active = true;
    pointerRef.current.screenX = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    pointerRef.current.screenY = ((e.clientY - rect.top) / rect.height) * VIEW_H;
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    handleCanvasPointerMove(e);
    if (playStateRef.current !== 'playing') return;
    if (e.button === 0) {
      pointerRef.current.lmbDown = true;
      fireLaser(1);
    } else if (e.button === 2) {
      pointerRef.current.rmbDown = true;
      if (modeRef.current === 'cpu' && difficultyRef.current === 'iigor') {
        fireRocket(1);
      }
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 0) {
      pointerRef.current.lmbDown = false;
    } else if (e.button === 2) {
      pointerRef.current.rmbDown = false;
    }
  };

  const isAtari = theme === 'atari';
  const cabinetClass = isAtari
    ? 'atari-woodgrain border-4 border-[#3a2a1d] shadow-[0_24px_60px_rgba(0,0,0,0.85)]'
    : 'rounded-2xl border shadow-[0_24px_60px_rgba(0,0,0,0.65)]';

  return (
    <div ref={containerRef} className={isFullscreen ? 'w-full h-dvh flex flex-col bg-[#05070e] p-2' : 'w-full'}>
      <div
        className={`relative overflow-hidden ${cabinetClass} ${
          isFullscreen ? 'flex-1 flex flex-col' : ''
        }`}
        style={
          !isAtari
            ? { background: modernDesign.cabinetBg, borderColor: modernDesign.cabinetBorder }
            : undefined
        }
      >
        <div
          className={`p-3 sm:p-4 space-y-3 ${isFullscreen ? 'flex-1 flex flex-col min-h-0' : ''}`}
          style={!isAtari ? { background: modernDesign.innerBg } : undefined}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <InGameAvatarThumb />
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-black tracking-wide text-amber-300 truncate">
                  {isIgorMode ? 'КИБЕР-БАШНИ: МЕХИ · БОСС И-И-ГОРЬ' : 'КИБЕР-БАШНИ: МЕХ-АРЕНА'}
                </div>
                <div className="text-[11px] text-slate-300 font-mono tabular-nums">
                  {scores.p1} : {scores.p2} (до {winScore}) · {isIgorMode ? 'Лазеры · Ракеты · Ранец' : 'Лазеры · Летающий ранец'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={toggleHoverMode}
                title="Переключить режим летающего ранца (клавиша Q)"
                className={`px-2.5 py-2 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  hoverJetpackUi
                    ? 'bg-violet-500/25 border-violet-400 text-violet-200'
                    : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <Wind className="w-3.5 h-3.5" />
                {hoverJetpackUi ? 'Ранец: Полёт (Q)' : 'Ранец: Ручной (Q)'}
              </button>

              {theme === 'modern' && onRegenerateModernDesign && (
                <button
                  type="button"
                  onClick={onRegenerateModernDesign}
                  title={`Сгенерировать новый дизайн (${modernDesign.name})`}
                  className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 cursor-pointer"
                >
                  <Shuffle className="w-4 h-4" />
                </button>
              )}
              {playState === 'idle' || playState === 'gameover' ? (
                <button
                  type="button"
                  onClick={startMatch}
                  className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14100b] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  В бой
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={togglePause}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    {playState === 'paused' ? 'Продолжить' : 'Пауза'}
                  </button>
                  <button
                    type="button"
                    onClick={stopGame}
                    className="px-3 py-2 rounded-lg bg-rose-950/80 hover:bg-rose-900 text-rose-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" />
                    Стоп
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={toggleFullscreen}
                title="Полный экран"
                className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center min-h-0">
            <div
              className={`relative w-full aspect-[960/570] overflow-hidden select-none ${
                isAtari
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
            >
              <canvas
                ref={canvasRef}
                width={VIEW_W}
                height={VIEW_H}
                onPointerMove={handleCanvasPointerMove}
                onPointerDown={handleCanvasPointerDown}
                onPointerUp={handleCanvasPointerUp}
                onPointerLeave={() => {
                  pointerRef.current.lmbDown = false;
                  pointerRef.current.rmbDown = false;
                }}
                onContextMenu={(e) => e.preventDefault()}
                className="w-full h-full block cursor-crosshair"
                aria-label="Кибер-Башни: Мех-Арена"
              />
              {crtScanlines && (
                <div className="pointer-events-none absolute inset-0 crt-scanlines opacity-65" />
              )}
              {callout && playState === 'playing' && (
                <div className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg bg-black/82 border border-amber-400/50 text-amber-300 text-xs sm:text-sm font-black tracking-wide text-center">
                  {callout}
                </div>
              )}
              {playState === 'countdown' && countdownText && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                  <div className="text-7xl font-black text-amber-400">{countdownText}</div>
                </div>
              )}
              {playState === 'idle' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 p-6 text-center gap-4">
                  <div className="text-2xl sm:text-3xl font-black text-amber-300">
                    {isIgorMode ? 'МЕХ-АРЕНА И-И-ГОРЯ' : 'КИБЕР-БАШНИ: БИТВА МЕХОВ'}
                  </div>
                  <p className="max-w-xl text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {mode === 'local2p'
                      ? `Лазерная битва мехов на огромной пересечённой карте (2400м) до ${winScore} побед! P1: A/D бег, W ранец, Пробел лазер. P2: ←/→ бег, ↑ ранец, Enter лазер!`
                      : isIgorMode
                        ? `Сразись на боевом мехе против Титана И-И-горя по разрушаемым горам! A/D — бег, W — летающий ранец (Q — авто-полёт), ЛКМ / Пробел — лазер, ПКМ / E — самонаводящиеся ракеты, 1–4 — финты!`
                        : `Огромная пересечённая местность для лазерной дуэли мехов! A/D — бег по горам, W / ПКМ — летающий ранец (Q — авто-полёт), Мышь — прицел, ЛКМ / Пробел — лазерная пушка!`}
                  </p>
                  <button
                    type="button"
                    onClick={startMatch}
                    className="px-6 py-2.5 text-sm font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14100b] cursor-pointer flex items-center gap-2"
                  >
                    <Crosshair className="w-4 h-4" />
                    Запуск мехов!
                  </button>
                </div>
              )}
              {playState === 'paused' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/72 gap-4">
                  <div className="text-3xl font-black text-amber-300">ПАУЗА</div>
                  <button
                    type="button"
                    onClick={togglePause}
                    className="px-6 py-2.5 text-sm font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14100b] cursor-pointer"
                  >
                    Продолжить
                  </button>
                </div>
              )}
              {playState === 'gameover' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/78 p-6 text-center gap-4">
                  <Trophy className="w-10 h-10 text-amber-400" />
                  <div className="text-2xl sm:text-3xl font-black text-amber-300">{winnerText}</div>
                  <div className="text-lg font-mono font-bold text-slate-100">
                    {scores.p1} : {scores.p2}
                  </div>
                  <button
                    type="button"
                    onClick={startMatch}
                    className="px-6 py-2.5 text-sm font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14100b] cursor-pointer"
                  >
                    Сыграть ещё
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Controls: Run + Jetpack + Laser + Rocket */}
          <div className="flex sm:hidden items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                {...makeHoldButtonProps((p) => {
                  if (p) keysRef.current.add('KeyA');
                  else keysRef.current.delete('KeyA');
                })}
                className="px-4 py-3 rounded-xl bg-white/10 text-sm font-bold"
              >
                ◀
              </button>
              <button
                type="button"
                {...makeHoldButtonProps((p) => {
                  if (p) keysRef.current.add('KeyW');
                  else keysRef.current.delete('KeyW');
                })}
                className="px-3.5 py-3 rounded-xl bg-cyan-500/25 border border-cyan-400/50 text-cyan-200 text-xs font-bold"
              >
                🚀 Ранец
              </button>
              <button
                type="button"
                {...makeHoldButtonProps((p) => {
                  if (p) keysRef.current.add('KeyD');
                  else keysRef.current.delete('KeyD');
                })}
                className="px-4 py-3 rounded-xl bg-white/10 text-sm font-bold"
              >
                ▶
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => fireLaser(1)}
                className="px-3.5 py-3 rounded-xl bg-amber-500 text-[#14100b] text-xs font-extrabold"
              >
                ⚡ Лазер
              </button>
              {isIgorMode && (
                <button
                  type="button"
                  onClick={() => fireRocket(1)}
                  className="px-3.5 py-3 rounded-xl bg-rose-500 text-white text-xs font-extrabold flex items-center gap-1"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  Ракета
                </button>
              )}
            </div>
          </div>

          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2 shrink-0">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-amber-300 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Финты Мех-Арены (1–4)
                </span>
                <span className="font-mono text-cyan-300">Энергия: {trickEnergy}%</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => triggerTrick(1)}
                  className="px-3 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Flame className="w-3.5 h-3.5" />
                  1 · Ракеты x3 (35%)
                </button>
                <button
                  type="button"
                  onClick={() => triggerTrick(2)}
                  className="px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5" />
                  2 · Броня (35%)
                </button>
                <button
                  type="button"
                  onClick={() => triggerTrick(3)}
                  className="px-3 py-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Snowflake className="w-3.5 h-3.5" />
                  3 · ЭМИ (45%)
                </button>
                <button
                  type="button"
                  onClick={() => triggerTrick(4)}
                  className="px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  4 · Форсаж (40%)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
