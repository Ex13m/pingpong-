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

interface MagnetSoccerArenaProps {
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
const FIELD_PAD = 36;
const GOAL_HALF = 96;
const PLAYER_R = 23;
const BALL_R = 16;

interface SoccerPlayer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kickRingT: number;
  kickCdUntil: number;
  magnetActive: boolean;
}

interface SoccerBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  isFire: boolean;
  warpCdUntil: number;
  trail: { x: number; y: number }[];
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

export const MagnetSoccerArena: React.FC<MagnetSoccerArenaProps> = ({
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
  const p1Ref = useRef<SoccerPlayer>({
    x: 240,
    y: H / 2,
    vx: 0,
    vy: 0,
    kickRingT: 0,
    kickCdUntil: 0,
    magnetActive: false,
  });
  const p2Ref = useRef<SoccerPlayer>({
    x: W - 240,
    y: H / 2,
    vx: 0,
    vy: 0,
    kickRingT: 0,
    kickCdUntil: 0,
    magnetActive: false,
  });
  const ballRef = useRef<SoccerBall>({
    x: W / 2,
    y: H / 2,
    vx: 0,
    vy: 0,
    isFire: false,
    warpCdUntil: 0,
    trail: [],
  });
  const particlesRef = useRef<Particle[]>([]);
  const kicksRef = useRef(0);
  const energyRef = useRef(100);
  const kickoffPauseUntilRef = useRef(0);

  // Tricks & Boss Cheats
  const powerShotUntilRef = useRef(0);
  const goalShieldUntilRef = useRef(0);
  const bossFreezeUntilRef = useRef(0);
  const vortexGoalUntilRef = useRef(0);
  const bossGoalWallUntilRef = useRef(0);
  const portalsLockedUntilRef = useRef(0);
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

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 14) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 70 + Math.random() * 220;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.42 + Math.random() * 0.25,
        maxLife: 0.68,
        color,
        size: 3 + Math.random() * 3.5,
      });
    }
  }, []);

  const resetKickoff = useCallback(() => {
    p1Ref.current = {
      x: 240,
      y: H / 2,
      vx: 0,
      vy: 0,
      kickRingT: 0,
      kickCdUntil: 0,
      magnetActive: false,
    };
    p2Ref.current = {
      x: W - 240,
      y: H / 2,
      vx: 0,
      vy: 0,
      kickRingT: 0,
      kickCdUntil: 0,
      magnetActive: false,
    };
    ballRef.current = {
      x: W / 2,
      y: H / 2,
      vx: (Math.random() - 0.5) * 60,
      vy: (Math.random() - 0.5) * 60,
      isFire: false,
      warpCdUntil: 0,
      trail: [],
    };
    kickoffPauseUntilRef.current = performance.now() + 450;
  }, []);

  const triggerKick = useCallback(
    (who: 1 | 2) => {
      if (playStateRef.current !== 'playing') return;
      const now = performance.now();
      const pl = who === 1 ? p1Ref.current : p2Ref.current;
      if (now < pl.kickCdUntil) return;
      pl.kickCdUntil = now + 420;
      pl.kickRingT = 1;

      const b = ballRef.current;
      const dx = b.x - pl.x;
      const dy = b.y - pl.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist <= PLAYER_R + BALL_R + 58) {
        const mult = who === 1 && now < powerShotUntilRef.current ? 1.45 : 1;
        const speed = 780 * mult;
        b.vx = (dx / dist) * speed + pl.vx * 0.25;
        b.vy = (dy / dist) * speed + pl.vy * 0.25;
        b.isFire = true;
        kicksRef.current += 1;
        soundEngine.playPaddleHit(kicksRef.current, true);
        spawnBurst(b.x, b.y, who === 1 ? '#fbbf24' : '#38bdf8', 18);
      } else {
        soundEngine.playCurveSlice(0.8);
      }
    },
    [spawnBurst]
  );

  const triggerTrick = useCallback(
    (slot: 1 | 2 | 3 | 4) => {
      if (!isIgorMode || playStateRef.current !== 'playing') return;
      const costs: Record<1 | 2 | 3 | 4, number> = { 1: 30, 2: 35, 3: 45, 4: 40 };
      const cost = costs[slot];
      if (energyRef.current < cost) {
        flashCallout(`НУЖНО ${cost}% ЭНЕРГИИ`);
        return;
      }
      energyRef.current = Math.max(0, energyRef.current - cost);
      setTrickEnergy(Math.round(energyRef.current));
      const now = performance.now();

      if (slot === 1) {
        powerShotUntilRef.current = now + 5500;
        soundEngine.playTrickSfx('smash');
        flashCallout('🔥 ПУШЕЧНЫЙ УДАР x1.5! (5.5с)', true);
      } else if (slot === 2) {
        goalShieldUntilRef.current = now + 5500;
        soundEngine.playTrickSfx('shield');
        flashCallout('🛡 СИЛОВОЙ ЩИТ ВОРОТ! (5.5с)', true);
      } else if (slot === 3) {
        bossFreezeUntilRef.current = now + 4000;
        soundEngine.playTrickSfx('freeze');
        flashCallout('❄ И-И-ГОРЬ ЗАМОРОЖЕН! (4с)', true);
      } else {
        vortexGoalUntilRef.current = now + 4500;
        soundEngine.playTrickSfx('intercept');
        flashCallout('🧲 МАГНИТНЫЙ ВИХРЬ В ВОРОТА БОССА! (4.5с)', true);
      }
    },
    [flashCallout, isIgorMode]
  );

  const finishMatch = useCallback(
    (playerWon: boolean) => {
      playStateRef.current = 'gameover';
      setPlayState('gameover');
      const isBoss = modeRef.current === 'cpu' && difficultyRef.current === 'iigor';
      if (modeRef.current === 'local2p') {
        setWinnerText(playerWon ? 'ПОБЕДИЛ ИГРОК 1!' : 'ПОБЕДИЛ ИГРОК 2!');
      } else if (playerWon) {
        setWinnerText(isBoss ? 'ВОРОТА И-И-ГОРЯ РАЗГРОМЛЕНЫ!' : 'ПОБЕДА В МАГНИТ-ФУТБОЛЕ!');
      } else {
        setWinnerText(isBoss ? 'И-И-ГОРЬ ЗАБРАЛ КУБОК!' : 'ПОРАЖЕНИЕ НА СТАДИОНЕ!');
      }
      if (playerWon) {
        soundEngine.playVictory();
        if (isBoss) soundEngine.speakRussian('Ты пробил мои магнитные ворота!');
      } else {
        soundEngine.playGameOver();
        if (isBoss) soundEngine.speakRussian('Гол в девятку! Кубок за И-И-горем!');
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode: modeRef.current,
          cpuDifficulty: difficultyRef.current,
          won: playerWon,
          maxRally: Math.max(kicksRef.current, 1),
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
    kicksRef.current = 0;
    setScores({ p1: 0, p2: 0 });
    setWinnerText('');
    energyRef.current = 100;
    setTrickEnergy(100);
    powerShotUntilRef.current = 0;
    goalShieldUntilRef.current = 0;
    bossFreezeUntilRef.current = 0;
    vortexGoalUntilRef.current = 0;
    bossGoalWallUntilRef.current = 0;
    portalsLockedUntilRef.current = 0;
    nextCheatAtRef.current = performance.now() + 7500;
    resetKickoff();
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
            soundEngine.speakRussian('Магнитное поле включено! Попробуй забить И-И-горю!');
          }
        }, 600);
      }, 600);
    }, 600);
  }, [onRematchStart, resetKickoff]);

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
    resetKickoff();
  }, [resetKickoff]);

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
      if (e.code === 'Space') triggerKick(1);
      if (modeRef.current === 'local2p' && (e.code === 'Enter' || e.code === 'NumpadEnter')) {
        triggerKick(2);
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
  }, [exitFullscreen, isIgorMode, startMatch, toggleFullscreen, togglePause, triggerKick, triggerTrick]);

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
      const paused = now < kickoffPauseUntilRef.current;

      // Sweeping autonomous mini-keeper drones
      const keeperY1 = H / 2 + Math.sin(now * 0.0024) * 58;
      const keeperY2 = H / 2 + Math.cos(now * 0.0026) * 58;
      const keeperX1 = FIELD_PAD + 20;
      const keeperX2 = W - FIELD_PAD - 20;

      if (playing && !paused) {
        // Boss cheats
        if (modeRef.current === 'cpu' && difficultyRef.current === 'iigor') {
          energyRef.current = Math.min(100, energyRef.current + dt * 8);
          if (Math.floor(now / 150) !== Math.floor((now - dt * 1000) / 150)) {
            setTrickEnergy(Math.round(energyRef.current));
          }
          if (now >= nextCheatAtRef.current) {
            nextCheatAtRef.current = now + 8800 + Math.random() * 4000;
            const roll = Math.floor(Math.random() * 3);
            soundEngine.playTrickSfx('cheat');
            if (roll === 0) {
              bossGoalWallUntilRef.current = now + 4500;
              flashCallout('И-И-ГОРЬ: БЕТОННЫЙ БАРЬЕР ВОРОТ!', true);
            } else if (roll === 1) {
              ballRef.current.vx -= 460;
              ballRef.current.isFire = true;
              flashCallout('И-И-ГОРЬ: МАГНИТНЫЙ ОТБРОС МЯЧА!', true);
            } else {
              portalsLockedUntilRef.current = now + 5000;
              flashCallout('И-И-ГОРЬ: БЛОКИРОВКА ТЕЛЕПОРТОВ!', true);
            }
          }
        }

        const p1 = p1Ref.current;
        const p2 = p2Ref.current;
        const b = ballRef.current;
        const keys = keysRef.current;
        const is2p = modeRef.current === 'local2p';

        // P1 controls
        let ax1 = 0;
        let ay1 = 0;
        if (keys.has('KeyA') || (!is2p && keys.has('ArrowLeft'))) ax1 -= 1;
        if (keys.has('KeyD') || (!is2p && keys.has('ArrowRight'))) ax1 += 1;
        if (keys.has('KeyW') || (!is2p && keys.has('ArrowUp'))) ay1 -= 1;
        if (keys.has('KeyS') || (!is2p && keys.has('ArrowDown'))) ay1 += 1;
        const l1 = Math.hypot(ax1, ay1);
        if (l1 > 0) {
          p1.vx = (ax1 / l1) * 390;
          p1.vy = (ay1 / l1) * 390;
        } else {
          p1.vx *= Math.pow(0.02, dt);
          p1.vy *= Math.pow(0.02, dt);
        }
        p1.magnetActive = keys.has('ShiftLeft') || keys.has('KeyE');

        // P2 / AI
        if (now >= bossFreezeUntilRef.current) {
          if (is2p) {
            let ax2 = 0;
            let ay2 = 0;
            if (keys.has('ArrowLeft')) ax2 -= 1;
            if (keys.has('ArrowRight')) ax2 += 1;
            if (keys.has('ArrowUp')) ay2 -= 1;
            if (keys.has('ArrowDown')) ay2 += 1;
            const l2 = Math.hypot(ax2, ay2);
            if (l2 > 0) {
              p2.vx = (ax2 / l2) * 390;
              p2.vy = (ay2 / l2) * 390;
            } else {
              p2.vx *= Math.pow(0.02, dt);
              p2.vy *= Math.pow(0.02, dt);
            }
            p2.magnetActive = keys.has('ShiftRight') || keys.has('ControlRight');
          } else {
            // Soccer AI: position slightly behind ball relative to P1 goal and shoot!
            const targetX = b.x < W - 90 ? b.x + 26 : b.x - 16;
            const targetY = b.y;
            const dx = targetX - p2.x;
            const dy = targetY - p2.y;
            const dist = Math.hypot(dx, dy) || 1;
            const aiSp =
              difficultyRef.current === 'easy'
                ? 245
                : difficultyRef.current === 'pro'
                ? 335
                : difficultyRef.current === 'master'
                ? 385
                : 410;
            p2.vx = (dx / dist) * aiSp;
            p2.vy = (dy / dist) * aiSp;
            const dBall = Math.hypot(b.x - p2.x, b.y - p2.y);
            p2.magnetActive = dBall > 48 && dBall < 145 && b.x > p2.x - 20 && difficultyRef.current !== 'easy';
            if (dBall < PLAYER_R + BALL_R + 36 && b.x < p2.x && now >= p2.kickCdUntil) {
              triggerKick(2);
            }
          }
        } else {
          p2.vx = 0;
          p2.vy = 0;
          p2.magnetActive = false;
        }

        // Update players & magnet attraction
        for (const [idx, pl] of [
          [1, p1],
          [2, p2],
        ] as const) {
          pl.x = Math.max(FIELD_PAD + PLAYER_R, Math.min(W - FIELD_PAD - PLAYER_R, pl.x + pl.vx * dt));
          pl.y = Math.max(FIELD_PAD + PLAYER_R, Math.min(H - FIELD_PAD - PLAYER_R, pl.y + pl.vy * dt));
          if (pl.kickRingT > 0) pl.kickRingT = Math.max(0, pl.kickRingT - dt * 3.2);

          if (pl.magnetActive) {
            const dx = pl.x - b.x;
            const dy = pl.y - b.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d < 185 && d > PLAYER_R + BALL_R) {
              const pull = 780 * (1 - d / 200);
              b.vx += (dx / d) * pull * dt;
              b.vy += (dy / d) * pull * dt;
            }
          }

          // Striker-ball contact
          const dx = b.x - pl.x;
          const dy = b.y - pl.y;
          const d = Math.hypot(dx, dy) || 0.01;
          if (d < PLAYER_R + BALL_R) {
            const nx = dx / d;
            const ny = dy / d;
            b.x = pl.x + nx * (PLAYER_R + BALL_R + 1);
            b.y = pl.y + ny * (PLAYER_R + BALL_R + 1);
            b.vx = nx * 360 + pl.vx * 0.72;
            b.vy = ny * 360 + pl.vy * 0.72;
            b.isFire = false;
            soundEngine.playPaddleHit(idx, false);
          }
        }

        // Keeper drone deflections
        for (const [kx, ky] of [
          [keeperX1, keeperY1],
          [keeperX2, keeperY2],
        ]) {
          const dx = b.x - kx;
          const dy = b.y - ky;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 14 + BALL_R) {
            const nx = dx / d;
            const ny = dy / d;
            b.x = kx + nx * (14 + BALL_R + 1);
            b.y = ky + ny * (14 + BALL_R + 1);
            const sp = Math.max(360, Math.hypot(b.vx, b.vy));
            b.vx = nx * sp;
            b.vy = ny * sp;
            soundEngine.playWallBounce();
            spawnBurst(kx, ky, '#38bdf8', 8);
          }
        }

        // Player vortex trick toward boss goal
        if (now < vortexGoalUntilRef.current) {
          const dx = W - FIELD_PAD - b.x;
          const dy = H / 2 - b.y;
          const d = Math.hypot(dx, dy) || 1;
          b.vx += (dx / d) * 680 * dt;
          b.vy += (dy / d) * 680 * dt;
        }

        // Ball motion & friction
        b.vx *= Math.pow(0.45, dt);
        b.vy *= Math.pow(0.45, dt);
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 14) b.trail.shift();

        // Top/Bottom walls + Warp Portals at center!
        const portalsOpen = now >= portalsLockedUntilRef.current;
        const nearPortalX = Math.abs(b.x - W / 2) < 58;
        if (b.y < FIELD_PAD + BALL_R) {
          if (portalsOpen && nearPortalX && now >= b.warpCdUntil) {
            b.y = H - FIELD_PAD - BALL_R - 4;
            b.warpCdUntil = now + 500;
            soundEngine.playTrickSfx('teleport');
            spawnBurst(b.x, FIELD_PAD, '#a855f7', 12);
            spawnBurst(b.x, H - FIELD_PAD, '#a855f7', 12);
          } else {
            b.y = FIELD_PAD + BALL_R;
            b.vy = Math.abs(b.vy) * 0.85;
            soundEngine.playWallBounce();
          }
        } else if (b.y > H - FIELD_PAD - BALL_R) {
          if (portalsOpen && nearPortalX && now >= b.warpCdUntil) {
            b.y = FIELD_PAD + BALL_R + 4;
            b.warpCdUntil = now + 500;
            soundEngine.playTrickSfx('teleport');
            spawnBurst(b.x, H - FIELD_PAD, '#a855f7', 12);
            spawnBurst(b.x, FIELD_PAD, '#a855f7', 12);
          } else {
            b.y = H - FIELD_PAD - BALL_R;
            b.vy = -Math.abs(b.vy) * 0.85;
            soundEngine.playWallBounce();
          }
        }

        // Left / Right goals & walls
        const inGoalY = Math.abs(b.y - H / 2) < GOAL_HALF;
        if (b.x < FIELD_PAD + BALL_R) {
          if (inGoalY && now >= goalShieldUntilRef.current) {
            scoresRef.current.p2 += 1;
            setScores({ ...scoresRef.current });
            soundEngine.playScore(false);
            spawnBurst(FIELD_PAD, b.y, '#38bdf8', 24);
            flashCallout(
              modeRef.current === 'local2p' ? '⚽ ГОООЛ ИГРОКА 2! +1' : '⚽ ГОЛ В ТВОИ ВОРОТА!'
            );
            if (scoresRef.current.p2 >= winScoreRef.current) finishMatch(false);
            else resetKickoff();
          } else {
            b.x = FIELD_PAD + BALL_R;
            b.vx = Math.abs(b.vx) * 0.9;
            soundEngine.playWallBounce();
          }
        } else if (b.x > W - FIELD_PAD - BALL_R) {
          if (inGoalY && now >= bossGoalWallUntilRef.current) {
            scoresRef.current.p1 += 1;
            setScores({ ...scoresRef.current });
            soundEngine.playScore(true);
            spawnBurst(W - FIELD_PAD, b.y, '#fbbf24', 24);
            flashCallout('⚽ ГОООЛ! +1');
            if (scoresRef.current.p1 >= winScoreRef.current) finishMatch(true);
            else resetKickoff();
          } else {
            b.x = W - FIELD_PAD - BALL_R;
            b.vx = -Math.abs(b.vx) * 0.9;
            soundEngine.playWallBounce();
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

      // Render Backdrop
      if (curTheme === 'atari') {
        ctx.fillStyle = '#0c1f12';
        ctx.fillRect(0, 0, W, H);
      } else if (curTheme === 'nano' && nanoArtImgRef.current) {
        ctx.drawImage(nanoArtImgRef.current, 0, 0, W, H);
        ctx.fillStyle = 'rgba(5, 16, 18, 0.44)';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, curDesign, modeRef.current === 'cpu' && difficultyRef.current === 'iigor', now, false);
      }

      // Pitch markings
      ctx.save();
      ctx.strokeStyle = curTheme === 'atari' ? '#86efac' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 3;
      ctx.strokeRect(FIELD_PAD, FIELD_PAD, W - FIELD_PAD * 2, H - FIELD_PAD * 2);
      ctx.beginPath();
      ctx.moveTo(W / 2, FIELD_PAD);
      ctx.lineTo(W / 2, H - FIELD_PAD);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 72, 0, Math.PI * 2);
      ctx.stroke();

      // Side Warp Portals
      const portalsOpen = now >= portalsLockedUntilRef.current;
      ctx.strokeStyle = portalsOpen ? '#c084fc' : '#64748b';
      ctx.lineWidth = 6;
      ctx.shadowColor = portalsOpen ? '#c084fc' : 'transparent';
      ctx.shadowBlur = curTheme === 'atari' ? 0 : 16;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 58, FIELD_PAD);
      ctx.lineTo(W / 2 + 58, FIELD_PAD);
      ctx.moveTo(W / 2 - 58, H - FIELD_PAD);
      ctx.lineTo(W / 2 + 58, H - FIELD_PAD);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Goals
      ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
      ctx.fillRect(8, H / 2 - GOAL_HALF, FIELD_PAD - 8, GOAL_HALF * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.fillRect(W - FIELD_PAD, H / 2 - GOAL_HALF, FIELD_PAD - 8, GOAL_HALF * 2);
      if (now < goalShieldUntilRef.current) {
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(FIELD_PAD, H / 2 - GOAL_HALF);
        ctx.lineTo(FIELD_PAD, H / 2 + GOAL_HALF);
        ctx.stroke();
      }
      if (now < bossGoalWallUntilRef.current) {
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(W - FIELD_PAD, H / 2 - GOAL_HALF);
        ctx.lineTo(W - FIELD_PAD, H / 2 + GOAL_HALF);
        ctx.stroke();
      }
      ctx.restore();

      // Keeper Drones
      for (const [kx, ky, col] of [
        [keeperX1, keeperY1, '#fbbf24'],
        [keeperX2, keeperY2, '#38bdf8'],
      ] as const) {
        ctx.save();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(kx, ky, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Draw Players
      const drawPlayer = (pl: SoccerPlayer, color: string, label: string, frozen: boolean) => {
        if (pl.magnetActive) {
          ctx.save();
          ctx.strokeStyle = '#c084fc';
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pl.x, pl.y, 68 + Math.sin(now * 0.02) * 8, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        if (pl.kickRingT > 0) {
          ctx.save();
          ctx.strokeStyle = '#fde047';
          ctx.globalAlpha = pl.kickRingT;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(pl.x, pl.y, PLAYER_R + (1 - pl.kickRingT) * 52, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.fillStyle = frozen ? '#38bdf8' : color;
        ctx.shadowColor = color;
        ctx.shadowBlur = curTheme === 'atari' ? 0 : 14;
        if (curTheme === 'atari') {
          ctx.fillRect(pl.x - PLAYER_R, pl.y - PLAYER_R, PLAYER_R * 2, PLAYER_R * 2);
        } else {
          ctx.beginPath();
          ctx.arc(pl.x, pl.y, PLAYER_R, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        ctx.restore();
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, pl.x, pl.y - PLAYER_R - 7);
        ctx.restore();
      };

      drawPlayer(
        p1Ref.current,
        curTheme === 'atari' ? '#fbbf24' : curDesign.leftPaddleColor,
        modeRef.current === 'local2p' ? 'P1' : playerNameRef.current.slice(0, 8),
        false
      );
      drawPlayer(
        p2Ref.current,
        curTheme === 'atari' ? '#38bdf8' : curDesign.rightPaddleColor,
        modeRef.current === 'local2p'
          ? 'P2'
          : difficultyRef.current === 'iigor'
          ? 'И-И-ГОРЬ'
          : 'CPU',
        now < bossFreezeUntilRef.current
      );

      // Ball & trail
      const b = ballRef.current;
      for (let i = 0; i < b.trail.length; i++) {
        const pt = b.trail[i];
        const a = (i + 1) / b.trail.length;
        ctx.save();
        ctx.globalAlpha = a * 0.35;
        ctx.fillStyle = b.isFire ? '#f97316' : '#ffffff';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, BALL_R * a * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.save();
      if (curTheme === 'atari') {
        ctx.fillStyle = b.isFire ? '#f97316' : '#ffffff';
        ctx.fillRect(b.x - BALL_R * 0.8, b.y - BALL_R * 0.8, BALL_R * 1.6, BALL_R * 1.6);
      } else {
        const orb = curTheme === 'nano' ? getNanoSprite('orb') : null;
        ctx.fillStyle = b.isFire ? '#f97316' : '#ffffff';
        ctx.shadowColor = b.isFire ? '#f97316' : '#38bdf8';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        if (orb && orb.complete) {
          ctx.drawImage(orb, b.x - BALL_R, b.y - BALL_R, BALL_R * 2, BALL_R * 2);
        }
      }
      ctx.restore();

      // Particles
      for (const p of particlesRef.current) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.restore();
      }

      // Score top
      ctx.save();
      ctx.fillStyle = curTheme === 'atari' ? '#fbbf24' : '#f8fafc';
      ctx.font = '900 28px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${scoresRef.current.p1}  :  ${scoresRef.current.p2}`, W / 2, 26);
      ctx.restore();

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [finishMatch, flashCallout, resetKickoff, spawnBurst, triggerKick]);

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
                  {isIgorMode ? 'МАГНИТ-ФУТБОЛ · БОСС И-И-ГОРЬ' : 'МАГНИТ-ФУТБОЛ'}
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
                aria-label="Магнит-Футбол"
              />
              {crtScanlines && (
                <div className="pointer-events-none absolute inset-0 crt-scanlines opacity-65" />
              )}
              {callout && playState === 'playing' && (
                <div className="pointer-events-none absolute top-9 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg bg-black/80 border border-amber-400/50 text-amber-300 text-xs sm:text-sm font-black tracking-wide text-center">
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
                    {isIgorMode ? 'МАГНИТ-ФУТБОЛ И-И-ГОРЯ' : 'МАГНИТ-ФУТБОЛ'}
                  </div>
                  <p className="max-w-lg text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {mode === 'local2p'
                      ? `Футбол с телепортами до ${winScore} голов! P1 (WASD + Пробел удар + Shift магнит) против P2 (Стрелки + Enter + Прав. Shift)!`
                      : isIgorMode
                      ? `Забей И-И-горю ${winScore} голов! WASD — бег, Пробел — пушечный удар, Shift — притянуть мяч магнитом, 1–4 — финты!`
                      : `Аркадный футбол до ${winScore} голов с дронами-вратарями и телепортами по бортам! WASD / Стрелки — бег, Пробел — удар, Shift — магнит!`}
                  </p>
                  <button
                    type="button"
                    onClick={startMatch}
                    className="px-6 py-2.5 text-sm font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14100b] cursor-pointer"
                  >
                    Начать матч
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
                {...makeHoldButtonProps((p) => {
                  if (p) keysRef.current.add('ShiftLeft');
                  else keysRef.current.delete('ShiftLeft');
                })}
                className="px-3.5 py-2.5 rounded-xl bg-purple-500/20 border border-purple-400/50 text-purple-200 text-xs font-bold"
              >
                🧲 Магнит
              </button>
              <button
                type="button"
                onClick={() => triggerKick(1)}
                className="px-4 py-2.5 rounded-xl bg-amber-500 text-[#14100b] text-xs font-bold"
              >
                ⚽ Удар
              </button>
            </div>
          </div>

          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2 shrink-0">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-amber-300 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Финты Магнит-Футбола (1–4)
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
                  1 · Пушка x1.5 (30%)
                </button>
                <button
                  type="button"
                  onClick={() => triggerTrick(2)}
                  className="px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5" />
                  2 · Щит ворот (35%)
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
                  className="px-3 py-2 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/40 text-purple-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Magnet className="w-3.5 h-3.5" />
                  4 · Вихрь (40%)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
