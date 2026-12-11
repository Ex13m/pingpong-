import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InGameAvatarThumb } from './PlayerAvatar';
import {
  ArrowDown,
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
  isTextInputFocused,
  makeTapButtonProps,
} from '../game/controlHelpers';
import { soundEngine } from '../game/soundEngine';
import { useArcadeFullscreen } from '../game/useArcadeFullscreen';
import {
  CpuDifficulty,
  GameMode,
  ModernDesignConfig,
  PlayState,
  VisualTheme,
} from '../types';

interface PacManArenaProps {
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

const COLS = 19;
const ROWS = 13;
const TILE = 44;
const W = COLS * TILE; // 836
const H = ROWS * TILE; // 572

// # = wall, . = dot, o = power pellet, ' ' = empty/tunnel
const BASE_MAZE = [
  '###################',
  '#o.......#.......o#',
  '#.##.###.#.###.##.#',
  '#.................#',
  '#.##.#.#####.#.##.#',
  '#....#...#...#....#',
  ' ....###   ###.... ',
  '#....#       #....#',
  '#.##.#.#####.#.##.#',
  '#.................#',
  '#.##.###.#.###.##.#',
  '#o...............o#',
  '###################',
];

type Cell = 0 | 1 | 2 | 3; // 0 empty, 1 wall, 2 dot, 3 power pellet
interface Dir {
  dx: number;
  dy: number;
}

interface PacPlayer {
  id: 'p1' | 'p2';
  x: number;
  y: number;
  dir: Dir;
  nextDir: Dir;
  alive: boolean;
  shieldUntil: number;
  mouthPhase: number;
  color: string;
}

interface Ghost {
  id: number;
  name: string;
  x: number;
  y: number;
  dir: Dir;
  color: string;
  homeCol: number;
  homeRow: number;
  eatenRespawnUntil: number;
}

function buildMaze(): Cell[][] {
  return BASE_MAZE.map((rowStr) =>
    Array.from(rowStr).map((ch) => (ch === '#' ? 1 : ch === '.' ? 2 : ch === 'o' ? 3 : 0))
  );
}

const DIFF_LABELS: Record<CpuDifficulty, string> = {
  easy: 'Классик 1980',
  pro: 'Аркадный темп',
  master: 'Турбо-призраки',
  iigor: 'БОСС И-И-ГОРЬ',
};

export const PacManArena: React.FC<PacManArenaProps> = ({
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
  const [stage, setStage] = useState(1);
  const [speedPct, setSpeedPct] = useState(100);
  const [callout, setCallout] = useState<string | null>(null);
  const [igorBanner, setIgorBanner] = useState<string | null>(null);
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [shaking, setShaking] = useState(false);
  const [matchWon, setMatchWon] = useState(false);

  const playStateRef = useRef<PlayState>('idle');
  const mazeRef = useRef<Cell[][]>(buildMaze());
  const playersRef = useRef<PacPlayer[]>([]);
  const ghostsRef = useRef<Ghost[]>([]);
  const scoreRef = useRef(0);
  const p2ScoreRef = useRef(0);
  const livesRef = useRef(3);
  const p2LivesRef = useRef(3);
  const stageRef = useRef(1);
  const frightenedUntilRef = useRef(0);
  const frightenedByRef = useRef<'p1' | 'p2' | null>(null);
  const ghostComboRef = useRef(0);
  const ghostsFrozenUntilRef = useRef(0);
  const blackoutUntilRef = useRef(0);
  const cherryRef = useRef<{ active: boolean; col: number; row: number; until: number }>({
    active: false,
    col: 9,
    row: 7,
    until: 0,
  });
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

  const spawnActors = useCallback(
    (nextStage: number) => {
      const p1: PacPlayer = {
        id: 'p1',
        x: 9.5 * TILE,
        y: 9.5 * TILE,
        dir: { dx: 1, dy: 0 },
        nextDir: { dx: 1, dy: 0 },
        alive: true,
        shieldUntil: Date.now() + 1200,
        mouthPhase: 0,
        color: '#FACC15',
      };
      playersRef.current =
        mode === 'local2p'
          ? [
              p1,
              {
                id: 'p2',
                x: 9.5 * TILE,
                y: 11.5 * TILE,
                dir: { dx: -1, dy: 0 },
                nextDir: { dx: -1, dy: 0 },
                alive: true,
                shieldUntil: Date.now() + 1200,
                mouthPhase: 0,
                color: '#38BDF8',
              },
            ]
          : [p1];

      const ghostDefs = [
        { name: 'Blinky', col: 9, row: 6, color: '#EF4444' },
        { name: 'Pinky', col: 8, row: 7, color: '#F472B6' },
        { name: 'Inky', col: 9, row: 7, color: '#22D3EE' },
        { name: 'Clyde', col: 10, row: 7, color: '#FB923C' },
      ];
      ghostsRef.current = ghostDefs.map((g, idx) => ({
        id: idx,
        name: g.name,
        x: (g.col + 0.5) * TILE,
        y: (g.row + 0.5) * TILE,
        dir: idx % 2 === 0 ? { dx: 1, dy: 0 } : { dx: -1, dy: 0 },
        color: isIgorMode && idx === 0 ? '#F43F5E' : g.color,
        homeCol: g.col,
        homeRow: g.row,
        eatenRespawnUntil: 0,
      }));
      frightenedUntilRef.current = 0;
      ghostComboRef.current = 0;
      const pct = Math.round((1 + (nextStage - 1) * 0.14) * 100);
      setSpeedPct(pct);
      soundEngine.setIntensity(Math.min(10, nextStage * 2));
    },
    [mode, isIgorMode]
  );

  const initStage = useCallback(
    (nextStage: number) => {
      stageRef.current = nextStage;
      setStage(nextStage);
      mazeRef.current = buildMaze();
      cherryRef.current = { active: false, col: 9, row: 7, until: 0 };
      spawnActors(nextStage);
    },
    [spawnActors]
  );

  const finishGame = useCallback(
    (won: boolean) => {
      if (playStateRef.current === 'gameover') return;
      playStateRef.current = 'gameover';
      setMatchWon(won);
      setPlayState('gameover');
      soundEngine.stopMusic();
      if (won) {
        soundEngine.playVictory();
        if (isIgorMode) soundEngine.speakRussian('Вы съели весь лабиринт И-И-горя!', 0.9, 1.0);
      } else {
        soundEngine.playGameOver();
        if (isIgorMode) soundEngine.speakRussian('Призраки И-И-горя поймали вас!', 0.78, 0.94);
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode,
          cpuDifficulty,
          won,
          maxRally: Math.floor(scoreRef.current / 40),
          playerScore: scoreRef.current,
          opponentScore: mode === 'local2p' ? p2ScoreRef.current : stageRef.current,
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
    frightenedByRef.current = null;
    trickEnergyRef.current = 100;
    ghostsFrozenUntilRef.current = 0;
    blackoutUntilRef.current = 0;
    resultRecordedRef.current = false;
    setScore(0);
    setP2Score(0);
    setLives(3);
    setP2Lives(3);
    setTrickEnergy(100);
    setCallout(null);
    setIgorBanner(null);
    setMatchWon(false);
    initStage(1);
    if (isIgorMode) {
      soundEngine.playIgorWarning();
      flashIgorBanner('ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: СЪЕШЬ ВСЕ ТОЧКИ В 2 ЛАБИРИНТАХ (УР. 1/2 И 2/2)!');
    }
    playStateRef.current = 'playing';
    setPlayState('playing');
    soundEngine.startMusic();
  }, [initStage, isIgorMode, flashIgorBanner]);

  useEffect(() => {
    soundEngine.stopMusic();
    playStateRef.current = 'idle';
    setPlayState('idle');
    initStage(1);
  }, [mode, cpuDifficulty, initStage]);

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

  // Crazy II-Gor Boss Cheats for Pac-Man
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      if (playStateRef.current !== 'playing' || Date.now() < ghostsFrozenUntilRef.current) return;
      const roll = Math.random();
      if (roll < 0.4) {
        // Cheat 1: Teleport Blinky to an open corridor near corner
        const blinky = ghostsRef.current[0];
        if (blinky) {
          blinky.x = 1.5 * TILE;
          blinky.y = 3.5 * TILE;
          soundEngine.playTrickSfx('teleport');
          soundEngine.speakRussian('Телепорт призрака!', 0.84, 1.05);
          flashIgorBanner('И-И-ГОРЬ ТЕЛЕПОРТИРОВАЛ КРАСНОГО ПРИЗРАКА!');
        }
      } else if (roll < 0.72) {
        // Cheat 2: Short Neon Blackout flicker
        blackoutUntilRef.current = Date.now() + 2600;
        soundEngine.playTrickSfx('cheat');
        soundEngine.speakRussian('Выключаю свет!', 0.8, 1.02);
        flashIgorBanner('ЗАТМЕНИЕ И-И-ГОРЯ: СВЕТ В ЛАБИРИНТЕ ПОГАС НА 2.5с!');
      } else {
        // Cheat 3: Cancel player power-pellet early
        frightenedUntilRef.current = 0;
        soundEngine.playTrickSfx('smash');
        soundEngine.speakRussian('Пилюли не помогут!', 0.84, 1.05);
        flashIgorBanner('И-И-ГОРЬ СНЯЛ СТРАХ С ПРИЗРАКОВ!');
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

      if (trickId === 1) {
        frightenedUntilRef.current = Date.now() + 7000;
        ghostComboRef.current = 0;
        soundEngine.playPowerup();
        flashCallout('СУПЕР-ПИЛЮЛЯ 7с! ЕШЬТЕ ПРИЗРАКОВ!', true);
      } else if (trickId === 2) {
        const p1 = playersRef.current[0];
        if (p1) {
          p1.x = 9.5 * TILE;
          p1.y = 11.5 * TILE;
          p1.shieldUntil = Date.now() + 1800;
        }
        soundEngine.playTrickSfx('teleport');
        flashCallout('ВАРП-ПРЫЖОК В БЕЗОПАСНОСТЬ!', true);
      } else if (trickId === 3) {
        ghostsFrozenUntilRef.current = Date.now() + 4500;
        soundEngine.playTrickSfx('freeze');
        flashCallout('ПРИЗРАКИ ЗАМОРОЖЕНЫ НА 4.5с!', true);
      } else if (trickId === 4) {
        for (const p of playersRef.current) p.shieldUntil = Date.now() + 6000;
        blackoutUntilRef.current = 0;
        soundEngine.playTrickSfx('shield');
        flashCallout('ЗОЛОТОЙ ЩИТ НА 6с!', true);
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
    initStage(1);
  }, [initStage]);

  const setPlayerDir = useCallback((id: 'p1' | 'p2', dx: number, dy: number) => {
    const p = playersRef.current.find((pl) => pl.id === id);
    if (p) p.nextDir = { dx, dy };
  }, []);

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
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'NumpadEnter'].includes(e.code)) {
        e.preventDefault();
        blurActiveButton();
      }
      if (playStateRef.current === 'idle' && (e.code === 'Space' || e.code === 'Enter')) {
        startGame();
        return;
      }
      if (playStateRef.current !== 'playing') return;

      if (e.code === 'KeyW' || (mode !== 'local2p' && e.code === 'ArrowUp')) setPlayerDir('p1', 0, -1);
      if (e.code === 'KeyS' || (mode !== 'local2p' && e.code === 'ArrowDown')) setPlayerDir('p1', 0, 1);
      if (e.code === 'KeyA' || (mode !== 'local2p' && e.code === 'ArrowLeft')) setPlayerDir('p1', -1, 0);
      if (e.code === 'KeyD' || (mode !== 'local2p' && e.code === 'ArrowRight')) setPlayerDir('p1', 1, 0);

      if (mode === 'local2p') {
        if (e.code === 'ArrowUp') setPlayerDir('p2', 0, -1);
        if (e.code === 'ArrowDown') setPlayerDir('p2', 0, 1);
        if (e.code === 'ArrowLeft') setPlayerDir('p2', -1, 0);
        if (e.code === 'ArrowRight') setPlayerDir('p2', 1, 0);
      }

      if (e.code === 'Digit1') triggerPlayerTrick(1);
      if (e.code === 'Digit2') triggerPlayerTrick(2);
      if (e.code === 'Digit3') triggerPlayerTrick(3);
      if (e.code === 'Digit4') triggerPlayerTrick(4);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, togglePause, toggleFullscreen, exitFullscreen, isFullscreenRef, setPlayerDir, triggerPlayerTrick, startGame]);

  // 60fps Pac-Man Loop & Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const isWall = (c: number, r: number): boolean => {
      if (r < 0 || r >= ROWS) return true;
      const wrappedC = (c + COLS) % COLS;
      return mazeRef.current[r][wrappedC] === 1;
    };

    const stepGridEntity = (
      ent: { x: number; y: number; dir: Dir; nextDir?: Dir },
      speed: number,
      dt: number
    ) => {
      const col = Math.floor(ent.x / TILE);
      const row = Math.floor(ent.y / TILE);
      const cx = (col + 0.5) * TILE;
      const cy = (row + 0.5) * TILE;

      // Instant reverse is always allowed
      if (ent.nextDir && ent.nextDir.dx === -ent.dir.dx && ent.nextDir.dy === -ent.dir.dy && (ent.nextDir.dx !== 0 || ent.nextDir.dy !== 0)) {
        ent.dir = { ...ent.nextDir };
      }

      // Snap/turn at tile center
      const distCenter = Math.hypot(ent.x - cx, ent.y - cy);
      if (distCenter <= Math.max(4, speed * dt * 0.9)) {
        if (ent.nextDir && !isWall(col + ent.nextDir.dx, row + ent.nextDir.dy)) {
          if (ent.nextDir.dx !== ent.dir.dx || ent.nextDir.dy !== ent.dir.dy) {
            ent.x = cx;
            ent.y = cy;
            ent.dir = { ...ent.nextDir };
          }
        }
        if (isWall(col + ent.dir.dx, row + ent.dir.dy)) {
          ent.x = cx;
          ent.y = cy;
          return;
        }
      }

      ent.x += ent.dir.dx * speed * dt;
      ent.y += ent.dir.dy * speed * dt;
      // Side warp tunnel wrap-around
      if (ent.x < -TILE * 0.4) ent.x = W + TILE * 0.35;
      if (ent.x > W + TILE * 0.4) ent.x = -TILE * 0.35;
    };

    const frame = (nowPerf: number) => {
      const dt = Math.min(0.032, (nowPerf - lastTs) / 1000);
      lastTs = nowPerf;
      const nowMs = Date.now();
      const activeDesign = modernDesignRef.current;

      if (playStateRef.current === 'playing') {
        const maze = mazeRef.current;
        // Count remaining dots for Cruise Elroy speed-up
        let dotsLeft = 0;
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            if (maze[r][c] === 2 || maze[r][c] === 3) dotsLeft++;
          }
        }
        const elroyBoost = dotsLeft < 28 ? 1.24 : dotsLeft < 60 ? 1.1 : 1.0;
        const stageMult = 1 + (stageRef.current - 1) * 0.14;
        const pacSpeed = 175 * Math.min(1.5, stageMult);
        const baseGhostSpeed =
          (isIgorMode ? 156 : cpuDifficulty === 'easy' ? 112 : cpuDifficulty === 'pro' ? 136 : 154) *
          Math.min(1.6, stageMult) *
          elroyBoost;
        const frightened = nowMs < frightenedUntilRef.current;

        // Spawn bonus cherry periodically
        if (!cherryRef.current.active && dotsLeft > 15 && dotsLeft < 95 && Math.random() < 0.002) {
          cherryRef.current = { active: true, col: 9, row: 7, until: nowMs + 9500 };
        }
        if (cherryRef.current.active && nowMs > cherryRef.current.until) {
          cherryRef.current.active = false;
        }

        const addPlayerPoints = (pid: 'p1' | 'p2', pts: number) => {
          if (mode === 'local2p' && pid === 'p2') {
            p2ScoreRef.current += pts;
            setP2Score(p2ScoreRef.current);
          } else {
            scoreRef.current += pts;
            setScore(scoreRef.current);
          }
        };

        // Move Pac players & eat dots/pellets/cherry
        for (const p of playersRef.current) {
          if (!p.alive) continue;
          stepGridEntity(p, pacSpeed, dt);
          p.mouthPhase += dt * 15;

          const pc = Math.max(0, Math.min(COLS - 1, Math.floor(p.x / TILE)));
          const pr = Math.max(0, Math.min(ROWS - 1, Math.floor(p.y / TILE)));
          const cell = maze[pr][pc];
          if (cell === 2) {
            maze[pr][pc] = 0;
            addPlayerPoints(p.id, 10);
            soundEngine.playWallBounce();
          } else if (cell === 3) {
            maze[pr][pc] = 0;
            addPlayerPoints(p.id, 50);
            frightenedUntilRef.current = nowMs + Math.max(3600, 6800 - stageRef.current * 450);
            frightenedByRef.current = p.id;
            ghostComboRef.current = 0;
            soundEngine.playPowerup();
            flashCallout(
              mode === 'local2p'
                ? `${p.id === 'p1' ? 'P1' : 'P2'} ВЗЯЛ СУПЕР-ПИЛЮЛЮ! ОХОТА!`
                : 'СУПЕР-ПИЛЮЛЯ! ОХОТА НА ПРИЗРАКОВ!',
              true
            );
          }

          if (cherryRef.current.active && pc === cherryRef.current.col && pr === cherryRef.current.row) {
            cherryRef.current.active = false;
            addPlayerPoints(p.id, 300);
            soundEngine.playPowerup();
            flashCallout('БОНУС ВИШНЯ +300!');
          }
        }

        // PvP Pac-vs-Pac Power Steal during frightened mode
        if (mode === 'local2p' && frightened && frightenedByRef.current && playersRef.current.length === 2) {
          const [p1, p2] = playersRef.current;
          if (p1.alive && p2.alive && Math.hypot(p1.x - p2.x, p1.y - p2.y) < TILE * 0.72) {
            const hunter = frightenedByRef.current === 'p1' ? p1 : p2;
            const prey = frightenedByRef.current === 'p1' ? p2 : p1;
            if (nowMs >= prey.shieldUntil) {
              addPlayerPoints(hunter.id, 200);
              prey.x = 9.5 * TILE;
              prey.y = (prey.id === 'p1' ? 9.5 : 11.5) * TILE;
              prey.shieldUntil = nowMs + 2200;
              soundEngine.playExplosion(false);
              flashCallout(
                hunter.id === 'p1' ? 'P1 ПЕРЕХВАТИЛ P2! +200' : 'P2 ПЕРЕХВАТИЛ P1! +200',
                true
              );
            }
          }
        }

        // Check stage clear
        if (dotsLeft === 0) {
          if (mode === 'local2p') {
            finishGame(scoreRef.current >= p2ScoreRef.current);
          } else {
            scoreRef.current += 500;
            setScore(scoreRef.current);
            if (isIgorMode && stageRef.current >= 2) {
              finishGame(true);
            } else {
              const nextSt = stageRef.current + 1;
              soundEngine.playVictory();
              flashCallout(
                isIgorMode
                  ? `ЛАБИРИНТ ${nextSt} / 2! ПРИЗРАКИ БЫСТРЕЕ!`
                  : `ЛАБИРИНТ ${nextSt}! СКОРОСТЬ ВЫШЕ!`,
                true
              );
              initStage(nextSt);
            }
          }
        }

        // Move Ghosts with distinct classic AI personalities (target nearest alive player in 2P)
        const frozenGhosts = nowMs < ghostsFrozenUntilRef.current;
        if (!frozenGhosts) {
          for (const g of ghostsRef.current) {
            if (nowMs < g.eatenRespawnUntil) continue;
            const alivePlayers = playersRef.current.filter((pl) => pl.alive);
            const targetPlayer =
              alivePlayers.length <= 1
                ? alivePlayers[0]
                : alivePlayers.reduce((best, cur) =>
                    Math.hypot(cur.x - g.x, cur.y - g.y) < Math.hypot(best.x - g.x, best.y - g.y)
                      ? cur
                      : best
                  );
            const col = Math.max(0, Math.min(COLS - 1, Math.floor(g.x / TILE)));
            const row = Math.max(0, Math.min(ROWS - 1, Math.floor(g.y / TILE)));
            const cx = (col + 0.5) * TILE;
            const cy = (row + 0.5) * TILE;
            const gSpeed = frightened ? baseGhostSpeed * 0.62 : baseGhostSpeed * (g.id === 0 ? 1.05 : 0.96);

            if (Math.hypot(g.x - cx, g.y - cy) <= Math.max(4, gSpeed * dt)) {
              const allDirs: Dir[] = [
                { dx: 1, dy: 0 },
                { dx: -1, dy: 0 },
                { dx: 0, dy: 1 },
                { dx: 0, dy: -1 },
              ];
              const options = allDirs.filter(
                (d) =>
                  !(d.dx === -g.dir.dx && d.dy === -g.dir.dy) &&
                  !isWall(col + d.dx, row + d.dy)
              );
              const choices = options.length > 0 ? options : allDirs.filter((d) => !isWall(col + d.dx, row + d.dy));
              if (choices.length > 0 && targetPlayer) {
                let targetX = targetPlayer.x;
                let targetY = targetPlayer.y;
                if (g.id === 1) {
                  targetX += targetPlayer.dir.dx * TILE * 3;
                  targetY += targetPlayer.dir.dy * TILE * 3;
                } else if (g.id === 3 && Math.hypot(g.x - targetPlayer.x, g.y - targetPlayer.y) < TILE * 4) {
                  targetX = TILE;
                  targetY = H - TILE;
                }
                choices.sort((a, b) => {
                  const da = Math.hypot((col + a.dx + 0.5) * TILE - targetX, (row + a.dy + 0.5) * TILE - targetY);
                  const db = Math.hypot((col + b.dx + 0.5) * TILE - targetX, (row + b.dy + 0.5) * TILE - targetY);
                  return frightened ? db - da : da - db;
                });
                const pick = Math.random() < (cpuDifficulty === 'easy' ? 0.45 : 0.14)
                  ? choices[Math.floor(Math.random() * choices.length)]
                  : choices[0];
                if (pick.dx !== g.dir.dx || pick.dy !== g.dir.dy) {
                  g.x = cx;
                  g.y = cy;
                  g.dir = pick;
                }
              }
            }
            stepGridEntity(g, gSpeed, dt);
          }
        }

        // Update speed HUD dynamically for Cruise Elroy
        const liveSpeedPct = Math.round(stageMult * elroyBoost * 100);
        setSpeedPct((prev) => (prev !== liveSpeedPct ? liveSpeedPct : prev));
        if (elroyBoost > 1.2) soundEngine.setIntensity(9);

        // Collisions: Players vs Ghosts
        for (const p of playersRef.current) {
          if (!p.alive) continue;
          for (const g of ghostsRef.current) {
            if (nowMs < g.eatenRespawnUntil) continue;
            if (Math.hypot(p.x - g.x, p.y - g.y) < TILE * 0.62) {
              if (frightened) {
                ghostComboRef.current += 1;
                const bonus = 200 * Math.pow(2, Math.min(3, ghostComboRef.current - 1));
                addPlayerPoints(p.id, bonus);
                g.x = (g.homeCol + 0.5) * TILE;
                g.y = (g.homeRow + 0.5) * TILE;
                g.eatenRespawnUntil = nowMs + 2400;
                soundEngine.playExplosion(false);
                flashCallout(`ПРИЗРАК СЪЕДЕН! +${bonus}`, true);
              } else if (nowMs >= p.shieldUntil) {
                soundEngine.playExplosion(true);
                triggerShake();
                if (mode === 'local2p' && p.id === 'p2') {
                  p2LivesRef.current -= 1;
                  setP2Lives(p2LivesRef.current);
                  if (p2LivesRef.current <= 0) {
                    finishGame(true);
                  } else {
                    p.x = 9.5 * TILE;
                    p.y = 11.5 * TILE;
                    p.shieldUntil = nowMs + 2400;
                    flashCallout(`P2 ПОЙМАН! ЖИЗНЕЙ P2: ${p2LivesRef.current}`, true);
                  }
                } else {
                  livesRef.current -= 1;
                  setLives(livesRef.current);
                  if (livesRef.current <= 0) {
                    finishGame(false);
                  } else if (mode === 'local2p') {
                    p.x = 9.5 * TILE;
                    p.y = 9.5 * TILE;
                    p.shieldUntil = nowMs + 2400;
                    flashCallout(`P1 ПОЙМАН! ЖИЗНЕЙ P1: ${livesRef.current}`, true);
                  } else {
                    flashCallout(`ПОЙМАН! ОСТАЛОСЬ ЖИЗНЕЙ: ${livesRef.current}`, true);
                    spawnActors(stageRef.current);
                  }
                }
                break;
              }
            }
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
        ctx.fillStyle = '#070914';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, activeDesign, isIgorMode, nowPerf, reducedMotion);
      }

      const blackout = nowMs < blackoutUntilRef.current;

      // Draw Maze Walls & Dots
      const maze = mazeRef.current;
      const wallFill = isIgorMode
        ? '#881337'
        : theme === 'atari'
          ? '#1D4ED8'
          : activeDesign.cabinetBorder;
      const wallStroke = isIgorMode
        ? '#FB7185'
        : theme === 'atari'
          ? '#60A5FA'
          : activeDesign.accentHex;

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = maze[r][c];
          const x = c * TILE;
          const y = r * TILE;
          if (cell === 1) {
            ctx.fillStyle = blackout ? 'rgba(30,41,59,0.22)' : wallFill;
            ctx.beginPath();
            ctx.roundRect(x + 4, y + 4, TILE - 8, TILE - 8, 7);
            ctx.fill();
            ctx.strokeStyle = blackout ? 'rgba(244,63,94,0.3)' : wallStroke;
            ctx.lineWidth = 2;
            ctx.stroke();
          } else if (cell === 2) {
            ctx.fillStyle = theme === 'atari' ? '#FDE68A' : '#E2E8F0';
            ctx.beginPath();
            ctx.arc(x + TILE / 2, y + TILE / 2, 3.6, 0, Math.PI * 2);
            ctx.fill();
          } else if (cell === 3) {
            const pulse = 7.5 + Math.sin(nowPerf * 0.015) * 2.4;
            ctx.save();
            ctx.fillStyle = '#FACC15';
            ctx.shadowColor = '#FACC15';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.arc(x + TILE / 2, y + TILE / 2, pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      // Draw Bonus Cherry
      if (cherryRef.current.active) {
        const cx = (cherryRef.current.col + 0.5) * TILE;
        const cy = (cherryRef.current.row + 0.5) * TILE;
        ctx.save();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(cx - 5, cy + 4, 7, 0, Math.PI * 2);
        ctx.arc(cx + 6, cy + 5, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#22C55E';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy - 2);
        ctx.quadraticCurveTo(cx, cy - 13, cx + 6, cy - 1);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Ghosts
      const frightened = nowMs < frightenedUntilRef.current;
      const frozenGhosts = nowMs < ghostsFrozenUntilRef.current;
      for (const g of ghostsRef.current) {
        if (nowMs < g.eatenRespawnUntil) continue;
        const blinkBlue = frightened && frightenedUntilRef.current - nowMs < 1500 && Math.floor(nowPerf / 140) % 2 === 0;
        const bodyCol = frozenGhosts
          ? '#7DD3FC'
          : frightened
            ? blinkBlue
              ? '#F8FAFC'
              : '#2563EB'
            : g.color;

        ctx.save();
        ctx.fillStyle = bodyCol;
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = bodyCol;
          ctx.shadowBlur = 12;
        }
        // Classic ghost dome + wavy skirt
        ctx.beginPath();
        ctx.arc(g.x, g.y - 2, 15, Math.PI, 0);
        ctx.lineTo(g.x + 15, g.y + 14);
        ctx.lineTo(g.x + 9, g.y + 9);
        ctx.lineTo(g.x + 3, g.y + 14);
        ctx.lineTo(g.x - 3, g.y + 9);
        ctx.lineTo(g.x - 9, g.y + 14);
        ctx.lineTo(g.x - 15, g.y + 9);
        ctx.closePath();
        ctx.fill();

        // Eyes
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(g.x - 5, g.y - 3, 4.2, 0, Math.PI * 2);
        ctx.arc(g.x + 5, g.y - 3, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = frightened ? '#F43F5E' : '#0F172A';
        ctx.beginPath();
        ctx.arc(g.x - 5 + g.dir.dx * 1.8, g.y - 3 + g.dir.dy * 1.8, 2.2, 0, Math.PI * 2);
        ctx.arc(g.x + 5 + g.dir.dx * 1.8, g.y - 3 + g.dir.dy * 1.8, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw Pac-Man Players
      for (const p of playersRef.current) {
        if (!p.alive) continue;
        const angle = Math.atan2(p.dir.dy, p.dir.dx);
        const mouth = 0.25 + Math.abs(Math.sin(p.mouthPhase)) * 0.45;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.fillStyle = p.id === 'p1' ? (theme === 'atari' ? '#FACC15' : activeDesign.leftPaddleColor) : '#38BDF8';
        if (theme !== 'atari' || isIgorMode) {
          ctx.shadowColor = ctx.fillStyle as string;
          ctx.shadowBlur = 14;
        }
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 16, mouth, Math.PI * 2 - mouth);
        ctx.closePath();
        ctx.fill();
        if (nowMs < p.shieldUntil) {
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, 21, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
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
  }, [theme, cpuDifficulty, isIgorMode, initStage, spawnActors, flashCallout, triggerShake, finishGame]);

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
                {mode === 'local2p' ? '2P Дуэль в лабиринте' : playerName}
              </span>
              <span className="font-bold text-amber-300">
                {mode === 'local2p' ? `P1: ${score}` : `Счёт: ${score}`}
              </span>
              {mode === 'local2p' && <span className="font-bold text-cyan-300">P2: {p2Score}</span>}
              <span className={mutedText}>
                Ур. {stage}{isIgorMode ? '/2' : ''}
              </span>
              <span className="text-rose-300">
                {mode === 'local2p' ? (
                  <>
                    P1: {'●'.repeat(Math.max(0, lives))} ·{' '}
                    <span className="text-cyan-300">P2: {'●'.repeat(Math.max(0, p2Lives))}</span>
                  </>
                ) : (
                  <>Жизни: {'●'.repeat(Math.max(0, lives))}</>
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
              className={`relative mx-auto aspect-[836/572] overflow-hidden select-none touch-none ${
                isFullscreen ? 'max-h-full max-w-full' : 'w-full max-w-[900px]'
              } ${shaking ? 'animate-board-shake' : ''} ${
                isAtari && !isIgorMode ? 'border-2 border-[#6e553b] bg-[#070914]' : 'rounded-xl border border-slate-700/80 bg-[#060a14]'
              }`}
              style={
                isFullscreen
                  ? { width: isIgorMode ? 'min(100%, calc((100dvh - 220px) * 1.461))' : 'min(100%, calc((100dvh - 110px) * 1.461))' }
                  : undefined
              }
            >
              <canvas ref={canvasRef} className="w-full h-full block" aria-label="Пакман Atari" />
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
                    {isIgorMode ? 'ПАКМАН · РЕЖИМ И-И-ГОРЬ' : 'ПАКМАН (ARCADE 1980)'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#d6cdc1] max-w-md leading-relaxed">
                    {mode === 'local2p'
                      ? 'Дуэль 1 на 1: P1 (WASD) против P2 (Стрелки)! Глотайте точки, вишни и супер-пилюли — под пилюлей можно съесть самого соперника (+200)!'
                      : isIgorMode
                        ? 'Цель победы над И-И-горем: съешь все точки и пройди 2 лабиринта (Ур. 1/2 и Ур. 2/2) за 3 жизни! Глотай угловые супер-пилюли и жми финты 1–4!'
                        : 'Собирайте все точки и вишни, глотайте угловые супер-пилюли, чтобы съедать призраков за x2–x8 комбо. Скорость растёт с каждым уровнем!'}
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
                        ? 'ЛАБИРИНТ И-И-ГОРЯ ПРОЙДЕН!'
                        : 'ИГРА ОКОНЧЕНА'}
                  </div>
                  <div className="text-sm font-mono-tabular text-[#e0d6c9]">
                    Очки: {score}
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
                  Ваши финты против призраков (клавиши 1–4)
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
                  <div className="flex justify-between text-xs font-bold text-amber-300"><span className="flex items-center gap-1"><Flame className="w-3.5 h-3.5" /> [1] Супер-пилюля</span><span>25%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 30} onClick={() => triggerPlayerTrick(2)} className="p-2.5 rounded-xl border border-purple-500/50 bg-[#1e1326] hover:bg-purple-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-purple-300"><span className="flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> [2] Варп-прыжок</span><span>30%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 35} onClick={() => triggerPlayerTrick(3)} className="p-2.5 rounded-xl border border-cyan-500/50 bg-[#131c29] hover:bg-cyan-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-cyan-300"><span className="flex items-center gap-1"><Snowflake className="w-3.5 h-3.5" /> [3] Заморозка 4.5с</span><span>35%</span></div>
                </button>
                <button type="button" disabled={playState !== 'playing' || trickEnergy < 40} onClick={() => triggerPlayerTrick(4)} className="p-2.5 rounded-xl border border-emerald-500/50 bg-[#11201a] hover:bg-emerald-500/15 disabled:opacity-40 text-left cursor-pointer">
                  <div className="flex justify-between text-xs font-bold text-emerald-300"><span className="flex items-center gap-1"><Shield className="w-3.5 h-3.5" /> [4] Золотой щит</span><span>40%</span></div>
                </button>
              </div>
            </div>
          )}

          <div className={`text-xs shrink-0 ${mutedText}`}>
            Управление: WASD / Стрелки (2P: WASD и Стрелки) · Полный экран: F · Пауза: P · Мьют: M
          </div>
        </div>
      </div>

      {/* Mobile Touch D-Pad (instant response, touch-none) */}
      <div className="md:hidden flex items-center justify-center select-none touch-none">
        <div className="grid grid-cols-3 gap-2">
          <div />
          <button type="button" {...makeTapButtonProps(() => setPlayerDir('p1', 0, -1))} className="w-12 h-12 rounded-lg border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowUp className="w-5 h-5" /></button>
          <div />
          <button type="button" {...makeTapButtonProps(() => setPlayerDir('p1', -1, 0))} className="w-12 h-12 rounded-lg border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowLeft className="w-5 h-5" /></button>
          <button type="button" {...makeTapButtonProps(() => setPlayerDir('p1', 0, 1))} className="w-12 h-12 rounded-lg border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowDown className="w-5 h-5" /></button>
          <button type="button" {...makeTapButtonProps(() => setPlayerDir('p1', 1, 0))} className="w-12 h-12 rounded-lg border border-white/20 bg-white/5 active:bg-amber-500/30 flex items-center justify-center touch-none select-none"><ArrowRight className="w-5 h-5" /></button>
        </div>
      </div>
    </div>
  );
};
