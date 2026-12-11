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

interface MechaSumoArenaProps {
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
const CX = W / 2;
const CY = H / 2;
const RING_START_R = 232;
const RING_MIN_R = 112;
const MECH_R = 26;

interface SumoMech {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  dashUntil: number;
  dashCdUntil: number;
  pulseCdUntil: number;
  pulseRingT: number;
  falling: boolean;
  fallScale: number;
}

interface Mine {
  x: number;
  y: number;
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

export const MechaSumoArena: React.FC<MechaSumoArenaProps> = ({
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
  const p1Ref = useRef<SumoMech>({
    x: CX - 110,
    y: CY,
    vx: 0,
    vy: 0,
    angle: 0,
    dashUntil: 0,
    dashCdUntil: 0,
    pulseCdUntil: 0,
    pulseRingT: 0,
    falling: false,
    fallScale: 1,
  });
  const p2Ref = useRef<SumoMech>({
    x: CX + 110,
    y: CY,
    vx: 0,
    vy: 0,
    angle: Math.PI,
    dashUntil: 0,
    dashCdUntil: 0,
    pulseCdUntil: 0,
    pulseRingT: 0,
    falling: false,
    fallScale: 1,
  });
  const ringRRef = useRef(RING_START_R);
  const minesRef = useRef<Mine[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const hitsRef = useRef(0);
  const energyRef = useRef(100);
  const roundPauseUntilRef = useRef(0);

  // Tricks & Boss cheats
  const titanUntilRef = useRef(0);
  const anchorUntilRef = useRef(0);
  const bossFreezeUntilRef = useRef(0);
  const bossTitanUntilRef = useRef(0);
  const gravityEdgeUntilRef = useRef(0);
  const nextCheatAtRef = useRef(0);
  const nextMineAtRef = useRef(0);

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

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 16) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 80 + Math.random() * 240;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        color,
        size: 3 + Math.random() * 4,
      });
    }
  }, []);

  const resetRound = useCallback(() => {
    ringRRef.current = RING_START_R;
    minesRef.current = [];
    p1Ref.current = {
      x: CX - 105,
      y: CY,
      vx: 0,
      vy: 0,
      angle: 0,
      dashUntil: 0,
      dashCdUntil: 0,
      pulseCdUntil: 0,
      pulseRingT: 0,
      falling: false,
      fallScale: 1,
    };
    p2Ref.current = {
      x: CX + 105,
      y: CY,
      vx: 0,
      vy: 0,
      angle: Math.PI,
      dashUntil: 0,
      dashCdUntil: 0,
      pulseCdUntil: 0,
      pulseRingT: 0,
      falling: false,
      fallScale: 1,
    };
    titanUntilRef.current = 0;
    anchorUntilRef.current = 0;
    bossFreezeUntilRef.current = 0;
    bossTitanUntilRef.current = 0;
    gravityEdgeUntilRef.current = 0;
    nextCheatAtRef.current = performance.now() + 7000;
    nextMineAtRef.current = performance.now() + 5500;
  }, []);

  const triggerDash = useCallback(
    (who: 1 | 2) => {
      if (playStateRef.current !== 'playing') return;
      const now = performance.now();
      const m = who === 1 ? p1Ref.current : p2Ref.current;
      if (m.falling || now < m.dashCdUntil) return;
      m.dashUntil = now + 260;
      m.dashCdUntil = now + 1150;
      const boost = 560;
      m.vx += Math.cos(m.angle) * boost;
      m.vy += Math.sin(m.angle) * boost;
      soundEngine.playCurveSlice(1.3);
      spawnBurst(m.x, m.y, who === 1 ? '#fbbf24' : '#38bdf8', 10);
    },
    [spawnBurst]
  );

  const triggerPulse = useCallback(
    (who: 1 | 2, mega = false) => {
      if (playStateRef.current !== 'playing') return;
      const now = performance.now();
      const me = who === 1 ? p1Ref.current : p2Ref.current;
      const opp = who === 1 ? p2Ref.current : p1Ref.current;
      if (!mega && (me.falling || now < me.pulseCdUntil)) return;
      if (!mega) me.pulseCdUntil = now + 2600;
      me.pulseRingT = 1;
      soundEngine.playExplosion(mega);

      const dx = opp.x - me.x;
      const dy = opp.y - me.y;
      const dist = Math.hypot(dx, dy) || 1;
      const maxRange = mega ? 260 : 165;
      if (dist < maxRange) {
        const power = (mega ? 680 : 450) * (1 - dist / (maxRange * 1.15));
        const resist = who === 2 && now < anchorUntilRef.current ? 0.25 : 1;
        opp.vx += (dx / dist) * power * resist;
        opp.vy += (dy / dist) * power * resist;
      }

      // Clear nearby mines
      minesRef.current = minesRef.current.filter(
        (mn) => Math.hypot(mn.x - me.x, mn.y - me.y) > maxRange * 0.9
      );
      spawnBurst(me.x, me.y, mega ? '#f43f5e' : '#38bdf8', mega ? 24 : 14);
    },
    [spawnBurst]
  );

  const triggerTrick = useCallback(
    (slot: 1 | 2 | 3 | 4) => {
      if (!isIgorMode || playStateRef.current !== 'playing') return;
      const costs: Record<1 | 2 | 3 | 4, number> = { 1: 35, 2: 35, 3: 45, 4: 30 };
      const cost = costs[slot];
      if (energyRef.current < cost) {
        flashCallout(`НУЖНО ${cost}% ЭНЕРГИИ`);
        return;
      }
      energyRef.current = Math.max(0, energyRef.current - cost);
      setTrickEnergy(Math.round(energyRef.current));
      const now = performance.now();

      if (slot === 1) {
        titanUntilRef.current = now + 5200;
        soundEngine.playTrickSfx('smash');
        flashCallout('🔥 ТИТАН-МАССА x2! (5.2с)', true);
      } else if (slot === 2) {
        triggerPulse(1, true);
        soundEngine.playTrickSfx('intercept');
        flashCallout('💥 МЕГА-УДАРНАЯ ВОЛНА!', true);
      } else if (slot === 3) {
        bossFreezeUntilRef.current = now + 4000;
        soundEngine.playTrickSfx('freeze');
        flashCallout('❄ МЕХ И-И-ГОРЯ ЗАМОРОЖЕН! (4с)', true);
      } else {
        anchorUntilRef.current = now + 4800;
        soundEngine.playTrickSfx('shield');
        flashCallout('🛡 МАГНИТНЫЙ ЯКОРЬ! НЕТ ОТБРОСА! (4.8с)', true);
      }
    },
    [flashCallout, isIgorMode, triggerPulse]
  );

  const finishMatch = useCallback(
    (playerWon: boolean) => {
      playStateRef.current = 'gameover';
      setPlayState('gameover');
      const isBoss = modeRef.current === 'cpu' && difficultyRef.current === 'iigor';
      if (modeRef.current === 'local2p') {
        setWinnerText(playerWon ? 'ПОБЕДИЛ ИГРОК 1!' : 'ПОБЕДИЛ ИГРОК 2!');
      } else if (playerWon) {
        setWinnerText(isBoss ? 'И-И-ГОРЬ СБРОШЕН В ПРОПАСТЬ!' : 'ПОБЕДА В МЕХА-СУМО!');
      } else {
        setWinnerText(isBoss ? 'И-И-ГОРЬ ВЫТОЛКНУЛ ТЕБЯ!' : 'ПОРАЖЕНИЕ НА РИНГЕ!');
      }
      if (playerWon) {
        soundEngine.playVictory();
        if (isBoss) soundEngine.speakRussian('Мой титановый мех улетел с арены!');
      } else {
        soundEngine.playGameOver();
        if (isBoss) soundEngine.speakRussian('Арена Меха-Сумо принадлежит И-И-горю!');
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode: modeRef.current,
          cpuDifficulty: difficultyRef.current,
          won: playerWon,
          maxRally: Math.max(hitsRef.current, 1),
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
    hitsRef.current = 0;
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
            soundEngine.speakRussian('Ринг тает! Попробуй сдвинуть мех И-И-горя!');
          }
        }, 600);
      }, 600);
    }, 600);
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
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)
      ) {
        e.preventDefault();
      }
      if (playStateRef.current === 'idle' || playStateRef.current === 'gameover') {
        if (e.code === 'Space' || e.code === 'Enter') startMatch();
        return;
      }
      if (playStateRef.current !== 'playing') return;

      keysRef.current.add(e.code);
      if (e.code === 'Space') triggerDash(1);
      if (e.code === 'ShiftLeft' || e.code === 'KeyE') triggerPulse(1);
      if (modeRef.current === 'local2p') {
        if (e.code === 'Enter' || e.code === 'NumpadEnter') triggerDash(2);
        if (e.code === 'ShiftRight' || e.code === 'ControlRight') triggerPulse(2);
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
    isIgorMode,
    startMatch,
    toggleFullscreen,
    togglePause,
    triggerDash,
    triggerPulse,
    triggerTrick,
  ]);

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

      if (playing && !pausedRound) {
        // Slowly shrink ring
        ringRRef.current = Math.max(RING_MIN_R, ringRRef.current - dt * 5.2);

        // Spawn periodic proximity mines
        if (now >= nextMineAtRef.current && minesRef.current.length < 4) {
          nextMineAtRef.current = now + 4800 + Math.random() * 2500;
          const a = Math.random() * Math.PI * 2;
          const rad = Math.random() * (ringRRef.current - 50);
          minesRef.current.push({
            x: CX + Math.cos(a) * rad,
            y: CY + Math.sin(a) * rad,
            owner: 0,
            bornAt: now,
          });
        }

        // Boss I-I-Gor logic
        if (modeRef.current === 'cpu' && difficultyRef.current === 'iigor') {
          energyRef.current = Math.min(100, energyRef.current + dt * 8);
          if (Math.floor(now / 150) !== Math.floor((now - dt * 1000) / 150)) {
            setTrickEnergy(Math.round(energyRef.current));
          }
          if (now >= nextCheatAtRef.current) {
            nextCheatAtRef.current = now + 8500 + Math.random() * 4000;
            const roll = Math.floor(Math.random() * 3);
            soundEngine.playTrickSfx('cheat');
            if (roll === 0) {
              bossTitanUntilRef.current = now + 4500;
              flashCallout('И-И-ГОРЬ: СУПЕР-ТЯЖЁЛАЯ БРОНЯ x2!', true);
            } else if (roll === 1) {
              for (let k = 0; k < 3; k++) {
                const a = (Math.PI * 2 * k) / 3 + Math.random();
                const d = Math.min(ringRRef.current - 40, 85);
                minesRef.current.push({
                  x: p1Ref.current.x + Math.cos(a) * d * 0.55,
                  y: p1Ref.current.y + Math.sin(a) * d * 0.55,
                  owner: 2,
                  bornAt: now,
                });
              }
              flashCallout('И-И-ГОРЬ: КОЛЬЦО МАГНИТНЫХ МИН!', true);
            } else {
              gravityEdgeUntilRef.current = now + 4000;
              flashCallout('И-И-ГОРЬ: ТЯГА К КРАЮ ПРОПАСТИ!', true);
            }
          }
        }

        const p1 = p1Ref.current;
        const p2 = p2Ref.current;
        const keys = keysRef.current;
        const is2p = modeRef.current === 'local2p';

        // Player 1 input
        if (!p1.falling) {
          let ax = 0;
          let ay = 0;
          if (keys.has('KeyA') || (!is2p && keys.has('ArrowLeft'))) ax -= 1;
          if (keys.has('KeyD') || (!is2p && keys.has('ArrowRight'))) ax += 1;
          if (keys.has('KeyW') || (!is2p && keys.has('ArrowUp'))) ay -= 1;
          if (keys.has('KeyS') || (!is2p && keys.has('ArrowDown'))) ay += 1;
          const len = Math.hypot(ax, ay);
          if (len > 0) {
            const accel = 760;
            p1.vx += (ax / len) * accel * dt;
            p1.vy += (ay / len) * accel * dt;
            p1.angle = Math.atan2(ay, ax);
          }
          if (now < gravityEdgeUntilRef.current) {
            const dx = p1.x - CX;
            const dy = p1.y - CY;
            const d = Math.hypot(dx, dy) || 1;
            p1.vx += (dx / d) * 190 * dt;
            p1.vy += (dy / d) * 190 * dt;
          }
        }

        // Player 2 / AI input
        const bossFrozen = now < bossFreezeUntilRef.current;
        if (!p2.falling && !bossFrozen) {
          if (is2p) {
            let ax = 0;
            let ay = 0;
            if (keys.has('ArrowLeft')) ax -= 1;
            if (keys.has('ArrowRight')) ax += 1;
            if (keys.has('ArrowUp')) ay -= 1;
            if (keys.has('ArrowDown')) ay += 1;
            const len = Math.hypot(ax, ay);
            if (len > 0) {
              p2.vx += (ax / len) * 760 * dt;
              p2.vy += (ay / len) * 760 * dt;
              p2.angle = Math.atan2(ay, ax);
            }
          } else {
            // Smart Sumo AI: stay safe from edge + charge rival when aligned!
            const distFromCenter = Math.hypot(p2.x - CX, p2.y - CY);
            const dxOpp = p1.x - p2.x;
            const dyOpp = p1.y - p2.y;
            const dOpp = Math.hypot(dxOpp, dyOpp) || 1;

            let tx = p1.x;
            let ty = p1.y;
            if (distFromCenter > ringRRef.current - 58) {
              tx = CX;
              ty = CY;
            }
            const dx = tx - p2.x;
            const dy = ty - p2.y;
            const dl = Math.hypot(dx, dy) || 1;
            const aiAccel =
              difficultyRef.current === 'easy'
                ? 480
                : difficultyRef.current === 'pro'
                ? 640
                : difficultyRef.current === 'master'
                ? 760
                : 820;
            p2.vx += (dx / dl) * aiAccel * dt;
            p2.vy += (dy / dl) * aiAccel * dt;
            p2.angle = Math.atan2(dyOpp, dxOpp);

            if (
              dOpp < 155 &&
              distFromCenter < ringRRef.current - 45 &&
              now >= p2.dashCdUntil &&
              Math.random() < (difficultyRef.current === 'easy' ? 0.02 : 0.07)
            ) {
              triggerDash(2);
            }
            if (
              dOpp < 105 &&
              now >= p2.pulseCdUntil &&
              difficultyRef.current !== 'easy' &&
              Math.random() < 0.05
            ) {
              triggerPulse(2);
            }
          }
        }

        // Physics & damping
        for (const m of [p1, p2]) {
          if (m.falling) {
            m.fallScale = Math.max(0, m.fallScale - dt * 2.2);
          } else {
            const drag = Math.pow(0.11, dt);
            m.vx *= drag;
            m.vy *= drag;
            m.x += m.vx * dt;
            m.y += m.vy * dt;
          }
          if (m.pulseRingT > 0) m.pulseRingT = Math.max(0, m.pulseRingT - dt * 2.6);
        }

        // Mech-vs-Mech heavy elastic sumo collision!
        if (!p1.falling && !p2.falling) {
          const r1 = now < titanUntilRef.current ? MECH_R * 1.24 : MECH_R;
          const r2 = now < bossTitanUntilRef.current ? MECH_R * 1.24 : MECH_R;
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const dist = Math.hypot(dx, dy) || 0.01;
          const minDist = r1 + r2;
          if (dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            p1.x -= nx * overlap * 0.5;
            p1.y -= ny * overlap * 0.5;
            p2.x += nx * overlap * 0.5;
            p2.y += ny * overlap * 0.5;

            const m1 = now < titanUntilRef.current ? 2.1 : 1;
            const m2 = now < bossTitanUntilRef.current ? 2.1 : 1;
            const rvx = p2.vx - p1.vx;
            const rvy = p2.vy - p1.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const e = 1.25;
              const j = (-(1 + e) * velAlongNormal) / (1 / m1 + 1 / m2);
              const dashBonus1 = now < p1.dashUntil ? 260 : 0;
              const dashBonus2 = now < p2.dashUntil ? 260 : 0;
              const p1Resist = now < anchorUntilRef.current ? 0.25 : 1;

              p1.vx -= (nx * (j / m1 + dashBonus2)) * p1Resist;
              p1.vy -= (ny * (j / m1 + dashBonus2)) * p1Resist;
              p2.vx += nx * (j / m2 + dashBonus1);
              p2.vy += ny * (j / m2 + dashBonus1);

              hitsRef.current += 1;
              soundEngine.playPaddleHit(hitsRef.current, dashBonus1 > 0 || dashBonus2 > 0);
              spawnBurst((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, '#fde047', 14);
            }
          }
        }

        // Mine collisions
        for (let i = minesRef.current.length - 1; i >= 0; i--) {
          const mn = minesRef.current[i];
          if (Math.hypot(mn.x - CX, mn.y - CY) > ringRRef.current - 6) {
            minesRef.current.splice(i, 1);
            continue;
          }
          for (const [idx, mech] of [
            [1, p1],
            [2, p2],
          ] as const) {
            if (mech.falling) continue;
            if (mn.owner === idx && now - mn.bornAt < 1200) continue;
            const dx = mech.x - mn.x;
            const dy = mech.y - mn.y;
            const dist = Math.hypot(dx, dy) || 1;
            if (dist < MECH_R + 13) {
              const resist = idx === 1 && now < anchorUntilRef.current ? 0.25 : 1;
              mech.vx += (dx / dist) * 520 * resist;
              mech.vy += (dy / dist) * 520 * resist;
              soundEngine.playExplosion(false);
              spawnBurst(mn.x, mn.y, '#fb7185', 20);
              minesRef.current.splice(i, 1);
              break;
            }
          }
        }

        // Ring-out check!
        const checkOut = (who: 1 | 2, mech: SumoMech) => {
          if (mech.falling) return;
          if (Math.hypot(mech.x - CX, mech.y - CY) > ringRRef.current + 6) {
            mech.falling = true;
            spawnBurst(mech.x, mech.y, who === 1 ? '#fbbf24' : '#38bdf8', 24);
            const scorer = who === 1 ? 2 : 1;
            if (scorer === 1) {
              scoresRef.current.p1 += 1;
              soundEngine.playScore(true);
              flashCallout(
                modeRef.current === 'local2p' ? 'ИГРОК 1 ВЫТОЛКНУЛ P2! +1' : 'НОКАУТ ЗА КРАЙ! +1'
              );
            } else {
              scoresRef.current.p2 += 1;
              soundEngine.playScore(false);
              flashCallout(
                modeRef.current === 'local2p'
                  ? 'ИГРОК 2 ВЫТОЛКНУЛ P1! +1'
                  : 'ВЫЛЕТ ЗА КРАЙ РИНГА!'
              );
            }
            setScores({ ...scoresRef.current });
            if (scoresRef.current.p1 >= winScoreRef.current) {
              finishMatch(true);
            } else if (scoresRef.current.p2 >= winScoreRef.current) {
              finishMatch(false);
            } else {
              roundPauseUntilRef.current = now + 950;
              window.setTimeout(() => {
                if (playStateRef.current === 'playing') resetRound();
              }, 850);
            }
          }
        };
        checkOut(1, p1);
        checkOut(2, p2);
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
        ctx.fillStyle = '#090807';
        ctx.fillRect(0, 0, W, H);
      } else if (curTheme === 'nano' && nanoArtImgRef.current) {
        ctx.drawImage(nanoArtImgRef.current, 0, 0, W, H);
        ctx.fillStyle = 'rgba(5, 8, 18, 0.35)';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, curDesign, modeRef.current === 'cpu' && difficultyRef.current === 'iigor', now, false);
      }

      // Draw Abyss + Shrinking Dohyo Ring
      const r = ringRRef.current;
      ctx.save();
      // Danger outer halo
      ctx.strokeStyle =
        r < 155
          ? `rgba(244, 63, 94, ${0.45 + Math.sin(now * 0.014) * 0.3})`
          : curTheme === 'atari'
          ? 'rgba(251, 191, 36, 0.35)'
          : 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(CX, CY, r + 10, 0, Math.PI * 2);
      ctx.stroke();

      // Main ring surface
      if (curTheme === 'atari') {
        ctx.fillStyle = '#1d1914';
        ctx.beginPath();
        ctx.arc(CX, CY, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(CX, CY, r * 0.55, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const rg = ctx.createRadialGradient(CX, CY, 12, CX, CY, r);
        rg.addColorStop(0, curTheme === 'nano' ? '#1e293b' : '#0f1d3a');
        rg.addColorStop(0.78, '#0b1224');
        rg.addColorStop(1, '#31102a');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(CX, CY, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = curDesign.accentHex;
        ctx.lineWidth = 4;
        ctx.shadowColor = curDesign.accentHex;
        ctx.shadowBlur = 16;
        ctx.stroke();
        // Dohyo inner line
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(CX, CY, r * 0.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Mines
      for (const mn of minesRef.current) {
        ctx.save();
        const pulse = 0.65 + Math.sin(now * 0.015) * 0.35;
        ctx.fillStyle = '#f43f5e';
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = curTheme === 'atari' ? 0 : 12;
        ctx.beginPath();
        ctx.arc(mn.x, mn.y, 11 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Draw Mechs
      const drawMech = (
        m: SumoMech,
        color: string,
        label: string,
        isTitan: boolean,
        isAnchored: boolean,
        isFrozen: boolean
      ) => {
        if (m.fallScale <= 0.02) return;
        const rad = (isTitan ? MECH_R * 1.24 : MECH_R) * m.fallScale;

        // Shockwave ring
        if (m.pulseRingT > 0) {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.globalAlpha = m.pulseRingT;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(m.x, m.y, rad + (1 - m.pulseRingT) * 140, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.angle);

        if (curTheme === 'atari') {
          ctx.fillStyle = isFrozen ? '#38bdf8' : color;
          ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
          ctx.fillStyle = '#0c0b09';
          ctx.fillRect(rad * 0.2, -rad * 0.55, rad * 0.65, rad * 1.1);
        } else {
          const orb = curTheme === 'nano' ? getNanoSprite('orb') : null;
          ctx.fillStyle = isFrozen ? '#38bdf8' : color;
          ctx.shadowColor = color;
          ctx.shadowBlur = now < m.dashUntil ? 24 : 14;
          ctx.beginPath();
          ctx.arc(0, 0, rad, 0, Math.PI * 2);
          ctx.fill();

          if (orb && orb.complete) {
            ctx.save();
            ctx.globalAlpha = 0.55;
            ctx.drawImage(orb, -rad, -rad, rad * 2, rad * 2);
            ctx.restore();
          }

          // Front ram bumper
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(rad * 0.55, 0, rad * 0.28, -Math.PI * 0.45, Math.PI * 0.45);
          ctx.fill();
        }

        if (isAnchored) {
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, rad + 6, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        // Label
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, m.x, m.y - rad - 8);
        ctx.restore();
      };

      drawMech(
        p1Ref.current,
        curTheme === 'atari' ? '#fbbf24' : curDesign.leftPaddleColor,
        modeRef.current === 'local2p' ? 'P1' : playerNameRef.current.slice(0, 8),
        now < titanUntilRef.current,
        now < anchorUntilRef.current,
        false
      );
      drawMech(
        p2Ref.current,
        curTheme === 'atari' ? '#38bdf8' : curDesign.rightPaddleColor,
        modeRef.current === 'local2p'
          ? 'P2'
          : difficultyRef.current === 'iigor'
          ? 'И-И-ГОРЬ'
          : 'CPU',
        now < bossTitanUntilRef.current,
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

      // Scoreboard top
      ctx.save();
      ctx.fillStyle = curTheme === 'atari' ? '#fbbf24' : '#f8fafc';
      ctx.font = '900 28px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${scoresRef.current.p1}  :  ${scoresRef.current.p2}`, CX, 38);
      ctx.restore();

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [finishMatch, flashCallout, resetRound, spawnBurst, triggerDash, triggerPulse]);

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
          {/* Top HUD */}
          <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <InGameAvatarThumb />
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-black tracking-wide text-amber-300 truncate">
                  {isIgorMode ? 'МЕХА-СУМО · БОСС И-И-ГОРЬ' : 'МЕХА-СУМО'}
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

          {/* Canvas */}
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
                aria-label="Меха-Сумо"
              />
              {crtScanlines && (
                <div className="pointer-events-none absolute inset-0 crt-scanlines opacity-65" />
              )}

              {callout && playState === 'playing' && (
                <div className="pointer-events-none absolute top-11 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg bg-black/80 border border-amber-400/50 text-amber-300 text-xs sm:text-sm font-black tracking-wide text-center">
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
                    {isIgorMode ? 'МЕХА-СУМО И-И-ГОРЯ' : 'МЕХА-СУМО'}
                  </div>
                  <p className="max-w-lg text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {mode === 'local2p'
                      ? `Битва на тающем ринге до ${winScore} сбросов! P1 (WASD + Пробел таран + Shift волна) против P2 (Стрелки + Enter + Прав. Shift). Берегитесь мин!`
                      : isIgorMode
                      ? `Вытолкни мех И-И-горя с тающего ринга ${winScore} раз! WASD — движение, Пробел — таран, Shift — ударная волна, 1–4 — финты!`
                      : `Сталкивай соперника с сужающейся платформы до ${winScore} побед! WASD / Стрелки — тяга, Пробел — таран-рывок, Shift — ударная волна!`}
                  </p>
                  <button
                    type="button"
                    onClick={startMatch}
                    className="px-6 py-2.5 text-sm font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14100b] cursor-pointer"
                  >
                    Выйти на ринг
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
            <div className="grid grid-cols-3 gap-1 w-32">
              <div />
              <button
                type="button"
                {...makeHoldButtonProps((p) => {
                  if (p) keysRef.current.add('KeyW');
                  else keysRef.current.delete('KeyW');
                })}
                className="py-2 rounded-lg bg-white/10 text-xs font-bold"
              >
                ▲
              </button>
              <div />
              <button
                type="button"
                {...makeHoldButtonProps((p) => {
                  if (p) keysRef.current.add('KeyA');
                  else keysRef.current.delete('KeyA');
                })}
                className="py-2 rounded-lg bg-white/10 text-xs font-bold"
              >
                ◀
              </button>
              <button
                type="button"
                {...makeHoldButtonProps((p) => {
                  if (p) keysRef.current.add('KeyS');
                  else keysRef.current.delete('KeyS');
                })}
                className="py-2 rounded-lg bg-white/10 text-xs font-bold"
              >
                ▼
              </button>
              <button
                type="button"
                {...makeHoldButtonProps((p) => {
                  if (p) keysRef.current.add('KeyD');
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
                onClick={() => triggerPulse(1)}
                className="px-3.5 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-xs font-bold"
              >
                Волна
              </button>
              <button
                type="button"
                onClick={() => triggerDash(1)}
                className="px-4 py-2.5 rounded-xl bg-amber-500 text-[#14100b] text-xs font-bold"
              >
                ⚡ Таран
              </button>
            </div>
          </div>

          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2 shrink-0">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-amber-300 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Финты Меха-Сумо (1–4)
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
                  1 · Титан x2 (35%)
                </button>
                <button
                  type="button"
                  onClick={() => triggerTrick(2)}
                  className="px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  2 · Нова (35%)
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
                  4 · Якорь (30%)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
