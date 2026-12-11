import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InGameAvatarThumb } from './PlayerAvatar';
import {
  ArrowLeft,
  ArrowRight,
  Crosshair,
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
import { drawModernCourtBackground } from '../game/modernCourtRenderer';
import {
  blurActiveButton,
  isP1FireCode,
  isP2FireCode,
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

interface InvadersArenaProps {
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

interface Invader {
  x: number;
  y: number;
  row: number;
  col: number;
  alive: boolean;
  hp: number;
  isBoss?: boolean;
}

interface Laser {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromPlayer: boolean;
  owner?: 1 | 2;
  color: string;
}

interface BunkerBlock {
  x: number;
  y: number;
  hp: number;
}

interface Ufo {
  x: number;
  y: number;
  vx: number;
  active: boolean;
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

function buildWave(wave: number, isIgor: boolean): Invader[] {
  const list: Invader[] = [];
  const cols = 10;
  const rows = 4;
  const startY = Math.min(180, 82 + (wave - 1) * 18);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      list.push({
        x: 130 + c * 74,
        y: startY + r * 48,
        row: r,
        col: c,
        alive: true,
        hp: r === 0 && (wave >= 2 || isIgor) ? 2 : 1,
      });
    }
  }
  return list;
}

function buildBunkers(): BunkerBlock[] {
  const blocks: BunkerBlock[] = [];
  const centers = [180, 380, 580, 780];
  for (const cx of centers) {
    for (let r = 0; r < 3; r++) {
      for (let c = -2; c <= 2; c++) {
        if (r === 2 && Math.abs(c) <= 0) continue; // Bunker arch cutout
        blocks.push({ x: cx + c * 16 - 8, y: H - 140 + r * 14, hp: 3 });
      }
    }
  }
  return blocks;
}

export const InvadersArena: React.FC<InvadersArenaProps> = ({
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
  const [p2Lives, setP2Lives] = useState(3);
  const [marchSpeedPct, setMarchSpeedPct] = useState(100);
  const marchSpeedPctRef = useRef(100);
  const [callout, setCallout] = useState<string | null>(null);
  const [igorBanner, setIgorBanner] = useState<string | null>(null);
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [shaking, setShaking] = useState(false);
  const [matchWon, setMatchWon] = useState(false);

  const playStateRef = useRef<PlayState>('idle');
  const keysRef = useRef<Set<string>>(new Set());

  const p1XRef = useRef(W * 0.5);
  const p2XRef = useRef(W * 0.68);
  const p1CdRef = useRef(0);
  const p2CdRef = useRef(0);
  const invadersRef = useRef<Invader[]>(buildWave(1, false));
  const bunkersRef = useRef<BunkerBlock[]>(buildBunkers());
  const lasersRef = useRef<Laser[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const ufoRef = useRef<Ufo>({ x: -80, y: 42, vx: 170, active: false });

  const fleetDirRef = useRef(1);
  const enemyFireTimerRef = useRef(0.8);
  const ufoTimerRef = useRef(9);
  const scoreRef = useRef(0);
  const p2ScoreRef = useRef(0);
  const waveRef = useRef(1);
  const livesRef = useRef(3);
  const p2LivesRef = useRef(3);
  const trickEnergyRef = useRef(100);
  const shieldUntilRef = useRef(0);
  const rapidFireUntilRef = useRef(0);
  const fleetFrozenUntilRef = useRef(0);
  const resultRecordedRef = useRef(false);

  useEffect(() => {
    playStateRef.current = playState;
  }, [playState]);

  const triggerShake = useCallback(() => {
    if (theme === 'atari' && !isIgorMode) return;
    setShaking(true);
    window.setTimeout(() => setShaking(false), 210);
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

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 14) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.3 + Math.random() * 4.5;
      sparksRef.current.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        size: 3 + Math.random() * 3.5, color, life: 0, maxLife: 240 + Math.random() * 200,
      });
    }
  }, []);

  const concludeMatch = useCallback((won: boolean) => {
    if (playStateRef.current === 'gameover') return;
    playStateRef.current = 'gameover';
    setMatchWon(won);
    setPlayState('gameover');
    soundEngine.stopMusic();
    if (won) {
      soundEngine.playVictory();
      if (isIgorMode) soundEngine.speakRussian('Флот И-И-горя уничтожен!', 0.9, 1.0);
    } else {
      soundEngine.playGameOver();
      if (isIgorMode) soundEngine.speakRussian('Галактика захвачена И-И-горем!', 0.78, 0.95);
    }
    if (!resultRecordedRef.current) {
      resultRecordedRef.current = true;
      onRecordResult?.({
        mode, cpuDifficulty, won,
        maxRally: Math.floor(scoreRef.current / 40),
        playerScore: scoreRef.current,
        opponentScore: mode === 'local2p' ? p2ScoreRef.current : 0,
      });
    }
  }, [mode, cpuDifficulty, isIgorMode, onRecordResult]);

  const startGame = useCallback(() => {
    soundEngine.unlock();
    scoreRef.current = 0;
    p2ScoreRef.current = 0;
    waveRef.current = 1;
    livesRef.current = isIgorMode ? 4 : 3;
    p2LivesRef.current = 3;
    trickEnergyRef.current = 100;
    shieldUntilRef.current = 0;
    rapidFireUntilRef.current = 0;
    fleetFrozenUntilRef.current = 0;
    fleetDirRef.current = 1;
    resultRecordedRef.current = false;

    p1XRef.current = mode === 'local2p' ? W * 0.34 : W * 0.5;
    p2XRef.current = W * 0.66;
    invadersRef.current = buildWave(1, isIgorMode);
    bunkersRef.current = buildBunkers();
    lasersRef.current = [];
    sparksRef.current = [];
    ufoRef.current = { x: -80, y: 42, vx: 180, active: false };
    ufoTimerRef.current = 7;

    setScore(0);
    setP2Score(0);
    setWave(1);
    setLives(livesRef.current);
    setP2Lives(3);
    setMarchSpeedPct(100);
    setTrickEnergy(100);
    setCallout(null);
    setIgorBanner(null);
    setMatchWon(false);

    if (isIgorMode) {
      soundEngine.playIgorWarning();
      flashIgorBanner('ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: УНИЧТОЖЬ 2 ВОЛНЫ ФЛОТА (ВОЛНА 1/2 И 2/2) ЗА 4 ЖИЗНИ!');
    }
    playStateRef.current = 'playing';
    setPlayState('playing');
    soundEngine.setIntensity(1);
    soundEngine.startMusic();
  }, [mode, isIgorMode, flashIgorBanner]);

  useEffect(() => {
    soundEngine.stopMusic();
    playStateRef.current = 'idle';
    setPlayState('idle');
    invadersRef.current = buildWave(1, isIgorMode);
    bunkersRef.current = buildBunkers();
  }, [mode, cpuDifficulty, isIgorMode]);

  useEffect(() => () => soundEngine.stopMusic(), []);

  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (trickEnergyRef.current < 100) {
        trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 2.2);
        setTrickEnergy(Math.floor(trickEnergyRef.current));
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [isIgorMode, playState]);

  // Crazy II-Gor Space Cheats!
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (playStateRef.current !== 'playing' || Date.now() < fleetFrozenUntilRef.current) return;
      const alive = invadersRef.current.filter((inv) => inv.alive);
      if (alive.length === 0) return;
      const roll = Math.random();
      if (roll < 0.42) {
        // Cheat 1: 5-way Plasma Barrage from top aliens!
        const shooters = alive.slice(0, Math.min(5, alive.length));
        for (const s of shooters) {
          lasersRef.current.push({
            x: s.x, y: s.y + 16, vx: (Math.random() - 0.5) * 110, vy: 340,
            fromPlayer: false, color: '#F43F5E',
          });
        }
        soundEngine.playTrickSfx('smash');
        soundEngine.speakRussian('Орбитальный залп!', 0.82, 1.05);
        flashIgorBanner('ЧИТ И-И-ГОРЯ: МАССИРОВАННЫЙ ПЛАЗМА-ЗАЛП!');
      } else if (roll < 0.72) {
        // Cheat 2: Teleport entire fleet slightly closer or shift sides!
        const shift = Math.random() < 0.5 ? -36 : 36;
        for (const inv of alive) {
          inv.x = Math.max(48, Math.min(W - 48, inv.x + shift));
          inv.y += 16;
        }
        soundEngine.playTrickSfx('teleport');
        soundEngine.speakRussian('Гиперпрыжок флота!', 0.85, 1.06);
        flashIgorBanner('И-И-ГОРЬ СОВЕРШИЛ ГИПЕРПРЫЖОК ФЛОТА ВНИЗ!');
      } else {
        // Cheat 3: Reinforce 4 destroyed invaders!
        const dead = invadersRef.current.filter((i) => !i.alive).slice(0, 4);
        for (const d of dead) {
          d.alive = true;
          d.hp = 1;
        }
        soundEngine.playTrickSfx('cheat');
        soundEngine.speakRussian('Подкрепление!', 0.84, 1.04);
        flashIgorBanner('И-И-ГОРЬ ПРИЗВАЛ ПОДКРЕПЛЕНИЕ ИЗ ПОРТАЛА!');
      }
    }, 5800);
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
      // [1] Веер из 5 плазма-лучей!
      for (let k = -2; k <= 2; k++) {
        lasersRef.current.push({
          x: p1XRef.current, y: H - 56, vx: k * 95, vy: -640,
          fromPlayer: true, color: '#F59E0B',
        });
      }
      soundEngine.playTrickSfx('smash');
      flashCallout('ПЛАЗМА-ВЕЕР x5!', true);
    } else if (trickId === 2) {
      // [2] Орбитальный удар по самому нижнему ряду врагов!
      const alive = invadersRef.current.filter((i) => i.alive);
      if (alive.length > 0) {
        const maxRow = Math.max(...alive.map((i) => i.row));
        for (const inv of alive) {
          if (inv.row === maxRow) {
            inv.alive = false;
            scoreRef.current += 35;
            spawnBurst(inv.x, inv.y, '#38BDF8', 14);
          }
        }
        setScore(scoreRef.current);
      }
      soundEngine.playExplosion(true);
      flashCallout('ОРБИТАЛЬНЫЙ УДАР ПО РЯДУ!', true);
    } else if (trickId === 3) {
      // [3] Заморозка флота на 4с + турбо-стрельба!
      fleetFrozenUntilRef.current = now + 4500;
      rapidFireUntilRef.current = now + 4500;
      soundEngine.playTrickSfx('freeze');
      flashCallout('ФЛОТ ЗАМОРОЖЕН + ТУРБО-ОГОНЬ!', true);
    } else if (trickId === 4) {
      // [4] Энерго-щит + восстановление всех бункеров!
      shieldUntilRef.current = now + 5500;
      bunkersRef.current = buildBunkers();
      soundEngine.playTrickSfx('shield');
      flashCallout('ЩИТ + БУНКЕРЫ ВОССТАНОВЛЕНЫ!', true);
    }
  }, [isIgorMode, flashCallout, spawnBurst]);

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
    invadersRef.current = buildWave(1, isIgorMode);
    bunkersRef.current = buildBunkers();
    lasersRef.current = [];
  }, [isIgorMode]);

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

  // 60fps Space Invaders Game Loop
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

      if (playStateRef.current === 'playing') {
        const keys = keysRef.current;
        const shipSpd = 460;

        // Player 1 movement & fire
        const left1 = mode === 'local2p' ? keys.has('KeyA') : keys.has('KeyA') || keys.has('ArrowLeft');
        const right1 = mode === 'local2p' ? keys.has('KeyD') : keys.has('KeyD') || keys.has('ArrowRight');
        if (left1) p1XRef.current -= shipSpd * dt;
        if (right1) p1XRef.current += shipSpd * dt;
        p1XRef.current = Math.max(36, Math.min(W - 36, p1XRef.current));

        p1CdRef.current = Math.max(0, p1CdRef.current - dt);
        const rapid = nowMs < rapidFireUntilRef.current;
        if (Array.from(keys).some(isP1FireCode) && p1CdRef.current <= 0) {
          p1CdRef.current = rapid ? 0.14 : 0.28;
          lasersRef.current.push({
            x: p1XRef.current, y: H - 56, vx: 0, vy: -680,
            fromPlayer: true, owner: 1, color: theme === 'atari' && !isIgorMode ? '#FEF08A' : activeDesign.leftPaddleColor,
          });
          soundEngine.playShoot(theme !== 'atari');
        }

        // Player 2 Rival ship
        if (mode === 'local2p') {
          if (keys.has('ArrowLeft')) p2XRef.current -= shipSpd * dt;
          if (keys.has('ArrowRight')) p2XRef.current += shipSpd * dt;
          p2XRef.current = Math.max(36, Math.min(W - 36, p2XRef.current));
          p2CdRef.current = Math.max(0, p2CdRef.current - dt);
          if (Array.from(keys).some(isP2FireCode) && p2CdRef.current <= 0) {
            p2CdRef.current = 0.28;
            lasersRef.current.push({
              x: p2XRef.current, y: H - 56, vx: 0, vy: -680,
              fromPlayer: true, owner: 2, color: theme === 'atari' ? '#38BDF8' : activeDesign.rightPaddleColor,
            });
            soundEngine.playShoot(theme !== 'atari');
          }
        }

        // Iconic Space Invaders Dynamic Speed Escalation as fewer aliens remain!
        const alive = invadersRef.current.filter((i) => i.alive);
        const total = Math.max(1, invadersRef.current.length);
        const killedRatio = 1 - alive.length / total;
        const diffBase = cpuDifficulty === 'easy' ? 42 : cpuDifficulty === 'pro' ? 62 : cpuDifficulty === 'master' ? 84 : 76;
        const marchSpeed = (diffBase + (waveRef.current - 1) * 14) * (1 + killedRatio * 2.9);
        const speedPct = Math.round((1 + killedRatio * 2.9) * 100);
        if (Math.abs(speedPct - marchSpeedPctRef.current) >= 15) {
          marchSpeedPctRef.current = speedPct;
          setMarchSpeedPct(speedPct);
        }
        soundEngine.setIntensity(1 + Math.min(11, Math.floor(killedRatio * 9) + waveRef.current));

        if (nowMs >= fleetFrozenUntilRef.current && alive.length > 0) {
          let hitEdge = false;
          for (const inv of alive) {
            inv.x += fleetDirRef.current * marchSpeed * dt;
            if (inv.x < 34 || inv.x > W - 34) hitEdge = true;
          }
          if (hitEdge) {
            fleetDirRef.current *= -1;
            for (const inv of alive) {
              inv.y += 22;
              if (inv.y >= H - 96) {
                concludeMatch(mode === 'local2p' ? scoreRef.current >= p2ScoreRef.current : false);
                break;
              }
            }
          }

          // Enemy fire from bottom-most invaders
          enemyFireTimerRef.current -= dt;
          if (enemyFireTimerRef.current <= 0) {
            const baseFire = cpuDifficulty === 'easy' ? 1.45 : cpuDifficulty === 'pro' ? 0.95 : 0.65;
            enemyFireTimerRef.current = Math.max(0.28, baseFire * (1 - killedRatio * 0.45));
            const shooter = alive[Math.floor(Math.random() * alive.length)];
            lasersRef.current.push({
              x: shooter.x, y: shooter.y + 14, vx: 0, vy: 280 + waveRef.current * 24,
              fromPlayer: false, color: '#F43F5E',
            });
          }
        }

        // Bonus Red UFO Saucer
        ufoTimerRef.current -= dt;
        if (!ufoRef.current.active && ufoTimerRef.current <= 0) {
          ufoRef.current = { x: -40, y: 40, vx: 190 + waveRef.current * 15, active: true };
          ufoTimerRef.current = 14 + Math.random() * 6;
        }
        if (ufoRef.current.active) {
          ufoRef.current.x += ufoRef.current.vx * dt;
          if (ufoRef.current.x > W + 50) ufoRef.current.active = false;
        }

        // Update Lasers & Collisions
        const nextLasers: Laser[] = [];
        for (const l of lasersRef.current) {
          l.x += l.vx * dt;
          l.y += l.vy * dt;
          if (l.y < -10 || l.y > H + 10) continue;

          // Hit Bunker Block
          let consumed = false;
          for (let i = bunkersRef.current.length - 1; i >= 0; i--) {
            const bk = bunkersRef.current[i];
            if (l.x >= bk.x && l.x <= bk.x + 16 && l.y >= bk.y && l.y <= bk.y + 14) {
              bk.hp -= 1;
              if (bk.hp <= 0) bunkersRef.current.splice(i, 1);
              spawnBurst(l.x, l.y, '#10B981', 6);
              consumed = true;
              break;
            }
          }
          if (consumed) continue;

          if (l.fromPlayer) {
            // Check Bonus UFO hit
            if (ufoRef.current.active && Math.abs(l.x - ufoRef.current.x) < 30 && Math.abs(l.y - ufoRef.current.y) < 16) {
              ufoRef.current.active = false;
              if (mode === 'local2p' && l.owner === 2) {
                p2ScoreRef.current += 250;
                setP2Score(p2ScoreRef.current);
              } else {
                scoreRef.current += 250;
                setScore(scoreRef.current);
              }
              rapidFireUntilRef.current = nowMs + 5500;
              soundEngine.playPowerup();
              spawnBurst(l.x, l.y, '#F43F5E', 24);
              flashCallout('НЛО СБИТО! +250 + ТУРБО-ОГОНЬ!', true);
              continue;
            }

            // Check Invader hit
            for (const inv of invadersRef.current) {
              if (!inv.alive) continue;
              if (Math.abs(l.x - inv.x) < 22 && Math.abs(l.y - inv.y) < 16) {
                consumed = true;
                inv.hp -= 1;
                if (inv.hp <= 0) {
                  inv.alive = false;
                  const pts = (4 - inv.row) * 20;
                  if (mode === 'local2p' && l.owner === 2) {
                    p2ScoreRef.current += pts;
                    setP2Score(p2ScoreRef.current);
                  } else {
                    scoreRef.current += pts;
                    setScore(scoreRef.current);
                  }
                  soundEngine.playExplosion(false);
                  spawnBurst(inv.x, inv.y, inv.row === 0 ? '#F43F5E' : '#38BDF8', 14);
                  if (isIgorMode) {
                    trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 7);
                    setTrickEnergy(Math.floor(trickEnergyRef.current));
                  }
                } else {
                  soundEngine.playWallBounce();
                  spawnBurst(inv.x, inv.y, '#FFFFFF', 8);
                }
                break;
              }
            }
          } else {
            // Enemy laser hitting player ship(s)
            const hitP1 = Math.abs(l.x - p1XRef.current) < 24 && Math.abs(l.y - (H - 40)) < 16;
            const hitP2 = mode === 'local2p' && Math.abs(l.x - p2XRef.current) < 24 && Math.abs(l.y - (H - 40)) < 16;
            if (hitP1 || hitP2) {
              consumed = true;
              if (nowMs < shieldUntilRef.current) {
                soundEngine.playWallBounce();
                spawnBurst(l.x, l.y, '#10B981', 10);
              } else if (hitP2 && !hitP1) {
                p2LivesRef.current -= 1;
                setP2Lives(p2LivesRef.current);
                soundEngine.playExplosion(true);
                triggerShake();
                spawnBurst(l.x, H - 40, '#38BDF8', 22);
                if (p2LivesRef.current <= 0) concludeMatch(true);
                else flashCallout(`ПРОБИТИЕ P2! ЖИЗНЕЙ P2: ${p2LivesRef.current}`);
              } else {
                livesRef.current -= 1;
                setLives(livesRef.current);
                soundEngine.playExplosion(true);
                triggerShake();
                spawnBurst(l.x, H - 40, '#F43F5E', 22);
                if (livesRef.current <= 0) concludeMatch(false);
                else
                  flashCallout(
                    mode === 'local2p'
                      ? `ПРОБИТИЕ P1! ЖИЗНЕЙ P1: ${livesRef.current}`
                      : `ПРОБИТИЕ! ОСТАЛОСЬ ЖИЗНЕЙ: ${livesRef.current}`
                  );
              }
            }
          }

          if (!consumed) nextLasers.push(l);
        }
        lasersRef.current = nextLasers;

        // Wave cleared -> Next faster wave (or PvP winner in local2p!)
        if (invadersRef.current.every((i) => !i.alive)) {
          if (mode === 'local2p') {
            concludeMatch(scoreRef.current >= p2ScoreRef.current);
          } else if (isIgorMode && waveRef.current >= 2) {
            concludeMatch(true);
          } else {
            waveRef.current += 1;
            setWave(waveRef.current);
            soundEngine.playVictory();
            invadersRef.current = buildWave(waveRef.current, isIgorMode);
            lasersRef.current = [];
            flashCallout(
              isIgorMode
                ? `ВОЛНА ${waveRef.current} / 2! ВРАГИ БЫСТРЕЕ!`
                : `ВОЛНА ${waveRef.current}! ВРАГИ БЫСТРЕЕ!`,
              true
            );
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
        ctx.fillStyle = '#070709';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, activeDesign, isIgorMode, nowPerf, reducedMotion);
      }

      // Draw Destructible Bunkers
      for (const bk of bunkersRef.current) {
        ctx.fillStyle = bk.hp === 3 ? '#10B981' : bk.hp === 2 ? '#F59E0B' : '#EF4444';
        ctx.fillRect(bk.x + 1, bk.y + 1, 14, 12);
      }

      // Draw Bonus UFO
      if (ufoRef.current.active) {
        const u = ufoRef.current;
        ctx.save();
        ctx.fillStyle = '#F43F5E';
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = '#F43F5E';
          ctx.shadowBlur = 18;
        }
        ctx.beginPath();
        ctx.ellipse(u.x, u.y, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(u.x - 10, u.y - 4, 20, 4);
        ctx.restore();
      }

      // Draw Invaders (iconic pixel crab/squid silhouette!)
      const animToggle = Math.floor(nowPerf / 320) % 2 === 0;
      const frozen = nowMs < fleetFrozenUntilRef.current;
      for (const inv of invadersRef.current) {
        if (!inv.alive) continue;
        const col = frozen
          ? '#7DD3FC'
          : inv.row === 0
            ? '#F43F5E'
            : inv.row === 1
              ? '#F59E0B'
              : inv.row === 2
                ? '#38BDF8'
                : '#A855F7';
        ctx.save();
        ctx.fillStyle = col;
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = col;
          ctx.shadowBlur = 10;
        }
        // Classic pixel invader body
        ctx.fillRect(inv.x - 14, inv.y - 8, 28, 14);
        ctx.fillRect(inv.x - 18, inv.y - 2, 36, 8);
        ctx.fillRect(inv.x - 10, inv.y - 13, 5, 5);
        ctx.fillRect(inv.x + 5, inv.y - 13, 5, 5);
        // Animated legs
        if (animToggle) {
          ctx.fillRect(inv.x - 16, inv.y + 6, 5, 5);
          ctx.fillRect(inv.x + 11, inv.y + 6, 5, 5);
        } else {
          ctx.fillRect(inv.x - 10, inv.y + 6, 5, 5);
          ctx.fillRect(inv.x + 5, inv.y + 6, 5, 5);
        }
        // Eyes
        ctx.fillStyle = '#09090B';
        ctx.fillRect(inv.x - 8, inv.y - 4, 4, 4);
        ctx.fillRect(inv.x + 4, inv.y - 4, 4, 4);
        ctx.restore();
      }

      // Draw Player Starfighter(s)
      const drawShip = (sx: number, col: string) => {
        ctx.save();
        const shipImg = theme === 'nano' ? getNanoSprite('ship') : null;
        if (shipImg) {
          ctx.shadowColor = col;
          ctx.shadowBlur = 16;
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(shipImg, sx - 28, H - 68, 56, 56);
          ctx.globalCompositeOperation = 'source-over';
        } else {
          ctx.fillStyle = col;
          if (theme !== 'atari' || isIgorMode) {
            ctx.shadowColor = col;
            ctx.shadowBlur = 16;
          }
          ctx.beginPath();
          ctx.moveTo(sx, H - 56);
          ctx.lineTo(sx + 22, H - 30);
          ctx.lineTo(sx - 22, H - 30);
          ctx.closePath();
          ctx.fill();
          ctx.fillRect(sx - 6, H - 62, 12, 10);
        }
        if (nowMs < shieldUntilRef.current) {
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(sx, H - 40, 28, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      };
      drawShip(p1XRef.current, theme === 'atari' && !isIgorMode ? '#22C55E' : activeDesign.leftPaddleColor);
      if (mode === 'local2p') {
        drawShip(p2XRef.current, theme === 'atari' ? '#38BDF8' : activeDesign.rightPaddleColor);
      }

      // Draw Lasers
      for (const l of lasersRef.current) {
        ctx.save();
        ctx.fillStyle = l.color;
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = l.color;
          ctx.shadowBlur = 10;
        }
        ctx.fillRect(l.x - 2.5, l.y - 9, 5, 18);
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
  }, [mode, theme, cpuDifficulty, isIgorMode, spawnBurst, triggerShake, flashCallout, concludeMatch]);

  const mutedText = isAtari ? 'text-[#b5a898]' : 'text-slate-400';
  const holdKey = (code: string, pressed: boolean) => {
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
              <span className="inline-flex items-center gap-2 font-sans font-bold" style={{ color: isAtari ? '#4ADE80' : modernDesign.leftPaddleColor }}>
                <InGameAvatarThumb
                  name={playerName}
                  ringColor={isAtari ? '#4ADE80' : modernDesign.leftPaddleColor}
                />
                {mode === 'local2p' ? '2P Дуэль охотников' : playerName}
              </span>
              <span>
                {mode === 'local2p' ? 'P1:' : 'Очки:'} <strong className="text-white">{score}</strong>
              </span>
              {mode === 'local2p' && (
                <span>
                  P2: <strong className="text-cyan-300">{p2Score}</strong>
                </span>
              )}
              <span>Волна: <strong>{wave}{isIgorMode ? '/2' : ''}</strong></span>
              <span>Темп флота: <strong className="text-amber-300">{marchSpeedPct}%</strong></span>
              <span>
                {mode === 'local2p' ? (
                  <>
                    Жизни P1: <strong className="text-rose-300">{lives}</strong> · P2:{' '}
                    <strong className="text-cyan-300">{p2Lives}</strong>
                  </>
                ) : (
                  <>
                    Жизни: <strong className="text-rose-300">{lives}</strong>
                  </>
                )}
              </span>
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
                isAtari && !isIgorMode ? 'border-2 border-[#6e553b] bg-[#070709]' : 'rounded-xl border border-slate-700/80 bg-[#060a14]'
              }`}
              style={
                isFullscreen
                  ? { width: isIgorMode ? 'min(100%, calc((100dvh - 220px) * 1.548))' : 'min(100%, calc((100dvh - 110px) * 1.548))' }
                  : undefined
              }
            >
              <canvas ref={canvasRef} className="w-full h-full block" aria-label="Space Invaders Космические Захватчики" />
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
                    {isIgorMode ? 'ЗАХВАТЧИКИ · РЕЖИМ И-И-ГОРЬ' : 'SPACE INVADERS (ЗАХВАТЧИКИ 78)'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#d6cdc1] max-w-md leading-relaxed">
                    {mode === 'local2p'
                      ? 'Дуэль 1 на 1! P1 (A/D + Пробел) против P2 (←/→ + Enter): кто набьёт больше очков по флоту и НЛО или выживет последним!'
                      : isIgorMode
                        ? 'Цель победы над И-И-горем: полностью уничтожь 2 волны флота (Волна 1/2 и 2/2) и не дай пришельцам опуститься к бункерам! Используй финты 1–4!'
                        : 'Классика 1978 года: чем меньше пришельцев остаётся, тем быстрее их марш и музыка! Сбивайте красное НЛО сверху ради турбо-огня!'}
                  </p>
                  <button
                    type="button"
                    onClick={startGame}
                    className={`px-7 py-3 text-sm font-bold rounded-lg whitespace-nowrap cursor-pointer ${
                      isIgorMode ? 'bg-rose-500 hover:bg-rose-400 text-white' : isAtari ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]' : 'hover:brightness-110'
                    }`}
                    style={!isAtari && !isIgorMode ? { backgroundColor: modernDesign.accentHex, color: modernDesign.accentTextHex } : undefined}
                  >
                    В космос!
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
                        ? matchWon
                          ? 'text-amber-300'
                          : 'text-cyan-300'
                        : matchWon
                          ? 'text-amber-300'
                          : 'text-rose-300'
                    }`}
                  >
                    {mode === 'local2p'
                      ? matchWon
                        ? 'ПОБЕДИЛ ИГРОК 1!'
                        : 'ПОБЕДИЛ ИГРОК 2!'
                      : matchWon
                        ? 'ФЛОТ И-И-ГОРЯ УНИЧТОЖЕН!'
                        : 'ЗЕМЛЯ ЗАХВАЧЕНА'}
                  </div>
                  <div className="text-sm font-mono-tabular text-[#e0d6c9]">
                    Счёт: {score}
                    {mode === 'local2p' ? ` · P2: ${p2Score}` : ''} · Волна: {wave}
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
                  Космические финты (клавиши 1–4)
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
                  <div className="flex justify-between text-xs font-bold text-amber-300"><span className="flex items-center gap-1"><Flame className="w-3.5 h-3.5" /> [1] Веер x5</span><span>25%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 30} onClick={() => triggerPlayerTrick(2)} className="p-2.5 rounded-xl border border-cyan-500/50 bg-[#141b26] hover:bg-cyan-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-cyan-300"><span className="flex items-center gap-1"><Crosshair className="w-3.5 h-3.5" /> [2] Орбит-удар</span><span>30%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 35} onClick={() => triggerPlayerTrick(3)} className="p-2.5 rounded-xl border border-sky-500/50 bg-[#131c29] hover:bg-sky-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-sky-300"><span className="flex items-center gap-1"><Snowflake className="w-3.5 h-3.5" /> [3] Лёд + турбо</span><span>35%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 40} onClick={() => triggerPlayerTrick(4)} className="p-2.5 rounded-xl border border-emerald-500/50 bg-[#11201a] hover:bg-emerald-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-emerald-300"><span className="flex items-center gap-1"><Shield className="w-3.5 h-3.5" /> [4] Щит + бункеры</span><span>40%</span></div>
                </button>
              </div>
            </div>
          )}

          <div className={`text-xs shrink-0 ${mutedText}`}>
            {mode === 'local2p'
              ? 'Игрок 1: A / D + Пробел / E / Левый Shift · Игрок 2: ← / → + Enter / Правый Shift / Numpad 0 · Пауза: P'
              : 'Управление: A / D или ← / → + Пробел / E · Полный экран: F · Пауза: P · Мьют: M'}
          </div>
        </div>
      </div>

      <div className="md:hidden grid grid-cols-3 gap-2.5 max-w-sm mx-auto select-none touch-none">
        <button type="button" {...makeHoldButtonProps((p) => holdKey('KeyA', p))} className="h-14 rounded-xl border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowLeft className="w-5 h-5" /></button>
        <button type="button" {...makeHoldButtonProps((p) => holdKey('Space', p))} className="h-14 rounded-xl bg-amber-500 text-[#14100b] font-bold text-sm active:scale-95 touch-none select-none">ОГОНЬ</button>
        <button type="button" {...makeHoldButtonProps((p) => holdKey('KeyD', p))} className="h-14 rounded-xl border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowRight className="w-5 h-5" /></button>
      </div>
    </div>
  );
};
