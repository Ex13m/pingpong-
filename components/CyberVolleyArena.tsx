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

interface CyberVolleyArenaProps {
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
const FLOOR_Y = 516;
const NET_W = 14;
const NET_H = 164;
const PLAYER_R = 38;
const BALL_R = 19;

interface VolleyPlayer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  onGround: boolean;
  spikeUntil: number;
  spikeCdUntil: number;
}

interface VolleyBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  isFire: boolean;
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

export const CyberVolleyArena: React.FC<CyberVolleyArenaProps> = ({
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
  const p1Ref = useRef<VolleyPlayer>({
    x: 220,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    onGround: true,
    spikeUntil: 0,
    spikeCdUntil: 0,
  });
  const p2Ref = useRef<VolleyPlayer>({
    x: W - 220,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    onGround: true,
    spikeUntil: 0,
    spikeCdUntil: 0,
  });
  const ballRef = useRef<VolleyBall>({
    x: 220,
    y: 200,
    vx: 0,
    vy: 0,
    isFire: false,
    trail: [],
  });

  const netXRef = useRef(W / 2);
  const rallyRef = useRef(0);
  const maxRallyRef = useRef(0);
  const energyRef = useRef(100);
  const particlesRef = useRef<Particle[]>([]);
  const bonusRingYRef = useRef(190);
  const doublePointArmedRef = useRef(false);
  const servePauseUntilRef = useRef(0);

  // Tricks & Boss cheats
  const meteorSpikeUntilRef = useRef(0);
  const giantDomeUntilRef = useRef(0);
  const bossFreezeUntilRef = useRef(0);
  const lowGravUntilRef = useRef(0);
  const shiftNetUntilRef = useRef(0);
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
      const sp = 80 + Math.random() * 220;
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

  const resetServe = useCallback((serveTo: 1 | 2) => {
    netXRef.current = W / 2;
    p1Ref.current = {
      x: 220,
      y: FLOOR_Y,
      vx: 0,
      vy: 0,
      onGround: true,
      spikeUntil: 0,
      spikeCdUntil: 0,
    };
    p2Ref.current = {
      x: W - 220,
      y: FLOOR_Y,
      vx: 0,
      vy: 0,
      onGround: true,
      spikeUntil: 0,
      spikeCdUntil: 0,
    };
    ballRef.current = {
      x: serveTo === 1 ? 230 : W - 230,
      y: 190,
      vx: 0,
      vy: -60,
      isFire: false,
      trail: [],
    };
    rallyRef.current = 0;
    doublePointArmedRef.current = false;
    servePauseUntilRef.current = performance.now() + 450;
  }, []);

  const triggerSpike = useCallback(
    (who: 1 | 2) => {
      if (playStateRef.current !== 'playing') return;
      const now = performance.now();
      const pl = who === 1 ? p1Ref.current : p2Ref.current;
      if (now < pl.spikeCdUntil) return;
      pl.spikeUntil = now + 220;
      pl.spikeCdUntil = now + 520;

      const b = ballRef.current;
      const dx = b.x - pl.x;
      const dy = b.y - (pl.y - 16);
      const dist = Math.hypot(dx, dy);
      const reach = (who === 1 && now < giantDomeUntilRef.current ? PLAYER_R * 1.32 : PLAYER_R) + BALL_R + 34;
      if (dist <= reach) {
        const dirX = who === 1 ? 1 : -1;
        const power = who === 1 && now < meteorSpikeUntilRef.current ? 820 : 690;
        b.vx = dirX * power;
        b.vy = pl.onGround ? -380 : 210;
        b.isFire = true;
        rallyRef.current += 1;
        if (rallyRef.current > maxRallyRef.current) maxRallyRef.current = rallyRef.current;
        soundEngine.playPaddleHit(rallyRef.current, true);
        spawnBurst(b.x, b.y, '#fbbf24', 18);
        flashCallout(who === 1 ? '🔥 СУПЕР-ГВОЗДЬ!' : '⚡ МОЩНОЕ ГАШЕНИЕ!');
      } else {
        soundEngine.playCurveSlice(0.8);
      }
    },
    [flashCallout, spawnBurst]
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
        meteorSpikeUntilRef.current = now + 6000;
        soundEngine.playTrickSfx('smash');
        flashCallout('🔥 МЕТЕОР-ГВОЗДЬ x2! (6с)', true);
      } else if (slot === 2) {
        giantDomeUntilRef.current = now + 6000;
        soundEngine.playTrickSfx('shield');
        flashCallout('🛡 ГИГАНТСКИЙ КУПОЛ! (6с)', true);
      } else if (slot === 3) {
        bossFreezeUntilRef.current = now + 4000;
        soundEngine.playTrickSfx('freeze');
        flashCallout('❄ И-И-ГОРЬ ЗАМОРОЖЕН! (4с)', true);
      } else {
        // Gravity Drop straight onto boss court!
        const b = ballRef.current;
        if (b.x > netXRef.current) {
          b.vx *= 0.4;
          b.vy = 760;
          b.isFire = true;
        } else {
          b.vx = 560;
          b.vy = -260;
          b.isFire = true;
        }
        soundEngine.playTrickSfx('intercept');
        flashCallout('⚡ СБРОС ГРАВИТАЦИИ НА ПОЛЕ БОССА!', true);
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
        setWinnerText(isBoss ? 'СЕТКА И-И-ГОРЯ ПРОБИТА!' : 'ПОБЕДА В КИБЕР-ВОЛЕЙБОЛЕ!');
      } else {
        setWinnerText(isBoss ? 'И-И-ГОРЬ ЗАБРАЛ МАТЧ!' : 'ПОРАЖЕНИЕ НА КОРТЕ!');
      }
      if (playerWon) {
        soundEngine.playVictory();
        if (isBoss) soundEngine.speakRussian('Твои гашения прожгли мой кибер-корт!');
      } else {
        soundEngine.playGameOver();
        if (isBoss) soundEngine.speakRussian('Мяч на твоей половине! Подача за И-И-горем!');
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode: modeRef.current,
          cpuDifficulty: difficultyRef.current,
          won: playerWon,
          maxRally: Math.max(maxRallyRef.current, 1),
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
    maxRallyRef.current = 0;
    setScores({ p1: 0, p2: 0 });
    setWinnerText('');
    energyRef.current = 100;
    setTrickEnergy(100);
    meteorSpikeUntilRef.current = 0;
    giantDomeUntilRef.current = 0;
    bossFreezeUntilRef.current = 0;
    lowGravUntilRef.current = 0;
    shiftNetUntilRef.current = 0;
    nextCheatAtRef.current = performance.now() + 7500;
    resetServe(1);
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
            soundEngine.speakRussian('Лазерная сетка поднята! Принимай подачу И-И-горя!');
          }
        }, 600);
      }, 600);
    }, 600);
  }, [onRematchStart, resetServe]);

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
    resetServe(1);
  }, [resetServe]);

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
      if (e.code === 'Space') triggerSpike(1);
      if (modeRef.current === 'local2p' && (e.code === 'Enter' || e.code === 'NumpadEnter')) {
        triggerSpike(2);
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
  }, [exitFullscreen, isIgorMode, startMatch, toggleFullscreen, togglePause, triggerSpike, triggerTrick]);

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
      const servePaused = now < servePauseUntilRef.current;

      bonusRingYRef.current = 175 + Math.sin(now * 0.0028) * 58;

      if (playing && !servePaused) {
        // Boss cheats
        if (modeRef.current === 'cpu' && difficultyRef.current === 'iigor') {
          energyRef.current = Math.min(100, energyRef.current + dt * 8);
          if (Math.floor(now / 150) !== Math.floor((now - dt * 1000) / 150)) {
            setTrickEnergy(Math.round(energyRef.current));
          }
          if (now >= nextCheatAtRef.current) {
            nextCheatAtRef.current = now + 9000 + Math.random() * 4000;
            const roll = Math.floor(Math.random() * 3);
            soundEngine.playTrickSfx('cheat');
            if (roll === 0) {
              shiftNetUntilRef.current = now + 5200;
              flashCallout('И-И-ГОРЬ: СДВИГ ЛАЗЕРНОЙ СЕТКИ!', true);
            } else if (roll === 1) {
              lowGravUntilRef.current = now + 5000;
              flashCallout('И-И-ГОРЬ: ЛУННАЯ ГРАВИТАЦИЯ!', true);
            } else {
              ballRef.current.vx = -620;
              ballRef.current.vy = -210;
              ballRef.current.isFire = true;
              flashCallout('И-И-ГОРЬ: КРУЧЁНАЯ ПЛАЗМА-ПОДАЧА!', true);
            }
          }
        }

        // Dynamic net position
        const targetNetX = now < shiftNetUntilRef.current ? W / 2 - 78 : W / 2;
        netXRef.current += (targetNetX - netXRef.current) * Math.min(1, dt * 4);
        const netX = netXRef.current;
        const netTop = FLOOR_Y - NET_H;

        const p1 = p1Ref.current;
        const p2 = p2Ref.current;
        const b = ballRef.current;
        const keys = keysRef.current;
        const is2p = modeRef.current === 'local2p';
        const grav = now < lowGravUntilRef.current ? 540 : 1060;
        const p1R = now < giantDomeUntilRef.current ? PLAYER_R * 1.32 : PLAYER_R;

        // P1 movement
        let mv1 = 0;
        if (keys.has('KeyA') || (!is2p && keys.has('ArrowLeft'))) mv1 -= 1;
        if (keys.has('KeyD') || (!is2p && keys.has('ArrowRight'))) mv1 += 1;
        p1.vx = mv1 * 430;
        if ((keys.has('KeyW') || (!is2p && keys.has('ArrowUp'))) && p1.onGround) {
          p1.vy = -590;
          p1.onGround = false;
          soundEngine.playWallBounce();
        }

        // P2 / AI movement
        if (now >= bossFreezeUntilRef.current) {
          if (is2p) {
            let mv2 = 0;
            if (keys.has('ArrowLeft')) mv2 -= 1;
            if (keys.has('ArrowRight')) mv2 += 1;
            p2.vx = mv2 * 430;
            if (keys.has('ArrowUp') && p2.onGround) {
              p2.vy = -590;
              p2.onGround = false;
              soundEngine.playWallBounce();
            }
          } else {
            // Predict ball landing on right side
            let predX = b.x;
            if (b.x > netX - 40 || b.vx > 0) {
              const timeToFloor = Math.max(
                0,
                (-b.vy + Math.sqrt(Math.max(0, b.vy * b.vy + 2 * grav * (FLOOR_Y - 50 - b.y)))) /
                  grav
              );
              predX = b.x + b.vx * timeToFloor;
              if (predX > W - BALL_R) predX = W - BALL_R - (predX - (W - BALL_R));
              if (predX < netX + 35) predX = netX + 120;
            } else {
              predX = W - 210;
            }
            const aiSpeed =
              difficultyRef.current === 'easy'
                ? 290
                : difficultyRef.current === 'pro'
                ? 390
                : difficultyRef.current === 'master'
                ? 440
                : 470;
            const aimX = Math.max(netX + PLAYER_R + 18, Math.min(W - PLAYER_R - 12, predX + 14));
            const diffX = aimX - p2.x;
            p2.vx = Math.abs(diffX) > 10 ? Math.sign(diffX) * aiSpeed : 0;
            if (
              p2.onGround &&
              b.x > netX + 10 &&
              Math.abs(b.x - p2.x) < 72 &&
              b.y > FLOOR_Y - 210 &&
              b.y < FLOOR_Y - 75
            ) {
              p2.vy = -580;
              p2.onGround = false;
            }
            if (
              !p2.onGround &&
              difficultyRef.current !== 'easy' &&
              Math.hypot(b.x - p2.x, b.y - (p2.y - 16)) < PLAYER_R + BALL_R + 20 &&
              now >= p2.spikeCdUntil
            ) {
              triggerSpike(2);
            }
          }
        } else {
          p2.vx = 0;
        }

        // Update players
        for (const [idx, pl] of [
          [1, p1],
          [2, p2],
        ] as const) {
          const r = idx === 1 ? p1R : PLAYER_R;
          pl.vy += grav * dt;
          pl.x += pl.vx * dt;
          pl.y += pl.vy * dt;
          if (pl.y >= FLOOR_Y) {
            pl.y = FLOOR_Y;
            pl.vy = 0;
            pl.onGround = true;
          }
          if (idx === 1) {
            pl.x = Math.max(r + 8, Math.min(netX - NET_W / 2 - r - 4, pl.x));
          } else {
            pl.x = Math.max(netX + NET_W / 2 + r + 4, Math.min(W - r - 8, pl.x));
          }
        }

        // Update ball
        b.vy += grav * 0.78 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 14) b.trail.shift();

        // Walls & Ceiling
        if (b.x < BALL_R) {
          b.x = BALL_R;
          b.vx = Math.abs(b.vx) * 0.88;
          soundEngine.playWallBounce();
        } else if (b.x > W - BALL_R) {
          b.x = W - BALL_R;
          b.vx = -Math.abs(b.vx) * 0.88;
          soundEngine.playWallBounce();
        }
        if (b.y < BALL_R + 12) {
          b.y = BALL_R + 12;
          b.vy = Math.abs(b.vy) * 0.82;
          soundEngine.playWallBounce();
        }

        // Bonus ring above net
        if (
          !doublePointArmedRef.current &&
          Math.hypot(b.x - netX, b.y - bonusRingYRef.current) < 34
        ) {
          doublePointArmedRef.current = true;
          b.isFire = true;
          soundEngine.playPowerup();
          spawnBurst(netX, bonusRingYRef.current, '#fde047', 18);
          flashCallout('✨ КОЛЬЦО ЭНЕРГИИ! РОЗЫГРЫШ = x2 ОЧКА!');
        }

        // Net collision
        const netLeft = netX - NET_W / 2;
        const netRight = netX + NET_W / 2;
        if (
          b.x + BALL_R > netLeft &&
          b.x - BALL_R < netRight &&
          b.y + BALL_R > netTop
        ) {
          if (b.y < netTop + 12 && b.vy > 0) {
            b.y = netTop - BALL_R;
            b.vy = -Math.abs(b.vy) * 0.72;
          } else if (b.x < netX) {
            b.x = netLeft - BALL_R;
            b.vx = -Math.abs(b.vx) * 0.85;
          } else {
            b.x = netRight + BALL_R;
            b.vx = Math.abs(b.vx) * 0.85;
          }
          soundEngine.playWallBounce();
        }

        // Player-ball semi-dome collision
        for (const [idx, pl] of [
          [1, p1],
          [2, p2],
        ] as const) {
          const r = idx === 1 ? p1R : PLAYER_R;
          const dx = b.x - pl.x;
          const dy = b.y - (pl.y - 6);
          const dist = Math.hypot(dx, dy) || 0.01;
          if (dist < r + BALL_R) {
            const nx = dx / dist;
            const ny = dy / dist;
            b.x = pl.x + nx * (r + BALL_R + 1);
            b.y = pl.y - 6 + ny * (r + BALL_R + 1);
            const speed = Math.min(720, Math.max(480, Math.hypot(b.vx, b.vy) * 1.04));
            b.vx = nx * speed + pl.vx * 0.35;
            b.vy = Math.min(-240, ny * speed + pl.vy * 0.28);
            b.isFire = false;
            rallyRef.current += 1;
            if (rallyRef.current > maxRallyRef.current) maxRallyRef.current = rallyRef.current;
            soundEngine.playPaddleHit(rallyRef.current, false);
            spawnBurst(b.x, b.y, idx === 1 ? '#fbbf24' : '#38bdf8', 10);
          }
        }

        // Floor touch = Score!
        if (b.y + BALL_R >= FLOOR_Y) {
          const pts = doublePointArmedRef.current ? 2 : 1;
          const p1Scored = b.x > netX;
          spawnBurst(b.x, FLOOR_Y - 6, p1Scored ? '#fbbf24' : '#38bdf8', 22);
          if (p1Scored) {
            scoresRef.current.p1 += pts;
            soundEngine.playScore(true);
            flashCallout(pts > 1 ? '🔥 ДВОЙНОЕ ОЧКО! +2' : 'ОЧКО ИГРОКУ 1! +1');
          } else {
            scoresRef.current.p2 += pts;
            soundEngine.playScore(false);
            flashCallout(
              modeRef.current === 'local2p'
                ? pts > 1
                  ? '🔥 ДВОЙНОЕ ОЧКО P2! +2'
                  : 'ОЧКО ИГРОКУ 2! +1'
                : 'МЯЧ НА ТВОЕЙ ПОЛОВИНЕ!'
            );
          }
          setScores({ ...scoresRef.current });
          if (scoresRef.current.p1 >= winScoreRef.current) {
            finishMatch(true);
          } else if (scoresRef.current.p2 >= winScoreRef.current) {
            finishMatch(false);
          } else {
            resetServe(p1Scored ? 2 : 1);
          }
        }
      }

      // Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 400 * dt;
        p.life -= dt;
        if (p.life <= 0) particlesRef.current.splice(i, 1);
      }

      // Render Backdrop
      if (curTheme === 'atari') {
        ctx.fillStyle = '#09090d';
        ctx.fillRect(0, 0, W, H);
      } else if (curTheme === 'nano' && nanoArtImgRef.current) {
        ctx.drawImage(nanoArtImgRef.current, 0, 0, W, H);
        ctx.fillStyle = 'rgba(5, 8, 18, 0.34)';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, curDesign, modeRef.current === 'cpu' && difficultyRef.current === 'iigor', now, false);
      }

      // Floor
      ctx.fillStyle = curTheme === 'atari' ? '#3a2a1d' : 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
      ctx.strokeStyle = curTheme === 'atari' ? '#fbbf24' : curDesign.accentHex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, FLOOR_Y);
      ctx.lineTo(W, FLOOR_Y);
      ctx.stroke();

      // Bonus floating ring
      const netX = netXRef.current;
      ctx.save();
      ctx.strokeStyle = doublePointArmedRef.current ? '#4ade80' : '#fde047';
      ctx.lineWidth = 3;
      ctx.shadowColor = doublePointArmedRef.current ? '#4ade80' : '#fde047';
      ctx.shadowBlur = curTheme === 'atari' ? 0 : 14;
      ctx.beginPath();
      ctx.ellipse(netX, bonusRingYRef.current, 10, 26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Laser Net
      const netTop = FLOOR_Y - NET_H;
      ctx.save();
      ctx.fillStyle = curTheme === 'atari' ? '#fbbf24' : '#f43f5e';
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = curTheme === 'atari' ? 0 : 14;
      ctx.fillRect(netX - NET_W / 2, netTop, NET_W, NET_H);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(netX - 2, netTop, 4, NET_H);
      ctx.restore();

      // Draw Cyber Domes
      const drawDome = (
        pl: VolleyPlayer,
        color: string,
        r: number,
        isFrozen: boolean,
        faceRight: boolean
      ) => {
        ctx.save();
        ctx.fillStyle = isFrozen ? '#38bdf8' : color;
        ctx.shadowColor = color;
        ctx.shadowBlur = curTheme === 'atari' ? 0 : now < pl.spikeUntil ? 24 : 12;
        if (curTheme === 'atari') {
          ctx.fillRect(pl.x - r, pl.y - r, r * 2, r);
        } else {
          ctx.beginPath();
          ctx.arc(pl.x, pl.y, r, Math.PI, 0);
          ctx.closePath();
          ctx.fill();
        }
        // Visor eye
        ctx.fillStyle = '#ffffff';
        const ex = pl.x + (faceRight ? r * 0.36 : -r * 0.36);
        const ey = pl.y - r * 0.48;
        ctx.beginPath();
        ctx.arc(ex, ey, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      const p1R = now < giantDomeUntilRef.current ? PLAYER_R * 1.32 : PLAYER_R;
      drawDome(
        p1Ref.current,
        curTheme === 'atari' ? '#fbbf24' : curDesign.leftPaddleColor,
        p1R,
        false,
        true
      );
      drawDome(
        p2Ref.current,
        curTheme === 'atari' ? '#38bdf8' : curDesign.rightPaddleColor,
        PLAYER_R,
        now < bossFreezeUntilRef.current,
        false
      );

      // Ball trail & ball
      const b = ballRef.current;
      for (let i = 0; i < b.trail.length; i++) {
        const pt = b.trail[i];
        const a = (i + 1) / b.trail.length;
        ctx.save();
        ctx.globalAlpha = a * 0.38;
        ctx.fillStyle = b.isFire ? '#f97316' : curTheme === 'atari' ? '#fde047' : curDesign.ballGlowColor;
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
        ctx.fillStyle = b.isFire ? '#f97316' : curDesign.ballCoreColor;
        ctx.shadowColor = b.isFire ? '#f97316' : curDesign.ballGlowColor;
        ctx.shadowBlur = 18;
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

      // Top Scoreboard
      ctx.save();
      ctx.fillStyle = curTheme === 'atari' ? '#fbbf24' : '#f8fafc';
      ctx.font = '900 30px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${scoresRef.current.p1}  :  ${scoresRef.current.p2}`, W / 2, 42);
      ctx.restore();

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [finishMatch, flashCallout, resetServe, spawnBurst, triggerSpike]);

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
                  {isIgorMode ? 'КИБЕР-ВОЛЕЙБОЛ · БОСС И-И-ГОРЬ' : 'КИБЕР-ВОЛЕЙБОЛ'}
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
                aria-label="Кибер-Волейбол"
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
                    {isIgorMode ? 'КИБЕР-ВОЛЕЙБОЛ И-И-ГОРЯ' : 'КИБЕР-ВОЛЕЙБОЛ'}
                  </div>
                  <p className="max-w-lg text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {mode === 'local2p'
                      ? `Волейбол 1 на 1 до ${winScore} очков! P1 (A/D + W прыжок + Пробел гвоздь) против P2 (←/→ + ↑ + Enter). Попади в кольцо над сеткой для x2!`
                      : isIgorMode
                      ? `Обыграй И-И-горя до ${winScore} очков! A/D движение, W прыжок, Пробел — огненное гашение, 1–4 — финты против сдвига сетки!`
                      : `Быстрый кибер-волейбол до ${winScore} очков! A/D или ←/→ — шаг, W / ↑ — прыжок, Пробел — супер-гашение. Кольцо над сеткой удваивает очко!`}
                  </p>
                  <button
                    type="button"
                    onClick={startMatch}
                    className="px-6 py-2.5 text-sm font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14100b] cursor-pointer"
                  >
                    Подача!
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
                className="px-4 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-xs font-bold"
              >
                ▲ Прыжок
              </button>
              <button
                type="button"
                onClick={() => triggerSpike(1)}
                className="px-4 py-2.5 rounded-xl bg-amber-500 text-[#14100b] text-xs font-bold"
              >
                🔥 Гвоздь
              </button>
            </div>
          </div>

          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2 shrink-0">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-amber-300 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Финты Кибер-Волейбола (1–4)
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
                  1 · Метеор (30%)
                </button>
                <button
                  type="button"
                  onClick={() => triggerTrick(2)}
                  className="px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5" />
                  2 · Купол x2 (35%)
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
                  className="px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  4 · Грави-сброс (40%)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
