import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InGameAvatarThumb } from './PlayerAvatar';
import {
  ArrowLeft,
  ArrowRight,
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
import { drawModernCourtBackground } from '../game/modernCourtRenderer';
import {
  blurActiveButton,
  isTextInputFocused,
  makeHoldButtonProps,
} from '../game/controlHelpers';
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

interface BreakoutArenaProps {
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
const BRICK_COLS = 12;
const BRICK_ROWS = 6;
const BRICK_W = 72;
const BRICK_H = 24;
const BRICK_GAP = 6;
const BRICK_OFFSET_X = (W - (BRICK_COLS * BRICK_W + (BRICK_COLS - 1) * BRICK_GAP)) / 2;
const BRICK_OFFSET_Y = 74;

const ROW_COLORS_ATARI = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#38BDF8', '#A855F7'];

type CapsuleType = 'multi' | 'wide' | 'fire' | 'slow';

interface Brick {
  col: number;
  row: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  color: string;
  points: number;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fireUntil: number;
  owner?: 1 | 2;
}

interface Capsule {
  x: number;
  y: number;
  vy: number;
  type: CapsuleType;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

function buildStageBricks(stage: number): Brick[] {
  const bricks: Brick[] = [];
  for (let r = 0; r < BRICK_ROWS; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      // Stage variation patterns (full wall, checkerboard armor, fortress arches)
      if (stage % 3 === 2 && (c === 5 || c === 6) && r > 1 && r < 5) continue;
      if (stage % 3 === 0 && (r + c) % 5 === 0 && r > 0) continue;

      const isArmored = (r === 0 && stage >= 1) || (r === 1 && stage >= 2 && c % 2 === 0);
      const hp = isArmored ? 2 : 1;
      bricks.push({
        col: c,
        row: r,
        x: BRICK_OFFSET_X + c * (BRICK_W + BRICK_GAP),
        y: BRICK_OFFSET_Y + r * (BRICK_H + BRICK_GAP),
        hp,
        maxHp: hp,
        color: ROW_COLORS_ATARI[r % ROW_COLORS_ATARI.length],
        points: (BRICK_ROWS - r) * 15,
      });
    }
  }
  return bricks;
}

export const BreakoutArena: React.FC<BreakoutArenaProps> = ({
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
  const [lives, setLives] = useState(3);
  const [stage, setStage] = useState(1);
  const [combo, setCombo] = useState(0);
  const [speedMult, setSpeedMult] = useState(1.0);
  const [callout, setCallout] = useState<string | null>(null);
  const [igorBanner, setIgorBanner] = useState<string | null>(null);
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [shaking, setShaking] = useState(false);
  const [matchWon, setMatchWon] = useState(false);

  const playStateRef = useRef<PlayState>('idle');
  const keysRef = useRef<Set<string>>(new Set());
  const pointerXRef = useRef<number | null>(null);

  const p1XRef = useRef(W / 2);
  const p2XRef = useRef(W * 0.68);
  const bricksRef = useRef<Brick[]>(buildStageBricks(1));
  const ballsRef = useRef<Ball[]>([]);
  const capsulesRef = useRef<Capsule[]>([]);
  const sparksRef = useRef<Spark[]>([]);

  const scoreRef = useRef(0);
  const p2ScoreRef = useRef(0);
  const livesRef = useRef(3);
  const stageRef = useRef(1);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const speedScaleRef = useRef(1.0);
  const trickEnergyRef = useRef(100);
  const wideUntilRef = useRef(0);
  const shrinkUntilRef = useRef(0);
  const igorFrozenUntilRef = useRef(0);
  const resultRecordedRef = useRef(false);

  useEffect(() => {
    playStateRef.current = playState;
  }, [playState]);

  const triggerShake = useCallback(() => {
    if (theme === 'atari' && !isIgorMode) return;
    setShaking(true);
    window.setTimeout(() => setShaking(false), 200);
  }, [theme, isIgorMode]);

  const flashCallout = useCallback((msg: string, shake = false) => {
    setCallout(msg);
    if (shake) triggerShake();
    window.setTimeout(() => setCallout((prev) => (prev === msg ? null : prev)), 1350);
  }, [triggerShake]);

  const flashIgorBanner = useCallback((msg: string) => {
    setIgorBanner(msg);
    triggerShake();
    window.setTimeout(() => setIgorBanner((prev) => (prev === msg ? null : prev)), 2400);
  }, [triggerShake]);

  const spawnSparks = useCallback((x: number, y: number, color: string, count = 14) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 4.5;
      sparksRef.current.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        size: 3 + Math.random() * 3.5, color, life: 0, maxLife: 240 + Math.random() * 200,
      });
    }
  }, []);

  const baseBallSpeed = useCallback(() => {
    const diffBoost = cpuDifficulty === 'easy' ? 390 : cpuDifficulty === 'pro' ? 450 : cpuDifficulty === 'master' ? 520 : 495;
    return diffBoost + (stageRef.current - 1) * 42;
  }, [cpuDifficulty]);

  const spawnServeBall = useCallback(() => {
    const spd = baseBallSpeed();
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.7;
    ballsRef.current = [{
      x: mode === 'local2p' ? W * 0.5 : p1XRef.current,
      y: H - 64,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      fireUntil: 0,
      owner: 1,
    }];
    speedScaleRef.current = 1.0;
    setSpeedMult(1.0);
  }, [baseBallSpeed, mode]);

  const concludeMatch = useCallback((won: boolean) => {
    if (playStateRef.current === 'gameover') return;
    playStateRef.current = 'gameover';
    setMatchWon(won);
    setPlayState('gameover');
    soundEngine.stopMusic();
    if (won) {
      soundEngine.playVictory();
      if (isIgorMode) soundEngine.speakRussian('Крепость И-И-горя разрушена!', 0.9, 1.0);
    } else {
      soundEngine.playGameOver();
      if (isIgorMode) soundEngine.speakRussian('Ха-ха! Стена И-И-горя устояла!', 0.78, 0.95);
    }
    if (!resultRecordedRef.current) {
      resultRecordedRef.current = true;
      onRecordResult?.({
        mode, cpuDifficulty, won,
        maxRally: Math.max(maxComboRef.current, Math.floor(scoreRef.current / 50)),
        playerScore: scoreRef.current,
        opponentScore: mode === 'local2p' ? p2ScoreRef.current : 0,
      });
    }
  }, [mode, cpuDifficulty, isIgorMode, onRecordResult]);

  const startGame = useCallback(() => {
    soundEngine.unlock();
    scoreRef.current = 0;
    p2ScoreRef.current = 0;
    livesRef.current = isIgorMode ? 4 : 3;
    stageRef.current = 1;
    comboRef.current = 0;
    maxComboRef.current = 0;
    trickEnergyRef.current = 100;
    wideUntilRef.current = 0;
    shrinkUntilRef.current = 0;
    igorFrozenUntilRef.current = 0;
    resultRecordedRef.current = false;

    p1XRef.current = mode === 'local2p' ? W * 0.32 : W * 0.5;
    p2XRef.current = W * 0.68;
    bricksRef.current = buildStageBricks(1);
    capsulesRef.current = [];
    sparksRef.current = [];

    setScore(0);
    setP2Score(0);
    setLives(livesRef.current);
    setStage(1);
    setCombo(0);
    setTrickEnergy(100);
    setCallout(null);
    setIgorBanner(null);
    setMatchWon(false);

    spawnServeBall();

    if (isIgorMode) {
      soundEngine.playIgorWarning();
      flashIgorBanner('ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: РАЗБЕЙ 2 УРОВНЯ КИРПИЧЕЙ (УР. 1/2 И 2/2) ЗА 4 ЖИЗНИ!');
    }
    playStateRef.current = 'playing';
    setPlayState('playing');
    soundEngine.setIntensity(1);
    soundEngine.startMusic();
  }, [mode, isIgorMode, spawnServeBall, flashIgorBanner]);

  useEffect(() => {
    soundEngine.stopMusic();
    playStateRef.current = 'idle';
    setPlayState('idle');
    bricksRef.current = buildStageBricks(1);
    p1XRef.current = mode === 'local2p' ? W * 0.32 : W * 0.5;
    p2XRef.current = W * 0.68;
  }, [mode, cpuDifficulty]);

  useEffect(() => () => soundEngine.stopMusic(), []);

  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (trickEnergyRef.current < 100) {
        trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 2.0);
        setTrickEnergy(Math.floor(trickEnergyRef.current));
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [isIgorMode, playState]);

  // Crazy II-Gor Boss Breakout Cheats!
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (playStateRef.current !== 'playing' || Date.now() < igorFrozenUntilRef.current) return;
      const roll = Math.random();
      if (roll < 0.38) {
        // Cheat 1: Rebuild missing bricks in top rows!
        let added = 0;
        for (let c = 0; c < BRICK_COLS && added < 5; c++) {
          const r = Math.floor(Math.random() * 3);
          if (!bricksRef.current.some((b) => b.col === c && b.row === r)) {
            bricksRef.current.push({
              col: c, row: r,
              x: BRICK_OFFSET_X + c * (BRICK_W + BRICK_GAP),
              y: BRICK_OFFSET_Y + r * (BRICK_H + BRICK_GAP),
              hp: 2, maxHp: 2, color: '#F43F5E', points: 40,
            });
            added++;
          }
        }
        soundEngine.playTrickSfx('cheat');
        soundEngine.speakRussian('Восстанавливаю стену!', 0.82, 1.05);
        flashIgorBanner('И-И-ГОРЬ СЧИТЕРИЛ: ДОСТРОИЛ БРОНЕ-КИРПИЧИ!');
      } else if (roll < 0.72) {
        // Cheat 2: Magnet deflect balls sharply sideways + speed burst!
        for (const ball of ballsRef.current) {
          ball.vx = (Math.random() < 0.5 ? -1 : 1) * Math.max(380, Math.abs(ball.vx) * 1.25);
          ball.vy = Math.abs(ball.vy) * 1.1;
        }
        soundEngine.playTrickSfx('intercept');
        soundEngine.speakRussian('Магнитный перехват!', 0.84, 1.06);
        flashIgorBanner('И-И-ГОРЬ ПЕРЕХВАТИЛ И УСКОРИЛ МЯЧ МАГНИТОМ!');
      } else {
        // Cheat 3: Mini-paddle curse for 4.5s
        shrinkUntilRef.current = Date.now() + 4500;
        soundEngine.playTrickSfx('teleport');
        soundEngine.speakRussian('Мини-ракетка!', 0.9, 1.05);
        flashIgorBanner('ПРОКЛЯТИЕ И-И-ГОРЯ: ВАША РАКЕТКА УМЕНЬШЕНА!');
      }
    }, 6200);
    return () => window.clearInterval(id);
  }, [isIgorMode, playState, flashIgorBanner]);

  const triggerPlayerTrick = useCallback((trickId: 1 | 2 | 3 | 4) => {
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
      // [1] Тройной мульти-мяч!
      const refBall = ballsRef.current[0];
      if (refBall) {
        const spd = Math.hypot(refBall.vx, refBall.vy);
        ballsRef.current.push(
          { x: refBall.x, y: refBall.y, vx: Math.cos(-1.1) * spd, vy: Math.sin(-1.1) * spd, fireUntil: refBall.fireUntil },
          { x: refBall.x, y: refBall.y, vx: Math.cos(-2.0) * spd, vy: Math.sin(-2.0) * spd, fireUntil: refBall.fireUntil }
        );
      }
      soundEngine.playTrickSfx('smash');
      flashCallout('ТРОЙНОЙ МУЛЬТИ-МЯЧ!', true);
    } else if (trickId === 2) {
      // [2] Огненный шар (пробивает кирпичи насквозь 6с!)
      for (const ball of ballsRef.current) ball.fireUntil = now + 6200;
      soundEngine.playTrickSfx('intercept');
      flashCallout('ОГНЕННЫЙ ШАР СКВОЗЬ КИРПИЧИ!', true);
    } else if (trickId === 3) {
      // [3] Заморозка Игоря + замедление мяча для контроля
      igorFrozenUntilRef.current = now + 4800;
      for (const ball of ballsRef.current) {
        ball.vx *= 0.8;
        ball.vy *= 0.8;
      }
      soundEngine.playTrickSfx('freeze');
      flashCallout('И-И-ГОРЬ ЗАМОРОЖЕН + СЛОУ-МО!', true);
    } else if (trickId === 4) {
      // [4] Мега-ракетка + разрушить нижний ряд кирпичей!
      wideUntilRef.current = now + 7000;
      shrinkUntilRef.current = 0;
      const lowestRow = Math.max(...bricksRef.current.map((b) => b.row), -1);
      if (lowestRow >= 0) {
        bricksRef.current = bricksRef.current.filter((b) => {
          if (b.row === lowestRow) {
            spawnSparks(b.x + BRICK_W / 2, b.y + BRICK_H / 2, b.color, 10);
            scoreRef.current += b.points;
            return false;
          }
          return true;
        });
        setScore(scoreRef.current);
      }
      soundEngine.playTrickSfx('shield');
      flashCallout('МЕГА-РАКЕТКА + ЗАЛП ПО РЯДУ!', true);
    }
  }, [isIgorMode, flashCallout, spawnSparks]);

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
    bricksRef.current = buildStageBricks(1);
    ballsRef.current = [];
    p1XRef.current = mode === 'local2p' ? W * 0.32 : W * 0.5;
    p2XRef.current = W * 0.68;
  }, [mode]);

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
      if (['ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'NumpadEnter'].includes(e.code)) {
        e.preventDefault();
        blurActiveButton();
      }
      keysRef.current.add(e.code);
      if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) pointerXRef.current = null;
      if (playStateRef.current === 'playing') {
        if (e.code === 'Digit1') triggerPlayerTrick(1);
        if (e.code === 'Digit2') triggerPlayerTrick(2);
        if (e.code === 'Digit3') triggerPlayerTrick(3);
        if (e.code === 'Digit4') triggerPlayerTrick(4);
      } else if (playStateRef.current === 'idle' && (e.code === 'Space' || e.code === 'Enter')) {
        startGame();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);
    const clearKeys = () => keysRef.current.clear();
    const onVisibility = () => {
      if (document.hidden) keysRef.current.clear();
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

  const updatePointerX = useCallback((clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    pointerXRef.current = Math.max(40, Math.min(W - 40, ((clientX - rect.left) / rect.width) * W));
  }, []);

  // 60fps Breakout Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (nowPerf: number) => {
      const dt = Math.min(0.032, (nowPerf - lastTs) / 1000);
      lastTs = nowPerf;
      const nowMs = Date.now();
      const activeDesign = modernDesignRef.current;

      const basePaddleW = mode === 'local2p' ? 112 : 138;
      const p1W =
        nowMs < wideUntilRef.current
          ? basePaddleW * 1.55
          : nowMs < shrinkUntilRef.current
            ? basePaddleW * 0.65
            : basePaddleW;
      const paddleY = H - 36;
      const paddleH = 16;

      if (playStateRef.current === 'playing') {
        const keys = keysRef.current;
        const moveSpd = 660;

        if (mode !== 'local2p' && pointerXRef.current !== null) {
          const diff = pointerXRef.current - p1XRef.current;
          p1XRef.current += Math.sign(diff) * Math.min(Math.abs(diff), moveSpd * 1.65 * dt);
        } else {
          const left = mode === 'local2p' ? keys.has('KeyA') : keys.has('KeyA') || keys.has('ArrowLeft');
          const right = mode === 'local2p' ? keys.has('KeyD') : keys.has('KeyD') || keys.has('ArrowRight');
          if (left) p1XRef.current -= moveSpd * dt;
          if (right) p1XRef.current += moveSpd * dt;
        }
        p1XRef.current = Math.max(p1W / 2 + 8, Math.min(W - p1W / 2 - 8, p1XRef.current));

        if (mode === 'local2p') {
          if (keys.has('ArrowLeft')) p2XRef.current -= moveSpd * dt;
          if (keys.has('ArrowRight')) p2XRef.current += moveSpd * dt;
          p2XRef.current = Math.max(basePaddleW / 2 + 8, Math.min(W - basePaddleW / 2 - 8, p2XRef.current));
        }

        // Update Falling Power-Up Capsules
        const nextCapsules: Capsule[] = [];
        for (const cap of capsulesRef.current) {
          cap.y += cap.vy * dt;
          const hitP1 = Math.abs(cap.y - paddleY) < 20 && Math.abs(cap.x - p1XRef.current) < p1W / 2 + 16;
          const hitP2 = mode === 'local2p' && Math.abs(cap.y - paddleY) < 20 && Math.abs(cap.x - p2XRef.current) < basePaddleW / 2 + 16;
          if (hitP1 || hitP2) {
            soundEngine.playPowerup();
            if (cap.type === 'wide') {
              wideUntilRef.current = nowMs + 9000;
              flashCallout('ШИРОКАЯ РАКЕТКА!');
            } else if (cap.type === 'fire') {
              for (const b of ballsRef.current) b.fireUntil = nowMs + 6500;
              flashCallout('ОГНЕННЫЙ ШАР!', true);
            } else if (cap.type === 'slow') {
              for (const b of ballsRef.current) {
                b.vx *= 0.78;
                b.vy *= 0.78;
              }
              speedScaleRef.current = Math.max(0.85, speedScaleRef.current * 0.8);
              setSpeedMult(Number(speedScaleRef.current.toFixed(2)));
              flashCallout('КОНТРОЛЬ СКОРОСТИ!');
            } else if (cap.type === 'multi') {
              const refBall = ballsRef.current[0];
              if (refBall && ballsRef.current.length < 6) {
                const spd = Math.hypot(refBall.vx, refBall.vy);
                ballsRef.current.push(
                  { x: refBall.x, y: refBall.y, vx: Math.cos(-1.05) * spd, vy: Math.sin(-1.05) * spd, fireUntil: refBall.fireUntil },
                  { x: refBall.x, y: refBall.y, vx: Math.cos(-2.1) * spd, vy: Math.sin(-2.1) * spd, fireUntil: refBall.fireUntil }
                );
              }
              flashCallout('МУЛЬТИ-МЯЧ x3!', true);
            }
          } else if (cap.y < H + 20) {
            nextCapsules.push(cap);
          }
        }
        capsulesRef.current = nextCapsules;

        // Update Balls & Brick Collisions
        const aliveBalls: Ball[] = [];
        for (const ball of ballsRef.current) {
          ball.x += ball.vx * dt;
          ball.y += ball.vy * dt;

          if (ball.x < 9) {
            ball.x = 9;
            ball.vx = Math.abs(ball.vx);
            soundEngine.playWallBounce();
          } else if (ball.x > W - 9) {
            ball.x = W - 9;
            ball.vx = -Math.abs(ball.vx);
            soundEngine.playWallBounce();
          }
          if (ball.y < 9) {
            ball.y = 9;
            ball.vy = Math.abs(ball.vy);
            soundEngine.playWallBounce();
          }

          // Paddle bounce (P1 or P2)
          const checkPaddle = (px: number, pw: number, ownerId: 1 | 2) => {
            if (
              ball.vy > 0 &&
              ball.y + 9 >= paddleY - paddleH / 2 &&
              ball.y - 9 <= paddleY + paddleH / 2 &&
              ball.x + 9 >= px - pw / 2 &&
              ball.x - 9 <= px + pw / 2
            ) {
              ball.owner = ownerId;
              ball.y = paddleY - paddleH / 2 - 9;
              const rel = Math.max(-1, Math.min(1, (ball.x - px) / (pw / 2)));
              // Progressive speed boost up to 1.65x for exciting rallies!
              const curSpd = Math.hypot(ball.vx, ball.vy);
              const nextSpd = Math.min(820, Math.max(baseBallSpeed(), curSpd * 1.03));
              speedScaleRef.current = nextSpd / baseBallSpeed();
              setSpeedMult(Number(speedScaleRef.current.toFixed(2)));
              const ang = -Math.PI / 2 + rel * 1.08;
              ball.vx = Math.cos(ang) * nextSpd;
              ball.vy = Math.sin(ang) * nextSpd;
              comboRef.current = 0;
              setCombo(0);
              soundEngine.playPaddleHit(stageRef.current, nowMs < ball.fireUntil);
              spawnSparks(
                ball.x,
                paddleY - 8,
                ownerId === 2 ? '#38BDF8' : activeDesign.leftPaddleColor,
                10
              );
              return true;
            }
            return false;
          };

          if (!checkPaddle(p1XRef.current, p1W, 1) && mode === 'local2p') {
            checkPaddle(p2XRef.current, basePaddleW, 2);
          }

          // Brick Collisions
          const isFire = nowMs < ball.fireUntil;
          for (let i = bricksRef.current.length - 1; i >= 0; i--) {
            const br = bricksRef.current[i];
            if (
              ball.x + 9 >= br.x &&
              ball.x - 9 <= br.x + BRICK_W &&
              ball.y + 9 >= br.y &&
              ball.y - 9 <= br.y + BRICK_H
            ) {
              if (!isFire) {
                const overlapLeft = ball.x + 9 - br.x;
                const overlapRight = br.x + BRICK_W - (ball.x - 9);
                const overlapTop = ball.y + 9 - br.y;
                const overlapBot = br.y + BRICK_H - (ball.y - 9);
                const minOverlapX = Math.min(overlapLeft, overlapRight);
                const minOverlapY = Math.min(overlapTop, overlapBot);
                if (minOverlapX < minOverlapY) ball.vx = -ball.vx;
                else ball.vy = -ball.vy;
              }
              br.hp -= isFire ? 2 : 1;
              comboRef.current += 1;
              if (comboRef.current > maxComboRef.current) maxComboRef.current = comboRef.current;
              setCombo(comboRef.current);
              soundEngine.setIntensity(1 + Math.min(10, Math.floor(comboRef.current / 2) + stageRef.current));
              soundEngine.playBrickBreak(comboRef.current);

              if (br.hp <= 0) {
                const pts = br.points + comboRef.current * 5;
                if (mode === 'local2p' && ball.owner === 2) {
                  p2ScoreRef.current += pts;
                  setP2Score(p2ScoreRef.current);
                } else {
                  scoreRef.current += pts;
                  setScore(scoreRef.current);
                }
                spawnSparks(br.x + BRICK_W / 2, br.y + BRICK_H / 2, br.color, 14);
                // Hitting top red/orange rows speeds ball up like authentic 1976 Atari Breakout!
                if (br.row <= 1) {
                  ball.vx *= 1.035;
                  ball.vy *= 1.035;
                  const maxSpd = 840;
                  const s = Math.hypot(ball.vx, ball.vy);
                  if (s > maxSpd) {
                    ball.vx = (ball.vx / s) * maxSpd;
                    ball.vy = (ball.vy / s) * maxSpd;
                  }
                  speedScaleRef.current = Math.hypot(ball.vx, ball.vy) / baseBallSpeed();
                  setSpeedMult(Number(speedScaleRef.current.toFixed(2)));
                }
                if (Math.random() < 0.2) {
                  const types: CapsuleType[] = ['multi', 'wide', 'fire', 'slow'];
                  capsulesRef.current.push({
                    x: br.x + BRICK_W / 2,
                    y: br.y + BRICK_H / 2,
                    vy: 185,
                    type: types[Math.floor(Math.random() * types.length)],
                  });
                }
                bricksRef.current.splice(i, 1);
                if (isIgorMode) {
                  trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 6);
                  setTrickEnergy(Math.floor(trickEnergyRef.current));
                }
              } else {
                spawnSparks(ball.x, ball.y, '#E2E8F0', 8);
              }
              break;
            }
          }

          if (ball.y < H + 18) aliveBalls.push(ball);
        }
        ballsRef.current = aliveBalls;

        // Check Stage Clear
        if (bricksRef.current.length === 0) {
          if (mode === 'local2p') {
            concludeMatch(scoreRef.current >= p2ScoreRef.current);
          } else if (isIgorMode && stageRef.current >= 2) {
            concludeMatch(true);
          } else {
            stageRef.current += 1;
            setStage(stageRef.current);
            soundEngine.playVictory();
            bricksRef.current = buildStageBricks(stageRef.current);
            spawnServeBall();
            flashCallout(
              isIgorMode
                ? `УРОВЕНЬ ${stageRef.current} / 2! СКОРОСТЬ ВЫШЕ!`
                : `УРОВЕНЬ ${stageRef.current}! СКОРОСТЬ ВЫШЕ!`,
              true
            );
          }
        } else if (ballsRef.current.length === 0) {
          livesRef.current -= 1;
          setLives(livesRef.current);
          soundEngine.playScore(false);
          triggerShake();
          if (livesRef.current <= 0) {
            concludeMatch(mode === 'local2p' ? scoreRef.current >= p2ScoreRef.current : false);
          } else {
            spawnServeBall();
            flashCallout(`ОСТАЛОСЬ ЖИЗНЕЙ: ${livesRef.current}`);
          }
        }
      }

      // --- RENDER ---
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(W * dpr) || canvas.height !== Math.floor(H * dpr)) {
        canvas.width = Math.floor(W * dpr);
        canvas.height = Math.floor(H * dpr);
      }
      ctx.save();
      ctx.scale(dpr, dpr);

      const reducedMotion =
        typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (theme === 'atari' && !isIgorMode) {
        ctx.fillStyle = '#090907';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, activeDesign, isIgorMode, nowPerf, reducedMotion);
      }

      // Draw Bricks
      for (const br of bricksRef.current) {
        ctx.save();
        ctx.fillStyle = br.color;
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = br.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.roundRect(br.x, br.y, BRICK_W, BRICK_H, 5);
          ctx.fill();
        } else {
          ctx.fillRect(br.x, br.y, BRICK_W, BRICK_H);
        }
        if (br.hp > 1) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(br.x + 2, br.y + 2, BRICK_W - 4, BRICK_H - 4);
        }
        ctx.restore();
      }

      // Draw Power-Up Capsules
      for (const cap of capsulesRef.current) {
        ctx.save();
        const col =
          cap.type === 'multi' ? '#38BDF8' : cap.type === 'wide' ? '#10B981' : cap.type === 'fire' ? '#F97316' : '#A855F7';
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.roundRect(cap.x - 16, cap.y - 10, 32, 20, 10);
        ctx.fill();
        ctx.fillStyle = '#09090B';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cap.type === 'multi' ? 'x3' : cap.type === 'wide' ? 'W' : cap.type === 'fire' ? 'F' : 'S', cap.x, cap.y + 1);
        ctx.restore();
      }

      // Draw Paddles
      const drawPad = (px: number, pw: number, col: string) => {
        ctx.save();
        ctx.fillStyle = col;
        if (theme === 'atari' && !isIgorMode) {
          ctx.fillRect(px - pw / 2, paddleY - paddleH / 2, pw, paddleH);
        } else {
          ctx.shadowColor = col;
          ctx.shadowBlur = 16;
          ctx.beginPath();
          ctx.roundRect(px - pw / 2, paddleY - paddleH / 2, pw, paddleH, 8);
          ctx.fill();
        }
        ctx.restore();
      };
      drawPad(
        p1XRef.current,
        p1W,
        nowMs < wideUntilRef.current ? '#10B981' : nowMs < shrinkUntilRef.current ? '#FB7185' : theme === 'atari' && !isIgorMode ? '#F4EFE6' : activeDesign.leftPaddleColor
      );
      if (mode === 'local2p') {
        drawPad(p2XRef.current, basePaddleW, theme === 'atari' ? '#38BDF8' : activeDesign.rightPaddleColor);
      }

      // Draw Balls
      for (const ball of ballsRef.current) {
        const isFire = nowMs < ball.fireUntil;
        ctx.save();
        const orbImg = theme === 'nano' && !isFire ? getNanoSprite('orb') : null;
        if (orbImg) {
          ctx.translate(ball.x, ball.y);
          ctx.rotate(nowPerf * 0.008);
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(orbImg, -15, -15, 30, 30);
        } else if (theme === 'atari' && !isIgorMode && !isFire) {
          ctx.fillStyle = mode === 'local2p' ? (ball.owner === 2 ? '#38BDF8' : '#FACC15') : '#FFF9EC';
          ctx.fillRect(ball.x - 8, ball.y - 8, 16, 16);
        } else {
          ctx.fillStyle = isFire ? '#FB923C' : activeDesign.ballCoreColor;
          ctx.shadowColor = isFire ? '#F97316' : activeDesign.ballGlowColor;
          ctx.shadowBlur = isFire ? 24 : 16;
          ctx.beginPath();
          ctx.arc(ball.x, ball.y, isFire ? 11 : 9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw Sparks
      const aliveSparks: Spark[] = [];
      for (const s of sparksRef.current) {
        s.life += dt * 1000;
        if (s.life < s.maxLife) {
          s.x += s.vx;
          s.y += s.vy;
          ctx.save();
          ctx.globalAlpha = 1 - s.life / s.maxLife;
          ctx.fillStyle = s.color;
          ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
          ctx.restore();
          aliveSparks.push(s);
        }
      }
      sparksRef.current = aliveSparks;

      if (playStateRef.current === 'paused' || playStateRef.current === 'gameover') {
        ctx.fillStyle = 'rgba(0,0,0,0.52)';
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [mode, theme, isIgorMode, baseBallSpeed, spawnServeBall, spawnSparks, triggerShake, flashCallout, concludeMatch]);

  const mutedText = isAtari ? 'text-[#b5a898]' : 'text-slate-400';
  const holdKey = (code: string, pressed: boolean) => {
    pointerXRef.current = null;
    if (pressed) keysRef.current.add(code);
    else keysRef.current.delete(code);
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
          isFullscreen ? 'fixed inset-0 z-50 w-screen h-dvh p-2 sm:p-4 flex flex-col rounded-none border-0' : 'p-3 sm:p-5 rounded-2xl shadow-2xl'
        } ${
          isIgorMode
            ? isFullscreen ? 'bg-gradient-to-br from-[#2a1119] via-[#12080f] to-[#24160c]' : 'bg-gradient-to-br from-[#2a1119] via-[#1a0d14] to-[#24160c] border-2 border-rose-500/70'
            : isAtari
              ? isFullscreen ? 'atari-woodgrain' : 'atari-woodgrain border-2 border-[#6a482c]'
              : isFullscreen ? '' : 'border'
        }`}
        style={!isAtari && !isIgorMode ? { backgroundColor: modernDesign.cabinetBg, borderColor: modernDesign.cabinetBorder } : undefined}
      >
        <div
          className={`rounded-xl transition-colors duration-300 ${
            isFullscreen ? 'flex-1 min-h-0 flex flex-col justify-between p-2.5 sm:p-4 gap-2.5' : 'p-3 sm:p-5 space-y-4'
          } ${
            isIgorMode ? 'bg-[#120a0f] border border-rose-500/35' : isAtari ? 'bg-[#120e0b] border border-[#3d2f21]' : 'border border-white/10'
          }`}
          style={!isAtari && !isIgorMode ? { backgroundColor: modernDesign.innerBg } : undefined}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm shrink-0">
            <div className="flex flex-wrap items-center gap-4 font-mono-tabular">
              <span className="inline-flex items-center gap-2 font-sans font-bold" style={{ color: isAtari ? '#FCD34D' : modernDesign.leftPaddleColor }}>
                <InGameAvatarThumb
                  name={playerName}
                  ringColor={isAtari ? '#FCD34D' : modernDesign.leftPaddleColor}
                />
                {mode === 'local2p' ? '2P Дуэль кирпичей' : playerName}
              </span>
              <span>
                {mode === 'local2p' ? 'P1:' : 'Очки:'} <strong className="text-white">{score}</strong>
              </span>
              {mode === 'local2p' && (
                <span>
                  P2: <strong className="text-cyan-300">{p2Score}</strong>
                </span>
              )}
              <span>
                Ур. <strong>{stage}{isIgorMode ? '/2' : ''}</strong>
              </span>
              <span>Скорость: <strong className="text-amber-300">x{speedMult.toFixed(2)}</strong></span>
              <span>Комбо: <strong className="text-cyan-300">{combo}</strong></span>
              <span>Жизни: <strong className="text-rose-300">{lives}</strong></span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {isFullscreen && !isAtari && !isIgorMode && onRegenerateModernDesign && (
                <button type="button" onClick={onRegenerateModernDesign} className="px-2.5 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-slate-100 flex items-center gap-1.5 font-semibold whitespace-nowrap cursor-pointer">
                  <Shuffle className="w-3.5 h-3.5" style={{ color: modernDesign.accentHex }} />
                  Новый вид
                </button>
              )}
              {(playState === 'playing' || playState === 'paused') && (
                <>
                  <button type="button" onClick={togglePause} className="px-3 py-1.5 rounded-lg border border-white/20 hover:border-amber-400 text-slate-100 flex items-center gap-1.5 font-semibold whitespace-nowrap cursor-pointer">
                    {playState === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    {playState === 'paused' ? 'Продолжить' : 'Пауза'}
                  </button>
                  <button type="button" onClick={stopGame} className="px-3 py-1.5 rounded-lg border border-rose-500/45 bg-rose-950/35 hover:bg-rose-900/50 text-rose-200 flex items-center gap-1.5 font-semibold whitespace-nowrap cursor-pointer" title="Остановить игру">
                    <Square className="w-3 h-3 fill-current" />
                    Стоп
                  </button>
                </>
              )}
              <button type="button" onClick={toggleFullscreen} className="px-3 py-1.5 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 text-slate-100 flex items-center gap-1.5 font-semibold whitespace-nowrap cursor-pointer" title="Во весь экран (F)">
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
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

          <div className={isFullscreen ? 'flex-1 min-h-0 w-full flex items-center justify-center' : 'w-full'}>
            <div
              className={`relative mx-auto aspect-[960/620] overflow-hidden select-none touch-none ${
                isFullscreen ? 'max-h-full max-w-full' : 'w-full max-w-[960px]'
              } ${shaking ? 'animate-board-shake' : ''} ${
                isAtari && !isIgorMode ? 'border-2 border-[#6e553b] bg-[#090907]' : 'rounded-xl border border-slate-700/80 bg-[#060a14]'
              }`}
              style={
                isFullscreen
                  ? { width: isIgorMode ? 'min(100%, calc((100dvh - 220px) * 1.548))' : 'min(100%, calc((100dvh - 110px) * 1.548))' }
                  : undefined
              }
              onPointerMove={(e) => {
                if (mode === 'local2p' || playStateRef.current !== 'playing') return;
                if (e.pointerType === 'mouse' || e.buttons > 0) updatePointerX(e.clientX);
              }}
              onPointerDown={(e) => {
                if (mode === 'local2p' || playStateRef.current !== 'playing') return;
                if ((e.target as HTMLElement | null)?.closest('button')) return;
                updatePointerX(e.clientX);
              }}
            >
              <canvas ref={canvasRef} className="w-full h-full block" aria-label="Арканоид Atari Breakout" />
              {crtScanlines && <div className="pointer-events-none absolute inset-0 crt-scanlines opacity-65" />}

              {callout && playState === 'playing' && (
                <div className="pointer-events-none absolute inset-x-0 top-10 flex justify-center z-20 px-3">
                  <div className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold shadow-lg ${isIgorMode ? 'bg-rose-500 text-white' : 'bg-amber-500 text-[#14100b]'}`}>
                    {callout}
                  </div>
                </div>
              )}

              {playState === 'idle' && (
                <div className="absolute inset-0 z-20 bg-black/78 flex flex-col items-center justify-center p-6 text-center space-y-4">
                  <div
                    className={`text-lg sm:text-2xl font-bold ${isIgorMode ? 'font-arcade text-rose-400' : isAtari ? 'font-arcade text-amber-300' : ''}`}
                    style={!isAtari && !isIgorMode ? { color: modernDesign.accentHex } : undefined}
                  >
                    {isIgorMode ? 'АРКАНОИД · РЕЖИМ И-И-ГОРЬ' : 'ATARI BREAKOUT (АРКАНОИД 76)'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#d6cdc1] max-w-md leading-relaxed">
                    {mode === 'local2p'
                      ? 'Дуэль 1 на 1! P1 (A / D) против P2 (← / →): чей отскок разбил кирпич — тому очки! Кто наберёт больше до конца стены, тот победил!'
                      : isIgorMode
                        ? 'Цель победы над И-И-горем: разрушь все кирпичи на 2 уровнях подряд (Ур. 1/2 и Ур. 2/2) за 4 жизни! Лови капсулы бонусов и жми финты 1–4!'
                        : 'Двигайте ракетку мышью, пальцем или A/D и Стрелками. Верхние ряды разгоняют мяч, из кирпичей выпадают бонусы x3, Огненный шар, Широкая ракетка и Слоу-мо!'}
                  </p>
                  <button
                    type="button"
                    onClick={startGame}
                    className={`px-7 py-3 text-sm font-bold rounded-lg whitespace-nowrap cursor-pointer ${
                      isIgorMode ? 'bg-rose-500 hover:bg-rose-400 text-white' : isAtari ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]' : 'hover:brightness-110'
                    }`}
                    style={!isAtari && !isIgorMode ? { backgroundColor: modernDesign.accentHex, color: modernDesign.accentTextHex } : undefined}
                  >
                    Запустить шар
                  </button>
                </div>
              )}

              {playState === 'paused' && (
                <div className="absolute inset-0 z-20 bg-black/75 flex flex-col items-center justify-center gap-4">
                  <div className="text-xl font-bold font-arcade text-amber-300">ПАУЗА</div>
                  <div className="flex gap-3">
                    <button type="button" onClick={togglePause} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-amber-500 text-[#14100b] cursor-pointer">Продолжить</button>
                    <button type="button" onClick={startGame} className="px-4 py-2.5 text-sm font-medium rounded-lg border border-white/25 text-white cursor-pointer">Заново</button>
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
                        ? 'КРЕПОСТЬ И-И-ГОРЯ РАЗРУШЕНА!'
                        : 'ИГРА ОКОНЧЕНА'}
                  </div>
                  <div className="text-sm font-mono-tabular text-[#e0d6c9]">
                    Счёт: {score}
                    {mode === 'local2p' ? ` · P2: ${p2Score}` : ''} · Уровень: {stage}
                    {isIgorMode ? '/2' : ''}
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
                  Ваши финты против И-И-горя (клавиши 1–4)
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-rose-200 font-mono-tabular font-semibold">Энергия: {trickEnergy}%</span>
                  <div className="w-32 h-2 bg-black/60 rounded-full overflow-hidden border border-rose-500/40">
                    <div className="h-full bg-gradient-to-r from-rose-500 to-amber-400" style={{ width: `${trickEnergy}%` }} />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 25} onClick={() => triggerPlayerTrick(1)} className="p-2.5 rounded-xl border border-amber-500/50 bg-[#211316] hover:bg-amber-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-amber-300"><span className="flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> [1] Мульти-мяч x3</span><span>25%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 30} onClick={() => triggerPlayerTrick(2)} className="p-2.5 rounded-xl border border-orange-500/50 bg-[#241510] hover:bg-orange-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-orange-300"><span className="flex items-center gap-1"><Flame className="w-3.5 h-3.5" /> [2] Огненный шар</span><span>30%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 35} onClick={() => triggerPlayerTrick(3)} className="p-2.5 rounded-xl border border-cyan-500/50 bg-[#131c29] hover:bg-cyan-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-cyan-300"><span className="flex items-center gap-1"><Snowflake className="w-3.5 h-3.5" /> [3] Слоу-мо + лёд</span><span>35%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 40} onClick={() => triggerPlayerTrick(4)} className="p-2.5 rounded-xl border border-emerald-500/50 bg-[#11201a] hover:bg-emerald-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-emerald-300"><span className="flex items-center gap-1"><Shield className="w-3.5 h-3.5" /> [4] Залп + мега-щит</span><span>40%</span></div>
                </button>
              </div>
            </div>
          )}

          <div className={`text-xs shrink-0 ${mutedText}`}>
            Управление: мышь / палец или A / D (Игрок 2: ← / →) · Полный экран: F · Пауза: P · Мьют: M
          </div>
        </div>
      </div>

      {mode === 'local2p' ? (
        <div className="md:hidden grid grid-cols-2 gap-3 max-w-md mx-auto select-none touch-none">
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" {...makeHoldButtonProps((p) => holdKey('KeyA', p))} className="h-12 rounded-xl border border-amber-500/40 bg-amber-500/10 active:bg-amber-500/30 flex items-center justify-center gap-1 text-xs font-bold touch-none select-none"><ArrowLeft className="w-4 h-4" /> И1</button>
            <button type="button" {...makeHoldButtonProps((p) => holdKey('KeyD', p))} className="h-12 rounded-xl border border-amber-500/40 bg-amber-500/10 active:bg-amber-500/30 flex items-center justify-center gap-1 text-xs font-bold touch-none select-none">И1 <ArrowRight className="w-4 h-4" /></button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" {...makeHoldButtonProps((p) => holdKey('ArrowLeft', p))} className="h-12 rounded-xl border border-cyan-500/40 bg-cyan-500/10 active:bg-cyan-500/30 flex items-center justify-center gap-1 text-xs font-bold touch-none select-none"><ArrowLeft className="w-4 h-4" /> И2</button>
            <button type="button" {...makeHoldButtonProps((p) => holdKey('ArrowRight', p))} className="h-12 rounded-xl border border-cyan-500/40 bg-cyan-500/10 active:bg-cyan-500/30 flex items-center justify-center gap-1 text-xs font-bold touch-none select-none">И2 <ArrowRight className="w-4 h-4" /></button>
          </div>
        </div>
      ) : (
        <div className="md:hidden grid grid-cols-2 gap-3 max-w-xs mx-auto select-none touch-none">
          <button type="button" {...makeHoldButtonProps((p) => holdKey('ArrowLeft', p))} className="h-14 rounded-xl border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center gap-2 font-semibold touch-none select-none"><ArrowLeft className="w-5 h-5" /> Влево</button>
          <button type="button" {...makeHoldButtonProps((p) => holdKey('ArrowRight', p))} className="h-14 rounded-xl border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center gap-2 font-semibold touch-none select-none">Вправо <ArrowRight className="w-5 h-5" /></button>
        </div>
      )}
    </div>
  );
};
