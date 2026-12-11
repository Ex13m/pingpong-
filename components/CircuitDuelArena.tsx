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

interface CircuitDuelArenaProps {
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
const GRID_N = 6;
const TILE = 64;
const BOARD_PX = GRID_N * TILE; // 384
const BOARD_Y = 104;
const P1_X = 56;
const P2_X = W - 56 - BOARD_PX; // 520

// Bitmask directions: 1=UP, 2=RIGHT, 4=DOWN, 8=LEFT
const DIR_UP = 1;
const DIR_RIGHT = 2;
const DIR_DOWN = 4;
const DIR_LEFT = 8;

function rotateMaskCW(mask: number, steps = 1): number {
  let m = mask;
  for (let i = 0; i < (steps % 4 + 4) % 4; i++) {
    let next = 0;
    if (m & DIR_UP) next |= DIR_RIGHT;
    if (m & DIR_RIGHT) next |= DIR_DOWN;
    if (m & DIR_DOWN) next |= DIR_LEFT;
    if (m & DIR_LEFT) next |= DIR_UP;
    m = next;
  }
  return m;
}

interface CircuitTile {
  baseMask: number; // solved orientation
  rot: number; // 0..3 current rotation offset from baseMask (0 means solved!)
  solvedPath: boolean;
  powered: boolean;
  lockedUntil: number;
}

interface CircuitBoard {
  tiles: CircuitTile[][];
  startRow: number;
  endRow: number;
  curR: number;
  curC: number;
  virusCharge: number; // 0..100
  poweredCount: number;
  solved: boolean;
}

interface VirusBolt {
  fromX: number;
  toX: number;
  y: number;
  t: number;
  color: string;
}

function generateSymmetricPuzzle(): {
  baseMasks: number[][];
  solvedPath: boolean[][];
  initialRots: number[][];
  startRow: number;
  endRow: number;
} {
  const startRow = 1 + Math.floor(Math.random() * (GRID_N - 2));
  const path: [number, number][] = [[startRow, 0]];
  const visited = Array.from({ length: GRID_N }, () => Array(GRID_N).fill(false));
  visited[startRow][0] = true;

  let r = startRow;
  let c = 0;
  // Build a guaranteed non-self-intersecting winding path from col 0 to col GRID_N-1
  let guard = 0;
  while (c < GRID_N - 1 && guard < 80) {
    guard++;
    const opts: [number, number][] = [];
    if (c + 1 < GRID_N && !visited[r][c + 1]) opts.push([r, c + 1]);
    if (r > 0 && !visited[r - 1][c] && c > 0) opts.push([r - 1, c]);
    if (r < GRID_N - 1 && !visited[r + 1][c] && c > 0) opts.push([r + 1, c]);
    if (opts.length === 0) break;
    // Slight preference to move right so puzzles stay snappy and crisp
    const pick =
      opts.length > 1 && Math.random() < 0.45
        ? opts[0]
        : opts[Math.floor(Math.random() * opts.length)];
    r = pick[0];
    c = pick[1];
    visited[r][c] = true;
    path.push([r, c]);
  }
  // Ensure we always reach right edge
  while (c < GRID_N - 1) {
    c++;
    visited[r][c] = true;
    path.push([r, c]);
  }
  const endRow = r;

  const baseMasks = Array.from({ length: GRID_N }, () => Array(GRID_N).fill(0));
  const solvedPath = Array.from({ length: GRID_N }, () => Array(GRID_N).fill(false));

  for (let i = 0; i < path.length; i++) {
    const [cr, cc] = path[i];
    solvedPath[cr][cc] = true;
    if (i === 0) baseMasks[cr][cc] |= DIR_LEFT; // input from left source
    if (i === path.length - 1) baseMasks[cr][cc] |= DIR_RIGHT; // output to right core
    if (i > 0) {
      const [pr, pc] = path[i - 1];
      if (pr < cr) baseMasks[cr][cc] |= DIR_UP;
      if (pr > cr) baseMasks[cr][cc] |= DIR_DOWN;
      if (pc < cc) baseMasks[cr][cc] |= DIR_LEFT;
      if (pc > cc) baseMasks[cr][cc] |= DIR_RIGHT;
    }
    if (i < path.length - 1) {
      const [nr, nc] = path[i + 1];
      if (nr < cr) baseMasks[cr][cc] |= DIR_UP;
      if (nr > cr) baseMasks[cr][cc] |= DIR_DOWN;
      if (nc < cc) baseMasks[cr][cc] |= DIR_LEFT;
      if (nc > cc) baseMasks[cr][cc] |= DIR_RIGHT;
    }
  }

  // Fill decoy tiles with realistic straight/elbow/T pipes
  const decoys = [
    DIR_LEFT | DIR_RIGHT,
    DIR_UP | DIR_DOWN,
    DIR_UP | DIR_RIGHT,
    DIR_RIGHT | DIR_DOWN,
    DIR_DOWN | DIR_LEFT,
    DIR_LEFT | DIR_UP,
    DIR_UP | DIR_RIGHT | DIR_DOWN,
    DIR_LEFT | DIR_RIGHT | DIR_DOWN,
  ];
  const initialRots = Array.from({ length: GRID_N }, () => Array(GRID_N).fill(0));

  for (let rr = 0; rr < GRID_N; rr++) {
    for (let cc = 0; cc < GRID_N; cc++) {
      if (!solvedPath[rr][cc]) {
        baseMasks[rr][cc] = decoys[Math.floor(Math.random() * decoys.length)];
        initialRots[rr][cc] = Math.floor(Math.random() * 4);
      } else {
        // Scramble 75% of path tiles so every puzzle starts unsolved and engaging
        initialRots[rr][cc] = Math.random() < 0.78 ? 1 + Math.floor(Math.random() * 3) : 0;
      }
    }
  }

  return { baseMasks, solvedPath, initialRots, startRow, endRow };
}

function createBoardFromSeed(
  seed: ReturnType<typeof generateSymmetricPuzzle>
): CircuitBoard {
  const tiles: CircuitTile[][] = [];
  for (let r = 0; r < GRID_N; r++) {
    const row: CircuitTile[] = [];
    for (let c = 0; c < GRID_N; c++) {
      row.push({
        baseMask: seed.baseMasks[r][c],
        rot: seed.initialRots[r][c],
        solvedPath: seed.solvedPath[r][c],
        powered: false,
        lockedUntil: 0,
      });
    }
    tiles.push(row);
  }
  const board: CircuitBoard = {
    tiles,
    startRow: seed.startRow,
    endRow: seed.endRow,
    curR: seed.startRow,
    curC: 0,
    virusCharge: 40,
    poweredCount: 0,
    solved: false,
  };
  evaluateCircuitPower(board);
  return board;
}

function evaluateCircuitPower(board: CircuitBoard): boolean {
  for (let r = 0; r < GRID_N; r++) {
    for (let c = 0; c < GRID_N; c++) {
      board.tiles[r][c].powered = false;
    }
  }

  const startMask = rotateMaskCW(
    board.tiles[board.startRow][0].baseMask,
    board.tiles[board.startRow][0].rot
  );
  let count = 0;
  let solved = false;

  if (startMask & DIR_LEFT) {
    const q: [number, number][] = [[board.startRow, 0]];
    board.tiles[board.startRow][0].powered = true;
    while (q.length > 0) {
      const [r, c] = q.shift()!;
      count++;
      const m = rotateMaskCW(board.tiles[r][c].baseMask, board.tiles[r][c].rot);
      if (r === board.endRow && c === GRID_N - 1 && (m & DIR_RIGHT)) {
        solved = true;
      }
      const neighbors: [number, number, number, number][] = [
        [r - 1, c, DIR_UP, DIR_DOWN],
        [r + 1, c, DIR_DOWN, DIR_UP],
        [r, c - 1, DIR_LEFT, DIR_RIGHT],
        [r, c + 1, DIR_RIGHT, DIR_LEFT],
      ];
      for (const [nr, nc, outBit, inBit] of neighbors) {
        if (nr < 0 || nr >= GRID_N || nc < 0 || nc >= GRID_N) continue;
        if (board.tiles[nr][nc].powered) continue;
        if (!(m & outBit)) continue;
        const nm = rotateMaskCW(board.tiles[nr][nc].baseMask, board.tiles[nr][nc].rot);
        if (nm & inBit) {
          board.tiles[nr][nc].powered = true;
          q.push([nr, nc]);
        }
      }
    }
  }

  board.poweredCount = count;
  board.solved = solved;
  return solved;
}

export const CircuitDuelArena: React.FC<CircuitDuelArenaProps> = ({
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

  const initialSeed = useRef(generateSymmetricPuzzle());
  const p1BoardRef = useRef<CircuitBoard>(createBoardFromSeed(initialSeed.current));
  const p2BoardRef = useRef<CircuitBoard>(createBoardFromSeed(initialSeed.current));
  const boltsRef = useRef<VirusBolt[]>([]);
  const energyRef = useRef(100);
  const roundPauseUntilRef = useRef(0);
  const aiStepAtRef = useRef(0);

  // Tricks & Cheats
  const firewallUntilRef = useRef(0);
  const bossFreezeUntilRef = useRef(0);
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

  const resetPuzzleRound = useCallback(() => {
    const seed = generateSymmetricPuzzle();
    p1BoardRef.current = createBoardFromSeed(seed);
    p2BoardRef.current = createBoardFromSeed(seed);
    boltsRef.current = [];
    firewallUntilRef.current = 0;
    bossFreezeUntilRef.current = 0;
    nextCheatAtRef.current = performance.now() + 7200;
    aiStepAtRef.current = performance.now() + 800;
  }, []);

  const finishMatch = useCallback(
    (playerWon: boolean) => {
      playStateRef.current = 'gameover';
      setPlayState('gameover');
      const isBoss = modeRef.current === 'cpu' && difficultyRef.current === 'iigor';
      if (modeRef.current === 'local2p') {
        setWinnerText(playerWon ? 'ПОБЕДИЛ ИГРОК 1!' : 'ПОБЕДИЛ ИГРОК 2!');
      } else if (playerWon) {
        setWinnerText(isBoss ? 'СЕТЬ И-И-ГОРЯ ВЗЛОМАНА!' : 'ПОБЕДА В ХАКЕР-СЕТКЕ!');
      } else {
        setWinnerText(isBoss ? 'И-И-ГОРЬ ЗАМКНУЛ ЯДРО ПЕРВЫМ!' : 'СОПЕРНИК ВЗЛОМАЛ СЕТЬ!');
      }
      if (playerWon) {
        soundEngine.playVictory();
        if (isBoss) soundEngine.speakRussian('Мой фаервол пал! Ты хакер высшего ранга!');
      } else {
        soundEngine.playGameOver();
        if (isBoss) soundEngine.speakRussian('Цепь замкнута! Сеть принадлежит И-И-горю!');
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

  const awardCircuitWin = useCallback(
    (who: 1 | 2) => {
      if (playStateRef.current !== 'playing') return;
      if (who === 1) {
        scoresRef.current.p1 += 1;
        soundEngine.playScore(true);
        flashCallout(
          modeRef.current === 'local2p' ? '⚡ ИГРОК 1 ЗАМКНУЛ ЦЕПЬ! +1' : '⚡ ЦЕПЬ ЗАМКНУТА! +1'
        );
      } else {
        scoresRef.current.p2 += 1;
        soundEngine.playScore(false);
        flashCallout(
          modeRef.current === 'local2p' ? '⚡ ИГРОК 2 ЗАМКНУЛ ЦЕПЬ! +1' : '⚡ СОПЕРНИК ЗАМКНУЛ ЦЕПЬ!'
        );
      }
      setScores({ ...scoresRef.current });
      if (scoresRef.current.p1 >= winScoreRef.current) finishMatch(true);
      else if (scoresRef.current.p2 >= winScoreRef.current) finishMatch(false);
      else {
        roundPauseUntilRef.current = performance.now() + 950;
        window.setTimeout(() => {
          if (playStateRef.current === 'playing') resetPuzzleRound();
        }, 850);
      }
    },
    [finishMatch, flashCallout, resetPuzzleRound]
  );

  const rotateTile = useCallback(
    (who: 1 | 2, r: number, c: number) => {
      if (playStateRef.current !== 'playing' || performance.now() < roundPauseUntilRef.current) {
        return;
      }
      const board = who === 1 ? p1BoardRef.current : p2BoardRef.current;
      const tile = board.tiles[r]?.[c];
      if (!tile) return;
      if (performance.now() < tile.lockedUntil) {
        soundEngine.playWallBounce();
        return;
      }
      const prevPowered = board.poweredCount;
      tile.rot = (tile.rot + 1) % 4;
      const solved = evaluateCircuitPower(board);
      if (board.poweredCount > prevPowered) {
        board.virusCharge = Math.min(100, board.virusCharge + 18);
      }
      soundEngine.playPaddleHit(1, solved);
      if (solved) {
        awardCircuitWin(who);
      }
    },
    [awardCircuitWin]
  );

  const fireVirusPulse = useCallback(
    (who: 1 | 2, force = false, scrambleCount = 2) => {
      if (playStateRef.current !== 'playing') return;
      const me = who === 1 ? p1BoardRef.current : p2BoardRef.current;
      const opp = who === 1 ? p2BoardRef.current : p1BoardRef.current;
      if (!force && me.virusCharge < 100) {
        flashCallout('ЗАРЯДИ ВИРУС-ИМПУЛЬС ДО 100%!');
        return;
      }
      if (!force) me.virusCharge = 0;

      const now = performance.now();
      if (who === 2 && now < firewallUntilRef.current) {
        soundEngine.playTrickSfx('shield');
        flashCallout('🛡 ФАЕРВОЛ ЗАБЛОКИРОВАЛ ВИРУС!');
        return;
      }

      // Scramble rival path tiles + freeze 1 node!
      const candidates: [number, number][] = [];
      for (let r = 0; r < GRID_N; r++) {
        for (let c = 0; c < GRID_N; c++) {
          if (opp.tiles[r][c].solvedPath) candidates.push([r, c]);
        }
      }
      for (let k = 0; k < scrambleCount && candidates.length > 0; k++) {
        const idx = Math.floor(Math.random() * candidates.length);
        const [tr, tc] = candidates.splice(idx, 1)[0];
        opp.tiles[tr][tc].rot = (opp.tiles[tr][tc].rot + 1 + Math.floor(Math.random() * 2)) % 4;
        if (k === 0) opp.tiles[tr][tc].lockedUntil = now + 2800;
      }
      evaluateCircuitPower(opp);
      boltsRef.current.push({
        fromX: who === 1 ? P1_X + BOARD_PX : P2_X,
        toX: who === 1 ? P2_X : P1_X + BOARD_PX,
        y: BOARD_Y + BOARD_PX * 0.5,
        t: 0,
        color: who === 1 ? '#fbbf24' : '#f43f5e',
      });
      soundEngine.playTrickSfx('intercept');
      flashCallout(
        who === 1 ? '⚡ ВИРУС-ИМПУЛЬС СБИЛ УЗЛЫ СОПЕРНИКА!' : '💥 ВИРУС-АТАКА ПО ТВОЕЙ СЕТИ!'
      );
    },
    [flashCallout]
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
        // Auto-align 2 wrong tiles on P1's solved path!
        const b = p1BoardRef.current;
        let fixed = 0;
        for (let r = 0; r < GRID_N && fixed < 2; r++) {
          for (let c = 0; c < GRID_N && fixed < 2; c++) {
            const tile = b.tiles[r][c];
            if (tile.solvedPath && tile.rot !== 0) {
              tile.rot = 0;
              tile.lockedUntil = 0;
              fixed++;
            }
          }
        }
        soundEngine.playTrickSfx('smash');
        flashCallout('⚡ АВТО-СБОРКА +2 УЗЛА!', true);
        if (evaluateCircuitPower(b)) awardCircuitWin(1);
      } else if (slot === 2) {
        firewallUntilRef.current = now + 6000;
        soundEngine.playTrickSfx('shield');
        flashCallout('🛡 ФАЕРВОЛ ОТ ВИРУСОВ! (6с)', true);
      } else if (slot === 3) {
        bossFreezeUntilRef.current = now + 4200;
        soundEngine.playTrickSfx('freeze');
        flashCallout('❄ СЕТЬ И-И-ГОРЯ ЗАМОРОЖЕНА! (4.2с)', true);
      } else {
        fireVirusPulse(1, true, 4);
        flashCallout('💥 ВИРУС-ШТОРМ! СБИТО 4 УЗЛА БОССА!', true);
      }
    },
    [awardCircuitWin, fireVirusPulse, flashCallout, isIgorMode]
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
    resetPuzzleRound();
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
            soundEngine.speakRussian('Соедини узлы быстрее И-И-горя! Вирус на взводе!');
          }
        }, 600);
      }, 600);
    }, 600);
  }, [onRematchStart, resetPuzzleRound]);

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
    resetPuzzleRound();
  }, [resetPuzzleRound]);

  const handleCanvasClick = useCallback(
    (clientX: number, clientY: number) => {
      if (playStateRef.current !== 'playing') return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * W;
      const y = ((clientY - rect.top) / rect.height) * H;
      const c = Math.floor((x - P1_X) / TILE);
      const r = Math.floor((y - BOARD_Y) / TILE);
      if (r >= 0 && r < GRID_N && c >= 0 && c < GRID_N) {
        p1BoardRef.current.curR = r;
        p1BoardRef.current.curC = c;
        rotateTile(1, r, c);
      }
    },
    [rotateTile]
  );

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

      const is2p = modeRef.current === 'local2p';
      const b1 = p1BoardRef.current;
      if (e.code === 'KeyW' || (!is2p && e.code === 'ArrowUp')) {
        b1.curR = (b1.curR + GRID_N - 1) % GRID_N;
      } else if (e.code === 'KeyS' || (!is2p && e.code === 'ArrowDown')) {
        b1.curR = (b1.curR + 1) % GRID_N;
      } else if (e.code === 'KeyA' || (!is2p && e.code === 'ArrowLeft')) {
        b1.curC = (b1.curC + GRID_N - 1) % GRID_N;
      } else if (e.code === 'KeyD' || (!is2p && e.code === 'ArrowRight')) {
        b1.curC = (b1.curC + 1) % GRID_N;
      } else if (e.code === 'Space') {
        rotateTile(1, b1.curR, b1.curC);
      } else if (e.code === 'ShiftLeft' || e.code === 'KeyE') {
        fireVirusPulse(1);
      }

      if (is2p) {
        const b2 = p2BoardRef.current;
        if (e.code === 'ArrowUp') b2.curR = (b2.curR + GRID_N - 1) % GRID_N;
        else if (e.code === 'ArrowDown') b2.curR = (b2.curR + 1) % GRID_N;
        else if (e.code === 'ArrowLeft') b2.curC = (b2.curC + GRID_N - 1) % GRID_N;
        else if (e.code === 'ArrowRight') b2.curC = (b2.curC + 1) % GRID_N;
        else if (e.code === 'Enter' || e.code === 'NumpadEnter') rotateTile(2, b2.curR, b2.curC);
        else if (e.code === 'ShiftRight' || e.code === 'ControlRight') fireVirusPulse(2);
      }

      if (isIgorMode) {
        if (e.code === 'Digit1') triggerTrick(1);
        if (e.code === 'Digit2') triggerTrick(2);
        if (e.code === 'Digit3') triggerTrick(3);
        if (e.code === 'Digit4') triggerTrick(4);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exitFullscreen, fireVirusPulse, isIgorMode, rotateTile, startMatch, toggleFullscreen, togglePause, triggerTrick]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();

    const drawBoard = (
      board: CircuitBoard,
      bx: number,
      label: string,
      accent: string,
      curTheme: VisualTheme,
      now: number,
      frozen: boolean
    ) => {
      ctx.save();
      ctx.fillStyle = curTheme === 'atari' ? '#070c08' : 'rgba(6, 12, 26, 0.88)';
      ctx.fillRect(bx, BOARD_Y, BOARD_PX, BOARD_PX);

      // Source & Target Core indicators
      const srcY = BOARD_Y + board.startRow * TILE + TILE / 2;
      const endY = BOARD_Y + board.endRow * TILE + TILE / 2;
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(bx - 16, srcY - 12, 16, 24);
      ctx.fillStyle = board.solved ? '#4ade80' : '#f43f5e';
      ctx.fillRect(bx + BOARD_PX, endY - 12, 16, 24);

      for (let r = 0; r < GRID_N; r++) {
        for (let c = 0; c < GRID_N; c++) {
          const tile = board.tiles[r][c];
          const tx = bx + c * TILE;
          const ty = BOARD_Y + r * TILE;
          const cx = tx + TILE / 2;
          const cy = ty + TILE / 2;
          const locked = now < tile.lockedUntil;

          ctx.fillStyle = locked
            ? 'rgba(244, 63, 94, 0.25)'
            : tile.powered
            ? curTheme === 'atari'
              ? 'rgba(251, 191, 36, 0.14)'
              : 'rgba(56, 189, 248, 0.14)'
            : 'rgba(15, 23, 42, 0.65)';
          ctx.fillRect(tx + 2, ty + 2, TILE - 4, TILE - 4);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
          ctx.lineWidth = 1;
          ctx.strokeRect(tx + 2, ty + 2, TILE - 4, TILE - 4);

          // Draw circuit traces
          const mask = rotateMaskCW(tile.baseMask, tile.rot);
          ctx.strokeStyle = locked
            ? '#f43f5e'
            : tile.powered
            ? curTheme === 'atari'
              ? '#fde047'
              : '#38bdf8'
            : '#475569';
          ctx.lineWidth = tile.powered ? 8 : 6;
          ctx.lineCap = 'round';
          ctx.shadowColor = tile.powered ? ctx.strokeStyle : 'transparent';
          ctx.shadowBlur = curTheme === 'atari' || !tile.powered ? 0 : 12;

          ctx.beginPath();
          if (mask & DIR_UP) {
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx, ty + 2);
          }
          if (mask & DIR_RIGHT) {
            ctx.moveTo(cx, cy);
            ctx.lineTo(tx + TILE - 2, cy);
          }
          if (mask & DIR_DOWN) {
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx, ty + TILE - 2);
          }
          if (mask & DIR_LEFT) {
            ctx.moveTo(cx, cy);
            ctx.lineTo(tx + 2, cy);
          }
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Center node dot
          ctx.fillStyle = tile.powered ? '#ffffff' : '#64748b';
          ctx.beginPath();
          ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
          ctx.fill();

          // Cursor highlight
          if (r === board.curR && c === board.curC) {
            ctx.strokeStyle = accent;
            ctx.lineWidth = 3;
            ctx.strokeRect(tx + 3, ty + 3, TILE - 6, TILE - 6);
          }
        }
      }

      if (frozen) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.fillRect(bx, BOARD_Y, BOARD_PX, BOARD_PX);
      }

      // Frame & Labels
      ctx.strokeStyle = frozen ? '#38bdf8' : accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(bx - 1, BOARD_Y - 1, BOARD_PX + 2, BOARD_PX + 2);

      ctx.fillStyle = accent;
      ctx.font = '800 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, bx, BOARD_Y - 14);

      // Virus charge bar
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(bx + BOARD_PX - 150, BOARD_Y - 24, 150, 12);
      ctx.fillStyle = board.virusCharge >= 100 ? '#f43f5e' : '#a855f7';
      ctx.fillRect(bx + BOARD_PX - 149, BOARD_Y - 23, (148 * board.virusCharge) / 100, 10);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        board.virusCharge >= 100 ? 'VIRUS READY [SHIFT]' : `VIRUS ${Math.round(board.virusCharge)}%`,
        bx + BOARD_PX,
        BOARD_Y - 28
      );
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const curTheme = themeRef.current;
      const curDesign = modernDesignRef.current;
      const playing = playStateRef.current === 'playing';
      const paused = now < roundPauseUntilRef.current;

      if (playing && !paused) {
        // Boss cheats
        if (modeRef.current === 'cpu' && difficultyRef.current === 'iigor') {
          energyRef.current = Math.min(100, energyRef.current + dt * 8);
          if (Math.floor(now / 150) !== Math.floor((now - dt * 1000) / 150)) {
            setTrickEnergy(Math.round(energyRef.current));
          }
          if (now >= nextCheatAtRef.current) {
            nextCheatAtRef.current = now + 9000 + Math.random() * 4000;
            soundEngine.playTrickSfx('cheat');
            fireVirusPulse(2, true, 2);
          }
        }

        // Smart Solver AI on right board
        if (modeRef.current === 'cpu' && now >= bossFreezeUntilRef.current && now >= aiStepAtRef.current) {
          const b2 = p2BoardRef.current;
          // Find first unsolved path tile from left to right
          let target: [number, number] | null = null;
          outer: for (let c = 0; c < GRID_N; c++) {
            for (let r = 0; r < GRID_N; r++) {
              const t = b2.tiles[r][c];
              if (t.solvedPath && t.rot !== 0 && now >= t.lockedUntil) {
                target = [r, c];
                break outer;
              }
            }
          }
          if (target) {
            b2.curR = target[0];
            b2.curC = target[1];
            rotateTile(2, target[0], target[1]);
          }
          if (b2.virusCharge >= 100 && difficultyRef.current !== 'easy') {
            fireVirusPulse(2);
          }
          const aiDelay =
            difficultyRef.current === 'easy'
              ? 1350
              : difficultyRef.current === 'pro'
              ? 880
              : difficultyRef.current === 'master'
              ? 640
              : 580;
          aiStepAtRef.current = now + aiDelay + Math.random() * 240;
        }
      }

      // Bolts
      for (let i = boltsRef.current.length - 1; i >= 0; i--) {
        boltsRef.current[i].t += dt * 2.8;
        if (boltsRef.current[i].t >= 1) boltsRef.current.splice(i, 1);
      }

      // Render backdrop
      if (curTheme === 'atari') {
        ctx.fillStyle = '#070a07';
        ctx.fillRect(0, 0, W, H);
      } else if (curTheme === 'nano' && nanoArtImgRef.current) {
        ctx.drawImage(nanoArtImgRef.current, 0, 0, W, H);
        ctx.fillStyle = 'rgba(5, 8, 18, 0.42)';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, curDesign, modeRef.current === 'cpu' && difficultyRef.current === 'iigor', now, false);
      }

      // Top Scoreboard
      ctx.save();
      ctx.fillStyle = curTheme === 'atari' ? '#fbbf24' : '#f8fafc';
      ctx.font = '900 30px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${scoresRef.current.p1}  :  ${scoresRef.current.p2}`, W / 2, 42);
      ctx.restore();

      // Twin Boards
      drawBoard(
        p1BoardRef.current,
        P1_X,
        modeRef.current === 'local2p' ? 'P1' : playerNameRef.current.slice(0, 10),
        curTheme === 'atari' ? '#fbbf24' : curDesign.leftPaddleColor,
        curTheme,
        now,
        false
      );
      drawBoard(
        p2BoardRef.current,
        P2_X,
        modeRef.current === 'local2p'
          ? 'P2'
          : difficultyRef.current === 'iigor'
          ? 'БОСС И-И-ГОРЬ'
          : 'CPU',
        curTheme === 'atari' ? '#38bdf8' : curDesign.rightPaddleColor,
        curTheme,
        now,
        now < bossFreezeUntilRef.current
      );

      // Virus bolts
      for (const b of boltsRef.current) {
        const cx = b.fromX + (b.toX - b.fromX) * b.t;
        ctx.save();
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 4;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(b.fromX, b.y);
        ctx.lineTo((b.fromX + cx) / 2, b.y - 36);
        ctx.lineTo(cx, b.y);
        ctx.stroke();
        ctx.restore();
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [fireVirusPulse, rotateTile]);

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
                  {isIgorMode ? 'ХАКЕР-СЕТКА · БОСС И-И-ГОРЬ' : 'ГОНКА ХАКЕР-СЕТКА'}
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
              onClick={(e) => handleCanvasClick(e.clientX, e.clientY)}
            >
              <canvas
                ref={canvasRef}
                width={W}
                height={H}
                className="w-full h-full block cursor-pointer"
                aria-label="Гонка Хакер-Сетка"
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
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center bg-black/72 p-6 text-center gap-4"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="text-2xl sm:text-3xl font-black text-amber-300">
                    {isIgorMode ? 'ХАКЕР-СЕТКА И-И-ГОРЯ' : 'ГОНКА ХАКЕР-СЕТКА'}
                  </div>
                  <p className="max-w-lg text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {mode === 'local2p'
                      ? `Два соседних кибер-поля 6×6 до ${winScore} взломов! P1 (Клик / WASD + Пробел поворот + Shift вирус) против P2 (Стрелки + Enter + Прав. Shift)!`
                      : isIgorMode
                      ? `Замкни цепь от зелёного входа к красному ядру ${winScore} раз быстрее И-И-горя! Кликай по узлам (или WASD+Пробел), бей вирусом (Shift) и финтами 1–4!`
                      : `Соедини энергоцепь быстрее соперника до ${winScore} побед! Кликай мышью по левому полю (или WASD + Пробел) и запускай вирус-импульс на Shift!`}
                  </p>
                  <button
                    type="button"
                    onClick={startMatch}
                    className="px-6 py-2.5 text-sm font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14100b] cursor-pointer"
                  >
                    Начать взлом
                  </button>
                </div>
              )}
              {playState === 'paused' && (
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center bg-black/72 gap-4"
                  onClick={(e) => e.stopPropagation()}
                >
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
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center bg-black/78 p-6 text-center gap-4"
                  onClick={(e) => e.stopPropagation()}
                >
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

          {/* Mobile Virus Button */}
          <div className="flex sm:hidden items-center justify-center gap-2 shrink-0">
            <button
              type="button"
              {...makeTapButtonProps(() => fireVirusPulse(1))}
              className="px-5 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-bold"
            >
              ⚡ Вирус-импульс
            </button>
          </div>

          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2 shrink-0">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-amber-300 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Финты Хакер-Сетки (1–4)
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
                  1 · Авто +2 (35%)
                </button>
                <button
                  type="button"
                  onClick={() => triggerTrick(2)}
                  className="px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5" />
                  2 · Фаервол (30%)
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
                  4 · Вирус x4 (40%)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
