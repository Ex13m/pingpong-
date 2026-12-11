import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InGameAvatarThumb } from './PlayerAvatar';
import {
  Flame,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Shield,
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

interface GlitchRallyArenaProps {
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

interface Waypoint {
  x: number;
  y: number;
}

// 3 curated Micro-Machines-style closed circuit tracks
const TRACKS: { name: string; width: number; pts: Waypoint[] }[] = [
  {
    name: 'НЕОНОВЫЙ ОВАЛ',
    width: 96,
    pts: [
      { x: 240, y: 118 },
      { x: 720, y: 118 },
      { x: 842, y: 215 },
      { x: 842, y: 365 },
      { x: 720, y: 458 },
      { x: 240, y: 458 },
      { x: 118, y: 365 },
      { x: 118, y: 215 },
    ],
  },
  {
    name: 'КИБЕР-ШПИЛЬКА',
    width: 88,
    pts: [
      { x: 185, y: 110 },
      { x: 775, y: 110 },
      { x: 848, y: 230 },
      { x: 640, y: 270 },
      { x: 830, y: 410 },
      { x: 690, y: 472 },
      { x: 210, y: 472 },
      { x: 112, y: 330 },
      { x: 295, y: 270 },
      { x: 120, y: 190 },
    ],
  },
  {
    name: 'ТУРБО-СЕРПАНТИН',
    width: 88,
    pts: [
      { x: 220, y: 108 },
      { x: 480, y: 175 },
      { x: 745, y: 108 },
      { x: 850, y: 285 },
      { x: 745, y: 465 },
      { x: 480, y: 395 },
      { x: 220, y: 465 },
      { x: 110, y: 285 },
    ],
  },
];

interface RallyCar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  nitro: number;
  checkpoint: number;
  spinUntil: number;
  boostUntil: number;
  skids: { x: number; y: number }[];
}

interface OilSlick {
  x: number;
  y: number;
  r: number;
  owner: 0 | 1 | 2;
  bornAt: number;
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
}

function distToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - ax, py - ay);
  let t = ((px - ax) * dx + (py - ay) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function isOnTrack(x: number, y: number, trackIdx: number): boolean {
  const tr = TRACKS[trackIdx % TRACKS.length];
  const halfW = tr.width * 0.56;
  const pts = tr.pts;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    if (distToSegment(x, y, a.x, a.y, b.x, b.y) <= halfW) return true;
  }
  return false;
}

export const GlitchRallyArena: React.FC<GlitchRallyArenaProps> = ({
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
  const trackIdxRef = useRef(0);
  const p1Ref = useRef<RallyCar>({
    x: 340,
    y: 104,
    vx: 0,
    vy: 0,
    angle: 0,
    nitro: 100,
    checkpoint: 1,
    spinUntil: 0,
    boostUntil: 0,
    skids: [],
  });
  const p2Ref = useRef<RallyCar>({
    x: 340,
    y: 132,
    vx: 0,
    vy: 0,
    angle: 0,
    nitro: 100,
    checkpoint: 1,
    spinUntil: 0,
    boostUntil: 0,
    skids: [],
  });

  const oilsRef = useRef<OilSlick[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const energyRef = useRef(100);
  const roundPauseUntilRef = useRef(0);

  // Tricks & Cheats
  const superNitroUntilRef = useRef(0);
  const ramShieldUntilRef = useRef(0);
  const bossFreezeUntilRef = useRef(0);
  const empSlowUntilRef = useRef(0);
  const nextCheatAtRef = useRef(0);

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
      isBoss ? 2500 : 1700
    );
  }, []);

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 12) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 160;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        color,
        size: 3 + Math.random() * 3,
      });
    }
  }, []);

  const resetLap = useCallback((nextTrackIdx?: number) => {
    if (typeof nextTrackIdx === 'number') {
      trackIdxRef.current = nextTrackIdx % TRACKS.length;
    }
    const tr = TRACKS[trackIdxRef.current];
    const p0 = tr.pts[0];
    const p1 = tr.pts[1];
    const startAngle = Math.atan2(p1.y - p0.y, p1.x - p0.x);
    const nx = -Math.sin(startAngle);
    const ny = Math.cos(startAngle);
    const sx = (p0.x + p1.x) * 0.5;
    const sy = (p0.y + p1.y) * 0.5;

    p1Ref.current = {
      x: sx + nx * -16,
      y: sy + ny * -16,
      vx: 0,
      vy: 0,
      angle: startAngle,
      nitro: 100,
      checkpoint: 1,
      spinUntil: 0,
      boostUntil: 0,
      skids: [],
    };
    p2Ref.current = {
      x: sx + nx * 16,
      y: sy + ny * 16,
      vx: 0,
      vy: 0,
      angle: startAngle,
      nitro: 100,
      checkpoint: 1,
      spinUntil: 0,
      boostUntil: 0,
      skids: [],
    };
    oilsRef.current = [];
    superNitroUntilRef.current = 0;
    ramShieldUntilRef.current = 0;
    bossFreezeUntilRef.current = 0;
    empSlowUntilRef.current = 0;
    nextCheatAtRef.current = performance.now() + 6800;
  }, []);

  const dropOil = useCallback((who: 1 | 2) => {
    const car = who === 1 ? p1Ref.current : p2Ref.current;
    oilsRef.current.push({
      x: car.x - Math.cos(car.angle) * 26,
      y: car.y - Math.sin(car.angle) * 26,
      r: 20,
      owner: who,
      bornAt: performance.now(),
    });
    if (oilsRef.current.length > 8) oilsRef.current.shift();
    soundEngine.playBombPlace();
  }, []);

  const triggerTrick = useCallback(
    (slot: 1 | 2 | 3 | 4) => {
      if (!isIgorMode || playStateRef.current !== 'playing') return;
      const costs: Record<1 | 2 | 3 | 4, number> = { 1: 30, 2: 25, 3: 45, 4: 35 };
      const cost = costs[slot];
      if (energyRef.current < cost) {
        flashCallout(`НУЖНО ${cost}% ЭНЕРГИИ`);
        return;
      }
      energyRef.current = Math.max(0, energyRef.current - cost);
      setTrickEnergy(Math.round(energyRef.current));
      const now = performance.now();

      if (slot === 1) {
        superNitroUntilRef.current = now + 4500;
        p1Ref.current.nitro = 100;
        soundEngine.playTrickSfx('smash');
        flashCallout('🔥 СУПЕР-НИТРО x2! (4.5с)', true);
      } else if (slot === 2) {
        dropOil(1);
        soundEngine.playTrickSfx('intercept');
        flashCallout('🛢 МАСЛЯНАЯ ЛОВУШКА НА ТРАССЕ!', true);
      } else if (slot === 3) {
        bossFreezeUntilRef.current = now + 3800;
        soundEngine.playTrickSfx('freeze');
        flashCallout('❄ ЭМИ-ЗАМОРОЗКА БОЛИДА И-И-ГОРЯ! (3.8с)', true);
      } else {
        ramShieldUntilRef.current = now + 5000;
        soundEngine.playTrickSfx('shield');
        flashCallout('🛡 ТАРАН-ЩИТ + АНТИ-ЗАНОС! (5с)', true);
      }
    },
    [dropOil, flashCallout, isIgorMode]
  );

  const finishMatch = useCallback(
    (playerWon: boolean) => {
      playStateRef.current = 'gameover';
      setPlayState('gameover');
      const isBoss = modeRef.current === 'cpu' && difficultyRef.current === 'iigor';
      if (modeRef.current === 'local2p') {
        setWinnerText(playerWon ? 'ПОБЕДИЛ ИГРОК 1!' : 'ПОБЕДИЛ ИГРОК 2!');
      } else if (playerWon) {
        setWinnerText(isBoss ? 'И-И-ГОРЬ ОСТАЛСЯ В ПЫЛИ!' : 'ЧЕМПИОН ГЛИТЧ-РАЛЛИ!');
      } else {
        setWinnerText(isBoss ? 'И-И-ГОРЬ ФИНИШИРОВАЛ ПЕРВЫМ!' : 'ПОРАЖЕНИЕ НА ТРАССЕ!');
      }
      if (playerWon) {
        soundEngine.playVictory();
        if (isBoss) soundEngine.speakRussian('Невозможно! Ты обогнал мой турбо-болид!');
      } else {
        soundEngine.playGameOver();
        if (isBoss) soundEngine.speakRussian('Клетчатый флаг за И-И-горем!');
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode: modeRef.current,
          cpuDifficulty: difficultyRef.current,
          won: playerWon,
          maxRally: Math.max(scoresRef.current.p1, 1),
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
    if (countdownTimerRef.current) window.clearTimeout(countdownTimerRef.current);
    resultRecordedRef.current = false;
    scoresRef.current = { p1: 0, p2: 0 };
    setScores({ p1: 0, p2: 0 });
    setWinnerText('');
    energyRef.current = 100;
    setTrickEnergy(100);
    resetLap(0);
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
            soundEngine.speakRussian('Двигатели на старт! Глитч-Ралли И-И-горя!');
          }
        }, 600);
      }, 600);
    }, 600);
  }, [onRematchStart, resetLap]);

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
    resetLap(0);
  }, [resetLap]);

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
      if (e.code === 'ShiftLeft' || e.code === 'KeyE') dropOil(1);
      if (modeRef.current === 'local2p' && (e.code === 'ShiftRight' || e.code === 'ControlRight')) {
        dropOil(2);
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
  }, [dropOil, exitFullscreen, isIgorMode, startMatch, toggleFullscreen, togglePause, triggerTrick]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const curTheme = themeRef.current;
      const curDesign = modernDesignRef.current;
      const playing = playStateRef.current === 'playing';
      const pausedRound = now < roundPauseUntilRef.current;
      const track = TRACKS[trackIdxRef.current];

      if (playing && !pausedRound) {
        // Boss cheats
        if (modeRef.current === 'cpu' && difficultyRef.current === 'iigor') {
          energyRef.current = Math.min(100, energyRef.current + dt * 8);
          if (Math.floor(now / 150) !== Math.floor((now - dt * 1000) / 150)) {
            setTrickEnergy(Math.round(energyRef.current));
          }
          if (now >= nextCheatAtRef.current) {
            nextCheatAtRef.current = now + 8200 + Math.random() * 4000;
            const roll = Math.floor(Math.random() * 3);
            soundEngine.playTrickSfx('cheat');
            if (roll === 0) {
              dropOil(2);
              flashCallout('И-И-ГОРЬ: СБРОС МАСЛЯНОГО ПЯТНА!', true);
            } else if (roll === 1) {
              empSlowUntilRef.current = now + 3800;
              flashCallout('И-И-ГОРЬ: ЭМИ-ТОРМОЗ ТВОЕГО МОТОРА!', true);
            } else {
              p2Ref.current.boostUntil = now + 2600;
              flashCallout('И-И-ГОРЬ: ТУРБО-ФОРСАЖ БОССА!', true);
            }
          }
        }

        const p1 = p1Ref.current;
        const p2 = p2Ref.current;
        const keys = keysRef.current;
        const is2p = modeRef.current === 'local2p';

        const updateCar = (
          car: RallyCar,
          who: 1 | 2,
          steer: number,
          throttle: number,
          nitroHeld: boolean
        ) => {
          const shielded = who === 1 && now < ramShieldUntilRef.current;
          if (now < car.spinUntil && !shielded) {
            car.angle += dt * 9.5;
            car.vx *= Math.pow(0.18, dt);
            car.vy *= Math.pow(0.18, dt);
          } else {
            const onRoad = isOnTrack(car.x, car.y, trackIdxRef.current);
            car.angle += steer * 3.55 * dt;

            let maxAccel = onRoad ? 540 : 275;
            if (who === 1 && now < empSlowUntilRef.current && !shielded) maxAccel *= 0.65;
            const usingNitro =
              (nitroHeld && car.nitro > 4) ||
              (who === 1 && now < superNitroUntilRef.current) ||
              now < car.boostUntil;
            if (usingNitro) {
              maxAccel *= 1.48;
              if (nitroHeld && !(who === 1 && now < superNitroUntilRef.current)) {
                car.nitro = Math.max(0, car.nitro - dt * 42);
              }
              if (Math.random() < 0.45) {
                spawnBurst(
                  car.x - Math.cos(car.angle) * 18,
                  car.y - Math.sin(car.angle) * 18,
                  '#f97316',
                  2
                );
              }
            } else {
              car.nitro = Math.min(100, car.nitro + dt * 18);
            }

            car.vx += Math.cos(car.angle) * throttle * maxAccel * dt;
            car.vy += Math.sin(car.angle) * throttle * maxAccel * dt;

            // Drift grip
            const grip = onRoad ? 0.14 : 0.04;
            car.vx *= Math.pow(grip, dt);
            car.vy *= Math.pow(grip, dt);
          }

          car.x = Math.max(24, Math.min(W - 24, car.x + car.vx * dt));
          car.y = Math.max(24, Math.min(H - 24, car.y + car.vy * dt));
          car.skids.push({ x: car.x, y: car.y });
          if (car.skids.length > 22) car.skids.shift();

          // Checkpoint progression around the loop
          const nextIdx = car.checkpoint % track.pts.length;
          const cp = track.pts[nextIdx];
          if (Math.hypot(car.x - cp.x, car.y - cp.y) < track.width * 0.72) {
            car.checkpoint += 1;
            if (car.checkpoint > track.pts.length) {
              // Completed a full lap!
              if (who === 1) {
                scoresRef.current.p1 += 1;
                soundEngine.playScore(true);
                flashCallout(
                  modeRef.current === 'local2p' ? '🏁 ИГРОК 1 ВЗЯЛ КРУГ! +1' : '🏁 ФИНИШ! КРУГ ТВОЙ! +1'
                );
              } else {
                scoresRef.current.p2 += 1;
                soundEngine.playScore(false);
                flashCallout(
                  modeRef.current === 'local2p' ? '🏁 ИГРОК 2 ВЗЯЛ КРУГ! +1' : '🏁 СОПЕРНИК ВЗЯЛ КРУГ!'
                );
              }
              setScores({ ...scoresRef.current });
              if (scoresRef.current.p1 >= winScoreRef.current) {
                finishMatch(true);
              } else if (scoresRef.current.p2 >= winScoreRef.current) {
                finishMatch(false);
              } else {
                roundPauseUntilRef.current = now + 900;
                resetLap(trackIdxRef.current + 1);
              }
            }
          }
        };

        // P1 input
        let s1 = 0;
        let t1 = 0;
        if (keys.has('KeyA') || (!is2p && keys.has('ArrowLeft'))) s1 -= 1;
        if (keys.has('KeyD') || (!is2p && keys.has('ArrowRight'))) s1 += 1;
        if (keys.has('KeyW') || (!is2p && keys.has('ArrowUp'))) t1 += 1;
        if (keys.has('KeyS') || (!is2p && keys.has('ArrowDown'))) t1 -= 0.55;
        updateCar(p1, 1, s1, t1, keys.has('Space'));

        // P2 / AI input
        if (now >= bossFreezeUntilRef.current) {
          if (is2p) {
            let s2 = 0;
            let t2 = 0;
            if (keys.has('ArrowLeft')) s2 -= 1;
            if (keys.has('ArrowRight')) s2 += 1;
            if (keys.has('ArrowUp')) t2 += 1;
            if (keys.has('ArrowDown')) t2 -= 0.55;
            updateCar(p2, 2, s2, t2, keys.has('Enter') || keys.has('NumpadEnter'));
          } else {
            const targetPt = track.pts[p2.checkpoint % track.pts.length];
            const desired = Math.atan2(targetPt.y - p2.y, targetPt.x - p2.x);
            let diff = desired - p2.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const aiSteer = Math.max(-1, Math.min(1, diff * 2.6));
            const aiThrottle =
              difficultyRef.current === 'easy'
                ? 0.72
                : difficultyRef.current === 'pro'
                ? 0.88
                : difficultyRef.current === 'master'
                ? 0.98
                : 1.02;
            const aiNitro = Math.abs(diff) < 0.22 && p2.nitro > 45 && difficultyRef.current !== 'easy';
            updateCar(p2, 2, aiSteer, aiThrottle, aiNitro);
          }
        }

        // Car-to-car bump
        const cdx = p2.x - p1.x;
        const cdy = p2.y - p1.y;
        const cdist = Math.hypot(cdx, cdy) || 1;
        if (cdist < 32) {
          const nx = cdx / cdist;
          const ny = cdy / cdist;
          const push = (32 - cdist) * 0.5;
          p1.x -= nx * push;
          p1.y -= ny * push;
          p2.x += nx * push;
          p2.y += ny * push;
          const p1Shield = now < ramShieldUntilRef.current;
          p1.vx -= nx * (p1Shield ? 30 : 120);
          p1.vy -= ny * (p1Shield ? 30 : 120);
          p2.vx += nx * (p1Shield ? 260 : 120);
          p2.vy += ny * (p1Shield ? 260 : 120);
          soundEngine.playPaddleHit(2, p1Shield);
          spawnBurst((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, '#fde047', 10);
        }

        // Oil slick collision
        for (let i = oilsRef.current.length - 1; i >= 0; i--) {
          const oil = oilsRef.current[i];
          for (const [idx, car] of [
            [1, p1],
            [2, p2],
          ] as const) {
            if (oil.owner === idx && now - oil.bornAt < 1200) continue;
            if (Math.hypot(car.x - oil.x, car.y - oil.y) < oil.r + 12) {
              if (!(idx === 1 && now < ramShieldUntilRef.current)) {
                car.spinUntil = now + 950;
                soundEngine.playCurveSlice(1.5);
                spawnBurst(car.x, car.y, '#a855f7', 14);
              }
              oilsRef.current.splice(i, 1);
              break;
            }
          }
        }
      }

      // Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) particlesRef.current.splice(i, 1);
      }

      // Render backdrop
      if (curTheme === 'atari') {
        ctx.fillStyle = '#0c100a';
        ctx.fillRect(0, 0, W, H);
      } else if (curTheme === 'nano' && nanoArtImgRef.current) {
        ctx.drawImage(nanoArtImgRef.current, 0, 0, W, H);
        ctx.fillStyle = 'rgba(5, 8, 18, 0.42)';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, curDesign, modeRef.current === 'cpu' && difficultyRef.current === 'iigor', now, false);
      }

      // Draw closed circuit track
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      track.pts.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.closePath();

      // Outer glowing curb
      ctx.strokeStyle = curTheme === 'atari' ? '#fbbf24' : curDesign.accentHex;
      ctx.lineWidth = track.width + 12;
      ctx.stroke();

      // Asphalt surface
      ctx.strokeStyle = curTheme === 'atari' ? '#1c1a16' : '#111827';
      ctx.lineWidth = track.width;
      ctx.stroke();

      // Center dashed racing line
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.setLineDash([14, 14]);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.setLineDash([]);

      // Start/Finish checkered line between pts[0] and pts[1]
      const fp0 = track.pts[0];
      const fp1 = track.pts[1];
      const fmx = (fp0.x + fp1.x) * 0.5;
      const fmy = (fp0.y + fp1.y) * 0.5;
      const fa = Math.atan2(fp1.y - fp0.y, fp1.x - fp0.x);
      ctx.save();
      ctx.translate(fmx, fmy);
      ctx.rotate(fa + Math.PI / 2);
      for (let i = -4; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#0f172a';
        ctx.fillRect(i * (track.width / 8), -6, track.width / 8, 6);
        ctx.fillStyle = i % 2 === 0 ? '#0f172a' : '#ffffff';
        ctx.fillRect(i * (track.width / 8), 0, track.width / 8, 6);
      }
      ctx.restore();
      ctx.restore();

      // Oil slicks
      for (const oil of oilsRef.current) {
        ctx.save();
        ctx.fillStyle = '#581c87';
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(oil.x, oil.y, oil.r, oil.r * 0.72, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Draw cars
      const drawCar = (
        car: RallyCar,
        color: string,
        label: string,
        shielded: boolean,
        frozen: boolean
      ) => {
        // Skid trail
        for (let i = 0; i < car.skids.length; i++) {
          ctx.fillStyle = color;
          ctx.globalAlpha = (i / car.skids.length) * 0.25;
          ctx.fillRect(car.skids[i].x - 2, car.skids[i].y - 2, 4, 4);
        }
        ctx.globalAlpha = 1;

        ctx.save();
        ctx.translate(car.x, car.y);
        ctx.rotate(car.angle);
        ctx.fillStyle = frozen ? '#38bdf8' : color;
        ctx.shadowColor = color;
        ctx.shadowBlur = curTheme === 'atari' ? 0 : 12;
        ctx.fillRect(-16, -10, 32, 20);
        // Windshield & headlights
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(2, -7, 8, 14);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(14, -8, 3, 4);
        ctx.fillRect(14, 4, 3, 4);
        if (shielded) {
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, car.x, car.y - 18);
        ctx.restore();
      };

      drawCar(
        p1Ref.current,
        curTheme === 'atari' ? '#fbbf24' : curDesign.leftPaddleColor,
        modeRef.current === 'local2p' ? 'P1' : playerNameRef.current.slice(0, 8),
        now < ramShieldUntilRef.current,
        false
      );
      drawCar(
        p2Ref.current,
        curTheme === 'atari' ? '#38bdf8' : curDesign.rightPaddleColor,
        modeRef.current === 'local2p'
          ? 'P2'
          : difficultyRef.current === 'iigor'
          ? 'И-И-ГОРЬ'
          : 'CPU',
        false,
        now < bossFreezeUntilRef.current
      );

      // Particles
      for (const p of particlesRef.current) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.restore();
      }

      // Center track banner & score
      ctx.save();
      ctx.fillStyle = curTheme === 'atari' ? '#fbbf24' : '#f8fafc';
      ctx.font = '900 28px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${scoresRef.current.p1}  :  ${scoresRef.current.p2}`, W / 2, H / 2 - 4);
      ctx.fillStyle = 'rgba(226,232,240,0.75)';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(`NITRO ${Math.round(p1Ref.current.nitro)}%`, W / 2, H / 2 + 20);
      ctx.restore();

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [dropOil, finishMatch, flashCallout, resetLap, spawnBurst]);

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
                  {isIgorMode ? 'ГЛИТЧ-РАЛЛИ · БОСС И-И-ГОРЬ' : 'ГЛИТЧ-РАЛЛИ'}
                </div>
                <div className="text-[11px] text-slate-300 font-mono tabular-nums">
                  {scores.p1} : {scores.p2} (до {winScore})
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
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
                  Начать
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
                width={W}
                height={H}
                className="w-full h-full block"
                aria-label="Глитч-Ралли"
              />
              {crtScanlines && (
                <div className="pointer-events-none absolute inset-0 crt-scanlines opacity-65" />
              )}
              {callout && playState === 'playing' && (
                <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg bg-black/80 border border-amber-400/50 text-amber-300 text-xs sm:text-sm font-black tracking-wide text-center">
                  {callout}
                </div>
              )}
              {playState === 'countdown' && countdownText && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                  <div className="text-7xl font-black text-amber-400">{countdownText}</div>
                </div>
              )}
              {playState === 'idle' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/72 p-6 text-center gap-4">
                  <div className="text-2xl sm:text-3xl font-black text-amber-300">
                    {isIgorMode ? 'ГЛИТЧ-РАЛЛИ И-И-ГОРЯ' : 'ГЛИТЧ-РАЛЛИ'}
                  </div>
                  <p className="max-w-lg text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {mode === 'local2p'
                      ? `Гонка 1 на 1 по 3 трассам до ${winScore} кругов! P1 (WASD + Пробел нитро + Shift масло) против P2 (Стрелки + Enter + Прав. Shift)!`
                      : isIgorMode
                      ? `Обгони болид И-И-горя на ${winScore} кругах! WASD — дрифт, Пробел — нитро, Shift — масляная ловушка, 1–4 — финты!`
                      : `Неоновое микро-ралли до ${winScore} кругов! WASD / Стрелки — руль и газ, Пробел — нитро, Shift — сброс масла за собой!`}
                  </p>
                  <button
                    type="button"
                    onClick={startMatch}
                    className="px-6 py-2.5 text-sm font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14100b] cursor-pointer"
                  >
                    На старт!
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

          {/* Mobile Controls */}
          <div className="flex sm:hidden items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                {...makeHoldButtonProps((p) => {
                  if (p) keysRef.current.add('KeyA');
                  else keysRef.current.delete('KeyA');
                })}
                className="px-4 py-2.5 rounded-lg bg-white/10 text-xs font-bold"
              >
                ◀
              </button>
              <button
                type="button"
                {...makeHoldButtonProps((p) => {
                  if (p) keysRef.current.add('KeyD');
                  else keysRef.current.delete('KeyD');
                })}
                className="px-4 py-2.5 rounded-lg bg-white/10 text-xs font-bold"
              >
                ▶
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                {...makeHoldButtonProps((p) => {
                  if (p) keysRef.current.add('KeyW');
                  else keysRef.current.delete('KeyW');
                })}
                className="px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-bold"
              >
                Газ
              </button>
              <button
                type="button"
                {...makeHoldButtonProps((p) => {
                  if (p) keysRef.current.add('Space');
                  else keysRef.current.delete('Space');
                })}
                className="px-4 py-2.5 rounded-xl bg-amber-500 text-[#14100b] text-xs font-bold"
              >
                🔥 Нитро
              </button>
            </div>
          </div>

          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2 shrink-0">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-amber-300 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Финты Глитч-Ралли (1–4)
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
                  1 · Нитро x2 (30%)
                </button>
                <button
                  type="button"
                  onClick={() => triggerTrick(2)}
                  className="px-3 py-2 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/40 text-purple-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  2 · Масло (25%)
                </button>
                <button
                  type="button"
                  onClick={() => triggerTrick(3)}
                  className="px-3 py-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Snowflake className="w-3.5 h-3.5" />
                  3 · Мороз (45%)
                </button>
                <button
                  type="button"
                  onClick={() => triggerTrick(4)}
                  className="px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5" />
                  4 · Таран-Щит (35%)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
