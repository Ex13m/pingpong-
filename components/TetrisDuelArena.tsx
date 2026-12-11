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
  makeTapButtonProps,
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

interface TetrisDuelArenaProps {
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
const COLS = 10;
const ROWS = 20;
const CELL = 24;
const BOARD_W = COLS * CELL; // 240
const BOARD_H = ROWS * CELL; // 480
const BOARD_Y = 52;
const P1_X = 94;
const P2_X = W - 94 - BOARD_W; // 626

type PieceKey = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L' | 'G';

const SHAPES: Record<PieceKey, number[][]> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
  // Boss glitch pentomino
  G: [
    [1, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

const PIECE_COLORS: Record<PieceKey | 'X', { modern: string; atari: string; nano: string }> = {
  I: { modern: '#22d3ee', atari: '#67e8f9', nano: '#38bdf8' },
  O: { modern: '#facc15', atari: '#fde047', nano: '#fbbf24' },
  T: { modern: '#c084fc', atari: '#d8b4fe', nano: '#a855f7' },
  S: { modern: '#4ade80', atari: '#86efac', nano: '#34d399' },
  Z: { modern: '#fb7185', atari: '#fda4af', nano: '#f43f5e' },
  J: { modern: '#60a5fa', atari: '#93c5fd', nano: '#3b82f6' },
  L: { modern: '#fb923c', atari: '#fdba74', nano: '#f97316' },
  G: { modern: '#ff2e63', atari: '#ff5c8a', nano: '#e11d48' },
  X: { modern: '#64748b', atari: '#8b8378', nano: '#475569' },
};

const BAG_KEYS: PieceKey[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

interface ActivePiece {
  key: PieceKey;
  matrix: number[][];
  x: number;
  y: number;
}

interface TetrisBoard {
  grid: (PieceKey | 'X' | null)[][];
  bag: PieceKey[];
  active: ActivePiece;
  next: PieceKey;
  hold: PieceKey | null;
  holdUsed: boolean;
  fallTimer: number;
  pendingGarbage: number;
  combo: number;
  linesCleared: number;
  points: number;
  flashRows: number[];
  flashUntil: number;
}

interface GarbageArc {
  fromX: number;
  toX: number;
  y: number;
  t: number;
  color: string;
  count: number;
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

function cloneMatrix(m: number[][]): number[][] {
  return m.map((row) => [...row]);
}

function rotateCW(m: number[][]): number[][] {
  const n = m.length;
  const out = Array.from({ length: n }, () => Array(n).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      out[c][n - 1 - r] = m[r][c];
    }
  }
  return out;
}

function makeShuffledBag(): PieceKey[] {
  const arr = [...BAG_KEYS];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function createEmptyGrid(): (PieceKey | 'X' | null)[][] {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function collides(
  grid: (PieceKey | 'X' | null)[][],
  matrix: number[][],
  px: number,
  py: number
): boolean {
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const gx = px + c;
      const gy = py + r;
      if (gx < 0 || gx >= COLS || gy >= ROWS) return true;
      if (gy >= 0 && grid[gy][gx] !== null) return true;
    }
  }
  return false;
}

function createBoard(): TetrisBoard {
  const bag = makeShuffledBag();
  const first = bag.pop()!;
  const next = bag.pop()!;
  const mat = cloneMatrix(SHAPES[first]);
  return {
    grid: createEmptyGrid(),
    bag,
    active: { key: first, matrix: mat, x: Math.floor((COLS - mat[0].length) / 2), y: -1 },
    next,
    hold: null,
    holdUsed: false,
    fallTimer: 0,
    pendingGarbage: 0,
    combo: 0,
    linesCleared: 0,
    points: 0,
    flashRows: [],
    flashUntil: 0,
  };
}

function evaluateGridPlacement(grid: (PieceKey | 'X' | null)[][]): number {
  let aggregateHeight = 0;
  let holes = 0;
  let completeLines = 0;
  const colHeights: number[] = Array(COLS).fill(0);

  for (let c = 0; c < COLS; c++) {
    let found = false;
    for (let r = 0; r < ROWS; r++) {
      if (grid[r][c] !== null) {
        if (!found) {
          colHeights[c] = ROWS - r;
          aggregateHeight += colHeights[c];
          found = true;
        }
      } else if (found) {
        holes++;
      }
    }
  }
  for (let r = 0; r < ROWS; r++) {
    if (grid[r].every((cell) => cell !== null)) completeLines++;
  }
  let bumpiness = 0;
  for (let c = 0; c < COLS - 1; c++) {
    bumpiness += Math.abs(colHeights[c] - colHeights[c + 1]);
  }
  return completeLines * 1.65 - aggregateHeight * 0.52 - holes * 1.15 - bumpiness * 0.22;
}

function findBestPlacement(
  board: TetrisBoard
): { targetX: number; rotations: number } {
  let bestScore = -Infinity;
  let bestX = board.active.x;
  let bestRot = 0;
  let mat = cloneMatrix(SHAPES[board.active.key]);

  for (let rot = 0; rot < 4; rot++) {
    for (let tx = -2; tx < COLS + 1; tx++) {
      if (collides(board.grid, mat, tx, 0)) continue;
      let ty = 0;
      while (!collides(board.grid, mat, tx, ty + 1)) ty++;
      // Simulate placement
      const copy = board.grid.map((row) => [...row]);
      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[r].length; c++) {
          if (mat[r][c] && ty + r >= 0 && ty + r < ROWS && tx + c >= 0 && tx + c < COLS) {
            copy[ty + r][tx + c] = board.active.key;
          }
        }
      }
      const sc = evaluateGridPlacement(copy);
      if (sc > bestScore) {
        bestScore = sc;
        bestX = tx;
        bestRot = rot;
      }
    }
    mat = rotateCW(mat);
  }
  return { targetX: bestX, rotations: bestRot };
}

export const TetrisDuelArena: React.FC<TetrisDuelArenaProps> = ({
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
  const [hudStats, setHudStats] = useState({ p1Lines: 0, p2Lines: 0, p1Garbage: 0, p2Garbage: 0 });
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

  const p1BoardRef = useRef<TetrisBoard>(createBoard());
  const p2BoardRef = useRef<TetrisBoard>(createBoard());
  const arcsRef = useRef<GarbageArc[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const energyRef = useRef(100);

  // Boss cheats & player tricks timers
  const slowMoUntilRef = useRef(0);
  const bossFreezeUntilRef = useRef(0);
  const gravitySurgeUntilRef = useRef(0);
  const fogWellUntilRef = useRef(0);
  const nextCheatAtRef = useRef(0);
  const bossGlitchNextRef = useRef(false);
  const aiMoveTimerRef = useRef(0);
  const aiPlanRef = useRef<{ targetX: number; rotationsLeft: number; pieceId: number }>({
    targetX: 3,
    rotationsLeft: 0,
    pieceId: -1,
  });
  const p2PieceCounterRef = useRef(0);
  const roundPauseUntilRef = useRef(0);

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
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const sp = 70 + Math.random() * 190;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life: 0.48 + Math.random() * 0.25,
        maxLife: 0.72,
        color,
        size: 3 + Math.random() * 3.5,
      });
    }
  }, []);

  const syncHud = useCallback(() => {
    setHudStats({
      p1Lines: p1BoardRef.current.linesCleared,
      p2Lines: p2BoardRef.current.linesCleared,
      p1Garbage: p1BoardRef.current.pendingGarbage,
      p2Garbage: p2BoardRef.current.pendingGarbage,
    });
  }, []);

  const resetRoundBoards = useCallback(() => {
    p1BoardRef.current = createBoard();
    p2BoardRef.current = createBoard();
    arcsRef.current = [];
    particlesRef.current = [];
    p2PieceCounterRef.current += 1;
    aiPlanRef.current = { targetX: 3, rotationsLeft: 0, pieceId: -1 };
    slowMoUntilRef.current = 0;
    bossFreezeUntilRef.current = 0;
    gravitySurgeUntilRef.current = 0;
    fogWellUntilRef.current = 0;
    bossGlitchNextRef.current = false;
    nextCheatAtRef.current = performance.now() + 7500;
    syncHud();
  }, [syncHud]);

  const finishMatch = useCallback(
    (playerWon: boolean) => {
      playStateRef.current = 'gameover';
      setPlayState('gameover');
      const isBoss = modeRef.current === 'cpu' && difficultyRef.current === 'iigor';
      if (modeRef.current === 'local2p') {
        setWinnerText(playerWon ? 'ПОБЕДИЛ ИГРОК 1!' : 'ПОБЕДИЛ ИГРОК 2!');
      } else if (playerWon) {
        setWinnerText(isBoss ? 'СТАКАН И-И-ГОРЯ РАЗГРОМЛЕН!' : 'ПОБЕДА В ТЕТРИС-ДУЭЛИ!');
      } else {
        setWinnerText(isBoss ? 'И-И-ГОРЬ ЗАВАЛИЛ ТВОЙ СТАКАН!' : 'ПОРАЖЕНИЕ В ДУЭЛИ!');
      }
      if (playerWon) {
        soundEngine.playVictory();
        if (isBoss) soundEngine.speakRussian('Невозможно! Мои глитч-блоки не сработали!');
      } else {
        soundEngine.playGameOver();
        if (isBoss) soundEngine.speakRussian('Твой стакан переполнен! Тетрис за И-И-горем!');
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode: modeRef.current,
          cpuDifficulty: difficultyRef.current,
          won: playerWon,
          maxRally: Math.max(p1BoardRef.current.linesCleared, 1),
          playerScore: scoresRef.current.p1,
          opponentScore: scoresRef.current.p2,
        });
      }
    },
    [onRecordResult]
  );

  const awardRoundPoint = useCallback(
    (winner: 1 | 2) => {
      if (playStateRef.current !== 'playing') return;
      if (winner === 1) {
        scoresRef.current.p1 += 1;
        soundEngine.playScore(true);
        flashCallout(
          modeRef.current === 'local2p' ? 'ИГРОК 1 ЗАВАЛИЛ СОПЕРНИКА! +1' : 'РАУНД ЗА ТОБОЙ! +1'
        );
      } else {
        scoresRef.current.p2 += 1;
        soundEngine.playScore(false);
        flashCallout(
          modeRef.current === 'local2p'
            ? 'ИГРОК 2 ЗАВАЛИЛ СОПЕРНИКА! +1'
            : difficultyRef.current === 'iigor'
            ? 'И-И-ГОРЬ ЗАБРАЛ РАУНД!'
            : 'СОПЕРНИК ЗАБРАЛ РАУНД!'
        );
      }
      setScores({ ...scoresRef.current });

      if (scoresRef.current.p1 >= winScoreRef.current) {
        finishMatch(true);
      } else if (scoresRef.current.p2 >= winScoreRef.current) {
        finishMatch(false);
      } else {
        roundPauseUntilRef.current = performance.now() + 950;
        resetRoundBoards();
      }
    },
    [finishMatch, flashCallout, resetRoundBoards]
  );

  const spawnNextPiece = useCallback(
    (owner: 1 | 2, forceKey?: PieceKey) => {
      const board = owner === 1 ? p1BoardRef.current : p2BoardRef.current;
      // Apply pending garbage lines before spawning next piece
      if (board.pendingGarbage > 0) {
        const count = Math.min(board.pendingGarbage, 6);
        board.pendingGarbage -= count;
        const hole = Math.floor(Math.random() * COLS);
        for (let i = 0; i < count; i++) {
          board.grid.shift();
          const row: (PieceKey | 'X' | null)[] = Array(COLS).fill('X');
          row[hole] = null;
          board.grid.push(row);
        }
        soundEngine.playWallBounce();
      }

      let nextKey = forceKey;
      if (!nextKey) {
        if (owner === 1 && bossGlitchNextRef.current) {
          bossGlitchNextRef.current = false;
          nextKey = 'G';
        } else {
          nextKey = board.next;
          if (board.bag.length === 0) board.bag = makeShuffledBag();
          board.next = board.bag.pop()!;
        }
      }

      const mat = cloneMatrix(SHAPES[nextKey]);
      const startX = Math.floor((COLS - mat[0].length) / 2);
      board.active = { key: nextKey, matrix: mat, x: startX, y: -1 };
      board.holdUsed = false;
      if (owner === 2) p2PieceCounterRef.current += 1;

      if (collides(board.grid, mat, startX, 0)) {
        // Topped out!
        awardRoundPoint(owner === 1 ? 2 : 1);
      }
      syncHud();
    },
    [awardRoundPoint, syncHud]
  );

  const lockPiece = useCallback(
    (owner: 1 | 2) => {
      const board = owner === 1 ? p1BoardRef.current : p2BoardRef.current;
      const rival = owner === 1 ? p2BoardRef.current : p1BoardRef.current;
      const { matrix, x, y, key } = board.active;

      let toppedOut = false;
      for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
          if (!matrix[r][c]) continue;
          const gy = y + r;
          const gx = x + c;
          if (gy < 0) {
            toppedOut = true;
          } else if (gy < ROWS && gx >= 0 && gx < COLS) {
            board.grid[gy][gx] = key;
          }
        }
      }

      if (toppedOut) {
        awardRoundPoint(owner === 1 ? 2 : 1);
        return;
      }

      // Check full rows
      const cleared: number[] = [];
      for (let r = ROWS - 1; r >= 0; r--) {
        if (board.grid[r].every((cell) => cell !== null)) {
          cleared.push(r);
        }
      }

      if (cleared.length > 0) {
        board.flashRows = cleared;
        board.flashUntil = performance.now() + 180;
        const bx = owner === 1 ? P1_X + BOARD_W / 2 : P2_X + BOARD_W / 2;
        spawnBurst(bx, BOARD_Y + cleared[0] * CELL, owner === 1 ? '#fbbf24' : '#38bdf8', 18);

        for (const rowIdx of cleared.sort((a, b) => a - b)) {
          board.grid.splice(rowIdx, 1);
          board.grid.unshift(Array(COLS).fill(null));
        }

        board.linesCleared += cleared.length;
        board.combo += 1;
        board.points += cleared.length * 100 * board.combo;
        soundEngine.playBrickBreak(cleared.length + board.combo - 1);

        // Calculate garbage attack!
        let garbage = 0;
        if (cleared.length === 2) garbage = 1;
        else if (cleared.length === 3) garbage = 2;
        else if (cleared.length >= 4) garbage = 4;
        if (board.combo >= 2 && cleared.length >= 1) garbage += 1;

        if (garbage > 0) {
          // Cancel own pending garbage first
          if (board.pendingGarbage > 0) {
            const cancel = Math.min(board.pendingGarbage, garbage);
            board.pendingGarbage -= cancel;
            garbage -= cancel;
          }
          if (garbage > 0) {
            rival.pendingGarbage = Math.min(12, rival.pendingGarbage + garbage);
            arcsRef.current.push({
              fromX: owner === 1 ? P1_X + BOARD_W : P2_X,
              toX: owner === 1 ? P2_X : P1_X + BOARD_W,
              y: BOARD_Y + cleared[0] * CELL,
              t: 0,
              color: owner === 1 ? '#fbbf24' : '#f43f5e',
              count: garbage,
            });
            if (cleared.length >= 4) {
              flashCallout(
                owner === 1
                  ? '⚡ ТЕТРИС x4! +4 МУСОРНЫХ РЯДА!'
                  : '💥 СОПЕРНИК ПРОБИЛ ТЕТРИС x4!'
              );
            }
          }
        }
      } else {
        board.combo = 0;
        soundEngine.playPaddleHit(1, false);
      }

      spawnNextPiece(owner);
    },
    [awardRoundPoint, flashCallout, spawnBurst, spawnNextPiece]
  );

  const movePiece = useCallback((owner: 1 | 2, dx: number, dy: number): boolean => {
    const board = owner === 1 ? p1BoardRef.current : p2BoardRef.current;
    if (!collides(board.grid, board.active.matrix, board.active.x + dx, board.active.y + dy)) {
      board.active.x += dx;
      board.active.y += dy;
      return true;
    }
    return false;
  }, []);

  const rotatePiece = useCallback((owner: 1 | 2) => {
    const board = owner === 1 ? p1BoardRef.current : p2BoardRef.current;
    const rotated = rotateCW(board.active.matrix);
    for (const kick of [0, -1, 1, -2, 2]) {
      if (!collides(board.grid, rotated, board.active.x + kick, board.active.y)) {
        board.active.matrix = rotated;
        board.active.x += kick;
        soundEngine.playWallBounce();
        return;
      }
    }
  }, []);

  const hardDrop = useCallback(
    (owner: 1 | 2) => {
      const board = owner === 1 ? p1BoardRef.current : p2BoardRef.current;
      while (!collides(board.grid, board.active.matrix, board.active.x, board.active.y + 1)) {
        board.active.y += 1;
      }
      lockPiece(owner);
    },
    [lockPiece]
  );

  const holdPiece = useCallback(
    (owner: 1 | 2) => {
      const board = owner === 1 ? p1BoardRef.current : p2BoardRef.current;
      if (board.holdUsed) return;
      const currentKey = board.active.key;
      if (board.hold) {
        const swapKey = board.hold;
        board.hold = currentKey;
        const mat = cloneMatrix(SHAPES[swapKey]);
        board.active = {
          key: swapKey,
          matrix: mat,
          x: Math.floor((COLS - mat[0].length) / 2),
          y: -1,
        };
      } else {
        board.hold = currentKey;
        spawnNextPiece(owner);
      }
      board.holdUsed = true;
      soundEngine.playPowerup();
    },
    [spawnNextPiece]
  );

  const triggerTrick = useCallback(
    (slot: 1 | 2 | 3 | 4) => {
      if (!isIgorMode || playStateRef.current !== 'playing') return;
      const costs: Record<1 | 2 | 3 | 4, number> = { 1: 35, 2: 30, 3: 45, 4: 40 };
      const cost = costs[slot];
      if (energyRef.current < cost) {
        flashCallout(`НУЖНО ${cost}% ЭНЕРГИИ`);
        return;
      }
      energyRef.current = Math.max(0, energyRef.current - cost);
      setTrickEnergy(Math.round(energyRef.current));
      const now = performance.now();

      if (slot === 1) {
        // Laser clear bottom 2 rows
        const b = p1BoardRef.current;
        b.grid.splice(ROWS - 2, 2);
        b.grid.unshift(Array(COLS).fill(null), Array(COLS).fill(null));
        b.pendingGarbage = 0;
        spawnBurst(P1_X + BOARD_W / 2, BOARD_Y + BOARD_H - 24, '#38bdf8', 24);
        soundEngine.playTrickSfx('smash');
        flashCallout('⚡ ЛАЗЕР-СРЕЗ! −2 НИЖНИХ РЯДА!', true);
      } else if (slot === 2) {
        slowMoUntilRef.current = now + 5500;
        gravitySurgeUntilRef.current = 0;
        soundEngine.playTrickSfx('shield');
        flashCallout('🛡 ЗАМЕДЛЕНИЕ ГРАВИТАЦИИ! (5.5с)', true);
      } else if (slot === 3) {
        bossFreezeUntilRef.current = now + 4200;
        soundEngine.playTrickSfx('freeze');
        flashCallout('❄ СТАКАН И-И-ГОРЯ ЗАМОРОЖЕН! (4.2с)', true);
      } else {
        p2BoardRef.current.pendingGarbage = Math.min(12, p2BoardRef.current.pendingGarbage + 3);
        arcsRef.current.push({
          fromX: P1_X + BOARD_W,
          toX: P2_X,
          y: BOARD_Y + BOARD_H * 0.55,
          t: 0,
          color: '#f59e0b',
          count: 3,
        });
        soundEngine.playTrickSfx('intercept');
        flashCallout('💣 МУСОРНАЯ БОМБА И-И-ГОРЮ! +3 РЯДА!', true);
      }
      syncHud();
    },
    [isIgorMode, flashCallout, spawnBurst, syncHud]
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
    resetRoundBoards();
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
            soundEngine.speakRussian('Два стакана, одна дуэль! Лови мои глитч-блоки!');
          }
        }, 600);
      }, 600);
    }, 600);
  }, [onRematchStart, resetRoundBoards]);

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
    resetRoundBoards();
  }, [resetRoundBoards]);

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
      if (playStateRef.current === 'idle' || playStateRef.current === 'gameover') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          startMatch();
        }
        return;
      }
      if (playStateRef.current !== 'playing') return;
      if (performance.now() < roundPauseUntilRef.current) return;

      // Tricks 1-4 in Igor mode
      if (isIgorMode) {
        if (e.code === 'Digit1') {
          triggerTrick(1);
          return;
        }
        if (e.code === 'Digit2') {
          triggerTrick(2);
          return;
        }
        if (e.code === 'Digit3') {
          triggerTrick(3);
          return;
        }
        if (e.code === 'Digit4') {
          triggerTrick(4);
          return;
        }
      }

      // Player 1 controls (WASD + Space + Shift/C, plus Arrows in single-player!)
      const is2p = modeRef.current === 'local2p';
      if (e.code === 'KeyA' || (!is2p && e.code === 'ArrowLeft')) {
        e.preventDefault();
        movePiece(1, -1, 0);
      } else if (e.code === 'KeyD' || (!is2p && e.code === 'ArrowRight')) {
        e.preventDefault();
        movePiece(1, 1, 0);
      } else if (e.code === 'KeyW' || (!is2p && e.code === 'ArrowUp')) {
        e.preventDefault();
        rotatePiece(1);
      } else if (e.code === 'KeyS' || (!is2p && e.code === 'ArrowDown')) {
        e.preventDefault();
        if (!movePiece(1, 0, 1)) lockPiece(1);
      } else if (e.code === 'Space') {
        e.preventDefault();
        hardDrop(1);
      } else if (e.code === 'KeyC' || e.code === 'ShiftLeft') {
        e.preventDefault();
        holdPiece(1);
      }

      // Player 2 controls in local2p (Arrows + Enter + Right Shift)
      if (is2p) {
        if (e.code === 'ArrowLeft') {
          e.preventDefault();
          movePiece(2, -1, 0);
        } else if (e.code === 'ArrowRight') {
          e.preventDefault();
          movePiece(2, 1, 0);
        } else if (e.code === 'ArrowUp') {
          e.preventDefault();
          rotatePiece(2);
        } else if (e.code === 'ArrowDown') {
          e.preventDefault();
          if (!movePiece(2, 0, 1)) lockPiece(2);
        } else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
          e.preventDefault();
          hardDrop(2);
        } else if (e.code === 'ShiftRight' || e.code === 'ControlRight') {
          e.preventDefault();
          holdPiece(2);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    exitFullscreen,
    hardDrop,
    holdPiece,
    isIgorMode,
    lockPiece,
    movePiece,
    rotatePiece,
    startMatch,
    toggleFullscreen,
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

    const drawCell = (
      x: number,
      y: number,
      colorKey: PieceKey | 'X',
      curTheme: VisualTheme,
      ghost = false
    ) => {
      const col =
        curTheme === 'atari'
          ? PIECE_COLORS[colorKey].atari
          : curTheme === 'nano'
          ? PIECE_COLORS[colorKey].nano
          : PIECE_COLORS[colorKey].modern;

      if (ghost) {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4);
        ctx.restore();
        return;
      }

      if (curTheme === 'atari') {
        ctx.fillStyle = col;
        ctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(x + CELL - 4, y + 1, 3, CELL - 2);
        ctx.fillRect(x + 1, y + CELL - 4, CELL - 2, 3);
      } else if (curTheme === 'nano') {
        const g = ctx.createLinearGradient(x, y, x + CELL, y + CELL);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.25, col);
        g.addColorStop(1, '#0f172a');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(x + 1.5, y + 1.5, CELL - 3, CELL - 3, 4);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.save();
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.roundRect(x + 1.5, y + 1.5, CELL - 3, CELL - 3, 4);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(x + 4, y + 3, CELL - 8, 4);
        ctx.restore();
      }
    };

    const drawMiniPiece = (
      key: PieceKey | null,
      cx: number,
      cy: number,
      curTheme: VisualTheme
    ) => {
      if (!key) return;
      const mat = SHAPES[key];
      const sz = 12;
      const ox = cx - (mat[0].length * sz) / 2;
      const oy = cy - (mat.length * sz) / 2;
      const col =
        curTheme === 'atari'
          ? PIECE_COLORS[key].atari
          : curTheme === 'nano'
          ? PIECE_COLORS[key].nano
          : PIECE_COLORS[key].modern;
      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[r].length; c++) {
          if (!mat[r][c]) continue;
          ctx.fillStyle = col;
          ctx.fillRect(ox + c * sz + 1, oy + r * sz + 1, sz - 2, sz - 2);
        }
      }
    };

    const drawBoard = (
      board: TetrisBoard,
      bx: number,
      label: string,
      accent: string,
      curTheme: VisualTheme,
      now: number,
      isFrozen: boolean,
      isFogged: boolean
    ) => {
      // Well background
      ctx.save();
      ctx.fillStyle =
        curTheme === 'atari'
          ? '#07070b'
          : curTheme === 'nano'
          ? 'rgba(8, 12, 24, 0.84)'
          : 'rgba(6, 12, 26, 0.86)';
      ctx.fillRect(bx, BOARD_Y, BOARD_W, BOARD_H);

      // Grid lines
      ctx.strokeStyle =
        curTheme === 'atari' ? 'rgba(255, 224, 150, 0.1)' : 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      for (let c = 1; c < COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(bx + c * CELL, BOARD_Y);
        ctx.lineTo(bx + c * CELL, BOARD_Y + BOARD_H);
        ctx.stroke();
      }
      for (let r = 1; r < ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(bx, BOARD_Y + r * CELL);
        ctx.lineTo(bx + BOARD_W, BOARD_Y + r * CELL);
        ctx.stroke();
      }

      // Placed blocks
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = board.grid[r][c];
          if (cell) {
            drawCell(bx + c * CELL, BOARD_Y + r * CELL, cell, curTheme);
          }
        }
      }

      // Flash rows
      if (now < board.flashUntil) {
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        for (const r of board.flashRows) {
          ctx.fillRect(bx, BOARD_Y + r * CELL, BOARD_W, CELL);
        }
      }

      // Ghost piece
      let gy = board.active.y;
      while (!collides(board.grid, board.active.matrix, board.active.x, gy + 1)) gy++;
      for (let r = 0; r < board.active.matrix.length; r++) {
        for (let c = 0; c < board.active.matrix[r].length; c++) {
          if (!board.active.matrix[r][c]) continue;
          if (gy + r >= 0) {
            drawCell(
              bx + (board.active.x + c) * CELL,
              BOARD_Y + (gy + r) * CELL,
              board.active.key,
              curTheme,
              true
            );
          }
        }
      }

      // Active piece
      for (let r = 0; r < board.active.matrix.length; r++) {
        for (let c = 0; c < board.active.matrix[r].length; c++) {
          if (!board.active.matrix[r][c]) continue;
          if (board.active.y + r >= 0) {
            drawCell(
              bx + (board.active.x + c) * CELL,
              BOARD_Y + (board.active.y + r) * CELL,
              board.active.key,
              curTheme
            );
          }
        }
      }

      // Boss fog / glitch veil on P1
      if (isFogged) {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.24)';
        for (let r = 8; r < ROWS; r += 2) {
          ctx.fillRect(bx, BOARD_Y + r * CELL, BOARD_W, CELL);
        }
      }

      // Frozen tint
      if (isFrozen) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.fillRect(bx, BOARD_Y, BOARD_W, BOARD_H);
      }

      // Pending garbage warning meter on inner border
      if (board.pendingGarbage > 0) {
        const gh = Math.min(board.pendingGarbage, 12) * CELL;
        ctx.fillStyle = '#f43f5e';
        const gx = bx === P1_X ? bx + BOARD_W + 4 : bx - 10;
        ctx.fillRect(gx, BOARD_Y + BOARD_H - gh, 6, gh);
      }

      // Outer frame
      ctx.strokeStyle = isFrozen ? '#38bdf8' : accent;
      ctx.lineWidth = curTheme === 'atari' ? 3 : 2.5;
      ctx.strokeRect(bx - 1, BOARD_Y - 1, BOARD_W + 2, BOARD_H + 2);

      // Header label
      ctx.fillStyle = accent;
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, bx + BOARD_W / 2, BOARD_Y - 14);

      // Side boxes (NEXT & HOLD)
      const sideX = bx === P1_X ? bx - 74 : bx + BOARD_W + 14;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(sideX, BOARD_Y, 60, 68);
      ctx.strokeRect(sideX, BOARD_Y, 60, 68);
      ctx.fillRect(sideX, BOARD_Y + 82, 60, 68);
      ctx.strokeRect(sideX, BOARD_Y + 82, 60, 68);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText('NEXT', sideX + 30, BOARD_Y + 14);
      ctx.fillText('HOLD', sideX + 30, BOARD_Y + 96);
      drawMiniPiece(board.next, sideX + 30, BOARD_Y + 42, curTheme);
      drawMiniPiece(board.hold, sideX + 30, BOARD_Y + 124, curTheme);

      // Line count below well
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(`LINES: ${board.linesCleared}`, bx + BOARD_W / 2, BOARD_Y + BOARD_H + 22);
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const curTheme = themeRef.current;
      const curDesign = modernDesignRef.current;
      const playing = playStateRef.current === 'playing';
      const pausedRound = now < roundPauseUntilRef.current;

      if (playing && !pausedRound) {
        // Recharge trick energy in Igor mode
        if (modeRef.current === 'cpu' && difficultyRef.current === 'iigor') {
          energyRef.current = Math.min(100, energyRef.current + dt * 7.5);
          if (Math.floor(now / 150) !== Math.floor((now - dt * 1000) / 150)) {
            setTrickEnergy(Math.round(energyRef.current));
          }

          // Boss I-I-Gor periodic cheats
          if (now >= nextCheatAtRef.current) {
            nextCheatAtRef.current = now + 9500 + Math.random() * 4500;
            const roll = Math.floor(Math.random() * 4);
            soundEngine.playTrickSfx('cheat');
            if (roll === 0) {
              bossGlitchNextRef.current = true;
              flashCallout('И-И-ГОРЬ: ГЛИТЧ-ФИГУРА В СЛЕДУЮЩЕМ ХОДЕ!', true);
            } else if (roll === 1) {
              gravitySurgeUntilRef.current = now + 4800;
              flashCallout('И-И-ГОРЬ: ТУРБО-ГРАВИТАЦИЯ x2!', true);
            } else if (roll === 2) {
              p1BoardRef.current.pendingGarbage = Math.min(
                12,
                p1BoardRef.current.pendingGarbage + 2
              );
              arcsRef.current.push({
                fromX: P2_X,
                toX: P1_X + BOARD_W,
                y: BOARD_Y + 210,
                t: 0,
                color: '#ff2e63',
                count: 2,
              });
              flashCallout('И-И-ГОРЬ: СБРОС МУСОРНЫХ БЛОКОВ (+2)!', true);
              syncHud();
            } else {
              fogWellUntilRef.current = now + 4500;
              flashCallout('И-И-ГОРЬ: ПОМЕХИ ЭКРАНА!', true);
            }
          }
        }

        // P1 gravity
        const p1BaseInterval = Math.max(0.18, 0.72 - p1BoardRef.current.linesCleared * 0.015);
        const p1Interval =
          now < slowMoUntilRef.current
            ? p1BaseInterval * 1.85
            : now < gravitySurgeUntilRef.current
            ? p1BaseInterval * 0.45
            : p1BaseInterval;
        p1BoardRef.current.fallTimer += dt;
        if (p1BoardRef.current.fallTimer >= p1Interval) {
          p1BoardRef.current.fallTimer = 0;
          if (!movePiece(1, 0, 1)) lockPiece(1);
        }

        // P2 / AI gravity & moves
        const bossFrozen = now < bossFreezeUntilRef.current;
        if (!bossFrozen) {
          const p2Interval = Math.max(0.18, 0.72 - p2BoardRef.current.linesCleared * 0.015);
          p2BoardRef.current.fallTimer += dt;
          if (p2BoardRef.current.fallTimer >= p2Interval) {
            p2BoardRef.current.fallTimer = 0;
            if (!movePiece(2, 0, 1)) lockPiece(2);
          }

          if (modeRef.current === 'cpu') {
            const aiStepSec =
              difficultyRef.current === 'easy'
                ? 0.34
                : difficultyRef.current === 'pro'
                ? 0.19
                : difficultyRef.current === 'master'
                ? 0.12
                : 0.11;
            aiMoveTimerRef.current += dt;
            if (aiMoveTimerRef.current >= aiStepSec) {
              aiMoveTimerRef.current = 0;
              if (aiPlanRef.current.pieceId !== p2PieceCounterRef.current) {
                const best = findBestPlacement(p2BoardRef.current);
                // Easy AI occasionally makes a slight mistake
                const offset =
                  difficultyRef.current === 'easy' && Math.random() < 0.25
                    ? Math.random() < 0.5
                      ? -1
                      : 1
                    : 0;
                aiPlanRef.current = {
                  targetX: best.targetX + offset,
                  rotationsLeft: best.rotations,
                  pieceId: p2PieceCounterRef.current,
                };
              }
              if (aiPlanRef.current.rotationsLeft > 0) {
                rotatePiece(2);
                aiPlanRef.current.rotationsLeft -= 1;
              } else if (p2BoardRef.current.active.x < aiPlanRef.current.targetX) {
                if (!movePiece(2, 1, 0)) hardDrop(2);
              } else if (p2BoardRef.current.active.x > aiPlanRef.current.targetX) {
                if (!movePiece(2, -1, 0)) hardDrop(2);
              } else {
                hardDrop(2);
              }
            }
          }
        }
      }

      // Update arcs & particles
      for (let i = arcsRef.current.length - 1; i >= 0; i--) {
        arcsRef.current[i].t += dt * 2.4;
        if (arcsRef.current[i].t >= 1) arcsRef.current.splice(i, 1);
      }
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 320 * dt;
        p.life -= dt;
        if (p.life <= 0) particlesRef.current.splice(i, 1);
      }

      // Render backdrop (Atari 1972 first!)
      if (curTheme === 'atari') {
        ctx.fillStyle = '#0c0b09';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255, 224, 150, 0.14)';
        ctx.lineWidth = 2;
        ctx.strokeRect(12, 12, W - 24, H - 24);
      } else if (curTheme === 'nano' && nanoArtImgRef.current) {
        ctx.drawImage(nanoArtImgRef.current, 0, 0, W, H);
        ctx.fillStyle = 'rgba(5, 8, 18, 0.42)';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, curDesign, modeRef.current === 'cpu' && difficultyRef.current === 'iigor', now, false);
      }

      // Center VS column
      ctx.save();
      ctx.fillStyle = curTheme === 'atari' ? '#fbbf24' : curDesign.accentTextHex;
      ctx.font = '900 32px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${scoresRef.current.p1} : ${scoresRef.current.p2}`, W / 2, 118);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(`DO ${winScoreRef.current}`, W / 2, 142);

      // Center duel divider lightning
      ctx.strokeStyle = curTheme === 'atari' ? 'rgba(251,191,36,0.35)' : 'rgba(56,189,248,0.35)';
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2, 165);
      ctx.lineTo(W / 2, BOARD_Y + BOARD_H - 12);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Draw twin wells
      const p1Label = modeRef.current === 'local2p' ? 'P1' : playerNameRef.current.slice(0, 12);
      const p2Label =
        modeRef.current === 'local2p'
          ? 'P2'
          : difficultyRef.current === 'iigor'
          ? 'БОСС И-И-ГОРЬ'
          : 'CPU';
      drawBoard(
        p1BoardRef.current,
        P1_X,
        p1Label,
        curTheme === 'atari' ? '#fbbf24' : curDesign.leftPaddleColor,
        curTheme,
        now,
        false,
        now < fogWellUntilRef.current
      );
      drawBoard(
        p2BoardRef.current,
        P2_X,
        p2Label,
        curTheme === 'atari' ? '#38bdf8' : curDesign.rightPaddleColor,
        curTheme,
        now,
        now < bossFreezeUntilRef.current,
        false
      );

      // Draw garbage transfer laser arcs
      for (const arc of arcsRef.current) {
        const curX = arc.fromX + (arc.toX - arc.fromX) * arc.t;
        const arcY = arc.y - Math.sin(arc.t * Math.PI) * 65;
        ctx.save();
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = 4;
        ctx.shadowColor = arc.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(arc.fromX, arc.y);
        ctx.quadraticCurveTo((arc.fromX + arc.toX) / 2, arc.y - 80, curX, arcY);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(curX, arcY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw particles
      for (const p of particlesRef.current) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.restore();
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [flashCallout, hardDrop, lockPiece, movePiece, rotatePiece, syncHud]);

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
                  {isIgorMode ? 'ТЕТРИС-ДУЭЛЬ · БОСС И-И-ГОРЬ' : 'ТЕТРИС-ДУЭЛЬ 84'}
                </div>
                <div className="text-[11px] text-slate-300 font-mono tabular-nums">
                  {scores.p1} : {scores.p2} (до {winScore}) · Линии {hudStats.p1Lines}/{hudStats.p2Lines}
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

          {/* Canvas Frame */}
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
                aria-label="Тетрис-Дуэль 84"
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
                  <div className="text-7xl font-black text-amber-400 drop-shadow-[0_0_24px_rgba(251,191,36,0.75)]">
                    {countdownText}
                  </div>
                </div>
              )}

              {playState === 'idle' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/72 p-6 text-center gap-4">
                  <div className="text-2xl sm:text-3xl font-black text-amber-300 tracking-wide">
                    {isIgorMode ? 'ТЕТРИС-ДУЭЛЬ 84 И-И-ГОРЯ' : 'ТЕТРИС-ДУЭЛЬ 84'}
                  </div>
                  <p className="max-w-lg text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {mode === 'local2p'
                      ? `Два стакана 1 на 1! P1 (WASD + Пробел сброс + C запас) против P2 (Стрелки + Enter + Прав. Shift). Закрывай по 2–4 линии и заваливай соперника до ${winScore} побед!`
                      : isIgorMode
                      ? `Завали стакан И-И-горя ${winScore} раз! Закрывай комбо-линии (WASD / Стрелки + Пробел), держи запас (C) и контри глитч-блоки финтами 1–4!`
                      : `Дуэль на двух соседних стаканах до ${winScore} побед! WASD или Стрелки — фигуры, Пробел — мгновенный сброс, C — запас. Линии 2–4 отправляют мусор сопернику!`}
                  </p>
                  <button
                    type="button"
                    onClick={startMatch}
                    className="px-6 py-2.5 text-sm font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14100b] cursor-pointer"
                  >
                    Старт дуэли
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
                {...makeTapButtonProps(() => movePiece(1, -1, 0))}
                className="px-3.5 py-2.5 rounded-lg bg-white/10 text-xs font-bold"
              >
                ◀
              </button>
              <button
                type="button"
                {...makeTapButtonProps(() => rotatePiece(1))}
                className="px-3.5 py-2.5 rounded-lg bg-white/10 text-xs font-bold"
              >
                ↻
              </button>
              <button
                type="button"
                {...makeTapButtonProps(() => movePiece(1, 1, 0))}
                className="px-3.5 py-2.5 rounded-lg bg-white/10 text-xs font-bold"
              >
                ▶
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                {...makeTapButtonProps(() => holdPiece(1))}
                className="px-3 py-2.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold"
              >
                HOLD
              </button>
              <button
                type="button"
                {...makeTapButtonProps(() => hardDrop(1))}
                className="px-4 py-2.5 rounded-lg bg-amber-500 text-[#14100b] text-xs font-bold"
              >
                ⬇ Сброс
              </button>
            </div>
          </div>

          {/* Boss I-I-Gor Tricks Bar */}
          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2 shrink-0">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-amber-300 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Финты Тетриса И-И-горя (1–4)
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
                  1 · Срез −2 (35%)
                </button>
                <button
                  type="button"
                  onClick={() => triggerTrick(2)}
                  className="px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5" />
                  2 · Слой-Мо (30%)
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
                  4 · Бомба +3 (40%)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
