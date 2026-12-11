import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InGameAvatarThumb } from './PlayerAvatar';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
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

interface AsteroidsArenaProps {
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

const W = 840;
const H = 580;

interface Ship {
  id: 'p1' | 'p2';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  alive: boolean;
  shieldUntil: number;
  tripleUntil: number;
  rapidUntil: number;
  lastShot: number;
  thrusting: boolean;
}

interface Asteroid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  tier: 3 | 2 | 1;
  rot: number;
  rotSpeed: number;
  verts: number[];
}

interface Laser {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromEnemy: boolean;
  owner?: 'p1' | 'p2';
  until: number;
  color: string;
}

interface SpacePower {
  x: number;
  y: number;
  type: 'triple' | 'rapid' | 'shield';
  until: number;
}

interface Saucer {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  lastShot: number;
}

function makeRockVerts(): number[] {
  const n = 10;
  return Array.from({ length: n }, () => 0.72 + Math.random() * 0.42);
}

const DIFF_LABELS: Record<CpuDifficulty, string> = {
  easy: 'Пояс астероидов',
  pro: 'Глубокий космос',
  master: 'Метеорный шторм',
  iigor: 'БОСС И-И-ГОРЬ',
};

export const AsteroidsArena: React.FC<AsteroidsArenaProps> = ({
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
  const [p2Lives, setP2Lives] = useState(3);
  const [wave, setWave] = useState(1);
  const [speedPct, setSpeedPct] = useState(100);
  const [callout, setCallout] = useState<string | null>(null);
  const [igorBanner, setIgorBanner] = useState<string | null>(null);
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [shaking, setShaking] = useState(false);
  const [matchWon, setMatchWon] = useState(false);

  const playStateRef = useRef<PlayState>('idle');
  const keysRef = useRef<Set<string>>(new Set());
  const shipsRef = useRef<Ship[]>([]);
  const rocksRef = useRef<Asteroid[]>([]);
  const lasersRef = useRef<Laser[]>([]);
  const powersRef = useRef<SpacePower[]>([]);
  const saucerRef = useRef<Saucer>({ active: false, x: -40, y: 80, vx: 130, vy: 0, lastShot: 0 });
  const scoreRef = useRef(0);
  const p2ScoreRef = useRef(0);
  const livesRef = useRef(3);
  const p2LivesRef = useRef(3);
  const waveRef = useRef(1);
  const stasisUntilRef = useRef(0);
  const vortexUntilRef = useRef(0);
  const trickEnergyRef = useRef(100);
  const resultRecordedRef = useRef(false);

  useEffect(() => {
    playStateRef.current = playState;
  }, [playState]);

  const triggerShake = useCallback(() => {
    if (theme === 'atari' && !isIgorMode) return;
    setShaking(true);
    window.setTimeout(() => setShaking(false), 210);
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
      window.setTimeout(() => setIgorBanner((prev) => (prev === msg ? null : prev)), 2400);
    },
    [triggerShake]
  );

  const spawnWave = useCallback(
    (nextWave: number) => {
      waveRef.current = nextWave;
      setWave(nextWave);
      const speedMult = 1 + (nextWave - 1) * 0.16;
      setSpeedPct(Math.round(speedMult * 100));
      soundEngine.setIntensity(Math.min(10, nextWave * 2));

      const count =
        (isIgorMode ? 6 : cpuDifficulty === 'easy' ? 4 : cpuDifficulty === 'pro' ? 5 : 6) +
        Math.min(5, nextWave - 1);
      const created: Asteroid[] = [];
      for (let i = 0; i < count; i++) {
        // Spawn away from center ship zone
        let rx = Math.random() * W;
        let ry = Math.random() * H;
        if (Math.hypot(rx - W / 2, ry - H / 2) < 170) {
          rx = i % 2 === 0 ? 45 : W - 45;
        }
        const a = Math.random() * Math.PI * 2;
        const spd = (55 + Math.random() * 55) * speedMult;
        created.push({
          x: rx,
          y: ry,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: 40,
          tier: 3,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 1.6,
          verts: makeRockVerts(),
        });
      }
      rocksRef.current = created;
      lasersRef.current = [];
      saucerRef.current.active = false;
    },
    [cpuDifficulty, isIgorMode]
  );

  const spawnShips = useCallback(() => {
    const p1: Ship = {
      id: 'p1',
      x: mode === 'local2p' ? W * 0.42 : W * 0.5,
      y: H * 0.5,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      alive: true,
      shieldUntil: Date.now() + 2200,
      tripleUntil: 0,
      rapidUntil: 0,
      lastShot: 0,
      thrusting: false,
    };
    shipsRef.current =
      mode === 'local2p'
        ? [
            p1,
            {
              id: 'p2',
              x: W * 0.58,
              y: H * 0.5,
              vx: 0,
              vy: 0,
              angle: -Math.PI / 2,
              alive: true,
              shieldUntil: Date.now() + 2200,
              tripleUntil: 0,
              rapidUntil: 0,
              lastShot: 0,
              thrusting: false,
            },
          ]
        : [p1];
  }, [mode]);

  const fireShip = useCallback((ship: Ship, nowMs: number) => {
    if (!ship.alive) return;
    const cd = nowMs < ship.rapidUntil ? 120 : 230;
    if (nowMs - ship.lastShot < cd) return;
    ship.lastShot = nowMs;
    const angles = nowMs < ship.tripleUntil ? [ship.angle - 0.2, ship.angle, ship.angle + 0.2] : [ship.angle];
    const col = ship.id === 'p1' ? '#FACC15' : '#38BDF8';
    for (const a of angles) {
      lasersRef.current.push({
        x: ship.x + Math.cos(a) * 18,
        y: ship.y + Math.sin(a) * 18,
        vx: Math.cos(a) * 560 + ship.vx * 0.25,
        vy: Math.sin(a) * 560 + ship.vy * 0.25,
        fromEnemy: false,
        owner: ship.id,
        until: nowMs + 1050,
        color: col,
      });
    }
    soundEngine.playShoot();
  }, []);

  const hyperspaceJump = useCallback((ship: Ship) => {
    if (!ship.alive) return;
    ship.x = 70 + Math.random() * (W - 140);
    ship.y = 70 + Math.random() * (H - 140);
    ship.vx *= 0.2;
    ship.vy *= 0.2;
    ship.shieldUntil = Math.max(ship.shieldUntil, Date.now() + 850);
    soundEngine.playTrickSfx('teleport');
    flashCallout('ГИПЕРПРЫЖОК!');
  }, [flashCallout]);

  const finishGame = useCallback(
    (won: boolean) => {
      if (playStateRef.current === 'gameover') return;
      playStateRef.current = 'gameover';
      setMatchWon(won);
      setPlayState('gameover');
      soundEngine.stopMusic();
      if (won) {
        soundEngine.playVictory();
        if (isIgorMode) soundEngine.speakRussian('Ты зачистил все астероидные секторы И-И-горя!', 0.9, 1.0);
      } else {
        soundEngine.playGameOver();
        if (isIgorMode) soundEngine.speakRussian('Космос И-И-горя слишком опасен!', 0.78, 0.94);
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode,
          cpuDifficulty,
          won,
          maxRally: Math.floor(scoreRef.current / 50),
          playerScore: scoreRef.current,
          opponentScore: mode === 'local2p' ? p2ScoreRef.current : waveRef.current,
        });
      }
    },
    [mode, cpuDifficulty, isIgorMode, onRecordResult]
  );

  const startGame = useCallback(() => {
    soundEngine.unlock();
    scoreRef.current = 0;
    p2ScoreRef.current = 0;
    livesRef.current = 3;
    p2LivesRef.current = 3;
    trickEnergyRef.current = 100;
    stasisUntilRef.current = 0;
    vortexUntilRef.current = 0;
    powersRef.current = [];
    resultRecordedRef.current = false;
    setScore(0);
    setP2Score(0);
    setLives(3);
    setP2Lives(3);
    setTrickEnergy(100);
    setCallout(null);
    setIgorBanner(null);
    setMatchWon(false);
    spawnShips();
    spawnWave(1);
    if (isIgorMode) {
      soundEngine.playIgorWarning();
      flashIgorBanner('ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: ЗАЧИСТИ 3 СЕКТОРА АСТЕРОИДОВ (1/3, 2/3, 3/3)!');
    }
    playStateRef.current = 'playing';
    setPlayState('playing');
    soundEngine.startMusic();
  }, [spawnShips, spawnWave, isIgorMode, flashIgorBanner]);

  useEffect(() => {
    soundEngine.stopMusic();
    playStateRef.current = 'idle';
    setPlayState('idle');
    spawnShips();
    spawnWave(1);
  }, [mode, cpuDifficulty, spawnShips, spawnWave]);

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

  // Crazy II-Gor Space Cheats
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (playStateRef.current !== 'playing' || Date.now() < stasisUntilRef.current) return;
      const roll = Math.random();
      if (roll < 0.38) {
        // Spawn fast edge meteors
        for (let i = 0; i < 3; i++) {
          const a = Math.random() * Math.PI * 2;
          rocksRef.current.push({
            x: i % 2 === 0 ? 15 : W - 15,
            y: 60 + Math.random() * (H - 120),
            vx: Math.cos(a) * 145,
            vy: Math.sin(a) * 145,
            radius: 24,
            tier: 2,
            rot: 0,
            rotSpeed: 2.2,
            verts: makeRockVerts(),
          });
        }
        soundEngine.playTrickSfx('smash');
        soundEngine.speakRussian('Лови метеоритный дождь!', 0.84, 1.05);
        flashIgorBanner('И-И-ГОРЬ ВЫЗВАЛ МЕТЕОРИТНЫЙ ШТОРМ!');
      } else if (roll < 0.72) {
        // Gravity vortex center pull
        vortexUntilRef.current = Date.now() + 3400;
        soundEngine.playTrickSfx('cheat');
        soundEngine.speakRussian('Гравитационная воронка!', 0.82, 1.03);
        flashIgorBanner('И-И-ГОРЬ ВКЛЮЧИЛ ГРАВИТАЦИОННУЮ ВОРОНКУ В ЦЕНТРЕ!');
      } else {
        // Deploy Boss UFO immediately
        saucerRef.current = { active: true, x: 15, y: 70 + Math.random() * (H - 140), vx: 165, vy: 28, lastShot: 0 };
        soundEngine.playTrickSfx('teleport');
        soundEngine.speakRussian('Боевая тарелка в секторе!', 0.85, 1.06);
        flashIgorBanner('И-И-ГОРЬ ВЫПУСТИЛ БОЕВОЕ НЛО!');
      }
    }, 6200);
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
        // [1] Nova Pulse — shatters nearby rocks & clears enemy shots
        const p1 = shipsRef.current[0];
        if (p1) {
          let destroyed = 0;
          rocksRef.current = rocksRef.current.filter((r) => {
            if (Math.hypot(r.x - p1.x, r.y - p1.y) < 260) {
              destroyed++;
              scoreRef.current += 60;
              return false;
            }
            return true;
          });
          lasersRef.current = lasersRef.current.filter((l) => !l.fromEnemy);
          setScore(scoreRef.current);
          soundEngine.playExplosion(true);
          flashCallout(`НОВА-ВЗРЫВ! УНИЧТОЖЕНО: ${destroyed}`, true);
        }
      } else if (trickId === 2) {
        // [2] Triple Turbo Laser 8s
        for (const s of shipsRef.current) {
          s.tripleUntil = now + 8000;
          s.rapidUntil = now + 8000;
        }
        soundEngine.playPowerup();
        flashCallout('ТРОЙНОЙ ТУРБО-ЛАЗЕР НА 8с!', true);
      } else if (trickId === 3) {
        // [3] Stasis Field 4.5s
        stasisUntilRef.current = now + 4500;
        vortexUntilRef.current = 0;
        soundEngine.playTrickSfx('freeze');
        flashCallout('СТАЗИС ПОЛЯ НА 4.5с!', true);
      } else if (trickId === 4) {
        // [4] Invincible Shield 6s
        for (const s of shipsRef.current) s.shieldUntil = now + 6000;
        soundEngine.playTrickSfx('shield');
        flashCallout('НЕУЯЗВИМЫЙ ЩИТ НА 6с!', true);
      }
    },
    [isIgorMode, flashCallout]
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
    spawnShips();
    spawnWave(1);
  }, [spawnShips, spawnWave]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTextInputFocused(e.target)) return;
      if (e.code === 'KeyF' && !keysRef.current.has('KeyW') && !keysRef.current.has('KeyA') && !keysRef.current.has('KeyD')) {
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
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'NumpadEnter'].includes(e.code)) {
        e.preventDefault();
        blurActiveButton();
      }
      keysRef.current.add(e.code);

      if (playStateRef.current === 'idle' && (e.code === 'Space' || e.code === 'Enter')) {
        startGame();
        return;
      }
      if (playStateRef.current === 'playing' && !e.repeat) {
        if (e.code === 'ShiftLeft' || e.code === 'KeyH') {
          const p1 = shipsRef.current[0];
          if (p1) hyperspaceJump(p1);
        }
        if (e.code === 'Digit1') triggerPlayerTrick(1);
        if (e.code === 'Digit2') triggerPlayerTrick(2);
        if (e.code === 'Digit3') triggerPlayerTrick(3);
        if (e.code === 'Digit4') triggerPlayerTrick(4);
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
  }, [togglePause, toggleFullscreen, exitFullscreen, isFullscreenRef, hyperspaceJump, triggerPlayerTrick, startGame]);

  // 60fps Asteroids Physics + Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const wrap = (ent: { x: number; y: number }) => {
      if (ent.x < -16) ent.x = W + 16;
      if (ent.x > W + 16) ent.x = -16;
      if (ent.y < -16) ent.y = H + 16;
      if (ent.y > H + 16) ent.y = -16;
    };

    const frame = (nowPerf: number) => {
      const dt = Math.min(0.032, (nowPerf - lastTs) / 1000);
      lastTs = nowPerf;
      const nowMs = Date.now();
      const activeDesign = modernDesignRef.current;

      if (playStateRef.current === 'playing') {
        const keys = keysRef.current;
        const stasis = nowMs < stasisUntilRef.current;
        const vortex = nowMs < vortexUntilRef.current;

        // Control Ships
        for (const s of shipsRef.current) {
          if (!s.alive) continue;
          const rotLeft = s.id === 'p1' ? keys.has('KeyA') || (mode !== 'local2p' && keys.has('ArrowLeft')) : keys.has('ArrowLeft');
          const rotRight = s.id === 'p1' ? keys.has('KeyD') || (mode !== 'local2p' && keys.has('ArrowRight')) : keys.has('ArrowRight');
          const thrust = s.id === 'p1' ? keys.has('KeyW') || (mode !== 'local2p' && keys.has('ArrowUp')) : keys.has('ArrowUp');
          const shoot =
            s.id === 'p1'
              ? keys.has('Space') || keys.has('KeyE')
              : Array.from(keys).some(isP2FireCode);

          if (rotLeft) s.angle -= 3.9 * dt;
          if (rotRight) s.angle += 3.9 * dt;
          s.thrusting = thrust;
          if (thrust) {
            s.vx += Math.cos(s.angle) * 320 * dt;
            s.vy += Math.sin(s.angle) * 320 * dt;
          }
          if (vortex) {
            const dx = W / 2 - s.x;
            const dy = H / 2 - s.y;
            const d = Math.max(30, Math.hypot(dx, dy));
            s.vx += (dx / d) * 140 * dt;
            s.vy += (dy / d) * 140 * dt;
          }
          // Gentle space drag & speed clamp
          s.vx *= Math.pow(0.985, dt * 60);
          s.vy *= Math.pow(0.985, dt * 60);
          const spd = Math.hypot(s.vx, s.vy);
          if (spd > 360) {
            s.vx = (s.vx / spd) * 360;
            s.vy = (s.vy / spd) * 360;
          }
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          wrap(s);
          if (shoot) fireShip(s, nowMs);
        }

        // Move Asteroids
        if (!stasis) {
          for (const r of rocksRef.current) {
            r.x += r.vx * dt;
            r.y += r.vy * dt;
            r.rot += r.rotSpeed * dt;
            wrap(r);
          }
        }

        // Saucer UFO spawning & shooting
        const ufo = saucerRef.current;
        if (!ufo.active && Math.random() < 0.0018 * (1 + waveRef.current * 0.25)) {
          const fromLeft = Math.random() < 0.5;
          saucerRef.current = {
            active: true,
            x: fromLeft ? -20 : W + 20,
            y: 70 + Math.random() * (H - 140),
            vx: fromLeft ? 135 : -135,
            vy: (Math.random() - 0.5) * 40,
            lastShot: nowMs,
          };
        }
        if (ufo.active && !stasis) {
          ufo.x += ufo.vx * dt;
          ufo.y += ufo.vy * dt;
          if (ufo.y < 30 || ufo.y > H - 30) ufo.vy *= -1;
          if (ufo.x < -50 || ufo.x > W + 50) ufo.active = false;
          if (nowMs - ufo.lastShot > 1550) {
            ufo.lastShot = nowMs;
            const target = shipsRef.current[0];
            if (target) {
              const a = Math.atan2(target.y - ufo.y, target.x - ufo.x) + (Math.random() - 0.5) * 0.22;
              lasersRef.current.push({
                x: ufo.x,
                y: ufo.y,
                vx: Math.cos(a) * 310,
                vy: Math.sin(a) * 310,
                fromEnemy: true,
                until: nowMs + 2200,
                color: '#F43F5E',
              });
              soundEngine.playShoot();
            }
          }
        }

        // Update Lasers & Collisions
        const nextLasers: Laser[] = [];
        const newRocks: Asteroid[] = [];
        for (const l of lasersRef.current) {
          l.x += l.vx * dt;
          l.y += l.vy * dt;
          wrap(l);
          if (nowMs > l.until) continue;

          let consumed = false;
          if (!l.fromEnemy) {
            // Check Asteroid hits
            for (let i = rocksRef.current.length - 1; i >= 0; i--) {
              const r = rocksRef.current[i];
              if (Math.hypot(l.x - r.x, l.y - r.y) < r.radius) {
                consumed = true;
                rocksRef.current.splice(i, 1);
                const pts = r.tier === 3 ? 20 : r.tier === 2 ? 50 : 100;
                if (mode === 'local2p' && l.owner === 'p2') {
                  p2ScoreRef.current += pts;
                  setP2Score(p2ScoreRef.current);
                } else {
                  scoreRef.current += pts;
                  setScore(scoreRef.current);
                }
                soundEngine.playExplosion(r.tier === 3);
                triggerShake();

                if (r.tier > 1) {
                  const nextTier = (r.tier - 1) as 2 | 1;
                  const nextRad = nextTier === 2 ? 23 : 13;
                  for (let k = 0; k < 2; k++) {
                    const ang = Math.random() * Math.PI * 2;
                    const spd = (nextTier === 2 ? 115 : 165) * (1 + (waveRef.current - 1) * 0.14);
                    newRocks.push({
                      x: r.x,
                      y: r.y,
                      vx: Math.cos(ang) * spd,
                      vy: Math.sin(ang) * spd,
                      radius: nextRad,
                      tier: nextTier,
                      rot: Math.random() * 6,
                      rotSpeed: (Math.random() - 0.5) * 3,
                      verts: makeRockVerts(),
                    });
                  }
                } else if (Math.random() < 0.2) {
                  const types: SpacePower['type'][] = ['triple', 'rapid', 'shield'];
                  powersRef.current.push({
                    x: r.x,
                    y: r.y,
                    type: types[Math.floor(Math.random() * types.length)],
                    until: nowMs + 9000,
                  });
                }
                break;
              }
            }
            // Check Saucer hit
            if (!consumed && ufo.active && Math.hypot(l.x - ufo.x, l.y - ufo.y) < 24) {
              consumed = true;
              ufo.active = false;
              if (mode === 'local2p' && l.owner === 'p2') {
                p2ScoreRef.current += 250;
                setP2Score(p2ScoreRef.current);
              } else {
                scoreRef.current += 250;
                setScore(scoreRef.current);
              }
              powersRef.current.push({ x: ufo.x, y: ufo.y, type: 'triple', until: nowMs + 9500 });
              soundEngine.playExplosion(true);
              flashCallout('НЛО СБИТО! +250 И БОНУС 3X!', true);
            }
            // PvP Dogfight: Ship-vs-Ship laser combat in local2p
            if (!consumed && mode === 'local2p' && l.owner) {
              for (const s of shipsRef.current) {
                if (s.id === l.owner || !s.alive || nowMs < s.shieldUntil) continue;
                if (Math.hypot(l.x - s.x, l.y - s.y) < 17) {
                  consumed = true;
                  soundEngine.playExplosion(true);
                  triggerShake();
                  if (s.id === 'p2') {
                    scoreRef.current += 400;
                    setScore(scoreRef.current);
                    p2LivesRef.current -= 1;
                    setP2Lives(p2LivesRef.current);
                    if (p2LivesRef.current <= 0) {
                      finishGame(true);
                    } else {
                      s.x = W * 0.72;
                      s.y = H * 0.5;
                      s.vx = 0;
                      s.vy = 0;
                      s.shieldUntil = nowMs + 2400;
                      flashCallout(`P1 ПОДБИЛ P2! +400 (ЖИЗНЕЙ P2: ${p2LivesRef.current})`, true);
                    }
                  } else {
                    p2ScoreRef.current += 400;
                    setP2Score(p2ScoreRef.current);
                    livesRef.current -= 1;
                    setLives(livesRef.current);
                    if (livesRef.current <= 0) {
                      finishGame(false);
                    } else {
                      s.x = W * 0.28;
                      s.y = H * 0.5;
                      s.vx = 0;
                      s.vy = 0;
                      s.shieldUntil = nowMs + 2400;
                      flashCallout(`P2 ПОДБИЛ P1! +400 (ЖИЗНЕЙ P1: ${livesRef.current})`, true);
                    }
                  }
                  break;
                }
              }
            }
          } else {
            // Enemy laser vs Ships
            for (const s of shipsRef.current) {
              if (!s.alive || nowMs < s.shieldUntil) continue;
              if (Math.hypot(l.x - s.x, l.y - s.y) < 16) {
                consumed = true;
                soundEngine.playExplosion(true);
                triggerShake();
                if (mode === 'local2p' && s.id === 'p2') {
                  p2LivesRef.current -= 1;
                  setP2Lives(p2LivesRef.current);
                  if (p2LivesRef.current <= 0) {
                    finishGame(true);
                  } else {
                    s.x = W * 0.72;
                    s.y = H * 0.5;
                    s.vx = 0;
                    s.vy = 0;
                    s.shieldUntil = nowMs + 2400;
                    flashCallout(`ПРОБОИНА P2! ЖИЗНЕЙ P2: ${p2LivesRef.current}`, true);
                  }
                } else {
                  livesRef.current -= 1;
                  setLives(livesRef.current);
                  if (livesRef.current <= 0) {
                    finishGame(false);
                  } else {
                    s.x = mode === 'local2p' ? W * 0.28 : W / 2;
                    s.y = H / 2;
                    s.vx = 0;
                    s.vy = 0;
                    s.shieldUntil = nowMs + 2400;
                    flashCallout(
                      mode === 'local2p'
                        ? `ПРОБОИНА P1! ЖИЗНЕЙ P1: ${livesRef.current}`
                        : `ПРОБОИНА! ЖИЗНЕЙ: ${livesRef.current}`,
                      true
                    );
                  }
                }
                break;
              }
            }
          }

          if (!consumed) nextLasers.push(l);
        }
        lasersRef.current = nextLasers;
        if (newRocks.length > 0) rocksRef.current.push(...newRocks);

        // Ship vs Asteroids & Power-ups
        powersRef.current = powersRef.current.filter((p) => nowMs < p.until);
        for (const s of shipsRef.current) {
          if (!s.alive) continue;
          for (let i = powersRef.current.length - 1; i >= 0; i--) {
            const p = powersRef.current[i];
            if (Math.hypot(s.x - p.x, s.y - p.y) < 26) {
              if (p.type === 'triple') s.tripleUntil = nowMs + 9000;
              if (p.type === 'rapid') s.rapidUntil = nowMs + 9000;
              if (p.type === 'shield') s.shieldUntil = nowMs + 7000;
              soundEngine.playPowerup();
              flashCallout(p.type === 'triple' ? 'ТРОЙНОЙ ЛАЗЕР!' : p.type === 'rapid' ? 'ТУРБО-СКОРОСТРЕЛЬНОСТЬ!' : 'ЭНЕРГОЩИТ!');
              powersRef.current.splice(i, 1);
            }
          }
          if (nowMs >= s.shieldUntil) {
            for (const r of rocksRef.current) {
              if (Math.hypot(s.x - r.x, s.y - r.y) < r.radius + 11) {
                soundEngine.playExplosion(true);
                triggerShake();
                if (mode === 'local2p' && s.id === 'p2') {
                  p2LivesRef.current -= 1;
                  setP2Lives(p2LivesRef.current);
                  if (p2LivesRef.current <= 0) {
                    finishGame(true);
                  } else {
                    s.x = W * 0.72;
                    s.y = H * 0.5;
                    s.vx = 0;
                    s.vy = 0;
                    s.shieldUntil = nowMs + 2400;
                    flashCallout(`СТОЛКНОВЕНИЕ P2! ЖИЗНЕЙ P2: ${p2LivesRef.current}`, true);
                  }
                } else {
                  livesRef.current -= 1;
                  setLives(livesRef.current);
                  if (livesRef.current <= 0) {
                    finishGame(false);
                  } else {
                    s.x = mode === 'local2p' ? W * 0.28 : W / 2;
                    s.y = H / 2;
                    s.vx = 0;
                    s.vy = 0;
                    s.shieldUntil = nowMs + 2400;
                    flashCallout(
                      mode === 'local2p'
                        ? `СТОЛКНОВЕНИЕ P1! ЖИЗНЕЙ P1: ${livesRef.current}`
                        : `СТОЛКНОВЕНИЕ! ЖИЗНЕЙ: ${livesRef.current}`,
                      true
                    );
                  }
                }
                break;
              }
            }
          }
        }

        // Next Wave Check
        if (rocksRef.current.length === 0 && !ufo.active) {
          scoreRef.current += 300;
          setScore(scoreRef.current);
          if (isIgorMode && waveRef.current >= 3) {
            finishGame(true);
          } else {
            const nw = waveRef.current + 1;
            soundEngine.playVictory();
            flashCallout(
              isIgorMode ? `СЕКТОР ${nw} / 3! СКОРОСТЬ ВЫШЕ!` : `СЕКТОР ${nw}! СКОРОСТЬ ВЫШЕ!`,
              true
            );
            spawnWave(nw);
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
        ctx.fillStyle = '#07080d';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, activeDesign, isIgorMode, nowPerf, reducedMotion);
      }

      // Gravity Vortex visual
      if (nowMs < vortexUntilRef.current) {
        ctx.save();
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, 24 + (nowPerf * 0.08) % 60, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Asteroids
      const stasis = nowMs < stasisUntilRef.current;
      for (const r of rocksRef.current) {
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(r.rot);
        ctx.strokeStyle = stasis
          ? '#7DD3FC'
          : theme === 'atari' && !isIgorMode
            ? '#E2E8F0'
            : activeDesign.accentHex;
        ctx.fillStyle = theme === 'atari' && !isIgorMode ? 'rgba(226,232,240,0.06)' : 'rgba(15,23,42,0.48)';
        ctx.lineWidth = 2.4;
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = ctx.strokeStyle as string;
          ctx.shadowBlur = 10;
        }
        ctx.beginPath();
        r.verts.forEach((mult, idx) => {
          const a = (idx / r.verts.length) * Math.PI * 2;
          const px = Math.cos(a) * r.radius * mult;
          const py = Math.sin(a) * r.radius * mult;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Draw Power-ups
      for (const p of powersRef.current) {
        ctx.save();
        ctx.fillStyle = p.type === 'triple' ? '#F59E0B' : p.type === 'rapid' ? '#38BDF8' : '#10B981';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.type === 'triple' ? '3X' : p.type === 'rapid' ? 'R' : 'S', p.x, p.y + 1);
        ctx.restore();
      }

      // Draw Saucer UFO
      const ufo = saucerRef.current;
      if (ufo.active) {
        ctx.save();
        ctx.strokeStyle = '#F43F5E';
        ctx.fillStyle = 'rgba(244,63,94,0.22)';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = '#F43F5E';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.ellipse(ufo.x, ufo.y, 24, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ufo.x, ufo.y - 5, 10, Math.PI, 0);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Lasers
      for (const l of lasersRef.current) {
        ctx.save();
        ctx.fillStyle = l.color;
        ctx.shadowColor = l.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(l.x, l.y, l.fromEnemy ? 4.2 : 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw Ships
      for (const s of shipsRef.current) {
        if (!s.alive) continue;
        const col =
          s.id === 'p1'
            ? theme === 'atari' && !isIgorMode
              ? '#FDE047'
              : activeDesign.leftPaddleColor
            : '#38BDF8';
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        const shipImg = theme === 'nano' ? getNanoSprite('ship') : null;
        if (shipImg) {
          ctx.rotate(Math.PI / 2); // Sprite points straight up; ship angle 0 points right
          ctx.shadowColor = col;
          ctx.shadowBlur = 16;
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(shipImg, -26, -26, 52, 52);
        } else {
          ctx.strokeStyle = col;
          ctx.fillStyle = 'rgba(15,23,42,0.75)';
          ctx.lineWidth = 2.6;
          if (theme !== 'atari' || isIgorMode) {
            ctx.shadowColor = col;
            ctx.shadowBlur = 14;
          }
          ctx.beginPath();
          ctx.moveTo(18, 0);
          ctx.lineTo(-14, -12);
          ctx.lineTo(-8, 0);
          ctx.lineTo(-14, 12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Thruster flame
          if (s.thrusting) {
            ctx.fillStyle = '#FB923C';
            ctx.beginPath();
            ctx.moveTo(-10, -5);
            ctx.lineTo(-22 - Math.random() * 8, 0);
            ctx.lineTo(-10, 5);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.restore();

        if (nowMs < s.shieldUntil) {
          ctx.save();
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 24, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      if (playStateRef.current === 'paused' || playStateRef.current === 'gameover') {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [mode, theme, isIgorMode, fireShip, spawnWave, triggerShake, flashCallout, finishGame]);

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
          isFullscreen
            ? 'fixed inset-0 z-50 w-screen h-dvh p-2 sm:p-4 flex flex-col rounded-none border-0'
            : 'p-3 sm:p-5 rounded-2xl shadow-2xl'
        } ${
          isIgorMode
            ? isFullscreen
              ? 'bg-gradient-to-br from-[#2a1119] via-[#12080f] to-[#24160c]'
              : 'bg-gradient-to-br from-[#2a1119] via-[#1a0d14] to-[#24160c] border-2 border-rose-500/70'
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
            <div className="flex flex-wrap items-center gap-3 font-mono-tabular">
              <span className="inline-flex items-center gap-2 font-sans font-bold" style={{ color: isAtari ? '#FCD34D' : modernDesign.leftPaddleColor }}>
                <InGameAvatarThumb
                  name={playerName}
                  ringColor={isAtari ? '#FCD34D' : modernDesign.leftPaddleColor}
                />
                {mode === 'local2p' ? '2P Космодуэль' : playerName}
              </span>
              <span className="font-bold text-amber-300">
                {mode === 'local2p' ? `P1: ${score}` : `Очки: ${score}`}
              </span>
              {mode === 'local2p' && <span className="font-bold text-cyan-300">P2: {p2Score}</span>}
              <span className={mutedText}>
                Сектор {wave}{isIgorMode ? '/3' : ''}
              </span>
              <span className="text-rose-300">
                {mode === 'local2p' ? (
                  <>
                    P1: {'▲'.repeat(Math.max(0, lives))} ·{' '}
                    <span className="text-cyan-300">P2: {'▲'.repeat(Math.max(0, p2Lives))}</span>
                  </>
                ) : (
                  <>Жизни: {'▲'.repeat(Math.max(0, lives))}</>
                )}
              </span>
              <span className="text-cyan-300">Скорость: {speedPct}%</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
              <span className={mutedText}>{DIFF_LABELS[cpuDifficulty]}</span>
              {isFullscreen && !isAtari && !isIgorMode && onRegenerateModernDesign && (
                <button type="button" onClick={onRegenerateModernDesign} className="px-2.5 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-slate-100 flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer">
                  <Shuffle className="w-3.5 h-3.5" style={{ color: modernDesign.accentHex }} />
                  Новый вид
                </button>
              )}
              {(playState === 'playing' || playState === 'paused') && (
                <>
                  <button type="button" onClick={togglePause} className="px-3 py-1.5 rounded-lg border border-white/20 hover:border-amber-400 text-slate-100 flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer">
                    {playState === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    {playState === 'paused' ? 'Продолжить' : 'Пауза'}
                  </button>
                  <button type="button" onClick={stopGame} className="px-3 py-1.5 rounded-lg border border-rose-500/45 bg-rose-950/35 hover:bg-rose-900/50 text-rose-200 flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer" title="Остановить игру">
                    <Square className="w-3 h-3 fill-current" />
                    Стоп
                  </button>
                </>
              )}
              <button type="button" onClick={toggleFullscreen} className="px-3 py-1.5 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 text-slate-100 flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer" title="Во весь экран (клавиша F)">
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
              className={`relative mx-auto aspect-[840/580] overflow-hidden select-none touch-none ${
                isFullscreen ? 'max-h-full max-w-full' : 'w-full max-w-[900px]'
              } ${shaking ? 'animate-board-shake' : ''} ${
                isAtari && !isIgorMode ? 'border-2 border-[#6e553b] bg-[#07080d]' : 'rounded-xl border border-slate-700/80 bg-[#060a14]'
              }`}
              style={
                isFullscreen
                  ? { width: isIgorMode ? 'min(100%, calc((100dvh - 220px) * 1.448))' : 'min(100%, calc((100dvh - 110px) * 1.448))' }
                  : undefined
              }
            >
              <canvas ref={canvasRef} className="w-full h-full block" aria-label="Астероиды Atari 1979" />
              {crtScanlines && <div className="pointer-events-none absolute inset-0 crt-scanlines opacity-65" />}

              {callout && playState === 'playing' && (
                <div className="pointer-events-none absolute inset-x-0 top-8 flex justify-center z-20 px-3">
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
                    {isIgorMode ? 'АСТЕРОИДЫ · РЕЖИМ И-И-ГОРЬ' : 'АСТЕРОИДЫ (ATARI 1979)'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#d6cdc1] max-w-md leading-relaxed">
                    {mode === 'local2p'
                      ? 'Космодуэль 1 на 1! P1 (A/D, W, Пробел) против P2 (←/→, ↑, Enter). Сбивайте друг друга лазерами (+400) и астероиды — у кого закончатся жизни, тот проиграл!'
                      : isIgorMode
                        ? 'Цель победы над И-И-горем: полностью зачисти 3 астероидных сектора (1/3, 2/3 и 3/3) за 3 жизни! Поворот A/D, тяга W, огонь Пробел, гиперпрыжок Shift/H, финты 1–4!'
                        : 'Поворот A/D (или ←/→), тяга W (↑), лазер — Пробел, гиперпрыжок — Shift/H. Крупные камни раскалываются на быстрые осколки!'}
                  </p>
                  <button
                    type="button"
                    onClick={startGame}
                    className={`px-7 py-3 text-sm font-bold rounded-lg whitespace-nowrap cursor-pointer ${
                      isIgorMode ? 'bg-rose-500 hover:bg-rose-400 text-white' : isAtari ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]' : 'hover:brightness-110'
                    }`}
                    style={!isAtari && !isIgorMode ? { backgroundColor: modernDesign.accentHex, color: modernDesign.accentTextHex } : undefined}
                  >
                    Начать игру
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
                        ? 'СЕКТОРЫ И-И-ГОРЯ ЗАЧИЩЕНЫ!'
                        : 'КОРАБЛЬ УНИЧТОЖЕН'}
                  </div>
                  <div className="text-sm font-mono-tabular text-[#e0d6c9]">
                    Очки: {score}
                    {mode === 'local2p' ? ` · P2: ${p2Score}` : ''} · Сектор: {wave}
                    {isIgorMode ? '/3' : ''}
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
                  <div className="flex justify-between text-xs font-bold text-amber-300"><span className="flex items-center gap-1"><Flame className="w-3.5 h-3.5" /> [1] Нова-взрыв</span><span>25%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 30} onClick={() => triggerPlayerTrick(2)} className="p-2.5 rounded-xl border border-purple-500/50 bg-[#1e1326] hover:bg-purple-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-purple-300"><span className="flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> [2] Тройной лазер</span><span>30%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 35} onClick={() => triggerPlayerTrick(3)} className="p-2.5 rounded-xl border border-cyan-500/50 bg-[#131c29] hover:bg-cyan-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-cyan-300"><span className="flex items-center gap-1"><Snowflake className="w-3.5 h-3.5" /> [3] Стазис 4.5с</span><span>35%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 40} onClick={() => triggerPlayerTrick(4)} className="p-2.5 rounded-xl border border-emerald-500/50 bg-[#11201a] hover:bg-emerald-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-emerald-300"><span className="flex items-center gap-1"><Shield className="w-3.5 h-3.5" /> [4] Щит 6с</span><span>40%</span></div>
                </button>
              </div>
            </div>
          )}

          <div className={`text-xs shrink-0 ${mutedText}`}>
            {mode === 'local2p'
              ? 'Игрок 1: A / D поворот, W тяга, Пробел / E лазер · Игрок 2: ← / → поворот, ↑ тяга, Enter / Правый Shift / Numpad 0 лазер'
              : 'Управление: A/D поворот · W тяга · Пробел/E лазер · Shift/H гиперпрыжок · Полный экран: F · Пауза: P'}
          </div>
        </div>
      </div>

      {/* Mobile Touch Controls */}
      <div className="md:hidden flex items-center justify-between gap-3 max-w-sm mx-auto select-none touch-none">
        <div className="flex gap-2">
          <button type="button" {...makeHoldButtonProps((p) => holdKey('KeyA', p))} className="w-12 h-12 rounded-lg border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowLeft className="w-5 h-5" /></button>
          <button type="button" {...makeHoldButtonProps((p) => holdKey('KeyW', p))} className="w-12 h-12 rounded-lg border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowUp className="w-5 h-5" /></button>
          <button type="button" {...makeHoldButtonProps((p) => holdKey('KeyD', p))} className="w-12 h-12 rounded-lg border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowRight className="w-5 h-5" /></button>
        </div>
        <button type="button" {...makeHoldButtonProps((p) => holdKey('Space', p))} className="h-12 px-5 rounded-xl bg-amber-500 text-[#14100b] font-bold text-sm active:scale-95 touch-none select-none">
          ОГОНЬ
        </button>
      </div>
    </div>
  );
};
