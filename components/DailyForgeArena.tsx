import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  Heart,
  LogOut,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  blurActiveButton,
  isTextInputFocused,
  makeHoldButtonProps,
  makeTapButtonProps,
} from '../game/controlHelpers';
import { drawModernCourtBackground } from '../game/modernCourtRenderer';
import { soundEngine } from '../game/soundEngine';
import { useLanguage } from '../services/i18n';
import {
  CpuDifficulty,
  ForgedGameSpec,
  ModernDesignConfig,
  PlayState,
  VisualTheme,
} from '../types';
import { InGameAvatarThumb } from './PlayerAvatar';

interface DailyForgeArenaProps {
  spec: ForgedGameSpec;
  mode: 'cpu' | 'local2p';
  theme: VisualTheme;
  modernDesign: ModernDesignConfig;
  crtScanlines: boolean;
  winScore: number;
  cpuDifficulty: CpuDifficulty;
  playerName?: string;
  isFavorite?: boolean;
  onToggleFavorite?: (gameId: string) => void;
  onExitGame?: () => void;
  onRematchStart?: () => void;
  onRegenerateModernDesign?: () => void;
  onRecordResult?: (payload: {
    mode: 'cpu' | 'local2p';
    cpuDifficulty: CpuDifficulty;
    won: boolean;
    maxRally: number;
    playerScore: number;
    opponentScore: number;
  }) => void;
}

const W = 960;
const H = 570;

interface Fighter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  maxHp: number;
  fireCd: number;
  abilityCd: number;
  shieldTimer: number;
  powerTimer: number;
  freezeTimer: number;
  dashTimer: number;
  trail: Array<{ x: number; y: number }>;
  onGround: boolean;
}

interface Projectile {
  owner: 1 | 2 | 0; // 0 = enemy swarm turret shot
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  bouncesLeft: number;
  life: number;
  damage: number;
  color: string;
  bentByGravity?: boolean;
  spin?: number;
  trail: Array<{ x: number; y: number }>;
}

interface BallEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  lastTouch: 1 | 2 | 0;
  fire: boolean;
  rally: number;
  trail: Array<{ x: number; y: number }>;
}

interface HazardEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  kind: 'well' | 'mine' | 'portalA' | 'portalB' | 'mirror' | 'drone' | 'laser_gate';
  subkind?: 'chaser' | 'bomber' | 'turret';
  hp?: number;
  maxHp?: number;
  fireCd?: number;
}

interface PickupEntity {
  x: number;
  y: number;
  r: number;
  kind: 'overdrive' | 'shield' | 'heal' | 'nitro' | 'core';
  life: number;
  pulse: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface GridBoard {
  cells: number[]; // 0 empty, 1 target, 2 captured, 3 glitch lock, 4 gold x2, 5 bomb chain
  cursor: number; // 0..24
  progress: number;
  combo: number;
  lastHitAt: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function isSafeExternalUrl(uri: string): boolean {
  try {
    const u = new URL(uri);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function createGridBoard(seedOffset: number): GridBoard {
  const cells = Array.from({ length: 25 }, () => 0);
  const picks = [2, 6, 8, 12, 16, 18, 22];
  for (let i = 0; i < picks.length; i++) {
    const idx = (picks[i] + seedOffset) % 25;
    cells[idx] = i === 3 ? 4 : i === 5 ? 5 : 1;
  }
  return { cells, cursor: 12, progress: 0, combo: 0, lastHitAt: 0 };
}

function getHexVertices(cx: number, cy: number, rx: number, ry: number): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 6; i++) {
    const ang = (Math.PI / 3) * i;
    pts.push({ x: cx + Math.cos(ang) * rx, y: cy + Math.sin(ang) * ry });
  }
  return pts;
}

export const DailyForgeArena: React.FC<DailyForgeArenaProps> = ({
  spec,
  mode,
  theme,
  modernDesign,
  crtScanlines,
  winScore,
  cpuDifficulty,
  playerName = 'Игрок 1',
  isFavorite = false,
  onToggleFavorite,
  onExitGame,
  onRematchStart,
  onRegenerateModernDesign,
  onRecordResult,
}) => {
  const { isEn } = useLanguage();
  const isAtari = theme === 'atari';
  const isIgorMode = mode === 'cpu' && cpuDifficulty === 'iigor';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const exitFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else if (stageRef.current?.requestFullscreen) {
      void stageRef.current.requestFullscreen().catch(() => {});
    }
  }, []);

  const [playState, setPlayState] = useState<PlayState>('idle');
  const [scores, setScores] = useState({ p1: 0, p2: 0 });
  const [energy, setEnergy] = useState(50);
  const [countdownText, setCountdownText] = useState('');
  const [callout, setCallout] = useState('');
  const [winnerTitle, setWinnerTitle] = useState('');

  const specRef = useRef(spec);
  specRef.current = spec;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const designRef = useRef(modernDesign);
  designRef.current = modernDesign;
  const winScoreRef = useRef(winScore);
  winScoreRef.current = winScore;
  const difficultyRef = useRef(cpuDifficulty);
  difficultyRef.current = cpuDifficulty;
  const isEnRef = useRef(isEn);
  isEnRef.current = isEn;
  const playStateRef = useRef<PlayState>('idle');
  const scoresRef = useRef({ p1: 0, p2: 0 });
  const energyRef = useRef(50);

  const keysRef = useRef<Record<string, boolean>>({});
  const mouseRef = useRef({ x: W * 0.7, y: H * 0.5, down: false });
  const nanoImgRef = useRef<HTMLImageElement | null>(null);

  const p1Ref = useRef<Fighter>({
    x: 190,
    y: H / 2,
    vx: 0,
    vy: 0,
    angle: 0,
    hp: 100,
    maxHp: 100,
    fireCd: 0,
    abilityCd: 0,
    shieldTimer: 0,
    powerTimer: 0,
    freezeTimer: 0,
    dashTimer: 0,
    trail: [],
    onGround: true,
  });

  const p2Ref = useRef<Fighter>({
    x: W - 190,
    y: H / 2,
    vx: 0,
    vy: 0,
    angle: Math.PI,
    hp: 100,
    maxHp: 100,
    fireCd: 0,
    abilityCd: 0,
    shieldTimer: 0,
    powerTimer: 0,
    freezeTimer: 0,
    dashTimer: 0,
    trail: [],
    onGround: true,
  });

  const ballRef = useRef<BallEntity>({
    x: W / 2,
    y: H / 2,
    vx: 260,
    vy: -140,
    r: 14,
    lastTouch: 0,
    fire: false,
    rally: 0,
    trail: [],
  });

  const projectilesRef = useRef<Projectile[]>([]);
  const hazardsRef = useRef<HazardEntity[]>([]);
  const pickupsRef = useRef<PickupEntity[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const ringRRef = useRef(265);
  const windRef = useRef(0);
  const slowMoTimerRef = useRef(0);
  const bossCheatCdRef = useRef(5.5);
  const roundTimerRef = useRef(0);
  const roundPauseRef = useRef(0);
  const shakeRef = useRef(0);
  const gridP1Ref = useRef<GridBoard>(createGridBoard(0));
  const gridP2Ref = useRef<GridBoard>(createGridBoard(3));
  const aiGridTimerRef = useRef(0.55);
  const swarmSpawnRef = useRef(1.2);
  const swarmWaveRef = useRef(1);
  const swarmPointsRef = useRef({ p1: 0, p2: 0 });
  const pickupSpawnCdRef = useRef(3.2);
  const bonusRingRef = useRef({ x: W / 2, y: 175, r: 34, cooldown: 0 });
  const calloutTimerRef = useRef<number | null>(null);

  const titleText = isEn ? spec.titleEn : spec.titleRu;
  const rulesText = isEn ? spec.rulesEn : spec.rulesRu;
  const controlsText = isEn ? spec.controlsEn : spec.controlsRu;
  const abilityLabel = isEn ? spec.specialAbilityNameEn : spec.specialAbilityNameRu;
  const hookText = isEn ? spec.genreHookEn : spec.genreHookRu;
  const summaryText = isEn ? spec.searchSummaryEn : spec.searchSummaryRu;

  useEffect(() => {
    if (theme === 'nano' && modernDesign.artworkUrl) {
      const img = new Image();
      img.src = modernDesign.artworkUrl;
      img.onload = () => {
        nanoImgRef.current = img;
      };
    } else {
      nanoImgRef.current = null;
    }
  }, [theme, modernDesign.artworkUrl]);

  const flashCallout = useCallback((msg: string, duration = 2000) => {
    setCallout(msg);
    if (calloutTimerRef.current) window.clearTimeout(calloutTimerRef.current);
    calloutTimerRef.current = window.setTimeout(() => setCallout(''), duration);
  }, []);

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 16) => {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 210;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: 2.5 + Math.random() * 3.5,
        color,
      });
    }
  }, []);

  const resetRound = useCallback(() => {
    const s = specRef.current;
    const isGravitySport = s.archetype === 'ball_sport' && s.gravity >= 0.45;
    const startY = isGravitySport ? H - 78 : H / 2;

    p1Ref.current = {
      x: s.archetype === 'trail_racer' ? 210 : 180,
      y: startY,
      vx: s.archetype === 'trail_racer' ? 190 : 0,
      vy: 0,
      angle: 0,
      hp: 100,
      maxHp: 100,
      fireCd: 0.2,
      abilityCd: 0,
      shieldTimer: 0.8,
      powerTimer: 0,
      freezeTimer: 0,
      dashTimer: 0,
      trail: [],
      onGround: true,
    };

    p2Ref.current = {
      x: s.archetype === 'trail_racer' ? W - 210 : W - 180,
      y: startY,
      vx: s.archetype === 'trail_racer' ? -190 : 0,
      vy: 0,
      angle: Math.PI,
      hp: 100,
      maxHp: 100,
      fireCd: 0.35,
      abilityCd: 0,
      shieldTimer: 0.8,
      powerTimer: 0,
      freezeTimer: 0,
      dashTimer: 0,
      trail: [],
      onGround: true,
    };

    ballRef.current = {
      x: W / 2,
      y: isGravitySport ? 160 : H / 2,
      vx: (Math.random() < 0.5 ? -1 : 1) * (230 * s.speedScale),
      vy: isGravitySport ? -120 : (Math.random() - 0.5) * 180,
      r: 14,
      lastTouch: 0,
      fire: false,
      rally: 0,
      trail: [],
    };

    projectilesRef.current = [];
    particlesRef.current = [];
    pickupsRef.current = [];
    ringRRef.current = 262;
    windRef.current = (Math.random() - 0.5) * 165 * s.hazardIntensity;
    slowMoTimerRef.current = 0;
    roundTimerRef.current = 0;
    roundPauseRef.current = 0;
    bossCheatCdRef.current = 5.2;
    swarmSpawnRef.current = 0.8;
    swarmWaveRef.current = 1;
    swarmPointsRef.current = { p1: 0, p2: 0 };
    pickupSpawnCdRef.current = 2.8;
    bonusRingRef.current = { x: W / 2, y: isGravitySport ? 170 : H / 2, r: 34, cooldown: 0 };

    // Seed nitro boost pads immediately for trail_racer
    if (s.archetype === 'trail_racer') {
      pickupsRef.current.push(
        { x: W * 0.5, y: H * 0.28, r: 18, kind: 'nitro', life: 99, pulse: 0 },
        { x: W * 0.5, y: H * 0.72, r: 18, kind: 'nitro', life: 99, pulse: 1.5 },
        { x: W * 0.34, y: H * 0.5, r: 16, kind: 'shield', life: 99, pulse: 0.7 },
        { x: W * 0.66, y: H * 0.5, r: 16, kind: 'shield', life: 99, pulse: 2.2 }
      );
    }

    // Seed hazards based on spec.hazardType
    const hazards: HazardEntity[] = [];
    if (s.hazardType === 'black_holes' || s.archetype === 'gravity_sling') {
      hazards.push({ x: W / 2, y: H * 0.34, vx: 0, vy: 28, r: 30, angle: 0, kind: 'well' });
      hazards.push({ x: W / 2, y: H * 0.66, vx: 0, vy: -28, r: 26, angle: Math.PI, kind: 'well' });
    } else if (s.hazardType === 'portals') {
      hazards.push({ x: W / 2, y: 120, vx: 0, vy: 0, r: 26, angle: 0, kind: 'portalA' });
      hazards.push({ x: W / 2, y: H - 120, vx: 0, vy: 0, r: 26, angle: 0, kind: 'portalB' });
    } else if (s.hazardType === 'moving_mirrors') {
      hazards.push({ x: W / 2, y: H * 0.34, vx: 0, vy: 58, r: 38, angle: 0.4, kind: 'mirror' });
      hazards.push({ x: W / 2, y: H * 0.66, vx: 0, vy: -58, r: 38, angle: -0.4, kind: 'mirror' });
    } else if (s.hazardType === 'laser_gates') {
      hazards.push({ x: W / 2, y: H * 0.32, vx: 0, vy: 0, r: 78, angle: 0, kind: 'laser_gate' });
      hazards.push({ x: W / 2, y: H * 0.68, vx: 0, vy: 0, r: 78, angle: Math.PI, kind: 'laser_gate' });
    } else if (s.hazardType === 'mines') {
      for (let i = 0; i < 4; i++) {
        hazards.push({
          x: W * 0.35 + (i % 2) * (W * 0.3),
          y: 150 + Math.floor(i / 2) * 260,
          vx: (i % 2 === 0 ? 1 : -1) * 28,
          vy: (i < 2 ? 1 : -1) * 24,
          r: 16,
          angle: 0,
          kind: 'mine',
        });
      }
    }
    hazardsRef.current = hazards;

    const seed = Math.floor(Math.random() * 25);
    gridP1Ref.current = createGridBoard(seed);
    gridP2Ref.current = createGridBoard(seed);
    aiGridTimerRef.current = 0.58;
  }, []);

  // Reset to idle whenever spec changes (switching between daily forged games)
  useEffect(() => {
    playStateRef.current = 'idle';
    setPlayState('idle');
    scoresRef.current = { p1: 0, p2: 0 };
    setScores({ p1: 0, p2: 0 });
    energyRef.current = 50;
    setEnergy(50);
    setWinnerTitle('');
    setCallout('');
    resetRound();
  }, [spec.id, resetRound]);

  const finishMatch = useCallback(
    (winner: 1 | 2) => {
      playStateRef.current = 'gameover';
      setPlayState('gameover');
      const s = specRef.current;
      const en = isEnRef.current;
      const igor = modeRef.current === 'cpu' && difficultyRef.current === 'iigor';
      const p1Won = winner === 1;

      if (modeRef.current === 'local2p') {
        setWinnerTitle(
          p1Won
            ? en
              ? 'PLAYER 1 WINS!'
              : 'ПОБЕДА ИГРОКА 1!'
            : en
              ? 'PLAYER 2 WINS!'
              : 'ПОБЕДА ИГРОКА 2!'
        );
      } else if (p1Won) {
        setWinnerTitle(en ? `VICTORY · ${s.titleEn.toUpperCase()}!` : `ПОБЕДА · ${s.titleRu.toUpperCase()}!`);
        if (igor) soundEngine.speakRussian(en ? s.bossLoseEn : s.bossLoseRu);
      } else {
        setWinnerTitle(
          igor
            ? en
              ? 'BOSS I-I-GOR CONQUERED THE DAILY GAME!'
              : 'И-И-ГОРЬ ЗАБРАЛ ИГРУ ДНЯ!'
            : en
              ? 'DEFEAT IN THE ARENA!'
              : 'ПОРАЖЕНИЕ НА АРЕНЕ!'
        );
        if (igor) soundEngine.speakRussian(en ? s.bossWinEn : s.bossWinRu);
      }

      if (p1Won) soundEngine.playVictory();
      else soundEngine.playGameOver();

      onRecordResult?.({
        won: p1Won,
        maxRally: Math.max(scoresRef.current.p1, scoresRef.current.p2),
        playerScore: scoresRef.current.p1,
        opponentScore: scoresRef.current.p2,
        cpuDifficulty: difficultyRef.current,
        mode: modeRef.current,
      });
    },
    [onRecordResult]
  );

  const awardPoint = useCallback(
    (scorer: 1 | 2, reasonRu: string, reasonEn: string) => {
      if (playStateRef.current !== 'playing' || roundPauseRef.current > 0) return;
      const next = {
        p1: scoresRef.current.p1 + (scorer === 1 ? 1 : 0),
        p2: scoresRef.current.p2 + (scorer === 2 ? 1 : 0),
      };
      scoresRef.current = next;
      setScores(next);
      soundEngine.playScore(scorer === 1);
      shakeRef.current = 12;
      flashCallout(isEnRef.current ? reasonEn : reasonRu, 1600);

      if (next.p1 >= winScoreRef.current) {
        finishMatch(1);
      } else if (next.p2 >= winScoreRef.current) {
        finishMatch(2);
      } else {
        roundPauseRef.current = 1.05;
      }
    },
    [finishMatch, flashCallout]
  );

  const fireProjectile = useCallback(
    (owner: 1 | 2) => {
      const f = owner === 1 ? p1Ref.current : p2Ref.current;
      const s = specRef.current;
      if (f.fireCd > 0 || f.freezeTimer > 0) return;
      f.fireCd = s.archetype === 'gravity_sling' ? 0.38 : s.projectileStyle === 'bomb' ? 0.42 : 0.25;
      const speed =
        (s.projectileStyle === 'laser'
          ? 590
          : s.projectileStyle === 'disc'
            ? 450
            : s.projectileStyle === 'bomb'
              ? 360
              : s.projectileStyle === 'wave'
                ? 440
                : 490) * s.speedScale;
      const dmg =
        (f.powerTimer > 0 ? 40 : s.projectileStyle === 'bomb' ? 32 : 24);
      const col = owner === 1 ? s.accentHex : s.secondaryHex;
      const shots =
        f.powerTimer > 0
          ? [-0.16, 0, 0.16]
          : s.specialAbility === 'multishot' && Math.random() < 0.35
            ? [-0.08, 0.08]
            : [0];

      for (const delta of shots) {
        const a = f.angle + delta;
        projectilesRef.current.push({
          owner,
          x: f.x + Math.cos(a) * 26,
          y: f.y + Math.sin(a) * 26,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          radius:
            s.projectileStyle === 'bomb'
              ? 10
              : s.projectileStyle === 'wave'
                ? 14
                : s.projectileStyle === 'disc'
                  ? 9
                  : 6,
          bouncesLeft: s.bounceCount,
          life: s.archetype === 'gravity_sling' ? 3.5 : 2.8,
          damage: dmg,
          color: col,
          bentByGravity: false,
          spin: 0,
          trail: [],
        });
      }
      soundEngine.playShoot(s.projectileStyle === 'laser');
    },
    []
  );

  const triggerSpecialAbility = useCallback(
    (owner: 1 | 2) => {
      const f = owner === 1 ? p1Ref.current : p2Ref.current;
      const opp = owner === 1 ? p2Ref.current : p1Ref.current;
      const s = specRef.current;
      if (f.abilityCd > 0 || f.freezeTimer > 0) return;
      f.abilityCd = 3.2;

      if (s.archetype === 'grid_blitz') {
        // Scramble 2 unlocked cells on opponent's grid
        const oppGrid = owner === 1 ? gridP2Ref.current : gridP1Ref.current;
        let locked = 0;
        for (let i = 0; i < 25 && locked < 2; i++) {
          const idx = Math.floor(Math.random() * 25);
          if (oppGrid.cells[idx] === 2) {
            oppGrid.cells[idx] = 1;
            oppGrid.progress = Math.max(0, oppGrid.progress - 1);
            locked++;
          }
        }
        soundEngine.playTrickSfx('cheat');
        flashCallout(
          isEnRef.current
            ? `⚡ ${s.specialAbilityNameEn.toUpperCase()}!`
            : `⚡ ${s.specialAbilityNameRu.toUpperCase()}!`,
          1200
        );
        return;
      }

      if (s.specialAbility === 'dash') {
        f.vx += Math.cos(f.angle) * 440;
        f.vy += Math.sin(f.angle) * 440;
        f.dashTimer = 0.35;
      } else if (s.specialAbility === 'shield_burst') {
        f.shieldTimer = 2.6;
        const dx = opp.x - f.x;
        const dy = opp.y - f.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 220) {
          opp.vx += (dx / d) * 380;
          opp.vy += (dy / d) * 380;
        }
      } else if (s.specialAbility === 'teleport') {
        const nx = clamp(f.x + Math.cos(f.angle) * 160, 60, W - 60);
        const ny = clamp(f.y + Math.sin(f.angle) * 160, 60, H - 60);
        spawnBurst(f.x, f.y, s.accentHex, 12);
        f.x = nx;
        f.y = ny;
        spawnBurst(nx, ny, '#ffffff', 12);
      } else if (s.specialAbility === 'magnet') {
        if (s.archetype === 'ball_sport') {
          const b = ballRef.current;
          const dx = f.x - b.x;
          const dy = f.y - b.y;
          const d = Math.hypot(dx, dy) || 1;
          b.vx += (dx / d) * 360;
          b.vy += (dy / d) * 360;
        } else {
          const dx = f.x - opp.x;
          const dy = f.y - opp.y;
          const d = Math.hypot(dx, dy) || 1;
          opp.vx += (dx / d) * 260;
          opp.vy += (dy / d) * 260;
        }
      } else if (s.specialAbility === 'time_slow') {
        slowMoTimerRef.current = 2.4;
      } else {
        // multishot burst
        f.powerTimer = Math.max(f.powerTimer, 2.2);
        f.fireCd = 0;
        fireProjectile(owner);
      }
      spawnBurst(f.x, f.y, owner === 1 ? s.accentHex : s.secondaryHex, 14);
      soundEngine.playTrickSfx('teleport');
    },
    [fireProjectile, flashCallout, spawnBurst]
  );

  const activateGridCell = useCallback(
    (owner: 1 | 2, cellIdx: number) => {
      if (playStateRef.current !== 'playing' || roundPauseRef.current > 0) return;
      const board = owner === 1 ? gridP1Ref.current : gridP2Ref.current;
      const rivalBoard = owner === 1 ? gridP2Ref.current : gridP1Ref.current;
      const cell = board.cells[cellIdx];
      const now = performance.now();

      // Break a Glitch Lock cell sent by rival
      if (cell === 3) {
        board.cells[cellIdx] = 0;
        soundEngine.playWallBounce();
        return;
      }

      if (cell === 1 || cell === 4 || cell === 5) {
        const isFast = now - board.lastHitAt < 1350;
        board.combo = isFast ? Math.min(5, board.combo + 1) : 1;
        board.lastHitAt = now;
        board.cells[cellIdx] = 2;
        const gain = cell === 4 ? 2 : 1;
        board.progress += gain;

        if (cell === 5) {
          // Bomb chain: clear 1 extra target + send Glitch Lock to rival board!
          const extraIdx = board.cells.findIndex((c) => c === 1);
          if (extraIdx >= 0) {
            board.cells[extraIdx] = 2;
            board.progress += 1;
          }
          const rivalOpen = rivalBoard.cells.findIndex((c) => c === 0 || c === 1);
          if (rivalOpen >= 0) {
            rivalBoard.cells[rivalOpen] = 3;
          }
          soundEngine.playExplosion();
          if (owner === 1) {
            flashCallout(
              isEnRef.current ? '💥 CHAIN BOMB! RIVAL GLITCHED!' : '💥 ЦЕПНАЯ БОМБА! ГЛИТЧ СОПЕРНИКУ!',
              1200
            );
          }
        } else {
          soundEngine.playPowerup();
        }

        if (board.progress >= 10) {
          awardPoint(
            owner,
            owner === 1 ? '⚡ СЕТКА P1 СОБРАНА! +1' : '⚡ СЕТКА P2 СОБРАНА! +1',
            owner === 1 ? '⚡ P1 GRID COMPLETE! +1' : '⚡ P2 GRID COMPLETE! +1'
          );
        } else {
          const empties: number[] = [];
          for (let i = 0; i < 25; i++) {
            if (board.cells[i] === 0) empties.push(i);
          }
          if (empties.length > 0) {
            const nextIdx = empties[Math.floor(Math.random() * empties.length)];
            const roll = Math.random();
            board.cells[nextIdx] = roll < 0.16 ? 4 : roll < 0.30 ? 5 : 1;
          }
        }
      }
    },
    [awardPoint, flashCallout]
  );

  const triggerTrick = useCallback(
    (slot: 1 | 2 | 3 | 4) => {
      if (!isIgorMode || playStateRef.current !== 'playing') return;
      const s = specRef.current;
      const trick = s.tricks[slot - 1];
      if (!trick) return;
      if (energyRef.current < trick.cost) {
        flashCallout(
          isEnRef.current ? `NEED ${trick.cost}% ENERGY` : `НУЖНО ${trick.cost}% ЭНЕРГИИ`,
          1100
        );
        return;
      }
      energyRef.current -= trick.cost;
      setEnergy(Math.floor(energyRef.current));
      soundEngine.playTrickSfx(
        trick.effect === 'shield' ? 'shield' : trick.effect === 'freeze' ? 'freeze' : 'smash'
      );
      const label = isEnRef.current ? trick.nameEn : trick.nameRu;
      flashCallout(`⚡ ${label.toUpperCase()}!`, 1800);

      if (trick.effect === 'power') {
        p1Ref.current.powerTimer = 5.5;
        spawnBurst(p1Ref.current.x, p1Ref.current.y, s.accentHex, 20);
      } else if (trick.effect === 'shield') {
        p1Ref.current.shieldTimer = 5.5;
        spawnBurst(p1Ref.current.x, p1Ref.current.y, '#34d399', 20);
      } else if (trick.effect === 'freeze') {
        p2Ref.current.freezeTimer = 4.0;
        spawnBurst(p2Ref.current.x, p2Ref.current.y, '#67e8f9', 24);
      } else {
        // ultimate
        if (s.archetype === 'grid_blitz') {
          let solved = 0;
          for (let i = 0; i < 25 && solved < 2; i++) {
            if (gridP1Ref.current.cells[i] === 1) {
              activateGridCell(1, i);
              solved++;
            }
          }
        } else if (s.archetype === 'ball_sport') {
          const b = ballRef.current;
          b.vx = Math.abs(b.vx) + 340;
          b.fire = true;
          spawnBurst(b.x, b.y, '#fbbf24', 24);
        } else {
          p1Ref.current.powerTimer = 4.5;
          p2Ref.current.hp = Math.max(15, p2Ref.current.hp - 35);
          spawnBurst(p2Ref.current.x, p2Ref.current.y, '#f43f5e', 26);
        }
      }
    },
    [activateGridCell, flashCallout, isIgorMode, spawnBurst]
  );

  const startMatch = useCallback(() => {
    blurActiveButton();
    soundEngine.unlock();
    soundEngine.startMusic();
    onRematchStart?.();
    scoresRef.current = { p1: 0, p2: 0 };
    setScores({ p1: 0, p2: 0 });
    energyRef.current = 50;
    setEnergy(50);
    setWinnerTitle('');
    resetRound();

    playStateRef.current = 'countdown';
    setPlayState('countdown');
    setCountdownText('3');
    soundEngine.playCountdownBeep(false);

    if (isIgorMode) {
      soundEngine.speakRussian(
        isEnRef.current ? specRef.current.bossIntroEn : specRef.current.bossIntroRu
      );
    }

    window.setTimeout(() => {
      if (playStateRef.current !== 'countdown') return;
      setCountdownText('2');
      soundEngine.playCountdownBeep(false);
    }, 520);
    window.setTimeout(() => {
      if (playStateRef.current !== 'countdown') return;
      setCountdownText('1');
      soundEngine.playCountdownBeep(false);
    }, 1040);
    window.setTimeout(() => {
      if (playStateRef.current !== 'countdown') return;
      setCountdownText('');
      playStateRef.current = 'playing';
      setPlayState('playing');
      soundEngine.playCountdownBeep(true);
    }, 1560);
  }, [isIgorMode, onRematchStart, resetRound]);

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

  const handleExitGame = useCallback(() => {
    blurActiveButton();
    if (isFullscreen) {
      exitFullscreen();
    }
    playStateRef.current = 'idle';
    setPlayState('idle');
    onExitGame?.();
  }, [exitFullscreen, isFullscreen, onExitGame]);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTextInputFocused(e.target)) return;
      const code = e.code;

      if (code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }
      if (code === 'KeyP' || code === 'Escape') {
        if (code === 'Escape' && isFullscreen) {
          exitFullscreen();
          return;
        }
        if (playStateRef.current === 'playing' || playStateRef.current === 'paused') {
          e.preventDefault();
          togglePause();
        }
        return;
      }
      if (playStateRef.current === 'idle' || playStateRef.current === 'gameover') {
        if (code === 'Space' || code === 'Enter') {
          e.preventDefault();
          startMatch();
        }
        return;
      }

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }

      // Grid Blitz discrete movement
      if (specRef.current.archetype === 'grid_blitz' && !keysRef.current[code]) {
        const g1 = gridP1Ref.current;
        if (code === 'KeyW') g1.cursor = (g1.cursor + 20) % 25;
        if (code === 'KeyS') g1.cursor = (g1.cursor + 5) % 25;
        if (code === 'KeyA') g1.cursor = g1.cursor % 5 === 0 ? g1.cursor + 4 : g1.cursor - 1;
        if (code === 'KeyD') g1.cursor = g1.cursor % 5 === 4 ? g1.cursor - 4 : g1.cursor + 1;
        if (code === 'Space') activateGridCell(1, g1.cursor);

        if (modeRef.current === 'local2p') {
          const g2 = gridP2Ref.current;
          if (code === 'ArrowUp') g2.cursor = (g2.cursor + 20) % 25;
          if (code === 'ArrowDown') g2.cursor = (g2.cursor + 5) % 25;
          if (code === 'ArrowLeft') g2.cursor = g2.cursor % 5 === 0 ? g2.cursor + 4 : g2.cursor - 1;
          if (code === 'ArrowRight') g2.cursor = g2.cursor % 5 === 4 ? g2.cursor - 4 : g2.cursor + 1;
          if (code === 'Enter') activateGridCell(2, g2.cursor);
        }
      }

      if (code === 'ShiftLeft') triggerSpecialAbility(1);
      if (code === 'ShiftRight' && modeRef.current === 'local2p') triggerSpecialAbility(2);

      if (isIgorMode) {
        if (code === 'Digit1') triggerTrick(1);
        if (code === 'Digit2') triggerTrick(2);
        if (code === 'Digit3') triggerTrick(3);
        if (code === 'Digit4') triggerTrick(4);
      }

      keysRef.current[code] = true;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    activateGridCell,
    exitFullscreen,
    isFullscreen,
    isIgorMode,
    startMatch,
    toggleFullscreen,
    togglePause,
    triggerSpecialAbility,
    triggerTrick,
  ]);

  const handleCanvasClick = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas || playStateRef.current !== 'playing') return;
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * W;
      const y = ((clientY - rect.top) / rect.height) * H;
      mouseRef.current.x = x;
      mouseRef.current.y = y;

      if (specRef.current.archetype === 'grid_blitz') {
        // Left board bounds: x 70..410, y 120..460
        const bx = 70;
        const by = 120;
        const size = 340;
        const cell = size / 5;
        if (x >= bx && x <= bx + size && y >= by && y <= by + size) {
          const c = Math.floor((x - bx) / cell);
          const r = Math.floor((y - by) / cell);
          const idx = r * 5 + c;
          gridP1Ref.current.cursor = idx;
          activateGridCell(1, idx);
        }
        return;
      }

      p1Ref.current.angle = Math.atan2(y - p1Ref.current.y, x - p1Ref.current.x);
      fireProjectile(1);
    },
    [activateGridCell, fireProjectile]
  );

  // Main 60fps simulation + 3-theme render loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      rafId = window.requestAnimationFrame(frame);
      const rawDt = Math.min(0.04, (now - lastTs) / 1000);
      lastTs = now;

      const s = specRef.current;
      const curTheme = themeRef.current;
      const curDesign = designRef.current;
      const igor = modeRef.current === 'cpu' && difficultyRef.current === 'iigor';
      const dt = slowMoTimerRef.current > 0 ? rawDt * 0.55 : rawDt;

      if (playStateRef.current === 'playing') {
        if (roundPauseRef.current > 0) {
          roundPauseRef.current -= rawDt;
          if (roundPauseRef.current <= 0) {
            resetRound();
          }
        } else {
          roundTimerRef.current += dt;
          if (slowMoTimerRef.current > 0) slowMoTimerRef.current = Math.max(0, slowMoTimerRef.current - rawDt);
          if (shakeRef.current > 0) shakeRef.current = Math.max(0, shakeRef.current - rawDt * 28);

          // Energy regen in Boss mode
          if (igor) {
            energyRef.current = Math.min(100, energyRef.current + dt * 6.5);
            setEnergy(Math.floor(energyRef.current));

            bossCheatCdRef.current -= dt;
            if (bossCheatCdRef.current <= 0) {
              bossCheatCdRef.current = 6.2;
              soundEngine.playTrickSfx('cheat');
              flashCallout(
                isEnRef.current ? s.bossCheatNameEn : s.bossCheatNameRu,
                1900
              );
              if (s.archetype === 'grid_blitz') {
                const g1 = gridP1Ref.current;
                for (let i = 0; i < 25; i++) {
                  if (g1.cells[i] === 2) {
                    g1.cells[i] = 1;
                    g1.progress = Math.max(0, g1.progress - 1);
                    break;
                  }
                }
              } else if (s.archetype === 'ball_sport') {
                ballRef.current.vx = -Math.abs(ballRef.current.vx) - 160;
                ballRef.current.fire = true;
              } else {
                p2Ref.current.shieldTimer = 2.6;
                p2Ref.current.powerTimer = 3.2;
                windRef.current = (Math.random() < 0.5 ? -1 : 1) * 180;
              }
            }
          }

          const p1 = p1Ref.current;
          const p2 = p2Ref.current;
          for (const f of [p1, p2]) {
            f.fireCd = Math.max(0, f.fireCd - dt);
            f.abilityCd = Math.max(0, f.abilityCd - dt);
            f.shieldTimer = Math.max(0, f.shieldTimer - dt);
            f.powerTimer = Math.max(0, f.powerTimer - dt);
            f.freezeTimer = Math.max(0, f.freezeTimer - dt);
            f.dashTimer = Math.max(0, f.dashTimer - dt);
          }

          // Shrinking ring hazard
          if (s.hazardType === 'shrinking_ring' || s.arenaShape === 'circle') {
            ringRRef.current = Math.max(125, ringRRef.current - dt * (11 * s.hazardIntensity));
          }

          // Update hazards
          for (const h of hazardsRef.current) {
            h.angle += dt * (h.kind === 'well' ? 2.4 : 1.5);
            if (h.kind === 'drone') {
              const target =
                Math.hypot(p1.x - h.x, p1.y - h.y) < Math.hypot(p2.x - h.x, p2.y - h.y) ? p1 : p2;
              const dx = target.x - h.x;
              const dy = target.y - h.y;
              const dist = Math.hypot(dx, dy) || 1;
              if (h.subkind === 'chaser') {
                h.vx += (dx / dist) * 185 * dt;
                h.vy += (dy / dist) * 185 * dt;
                const sp = Math.hypot(h.vx, h.vy);
                if (sp > 165) {
                  h.vx = (h.vx / sp) * 165;
                  h.vy = (h.vy / sp) * 165;
                }
              } else if (h.subkind === 'turret') {
                h.fireCd = (h.fireCd ?? 1.8) - dt;
                if (h.fireCd <= 0) {
                  h.fireCd = 2.1;
                  const ang = Math.atan2(dy, dx);
                  projectilesRef.current.push({
                    owner: 0,
                    x: h.x,
                    y: h.y,
                    vx: Math.cos(ang) * 265,
                    vy: Math.sin(ang) * 265,
                    radius: 6,
                    bouncesLeft: 0,
                    life: 2.6,
                    damage: 16,
                    color: '#fb923c',
                    trail: [],
                  });
                }
              }
            }
            h.x += h.vx * dt;
            h.y += h.vy * dt;
            if (h.y < 85 || h.y > H - 85) h.vy *= -1;
            if (h.x < 120 || h.x > W - 120) h.vx *= -1;
          }

          // Spawn arena pickups periodically in combat / gravity / swarm modes
          if (
            s.archetype === 'duel_arena' ||
            s.archetype === 'gravity_sling' ||
            s.archetype === 'swarm_survival'
          ) {
            pickupSpawnCdRef.current -= dt;
            if (pickupSpawnCdRef.current <= 0 && pickupsRef.current.length < 2) {
              pickupSpawnCdRef.current = 4.8;
              const kinds: Array<'overdrive' | 'shield' | 'heal'> = ['overdrive', 'shield', 'heal'];
              pickupsRef.current.push({
                x: W * 0.34 + Math.random() * W * 0.32,
                y: 110 + Math.random() * (H - 220),
                r: 15,
                kind: kinds[Math.floor(Math.random() * kinds.length)],
                life: 11,
                pulse: 0,
              });
            }
          }

          // Update & collect pickups
          const remainingPickups: PickupEntity[] = [];
          for (const pk of pickupsRef.current) {
            pk.life -= dt;
            pk.pulse += dt * 4;
            if (pk.life <= 0) continue;
            let collected = false;
            for (const [idx, f] of ([p1, p2] as const).entries()) {
              if (Math.hypot(f.x - pk.x, f.y - pk.y) < pk.r + 22) {
                collected = true;
                soundEngine.playPowerup();
                if (pk.kind === 'overdrive') {
                  f.powerTimer = Math.max(f.powerTimer, 4.5);
                  spawnBurst(pk.x, pk.y, '#fbbf24', 18);
                  if (idx === 0) flashCallout(isEnRef.current ? '⚡ OVERDRIVE TRIPLE-SHOT!' : '⚡ ОВЕРДРАЙВ x3!', 1300);
                } else if (pk.kind === 'shield') {
                  f.shieldTimer = Math.max(f.shieldTimer, 4.2);
                  spawnBurst(pk.x, pk.y, '#34d399', 18);
                  if (idx === 0) flashCallout(isEnRef.current ? '🛡 AEGIS SHIELD!' : '🛡 ЭНЕРГО-ЩИТ!', 1300);
                } else if (pk.kind === 'heal') {
                  f.hp = Math.min(f.maxHp, f.hp + 35);
                  spawnBurst(pk.x, pk.y, '#4ade80', 18);
                  if (idx === 0) flashCallout(isEnRef.current ? '💚 +35 ARMOR REPAIR!' : '💚 +35 БРОНИ!', 1300);
                } else if (pk.kind === 'nitro') {
                  f.powerTimer = Math.max(f.powerTimer, 2.2);
                  spawnBurst(pk.x, pk.y, '#f59e0b', 16);
                  if (idx === 0) flashCallout(isEnRef.current ? '🔥 NITRO BOOST!' : '🔥 НИТРО-УСКОРЕНИЕ!', 1000);
                } else if (pk.kind === 'core') {
                  if (idx === 0) swarmPointsRef.current.p1 += 20;
                  else swarmPointsRef.current.p2 += 20;
                  spawnBurst(pk.x, pk.y, '#facc15', 20);
                  if (swarmPointsRef.current.p1 >= 100) {
                    awardPoint(1, '⭐ 100 ЭНЕРГОЯДЕР! P1 +1', '⭐ 100 ENERGY CORES! P1 +1');
                  } else if (swarmPointsRef.current.p2 >= 100) {
                    awardPoint(2, '⭐ СОПЕРНИК СОБРАЛ 100 ЯДЕР!', '⭐ RIVAL HIT 100 CORES!');
                  }
                }
                break;
              }
            }
            if (!collected) {
              remainingPickups.push(pk);
            } else if (s.archetype === 'trail_racer') {
              // Respawn nitro/shield pad on another lane in trail_racer
              remainingPickups.push({
                ...pk,
                x: W * 0.24 + Math.random() * W * 0.52,
                y: 95 + Math.random() * (H - 190),
                life: 99,
              });
            }
          }
          pickupsRef.current = remainingPickups;

          const keys = keysRef.current;
          const moveSpeed = 310 * s.speedScale;
          const aiSkill =
            difficultyRef.current === 'easy'
              ? 0.56
              : difficultyRef.current === 'pro'
                ? 0.78
                : difficultyRef.current === 'master'
                  ? 0.92
                  : 0.98;

          if (s.archetype === 'grid_blitz') {
            // CPU / Boss solves right board automatically (prioritizes gold x2 & bombs!)
            if (modeRef.current === 'cpu' && p2.freezeTimer <= 0) {
              aiGridTimerRef.current -= dt;
              if (aiGridTimerRef.current <= 0) {
                aiGridTimerRef.current = 0.88 - aiSkill * 0.42;
                const g2 = gridP2Ref.current;
                const lockIdx = g2.cells.findIndex((c) => c === 3);
                const goldIdx = g2.cells.findIndex((c) => c === 4 || c === 5);
                const hotIdx = lockIdx >= 0 ? lockIdx : goldIdx >= 0 ? goldIdx : g2.cells.findIndex((c) => c === 1);
                if (hotIdx >= 0) {
                  g2.cursor = hotIdx;
                  activateGridCell(2, hotIdx);
                }
              }
            }
          } else if (s.archetype === 'ball_sport') {
            const isGravitySport = s.gravity >= 0.45;
            const b = ballRef.current;
            const floorY = H - 54;
            const ring = bonusRingRef.current;
            ring.cooldown = Math.max(0, ring.cooldown - dt);
            ring.y = isGravitySport ? 155 + Math.sin(now * 0.0022) * 48 : H / 2 + Math.sin(now * 0.0022) * 110;

            // P1 movement
            if (p1.freezeTimer <= 0) {
              const left = keys['KeyA'] || (modeRef.current === 'cpu' && keys['ArrowLeft']);
              const right = keys['KeyD'] || (modeRef.current === 'cpu' && keys['ArrowRight']);
              const up = keys['KeyW'] || (modeRef.current === 'cpu' && keys['ArrowUp']);
              const down = keys['KeyS'] || (modeRef.current === 'cpu' && keys['ArrowDown']);

              if (left) p1.vx = -moveSpeed;
              else if (right) p1.vx = moveSpeed;
              else p1.vx *= 0.82;

              if (isGravitySport) {
                if (up && p1.onGround) {
                  p1.vy = -525;
                  p1.onGround = false;
                  soundEngine.playPaddleHit();
                }
                p1.vy += 1180 * dt;
              } else {
                if (up) p1.vy = -moveSpeed;
                else if (down) p1.vy = moveSpeed;
                else p1.vy *= 0.82;
              }
              if (keys['Space']) {
                const dist = Math.hypot(b.x - p1.x, b.y - p1.y);
                if (dist < 82) {
                  const ang = Math.atan2(b.y - p1.y, b.x - p1.x);
                  const power = (p1.powerTimer > 0 ? 660 : 510) * s.speedScale;
                  b.vx = Math.cos(ang) * power + 150;
                  b.vy = Math.sin(ang) * power - (isGravitySport ? 165 : 0);
                  b.fire = true;
                  b.lastTouch = 1;
                  b.rally += 1;
                  soundEngine.playShoot(true);
                  spawnBurst(b.x, b.y, s.accentHex, 14);
                }
              }
            }

            // P2 movement
            if (p2.freezeTimer <= 0) {
              if (modeRef.current === 'local2p') {
                if (keys['ArrowLeft']) p2.vx = -moveSpeed;
                else if (keys['ArrowRight']) p2.vx = moveSpeed;
                else p2.vx *= 0.82;
                if (isGravitySport) {
                  if (keys['ArrowUp'] && p2.onGround) {
                    p2.vy = -525;
                    p2.onGround = false;
                  }
                  p2.vy += 1180 * dt;
                } else {
                  if (keys['ArrowUp']) p2.vy = -moveSpeed;
                  else if (keys['ArrowDown']) p2.vy = moveSpeed;
                  else p2.vy *= 0.82;
                }
                if (keys['Enter']) {
                  const dist = Math.hypot(b.x - p2.x, b.y - p2.y);
                  if (dist < 82) {
                    const ang = Math.atan2(b.y - p2.y, b.x - p2.x);
                    const power = 510 * s.speedScale;
                    b.vx = Math.cos(ang) * power - 150;
                    b.vy = Math.sin(ang) * power - (isGravitySport ? 165 : 0);
                    b.fire = true;
                    b.lastTouch = 2;
                    b.rally += 1;
                    soundEngine.playShoot(true);
                  }
                }
              } else {
                const targetX = b.x > W * 0.45 ? clamp(b.x + 22, W * 0.54, W - 56) : W * 0.76;
                const dx = targetX - p2.x;
                p2.vx = clamp(dx * 5.2 * aiSkill, -moveSpeed * aiSkill, moveSpeed * aiSkill);
                if (isGravitySport) {
                  if (b.x > W * 0.5 && b.y < H - 140 && Math.abs(b.x - p2.x) < 62 && p2.onGround) {
                    p2.vy = -500;
                    p2.onGround = false;
                  }
                  p2.vy += 1180 * dt;
                } else {
                  const dy = b.y - p2.y;
                  p2.vy = clamp(dy * 5.2 * aiSkill, -moveSpeed * aiSkill, moveSpeed * aiSkill);
                }
              }
            }

            for (const [idx, f] of ([p1, p2] as const).entries()) {
              f.x += f.vx * dt;
              f.y += f.vy * dt;
              if (isGravitySport) {
                f.x = idx === 0 ? clamp(f.x, 42, W / 2 - 36) : clamp(f.x, W / 2 + 36, W - 42);
                if (f.y >= floorY - 24) {
                  f.y = floorY - 24;
                  f.vy = 0;
                  f.onGround = true;
                }
              } else {
                f.x = idx === 0 ? clamp(f.x, 42, W / 2 - 20) : clamp(f.x, W / 2 + 20, W - 42);
                f.y = clamp(f.y, 54, H - 54);
              }
            }

            // Ball physics + fire ring bonus
            if (isGravitySport) b.vy += (640 + s.gravity * 240) * dt;
            if (s.hazardType === 'wind_gusts') b.vx += windRef.current * 0.35 * dt;
            if (ring.cooldown <= 0 && Math.hypot(b.x - ring.x, b.y - ring.y) < ring.r + b.r * 0.5) {
              ring.cooldown = 2.0;
              b.vx *= 1.32;
              b.vy *= 1.12;
              b.fire = true;
              soundEngine.playPowerup();
              spawnBurst(ring.x, ring.y, '#fbbf24', 22);
              flashCallout(isEnRef.current ? '🔥 FIRE RING TURBO!' : '🔥 ОГНЕННОЕ КОЛЬЦО x1.3!', 1100);
            }
            for (const h of hazardsRef.current) {
              if (h.kind === 'well') {
                const dx = h.x - b.x;
                const dy = h.y - b.y;
                const dist = Math.hypot(dx, dy) || 1;
                if (dist < 185) {
                  b.vx += (dx / dist) * 255 * dt;
                  b.vy += (dy / dist) * 255 * dt;
                }
              } else if (h.kind === 'portalA' && Math.hypot(b.x - h.x, b.y - h.y) < h.r + b.r) {
                const pb = hazardsRef.current.find((z) => z.kind === 'portalB');
                if (pb) {
                  b.x = pb.x + (b.vx >= 0 ? 32 : -32);
                  b.y = pb.y;
                  soundEngine.playTrickSfx('cheat');
                }
              }
            }

            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.trail.push({ x: b.x, y: b.y });
            if (b.trail.length > 16) b.trail.shift();

            if (b.y < 36 + b.r) {
              b.y = 36 + b.r;
              b.vy = Math.abs(b.vy) * 0.94;
              soundEngine.playWallBounce();
            }
            if (!isGravitySport && b.y > H - 36 - b.r) {
              b.y = H - 36 - b.r;
              b.vy = -Math.abs(b.vy) * 0.94;
              soundEngine.playWallBounce();
            }

            // Net collision in gravity sport
            if (isGravitySport && Math.abs(b.x - W / 2) < b.r + 7 && b.y > H - 220) {
              b.vx = b.x < W / 2 ? -Math.abs(b.vx) : Math.abs(b.vx);
              soundEngine.playWallBounce();
            }

            // Striker collisions
            for (const [idx, f] of ([p1, p2] as const).entries()) {
              const dx = b.x - f.x;
              const dy = b.y - f.y;
              const dist = Math.hypot(dx, dy) || 1;
              const minD = 28 + b.r;
              if (dist < minD) {
                const nx = dx / dist;
                const ny = dy / dist;
                b.x = f.x + nx * minD;
                b.y = f.y + ny * minD;
                const boost = (f.powerTimer > 0 ? 550 : 420) * s.speedScale;
                b.vx = nx * boost + f.vx * 0.45;
                b.vy = ny * boost + f.vy * 0.35 - (isGravitySport ? 160 : 0);
                b.lastTouch = idx === 0 ? 1 : 2;
                b.fire = f.powerTimer > 0;
                b.rally += 1;
                soundEngine.playPaddleHit();
                spawnBurst(b.x, b.y, idx === 0 ? s.accentHex : s.secondaryHex, 10);
              }
            }

            // Scoring
            if (isGravitySport) {
              if (b.x < 28 + b.r) {
                b.x = 28 + b.r;
                b.vx = Math.abs(b.vx);
              }
              if (b.x > W - 28 - b.r) {
                b.x = W - 28 - b.r;
                b.vx = -Math.abs(b.vx);
              }
              if (b.y >= floorY - b.r) {
                const scorer: 1 | 2 = b.x > W / 2 ? 1 : 2;
                awardPoint(
                  scorer,
                  scorer === 1 ? '🔥 ОЧКО P1! +1' : '🔥 ОЧКО СОПЕРНИКУ!',
                  scorer === 1 ? '🔥 P1 POINT! +1' : '🔥 RIVAL POINT!'
                );
              }
            } else {
              const inGoalY = b.y > H / 2 - 96 && b.y < H / 2 + 96;
              if (b.x < 26 + b.r) {
                if (inGoalY) {
                  if (p1.shieldTimer > 0) {
                    b.x = 34 + b.r;
                    b.vx = Math.abs(b.vx) * 1.1;
                    soundEngine.playWallBounce();
                  } else {
                    awardPoint(2, '⚽ ГОЛ В ТВОИ ВОРОТА!', '⚽ GOAL CONCEDED!');
                  }
                } else {
                  b.x = 26 + b.r;
                  b.vx = Math.abs(b.vx);
                  soundEngine.playWallBounce();
                }
              } else if (b.x > W - 26 - b.r) {
                if (inGoalY) {
                  if (p2.shieldTimer > 0) {
                    b.x = W - 34 - b.r;
                    b.vx = -Math.abs(b.vx) * 1.1;
                    soundEngine.playWallBounce();
                  } else {
                    awardPoint(1, '⚽ ГОООЛ! +1', '⚽ GOOOAL! +1');
                  }
                } else {
                  b.x = W - 26 - b.r;
                  b.vx = -Math.abs(b.vx);
                  soundEngine.playWallBounce();
                }
              }
            }
          } else if (s.archetype === 'trail_racer') {
            const turnRate = 3.7;
            const baseSpd = 220 * s.speedScale;

            // P1 steering
            if (p1.freezeTimer <= 0) {
              if (keys['KeyA'] || (modeRef.current === 'cpu' && keys['ArrowLeft'])) p1.angle -= turnRate * dt;
              if (keys['KeyD'] || (modeRef.current === 'cpu' && keys['ArrowRight'])) p1.angle += turnRate * dt;
              const boost = keys['Space'] || p1.powerTimer > 0 ? 1.42 : 1;
              p1.vx = Math.cos(p1.angle) * baseSpd * boost;
              p1.vy = Math.sin(p1.angle) * baseSpd * boost;
            }

            // P2 smart 3-ray lookahead steering (avoids walls AND both trails!)
            const isDangerPoint = (px: number, py: number): boolean => {
              if (px < 46 || px > W - 46 || py < 46 || py > H - 46) return true;
              for (let i = 0; i < p1.trail.length - 2; i += 3) {
                if (Math.hypot(px - p1.trail[i].x, py - p1.trail[i].y) < 22) return true;
              }
              for (let i = 0; i < p2.trail.length - 24; i += 3) {
                if (Math.hypot(px - p2.trail[i].x, py - p2.trail[i].y) < 22) return true;
              }
              return false;
            };

            if (p2.freezeTimer <= 0) {
              if (modeRef.current === 'local2p') {
                if (keys['ArrowLeft']) p2.angle -= turnRate * dt;
                if (keys['ArrowRight']) p2.angle += turnRate * dt;
                const boost = keys['Enter'] || p2.powerTimer > 0 ? 1.4 : 1;
                p2.vx = Math.cos(p2.angle) * baseSpd * boost;
                p2.vy = Math.sin(p2.angle) * baseSpd * boost;
              } else {
                const probeDist = 78;
                const fwdDanger =
                  isDangerPoint(p2.x + Math.cos(p2.angle) * probeDist, p2.y + Math.sin(p2.angle) * probeDist) ||
                  isDangerPoint(p2.x + Math.cos(p2.angle) * 42, p2.y + Math.sin(p2.angle) * 42);
                if (fwdDanger) {
                  const leftSafe = !isDangerPoint(
                    p2.x + Math.cos(p2.angle - 0.85) * probeDist,
                    p2.y + Math.sin(p2.angle - 0.85) * probeDist
                  );
                  const rightSafe = !isDangerPoint(
                    p2.x + Math.cos(p2.angle + 0.85) * probeDist,
                    p2.y + Math.sin(p2.angle + 0.85) * probeDist
                  );
                  if (leftSafe && !rightSafe) p2.angle -= turnRate * dt * 1.25;
                  else if (rightSafe && !leftSafe) p2.angle += turnRate * dt * 1.25;
                  else {
                    const toCenter = Math.atan2(H / 2 - p2.y, W / 2 - p2.x);
                    let diff = toCenter - p2.angle;
                    while (diff > Math.PI) diff -= Math.PI * 2;
                    while (diff < -Math.PI) diff += Math.PI * 2;
                    p2.angle += (diff >= 0 ? 1 : -1) * turnRate * dt * 1.25;
                  }
                } else {
                  // Gently steer toward nearest nitro pad or hunt player's ahead line
                  const targetX = p1.x + Math.cos(p1.angle) * 120;
                  const targetY = p1.y + Math.sin(p1.angle) * 120;
                  const desired = Math.atan2(targetY - p2.y, targetX - p2.x);
                  let diff = desired - p2.angle;
                  while (diff > Math.PI) diff -= Math.PI * 2;
                  while (diff < -Math.PI) diff += Math.PI * 2;
                  p2.angle += clamp(diff, -1, 1) * turnRate * 0.32 * dt;
                }
                const aiBoost = p2.powerTimer > 0 ? 1.32 : 0.92 + aiSkill * 0.14;
                p2.vx = Math.cos(p2.angle) * baseSpd * aiBoost;
                p2.vy = Math.sin(p2.angle) * baseSpd * aiBoost;
              }
            }

            for (const [idx, f] of ([p1, p2] as const).entries()) {
              f.x += f.vx * dt;
              f.y += f.vy * dt;
              f.trail.push({ x: f.x, y: f.y });
              if (f.trail.length > 300) f.trail.shift();

              // Wall crash check
              if (f.x < 34 || f.x > W - 34 || f.y < 34 || f.y > H - 34) {
                if (f.shieldTimer > 0) {
                  f.x = clamp(f.x, 38, W - 38);
                  f.y = clamp(f.y, 38, H - 38);
                  f.angle += Math.PI * 0.75;
                } else {
                  const winner: 1 | 2 = idx === 0 ? 2 : 1;
                  spawnBurst(f.x, f.y, '#fb7185', 24);
                  awardPoint(
                    winner,
                    winner === 1 ? '🏁 ПОДРЕЗ! РАУНД ЗА P1!' : '💥 СТОЛКНОВЕНИЕ!',
                    winner === 1 ? '🏁 CUTOFF! P1 WINS ROUND!' : '💥 CRASHED!'
                  );
                }
              }
            }

            // Trail collision check
            const checkTrailHit = (rider: Fighter, otherTrail: Array<{ x: number; y: number }>, skipTail: number) => {
              if (rider.shieldTimer > 0) return false;
              const end = otherTrail.length - skipTail;
              for (let i = 0; i < end; i += 2) {
                if (Math.hypot(rider.x - otherTrail[i].x, rider.y - otherTrail[i].y) < 13) {
                  return true;
                }
              }
              return false;
            };
            if (checkTrailHit(p1, p2.trail, 4) || checkTrailHit(p1, p1.trail, 28)) {
              spawnBurst(p1.x, p1.y, s.accentHex, 24);
              awardPoint(2, '💥 СЛЕД ПЕРЕРЕЗАН!', '💥 TRAIL CRASH!');
            } else if (checkTrailHit(p2, p1.trail, 4) || checkTrailHit(p2, p2.trail, 28)) {
              spawnBurst(p2.x, p2.y, s.secondaryHex, 24);
              awardPoint(1, '⚡ ИДЕАЛЬНЫЙ ПОДРЕЗ! +1', '⚡ CLEAN CUTOFF! +1');
            }
          } else {
            // duel_arena / gravity_sling / swarm_survival specialized combat physics
            const friction = clamp(s.friction, 0.86, 0.985);
            const acc = 1020 * s.speedScale;

            // P1 movement & firing
            if (p1.freezeTimer <= 0) {
              let mx = 0;
              let my = 0;
              if (keys['KeyA'] || (modeRef.current === 'cpu' && keys['ArrowLeft'])) mx -= 1;
              if (keys['KeyD'] || (modeRef.current === 'cpu' && keys['ArrowRight'])) mx += 1;
              if (keys['KeyW'] || (modeRef.current === 'cpu' && keys['ArrowUp'])) my -= 1;
              if (keys['KeyS'] || (modeRef.current === 'cpu' && keys['ArrowDown'])) my += 1;
              const mag = Math.hypot(mx, my);
              if (mag > 0) {
                p1.vx += (mx / mag) * acc * dt;
                p1.vy += (my / mag) * acc * dt;
                if (!mouseRef.current.down) {
                  if (s.archetype === 'swarm_survival') {
                    const nearestDrone = hazardsRef.current.find((h) => h.kind === 'drone');
                    const tgt = nearestDrone ?? p2;
                    p1.angle = Math.atan2(tgt.y - p1.y, tgt.x - p1.x);
                  } else {
                    p1.angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
                  }
                }
              }
              if (keys['Space']) {
                if (s.archetype === 'swarm_survival') {
                  const nearestDrone = hazardsRef.current.find((h) => h.kind === 'drone');
                  const tgt = nearestDrone ?? p2;
                  p1.angle = Math.atan2(tgt.y - p1.y, tgt.x - p1.x);
                } else {
                  p1.angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
                }
                fireProjectile(1);
              }
            }

            // P2 movement & firing (actively seeks pickups & dodges shots!)
            if (p2.freezeTimer <= 0) {
              if (modeRef.current === 'local2p') {
                let mx = 0;
                let my = 0;
                if (keys['ArrowLeft']) mx -= 1;
                if (keys['ArrowRight']) mx += 1;
                if (keys['ArrowUp']) my -= 1;
                if (keys['ArrowDown']) my += 1;
                const mag = Math.hypot(mx, my);
                if (mag > 0) {
                  p2.vx += (mx / mag) * acc * dt;
                  p2.vy += (my / mag) * acc * dt;
                }
                p2.angle = Math.atan2(p1.y - p2.y, p1.x - p2.x);
                if (keys['Enter']) fireProjectile(2);
              } else {
                const desiredDist = s.archetype === 'gravity_sling' ? 430 : 245;
                const nearestPk = pickupsRef.current[0];
                const huntPk = nearestPk && Math.hypot(nearestPk.x - p2.x, nearestPk.y - p2.y) < 210;
                const dx = (huntPk ? nearestPk.x : p1.x) - p2.x;
                const dy = (huntPk ? nearestPk.y : p1.y) - p2.y;
                const dist = Math.hypot(dx, dy) || 1;
                const strafe = Math.sin(now * 0.0025);
                const dirX = huntPk
                  ? dx / dist
                  : (dist > desiredDist ? dx / dist : -dx / dist) * 0.55 - (dy / dist) * strafe * 0.85;
                const dirY = huntPk
                  ? dy / dist
                  : (dist > desiredDist ? dy / dist : -dy / dist) * 0.55 + (dx / dist) * strafe * 0.85;
                p2.vx += dirX * acc * aiSkill * 0.88 * dt;
                p2.vy += dirY * acc * aiSkill * 0.88 * dt;

                const aimTarget =
                  s.archetype === 'swarm_survival'
                    ? hazardsRef.current.find((h) => h.kind === 'drone') ?? p1
                    : p1;
                p2.angle =
                  Math.atan2(aimTarget.y - p2.y, aimTarget.x - p2.x) +
                  (1 - aiSkill) * Math.sin(now * 0.01) * 0.24;
                if (p2.fireCd <= 0 && Math.random() < 0.095 * aiSkill) {
                  fireProjectile(2);
                }
              }
            }

            // Escalating enemy wave spawns in swarm_survival
            if (s.archetype === 'swarm_survival') {
              swarmWaveRef.current = Math.min(6, 1 + Math.floor(roundTimerRef.current / 9));
              swarmSpawnRef.current -= dt;
              const maxDrones = 4 + swarmWaveRef.current;
              if (swarmSpawnRef.current <= 0 && hazardsRef.current.length < maxDrones) {
                swarmSpawnRef.current = Math.max(0.85, 1.85 - swarmWaveRef.current * 0.16);
                const roll = Math.random();
                const subkind: 'chaser' | 'bomber' | 'turret' =
                  roll < 0.5 ? 'chaser' : roll < 0.8 ? 'bomber' : 'turret';
                const hp = subkind === 'bomber' ? 2 : 1;
                hazardsRef.current.push({
                  x: W / 2 + (Math.random() - 0.5) * 260,
                  y: Math.random() < 0.5 ? 58 : H - 58,
                  vx: (Math.random() - 0.5) * 140,
                  vy: (Math.random() - 0.5) * 140,
                  r: subkind === 'bomber' ? 18 : 14,
                  angle: 0,
                  kind: 'drone',
                  subkind,
                  hp,
                  maxHp: hp,
                  fireCd: 1.6,
                });
              }
            }

            // Integrate fighter positions & arena bounds (including real Hex arena!)
            for (const [idx, f] of ([p1, p2] as const).entries()) {
              f.vx *= Math.pow(friction, dt * 60);
              f.vy *= Math.pow(friction, dt * 60);
              f.x += f.vx * dt;
              f.y += f.vy * dt;

              if (s.arenaShape === 'circle' || s.hazardType === 'shrinking_ring') {
                const dx = f.x - W / 2;
                const dy = f.y - H / 2;
                const d = Math.hypot(dx, dy);
                if (d > ringRRef.current - 18) {
                  if (s.hazardType === 'shrinking_ring' && d > ringRRef.current + 12) {
                    const winner: 1 | 2 = idx === 0 ? 2 : 1;
                    spawnBurst(f.x, f.y, '#f43f5e', 24);
                    awardPoint(
                      winner,
                      winner === 1 ? '🔥 СОПЕРНИК ЗА РИНГОМ! +1' : '💥 ВЫЛЕТ ЗА РИНГ!',
                      winner === 1 ? '🔥 RING-OUT! P1 +1' : '💥 RINGED OUT!'
                    );
                  } else {
                    const nx = dx / (d || 1);
                    const ny = dy / (d || 1);
                    f.x = W / 2 + nx * (ringRRef.current - 18);
                    f.y = H / 2 + ny * (ringRRef.current - 18);
                    f.vx *= -0.5;
                    f.vy *= -0.5;
                  }
                }
              } else if (s.arenaShape === 'hex') {
                const dx = (f.x - W / 2) / 425;
                const dy = (f.y - H / 2) / 245;
                const hexMetric = Math.max(Math.abs(dy), Math.abs(dx) * 0.866 + Math.abs(dy) * 0.5);
                if (hexMetric > 0.94) {
                  const scaleBack = 0.94 / hexMetric;
                  f.x = W / 2 + (f.x - W / 2) * scaleBack;
                  f.y = H / 2 + (f.y - H / 2) * scaleBack;
                  f.vx *= -0.45;
                  f.vy *= -0.45;
                }
              } else {
                const minX = s.arenaShape === 'split' && idx === 1 ? W / 2 + 26 : 38;
                const maxX = s.arenaShape === 'split' && idx === 0 ? W / 2 - 26 : W - 38;
                f.x = clamp(f.x, minX, maxX);
                f.y = clamp(f.y, 44, H - 44);
              }

              // Pulsing laser gate hazard damage
              for (const h of hazardsRef.current) {
                if (h.kind !== 'laser_gate') continue;
                const gateOn = Math.sin(roundTimerRef.current * 2.4 + h.angle) > 0.15;
                if (gateOn && Math.abs(f.y - h.y) < 16 && Math.abs(f.x - h.x) < h.r) {
                  if (f.shieldTimer <= 0) {
                    f.hp = Math.max(0, f.hp - 48 * dt);
                    if (Math.random() < 0.25) spawnBurst(f.x, f.y, '#f43f5e', 4);
                    if (f.hp <= 0) {
                      const winner: 1 | 2 = idx === 0 ? 2 : 1;
                      awardPoint(
                        winner,
                        winner === 1 ? '⚡ ЛАЗЕРНЫЙ БАРЬЕР! +1' : '⚡ СГОРЕЛ В ЛАЗЕРЕ!',
                        winner === 1 ? '⚡ LASER GATE KO! +1' : '⚡ LASER GATE HIT!'
                      );
                    }
                  }
                }
              }
            }

            // Update projectiles + gravity slingshot crit + AoE bombs + bounces + hits
            const nextProj: Projectile[] = [];
            for (const pr of projectilesRef.current) {
              pr.life -= dt;
              pr.spin = (pr.spin ?? 0) + dt * 14;
              pr.trail.push({ x: pr.x, y: pr.y });
              if (pr.trail.length > 9) pr.trail.shift();

              if (pr.life <= 0) {
                // Bomb AoE detonation on expiry
                if (s.projectileStyle === 'bomb' && pr.owner !== 0) {
                  spawnBurst(pr.x, pr.y, pr.color, 24);
                  soundEngine.playExplosion();
                  const blastTarget = pr.owner === 1 ? p2 : p1;
                  if (Math.hypot(pr.x - blastTarget.x, pr.y - blastTarget.y) < 76 && blastTarget.shieldTimer <= 0) {
                    blastTarget.hp = Math.max(0, blastTarget.hp - pr.damage * 0.8);
                    if (blastTarget.hp <= 0) {
                      awardPoint(
                        pr.owner,
                        pr.owner === 1 ? '💣 ВЗРЫВНОЙ НОКАУТ! +1' : '💣 ПОДРЫВ БОМБОЙ!',
                        pr.owner === 1 ? '💣 BLAST KO! +1' : '💣 BOMB BLAST!'
                      );
                    }
                  }
                }
                continue;
              }

              if (s.hazardType === 'wind_gusts') pr.vx += windRef.current * 0.45 * dt;
              for (const h of hazardsRef.current) {
                if (h.kind === 'well') {
                  const dx = h.x - pr.x;
                  const dy = h.y - pr.y;
                  const dist = Math.hypot(dx, dy) || 1;
                  if (dist < 225) {
                    const pull = (s.archetype === 'gravity_sling' ? 520 : 390) * s.hazardIntensity;
                    pr.vx += (dx / dist) * pull * dt;
                    pr.vy += (dy / dist) * pull * dt;
                    if (s.archetype === 'gravity_sling' && dist < 135 && !pr.bentByGravity) {
                      pr.bentByGravity = true;
                      pr.damage = Math.round(pr.damage * 1.85);
                      pr.color = '#facc15';
                      pr.vx *= 1.15;
                      pr.vy *= 1.15;
                      spawnBurst(pr.x, pr.y, '#facc15', 10);
                    }
                  }
                } else if (h.kind === 'mirror' && Math.hypot(pr.x - h.x, pr.y - h.y) < h.r) {
                  pr.vx *= -1;
                  pr.bouncesLeft = Math.max(0, pr.bouncesLeft - 1);
                  spawnBurst(pr.x, pr.y, '#e2e8f0', 8);
                  soundEngine.playWallBounce();
                } else if (h.kind === 'portalA' && Math.hypot(pr.x - h.x, pr.y - h.y) < h.r) {
                  const pb = hazardsRef.current.find((z) => z.kind === 'portalB');
                  if (pb) {
                    pr.x = pb.x + (pr.vx >= 0 ? 30 : -30);
                    pr.y = pb.y;
                    spawnBurst(pb.x, pb.y, '#22d3ee', 8);
                  }
                } else if (h.kind === 'drone' && pr.owner !== 0 && Math.hypot(pr.x - h.x, pr.y - h.y) < h.r + pr.radius) {
                  h.hp = (h.hp ?? 1) - 1;
                  pr.life = 0;
                  if (h.hp <= 0) {
                    spawnBurst(h.x, h.y, '#fbbf24', 18);
                    soundEngine.playExplosion();
                    if (s.archetype === 'swarm_survival') {
                      const pts = h.subkind === 'bomber' ? 18 : 10;
                      if (pr.owner === 1) swarmPointsRef.current.p1 += pts;
                      else swarmPointsRef.current.p2 += pts;
                      if (h.subkind === 'bomber') {
                        pickupsRef.current.push({
                          x: h.x,
                          y: h.y,
                          r: 13,
                          kind: 'core',
                          life: 9,
                          pulse: 0,
                        });
                      }
                      if (swarmPointsRef.current.p1 >= 100) {
                        awardPoint(1, '⭐ 100 ОЧКОВ ВОЛНЫ! P1 +1', '⭐ 100 WAVE SCORE! P1 +1');
                      } else if (swarmPointsRef.current.p2 >= 100) {
                        awardPoint(2, '⭐ СОПЕРНИК НАБРАЛ 100!', '⭐ RIVAL REACHED 100!');
                      }
                    }
                    if (pr.owner === 1 && igor) {
                      energyRef.current = Math.min(100, energyRef.current + 12);
                    }
                  } else {
                    spawnBurst(h.x, h.y, '#c084fc', 10);
                    soundEngine.playWallBounce();
                  }
                }
              }

              pr.x += pr.vx * dt;
              pr.y += pr.vy * dt;

              // Wall bounce (including angled hex bounce!)
              if (s.arenaShape === 'hex') {
                const dx = (pr.x - W / 2) / 435;
                const dy = (pr.y - H / 2) / 252;
                const hexM = Math.max(Math.abs(dy), Math.abs(dx) * 0.866 + Math.abs(dy) * 0.5);
                if (hexM > 1.0) {
                  if (pr.bouncesLeft > 0) {
                    const nx = Math.abs(dy) >= Math.abs(dx) * 0.866 + Math.abs(dy) * 0.5 ? 0 : Math.sign(dx) * 0.866;
                    const ny = Math.abs(dy) >= Math.abs(dx) * 0.866 + Math.abs(dy) * 0.5 ? Math.sign(dy) : Math.sign(dy) * 0.5;
                    const dot = pr.vx * nx + pr.vy * ny;
                    pr.vx -= 2 * dot * nx;
                    pr.vy -= 2 * dot * ny;
                    pr.x = W / 2 + (pr.x - W / 2) * (0.98 / hexM);
                    pr.y = H / 2 + (pr.y - H / 2) * (0.98 / hexM);
                    pr.bouncesLeft -= 1;
                    spawnBurst(pr.x, pr.y, pr.color, 6);
                    soundEngine.playWallBounce();
                  } else {
                    continue;
                  }
                }
              } else {
                if (pr.x < 28 || pr.x > W - 28) {
                  if (pr.bouncesLeft > 0) {
                    pr.vx *= -1;
                    pr.x = clamp(pr.x, 30, W - 30);
                    pr.bouncesLeft -= 1;
                    soundEngine.playWallBounce();
                  } else {
                    continue;
                  }
                }
                if (pr.y < 32 || pr.y > H - 32) {
                  if (pr.bouncesLeft > 0) {
                    pr.vy *= -1;
                    pr.y = clamp(pr.y, 34, H - 34);
                    pr.bouncesLeft -= 1;
                    soundEngine.playWallBounce();
                  } else {
                    continue;
                  }
                }
              }

              // Hit target fighter(s)
              const targets: Array<{ f: Fighter; num: 1 | 2 }> =
                pr.owner === 1
                  ? [{ f: p2, num: 2 }]
                  : pr.owner === 2
                    ? [{ f: p1, num: 1 }]
                    : [
                        { f: p1, num: 1 },
                        { f: p2, num: 2 },
                      ];
              let hitAny = false;
              for (const { f: target, num: targetNum } of targets) {
                if (Math.hypot(pr.x - target.x, pr.y - target.y) < 24 + pr.radius) {
                  hitAny = true;
                  if (target.shieldTimer > 0) {
                    spawnBurst(pr.x, pr.y, '#34d399', 10);
                    soundEngine.playWallBounce();
                  } else {
                    target.hp = Math.max(0, target.hp - pr.damage);
                    target.vx += pr.vx * 0.28;
                    target.vy += pr.vy * 0.28;
                    spawnBurst(target.x, target.y, pr.color, pr.bentByGravity ? 26 : 16);
                    soundEngine.playExplosion();
                    shakeRef.current = pr.bentByGravity ? 13 : 8;
                    if (pr.bentByGravity && pr.owner === 1) {
                      flashCallout(
                        isEnRef.current ? '🌟 ORBITAL CRIT x2!' : '🌟 ОРБИТАЛЬНЫЙ КРИТ x2!',
                        1200
                      );
                    }
                    if (target.hp <= 0) {
                      const scorer: 1 | 2 = targetNum === 2 ? 1 : 2;
                      awardPoint(
                        scorer,
                        scorer === 1 ? '💥 НОКАУТ! +1' : '💥 ТЕБЯ ПОДБИЛИ!',
                        scorer === 1 ? '💥 KNOCKOUT! +1' : '💥 DIRECT HIT KO!'
                      );
                    }
                  }
                  break;
                }
              }
              if (hitAny) continue;
              if (pr.life > 0) nextProj.push(pr);
            }
            projectilesRef.current = nextProj;
            hazardsRef.current = hazardsRef.current.filter((h) => h.kind !== 'drone' || (h.hp ?? 1) > 0);

            // Mine / Drone contact damage
            for (const h of hazardsRef.current) {
              if (h.kind !== 'mine' && h.kind !== 'drone') continue;
              for (const [idx, f] of ([p1, p2] as const).entries()) {
                if (Math.hypot(f.x - h.x, f.y - h.y) < 22 + h.r) {
                  if (f.shieldTimer <= 0) {
                    f.hp = Math.max(0, f.hp - 30);
                    spawnBurst(f.x, f.y, '#fb7185', 16);
                    soundEngine.playExplosion();
                    if (f.hp <= 0) {
                      const winner: 1 | 2 = idx === 0 ? 2 : 1;
                      awardPoint(
                        winner,
                        winner === 1 ? '💥 МИНА НАКРЫЛА СОПЕРНИКА! +1' : '💥 ПОДРЫВ НА МИНЕ!',
                        winner === 1 ? '💥 RIVAL HIT HAZARD! +1' : '💥 HAZARD KO!'
                      );
                    }
                  }
                  h.x = W / 2 + (Math.random() - 0.5) * 320;
                  h.y = 120 + Math.random() * (H - 240);
                }
              }
            }
          }
        }
      }

      // Particles update
      particlesRef.current = particlesRef.current.filter((pt) => {
        pt.x += pt.vx * rawDt;
        pt.y += pt.vy * rawDt;
        pt.life -= rawDt;
        return pt.life > 0;
      });

      // === RENDER ===
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      if (shakeRef.current > 0.5) {
        ctx.translate(
          (Math.random() - 0.5) * shakeRef.current,
          (Math.random() - 0.5) * shakeRef.current
        );
      }

      // Per-game unique color palette (always respects spec.accentHex & spec.secondaryHex!)
      const p1Col = s.accentHex;
      const p2Col = igor ? '#f43f5e' : s.secondaryHex;

      // 3 distinct visual themes: Atari 1972 (unique phosphor tint per game!), Super Modern 2026, Nano Banana 3
      if (curTheme === 'atari') {
        ctx.fillStyle = igor ? '#12080a' : '#09090d';
        ctx.fillRect(0, 0, W, H);
        // Subtle per-game tinted CRT grid
        ctx.strokeStyle = `${p1Col}18`;
        ctx.lineWidth = 1;
        for (let gx = 40; gx < W; gx += 48) {
          ctx.beginPath();
          ctx.moveTo(gx, 16);
          ctx.lineTo(gx, H - 16);
          ctx.stroke();
        }
        for (let gy = 40; gy < H; gy += 48) {
          ctx.beginPath();
          ctx.moveTo(16, gy);
          ctx.lineTo(W - 16, gy);
          ctx.stroke();
        }
        ctx.strokeStyle = igor ? '#fb7185' : p1Col;
        ctx.lineWidth = 3.5;
        ctx.strokeRect(10, 10, W - 20, H - 20);
      } else if (curTheme === 'nano' && nanoImgRef.current) {
        ctx.drawImage(nanoImgRef.current, 0, 0, W, H);
        ctx.fillStyle = 'rgba(5, 8, 18, 0.44)';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, curDesign, igor, now, false);
      }

      // Wind gusts visual streaks
      if (s.hazardType === 'wind_gusts') {
        ctx.save();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
        ctx.lineWidth = 2;
        const dir = windRef.current >= 0 ? 1 : -1;
        for (let i = 0; i < 12; i++) {
          const wy = 55 + i * 42;
          const wx = ((now * 0.22 * dir + i * 130) % W + W) % W;
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + 46 * dir, wy);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Top Scoreboard + Mode Sub-HUD
      ctx.save();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 32px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${scoresRef.current.p1}  :  ${scoresRef.current.p2}`, W / 2, 46);
      if (s.archetype === 'swarm_survival') {
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.fillStyle = '#facc15';
        ctx.fillText(
          `WAVE ${swarmWaveRef.current} · P1 ${swarmPointsRef.current.p1}/100 · RIVAL ${swarmPointsRef.current.p2}/100`,
          W / 2,
          66
        );
      } else if (s.archetype === 'ball_sport' && ballRef.current.rally > 1) {
        ctx.font = '800 13px "JetBrains Mono", monospace';
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`RALLY x${ballRef.current.rally}`, W / 2, 66);
      }
      ctx.restore();

      if (s.archetype === 'grid_blitz') {
        const drawBoard = (board: GridBoard, ox: number, oy: number, col: string, label: string) => {
          const size = 340;
          const cell = size / 5;
          ctx.save();
          ctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
          ctx.strokeStyle = col;
          ctx.lineWidth = 3;
          ctx.fillRect(ox, oy, size, size);
          ctx.strokeRect(ox, oy, size, size);

          ctx.fillStyle = col;
          ctx.font = '800 13px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          const comboTag = board.combo > 1 ? ` · COMBO x${board.combo}` : '';
          ctx.fillText(`${label} · ${board.progress}/10${comboTag}`, ox + size / 2, oy - 12);

          for (let i = 0; i < 25; i++) {
            const c = i % 5;
            const r = Math.floor(i / 5);
            const x = ox + c * cell + 5;
            const y = oy + r * cell + 5;
            const w = cell - 10;
            const state = board.cells[i];
            ctx.fillStyle =
              state === 2
                ? col
                : state === 4
                  ? '#facc15'
                  : state === 5
                    ? '#f97316'
                    : state === 3
                      ? '#ef4444'
                      : state === 1
                        ? 'rgba(56, 189, 248, 0.92)'
                        : 'rgba(148, 163, 184, 0.12)';
            ctx.fillRect(x, y, w, w);
            if (state === 4 || state === 5 || state === 3) {
              ctx.fillStyle = '#09090b';
              ctx.font = '900 16px "JetBrains Mono", monospace';
              ctx.textAlign = 'center';
              ctx.fillText(state === 4 ? 'x2' : state === 5 ? '💥' : '🔒', x + w / 2, y + w / 2 + 6);
            } else if (state === 1) {
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 2;
              ctx.strokeRect(x + 4, y + 4, w - 8, w - 8);
            }
            if (board.cursor === i) {
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 3;
              ctx.strokeRect(x - 2, y - 2, w + 4, w + 4);
            }
          }
          ctx.restore();
        };

        drawBoard(gridP1Ref.current, 70, 120, p1Col, 'P1');
        drawBoard(gridP2Ref.current, W - 410, 120, p2Col, igor ? 'I-I-GOR' : modeRef.current === 'local2p' ? 'P2' : 'CPU');
      } else {
        // Real Arena Geometry (Hex, Circle/Ring, Ball Sport Court, Split)
        if (s.arenaShape === 'hex' && s.archetype !== 'ball_sport' && s.archetype !== 'trail_racer') {
          const pts = getHexVertices(W / 2, H / 2, 435, 252);
          ctx.save();
          ctx.beginPath();
          pts.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.closePath();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
          ctx.fill();
          ctx.strokeStyle = p1Col;
          ctx.lineWidth = 4;
          ctx.shadowColor = p1Col;
          ctx.shadowBlur = 12;
          ctx.stroke();
          // Glowing hex corner pylons
          for (const pt of pts) {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
          }
          ctx.restore();
        } else if (s.arenaShape === 'circle' || s.hazardType === 'shrinking_ring') {
          ctx.save();
          ctx.beginPath();
          ctx.arc(W / 2, H / 2, ringRRef.current, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
          ctx.fill();
          ctx.strokeStyle = ringRRef.current < 165 ? '#f43f5e' : p1Col;
          ctx.lineWidth = 4;
          ctx.shadowColor = ringRRef.current < 165 ? '#f43f5e' : p1Col;
          ctx.shadowBlur = 14;
          ctx.stroke();
          ctx.restore();
        } else if (s.archetype === 'ball_sport') {
          const isGravitySport = s.gravity >= 0.45;
          if (isGravitySport) {
            ctx.fillStyle = curTheme === 'atari' ? '#1e1b2e' : 'rgba(15, 23, 42, 0.86)';
            ctx.fillRect(0, H - 54, W, 54);
            ctx.strokeStyle = p1Col;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, H - 54);
            ctx.lineTo(W, H - 54);
            ctx.stroke();
            // Laser net with top beacon
            ctx.save();
            ctx.strokeStyle = '#f43f5e';
            ctx.shadowColor = '#f43f5e';
            ctx.shadowBlur = 12;
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(W / 2, H - 54);
            ctx.lineTo(W / 2, H - 220);
            ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(W / 2, H - 220, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            ctx.strokeStyle = p1Col;
            ctx.lineWidth = 4;
            ctx.strokeRect(18, H / 2 - 96, 12, 192);
            ctx.strokeStyle = p2Col;
            ctx.strokeRect(W - 30, H / 2 - 96, 12, 192);
            ctx.setLineDash([8, 8]);
            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.beginPath();
            ctx.moveTo(W / 2, 24);
            ctx.lineTo(W / 2, H - 24);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Floating Golden Bonus Fire Ring
          const ring = bonusRingRef.current;
          ctx.save();
          ctx.beginPath();
          ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
          ctx.strokeStyle = ring.cooldown > 0 ? 'rgba(250, 204, 21, 0.25)' : '#facc15';
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 6]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        } else if (s.arenaShape === 'split') {
          ctx.save();
          ctx.setLineDash([10, 10]);
          ctx.strokeStyle = `${p1Col}55`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(W / 2, 24);
          ctx.lineTo(W / 2, H - 24);
          ctx.stroke();
          ctx.restore();
        }

        // Live curved aim trajectory preview in gravity_sling!
        if (s.archetype === 'gravity_sling' && playStateRef.current === 'playing') {
          const p1f = p1Ref.current;
          let tx = p1f.x + Math.cos(p1f.angle) * 26;
          let ty = p1f.y + Math.sin(p1f.angle) * 26;
          const sp = 490 * s.speedScale;
          let tvx = Math.cos(p1f.angle) * sp;
          let tvy = Math.sin(p1f.angle) * sp;
          ctx.save();
          for (let step = 0; step < 18; step++) {
            for (const h of hazardsRef.current) {
              if (h.kind !== 'well') continue;
              const dx = h.x - tx;
              const dy = h.y - ty;
              const d = Math.hypot(dx, dy) || 1;
              if (d < 225) {
                tvx += (dx / d) * 520 * s.hazardIntensity * 0.04;
                tvy += (dy / d) * 520 * s.hazardIntensity * 0.04;
              }
            }
            tx += tvx * 0.04;
            ty += tvy * 0.04;
            ctx.globalAlpha = Math.max(0.12, 0.72 - step * 0.035);
            ctx.fillStyle = p1Col;
            ctx.beginPath();
            ctx.arc(tx, ty, 3, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Hazards render (rich animated accretion disks, portals, chrome mirrors, laser gates, wave drones)
        for (const h of hazardsRef.current) {
          ctx.save();
          ctx.translate(h.x, h.y);
          if (h.kind === 'well') {
            // Swirling gravitational accretion rings
            ctx.strokeStyle = 'rgba(168, 85, 247, 0.22)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, h.r + 22 + Math.sin(now * 0.005) * 4, 0, Math.PI * 2);
            ctx.stroke();
            ctx.rotate(h.angle);
            ctx.beginPath();
            ctx.arc(0, 0, h.r, 0, Math.PI * 2);
            ctx.fillStyle = '#09090b';
            ctx.fill();
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 3.5;
            ctx.stroke();
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, h.r + 8, 0, Math.PI * 1.15);
            ctx.stroke();
          } else if (h.kind === 'portalA' || h.kind === 'portalB') {
            const pCol = h.kind === 'portalA' ? '#22d3ee' : '#f59e0b';
            ctx.rotate(h.angle * 2);
            ctx.strokeStyle = pCol;
            ctx.shadowColor = pCol;
            ctx.shadowBlur = 12;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(0, 0, h.r, 0, Math.PI * 1.6);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, 0, h.r * 0.55, Math.PI, Math.PI * 2.5);
            ctx.stroke();
          } else if (h.kind === 'mirror') {
            ctx.rotate(h.angle);
            ctx.fillStyle = '#f8fafc';
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 10;
            ctx.fillRect(-5, -h.r, 10, h.r * 2);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(-2, -h.r + 4, 4, h.r * 2 - 8);
          } else if (h.kind === 'laser_gate') {
            const gateOn = Math.sin(roundTimerRef.current * 2.4 + h.angle) > 0.15;
            ctx.strokeStyle = gateOn ? '#f43f5e' : 'rgba(244, 63, 94, 0.25)';
            ctx.lineWidth = gateOn ? 8 : 2;
            if (gateOn) {
              ctx.shadowColor = '#f43f5e';
              ctx.shadowBlur = 14;
            }
            ctx.beginPath();
            ctx.moveTo(-h.r, 0);
            ctx.lineTo(h.r, 0);
            ctx.stroke();
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(-h.r - 6, -7, 12, 14);
            ctx.fillRect(h.r - 6, -7, 12, 14);
          } else if (h.kind === 'drone') {
            ctx.rotate(h.angle);
            const dCol =
              h.subkind === 'bomber' ? '#c084fc' : h.subkind === 'turret' ? '#ef4444' : '#fb923c';
            ctx.fillStyle = dCol;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let k = 0; k < (h.subkind === 'bomber' ? 6 : 4); k++) {
              const a = (Math.PI * 2 * k) / (h.subkind === 'bomber' ? 6 : 4);
              const px = Math.cos(a) * h.r;
              const py = Math.sin(a) * h.r;
              if (k === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.rotate(h.angle);
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.arc(0, 0, h.r * 0.75, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fecdd3';
            ctx.lineWidth = 2;
            for (let k = 0; k < 6; k++) {
              const a = (Math.PI / 3) * k;
              ctx.beginPath();
              ctx.moveTo(Math.cos(a) * h.r * 0.6, Math.sin(a) * h.r * 0.6);
              ctx.lineTo(Math.cos(a) * h.r * 1.15, Math.sin(a) * h.r * 1.15);
              ctx.stroke();
            }
          }
          ctx.restore();
        }

        // Render live Arena Pickups / Nitro Pads / Energy Cores
        for (const pk of pickupsRef.current) {
          ctx.save();
          ctx.translate(pk.x, pk.y);
          const scale = 1 + Math.sin(pk.pulse) * 0.12;
          ctx.scale(scale, scale);
          const pkCol =
            pk.kind === 'overdrive'
              ? '#fbbf24'
              : pk.kind === 'shield'
                ? '#34d399'
                : pk.kind === 'heal'
                  ? '#4ade80'
                  : pk.kind === 'nitro'
                    ? '#f97316'
                    : '#facc15';
          ctx.beginPath();
          ctx.arc(0, 0, pk.r, 0, Math.PI * 2);
          ctx.fillStyle = `${pkCol}33`;
          ctx.fill();
          ctx.strokeStyle = pkCol;
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 13px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(
            pk.kind === 'overdrive'
              ? '⚡'
              : pk.kind === 'shield'
                ? '🛡'
                : pk.kind === 'heal'
                  ? '+'
                  : pk.kind === 'nitro'
                    ? '»'
                    : '★',
            0,
            5
          );
          ctx.restore();
        }

        // Layered glowing Tron light-ribbon trails in trail_racer
        if (s.archetype === 'trail_racer') {
          for (const [idx, f] of ([p1Ref.current, p2Ref.current] as const).entries()) {
            if (f.trail.length < 2) continue;
            const col = idx === 0 ? p1Col : p2Col;
            ctx.save();
            ctx.strokeStyle = col;
            ctx.shadowColor = col;
            ctx.shadowBlur = 12;
            ctx.lineWidth = 8;
            ctx.beginPath();
            f.trail.forEach((pt, i) => {
              if (i === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            });
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
          }
        }

        // Draw archetype-specific distinct fighters / athletes / lightcycles!
        for (const [idx, f] of ([p1Ref.current, p2Ref.current] as const).entries()) {
          const col = idx === 0 ? p1Col : p2Col;

          // Ground shadow for gravity volleyball athletes
          if (s.archetype === 'ball_sport' && s.gravity >= 0.45) {
            ctx.save();
            const hRatio = clamp(1 - (H - 78 - f.y) / 260, 0.35, 1);
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath();
            ctx.ellipse(f.x, H - 55, 22 * hRatio, 6 * hRatio, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          ctx.save();
          ctx.translate(f.x, f.y);
          if (f.shieldTimer > 0) {
            ctx.beginPath();
            ctx.arc(0, 0, 32, 0, Math.PI * 2);
            ctx.strokeStyle = '#34d399';
            ctx.lineWidth = 3;
            ctx.stroke();
          }
          if (f.freezeTimer > 0) {
            ctx.beginPath();
            ctx.arc(0, 0, 30, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(103, 232, 249, 0.35)';
            ctx.fill();
          }

          ctx.fillStyle = col;
          ctx.shadowColor = col;
          ctx.shadowBlur = curTheme === 'atari' ? 6 : 12;

          if (s.archetype === 'ball_sport') {
            // Expressive cyber-athlete dome + visor + directional tilt
            ctx.rotate(clamp(f.vx * 0.0008, -0.25, 0.25));
            ctx.beginPath();
            ctx.arc(0, 0, 22, Math.PI, 0);
            ctx.lineTo(22, 18);
            ctx.lineTo(-22, 18);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();
            // Glowing visor eyes facing opponent
            const eyeX = idx === 0 ? 7 : -7;
            ctx.fillStyle = '#09090b';
            ctx.fillRect(eyeX - 7, -8, 14, 7);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(eyeX - 4, -6, 8, 3);
          } else if (s.archetype === 'trail_racer') {
            // Sleek Tron Lightcycle with headlight beam
            ctx.rotate(f.angle);
            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.beginPath();
            ctx.moveTo(18, 0);
            ctx.lineTo(54, -16);
            ctx.lineTo(54, 16);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = col;
            ctx.fillRect(-20, -8, 38, 16);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(10, -5, 10, 10);
            ctx.fillStyle = '#09090b';
            ctx.fillRect(-10, -4, 14, 8);
          } else if (s.archetype === 'gravity_sling') {
            // Orbital rail-turret cruiser with gyro ring
            ctx.rotate(f.angle);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, 17, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(0, 0, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillRect(8, -5, 18, 10);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(22, -3, 6, 6);
          } else {
            // Sleek twin-wing arcade starfighter with animated engine flame
            ctx.rotate(f.angle);
            const flame = 8 + Math.sin(now * 0.03) * 5;
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(-14, -5);
            ctx.lineTo(-14 - flame, 0);
            ctx.lineTo(-14, 5);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.moveTo(24, 0);
            ctx.lineTo(-14, -17);
            ctx.lineTo(-8, -5);
            ctx.lineTo(-16, 0);
            ctx.lineTo(-8, 5);
            ctx.lineTo(-14, 17);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.8;
            ctx.stroke();
            // Cockpit canopy
            ctx.fillStyle = '#09090b';
            ctx.beginPath();
            ctx.ellipse(4, 0, 7, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // HP bar for combat archetypes
          if (s.archetype !== 'ball_sport' && s.archetype !== 'trail_racer') {
            ctx.fillStyle = 'rgba(0,0,0,0.65)';
            ctx.fillRect(f.x - 24, f.y - 35, 48, 6);
            ctx.fillStyle = col;
            ctx.fillRect(f.x - 24, f.y - 35, 48 * (f.hp / f.maxHp), 6);
          }
        }

        // Ball render with comet trail in ball_sport
        if (s.archetype === 'ball_sport') {
          const b = ballRef.current;
          for (let i = 0; i < b.trail.length; i++) {
            const pt = b.trail[i];
            const ratio = (i + 1) / b.trail.length;
            ctx.save();
            ctx.globalAlpha = ratio * 0.45;
            ctx.fillStyle = b.fire ? '#fb923c' : p1Col;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, b.r * ratio * 0.85, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.save();
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fillStyle = b.fire ? '#fb923c' : '#ffffff';
          ctx.shadowColor = b.fire ? '#f97316' : p1Col;
          ctx.shadowBlur = b.fire ? 18 : 10;
          ctx.fill();
          ctx.strokeStyle = b.fire ? '#fef08a' : p1Col;
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }

        // 5 Distinct Weapon Projectiles (laser beam, spinning Tron disc, bomb orb, crescent wave, plasma comet)
        for (const pr of projectilesRef.current) {
          // Weapon ribbon trail
          if (pr.trail.length > 1) {
            ctx.save();
            ctx.strokeStyle = pr.color;
            ctx.globalAlpha = 0.42;
            ctx.lineWidth = s.projectileStyle === 'laser' ? 3 : 4;
            ctx.beginPath();
            pr.trail.forEach((pt, idx) => {
              if (idx === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            });
            ctx.stroke();
            ctx.restore();
          }

          ctx.save();
          ctx.translate(pr.x, pr.y);
          const velAngle = Math.atan2(pr.vy, pr.vx);
          ctx.shadowColor = pr.color;
          ctx.shadowBlur = 10;

          if (s.projectileStyle === 'laser' && pr.owner !== 0) {
            ctx.rotate(velAngle);
            ctx.fillStyle = pr.color;
            ctx.fillRect(-14, -3, 28, 6);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-10, -1.5, 20, 3);
          } else if (s.projectileStyle === 'disc' && pr.owner !== 0) {
            ctx.rotate(pr.spin ?? 0);
            ctx.strokeStyle = pr.color;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-pr.radius + 2, 0);
            ctx.lineTo(pr.radius - 2, 0);
            ctx.stroke();
          } else if (s.projectileStyle === 'wave' && pr.owner !== 0) {
            ctx.rotate(velAngle);
            ctx.strokeStyle = pr.color;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(-4, 0, pr.radius, -Math.PI * 0.42, Math.PI * 0.42);
            ctx.stroke();
          } else if (s.projectileStyle === 'bomb' && pr.owner !== 0) {
            const pulse = 1 + Math.sin(now * 0.025) * 0.2;
            ctx.scale(pulse, pulse);
            ctx.fillStyle = pr.color;
            ctx.beginPath();
            ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2;
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
            ctx.fillStyle = pr.color;
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Particles
      for (const pt of particlesRef.current) {
        ctx.save();
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
        ctx.restore();
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [activateGridCell, awardPoint, fireProjectile, flashCallout, resetRound, spawnBurst]);

  const panelBg = isAtari
    ? 'bg-[#17120e]/95 border-[#4c3a27]'
    : 'bg-slate-950/85 border-white/15';

  return (
    <div ref={stageRef} className="w-full space-y-3">
      {/* Top HUD Bar */}
      <div
        className={`rounded-2xl border p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 ${panelBg}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <InGameAvatarThumb playerName={playerName} theme={theme} accentHex={spec.accentHex} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                {isEn ? `DAILY AGENT · ${spec.dateKey}` : `АГЕНТ ДНЯ · ${spec.dateKey}`}
              </span>
              <h2 className="text-sm sm:text-base font-black text-white truncate">
                {isIgorMode ? `${titleText} · ${isEn ? 'BOSS I-I-GOR' : 'БОСС И-И-ГОРЬ'}` : titleText}
              </h2>
            </div>
            <p className="text-xs text-slate-400 truncate mt-0.5">
              {isEn ? `Inspired by ${spec.inspiredBy}` : `Вдохновлено: ${spec.inspiredBy}`} · {hookText}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 rounded-lg bg-black/45 border border-white/10 font-mono-tabular text-sm font-black text-amber-300">
            {scores.p1} : {scores.p2}{' '}
            <span className="text-[11px] font-normal text-slate-400">/ {winScore}</span>
          </div>

          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(spec.id)}
              aria-pressed={isFavorite}
              aria-label={isEn ? 'Toggle favorite' : 'В избранное'}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                isFavorite
                  ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:border-rose-400/60'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-rose-400 text-rose-400' : ''}`} />
              <span>{isFavorite ? (isEn ? 'Liked' : 'В избранном') : isEn ? 'Like' : 'Лайк'}</span>
            </button>
          )}

          {theme === 'modern' && onRegenerateModernDesign && (
            <button
              type="button"
              onClick={onRegenerateModernDesign}
              className="px-2.5 py-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={togglePause}
            disabled={playState !== 'playing' && playState !== 'paused'}
            className="p-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
            aria-label={isEn ? 'Pause' : 'Пауза'}
          >
            {playState === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={startMatch}
            className="p-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 cursor-pointer"
            aria-label={isEn ? 'Restart' : 'Заново'}
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 cursor-pointer"
            aria-label={isEn ? 'Fullscreen' : 'Во весь экран'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {onExitGame && (
            <button
              type="button"
              onClick={handleExitGame}
              className="px-2.5 py-1.5 rounded-lg border border-rose-400/40 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              aria-label={isEn ? 'Exit game' : 'Выйти из игры'}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isEn ? 'Exit' : 'Выход'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Canvas Stage */}
      <div
        className="relative w-full mx-auto aspect-[960/570] rounded-2xl overflow-hidden border border-white/15 bg-black shadow-2xl select-none"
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
          className="w-full h-full block cursor-crosshair"
          aria-label={titleText}
        />

        {crtScanlines && (
          <div className="pointer-events-none absolute inset-0 crt-scanlines opacity-65" />
        )}

        {callout && playState === 'playing' && (
          <div className="pointer-events-none absolute top-12 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg bg-black/85 border border-amber-400/50 text-amber-300 text-xs sm:text-sm font-black tracking-wide text-center">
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
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 p-5 text-center gap-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
              {isEn ? `AI DAILY FORGE · INSPIRED BY ${spec.inspiredBy}` : `ИГРА ДНЯ ОТ АГЕНТА · ВДОХНОВЛЕНО ${spec.inspiredBy}`}
            </div>
            <div className="text-2xl sm:text-3xl font-black text-amber-300">{titleText}</div>
            <p className="max-w-lg text-xs sm:text-sm text-slate-200 leading-relaxed">{rulesText}</p>
            <div className="text-[11px] font-mono-tabular text-slate-300 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
              {controlsText}
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={startMatch}
                className="px-7 py-3 rounded-xl font-black text-sm bg-amber-500 hover:bg-amber-400 text-[#14100b] shadow-lg cursor-pointer"
              >
                {isEn ? 'Play Daily Game' : 'Запустить игру дня'}
              </button>
              {onExitGame && (
                <button
                  type="button"
                  onClick={handleExitGame}
                  className="px-5 py-3 rounded-xl font-bold text-sm border border-white/20 bg-white/10 hover:bg-white/20 text-slate-100 inline-flex items-center gap-2 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{isEn ? 'Back to Games' : 'К выбору игр'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {playState === 'paused' && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-3xl font-black text-amber-300">{isEn ? 'PAUSED' : 'ПАУЗА'}</div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={togglePause}
                className="px-6 py-2.5 rounded-xl font-black text-sm bg-amber-500 hover:bg-amber-400 text-[#14100b] cursor-pointer"
              >
                {isEn ? 'Resume' : 'Продолжить'}
              </button>
              {onExitGame && (
                <button
                  type="button"
                  onClick={handleExitGame}
                  className="px-5 py-2.5 rounded-xl font-bold text-sm border border-rose-400/45 bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 inline-flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{isEn ? 'Exit to Arcade' : 'Выйти к играм'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {playState === 'gameover' && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/78 p-6 text-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-2xl sm:text-3xl font-black text-amber-300">{winnerTitle}</div>
            <div className="font-mono-tabular text-2xl font-black text-white">
              {scores.p1} : {scores.p2}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={startMatch}
                className="px-7 py-3 rounded-xl font-black text-sm bg-amber-500 hover:bg-amber-400 text-[#14100b] cursor-pointer"
              >
                {isEn ? 'Play Again' : 'Сыграть ещё'}
              </button>
              {onExitGame && (
                <button
                  type="button"
                  onClick={handleExitGame}
                  className="px-6 py-3 rounded-xl font-bold text-sm border border-white/25 bg-white/10 hover:bg-white/20 text-white inline-flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{isEn ? 'Exit to Arcade' : 'Выйти к играм'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Touch / Mobile Controls */}
      <div className="grid grid-cols-5 gap-2 md:hidden">
        <button
          type="button"
          {...makeHoldButtonProps((p) => {
            keysRef.current['KeyA'] = p;
          })}
          className="py-3 rounded-xl bg-white/10 border border-white/15 font-bold text-sm"
        >
          ◀
        </button>
        <button
          type="button"
          {...makeHoldButtonProps((p) => {
            keysRef.current['KeyW'] = p;
          })}
          className="py-3 rounded-xl bg-white/10 border border-white/15 font-bold text-sm"
        >
          ▲
        </button>
        <button
          type="button"
          {...makeHoldButtonProps((p) => {
            keysRef.current['KeyS'] = p;
          })}
          className="py-3 rounded-xl bg-white/10 border border-white/15 font-bold text-sm"
        >
          ▼
        </button>
        <button
          type="button"
          {...makeHoldButtonProps((p) => {
            keysRef.current['KeyD'] = p;
          })}
          className="py-3 rounded-xl bg-white/10 border border-white/15 font-bold text-sm"
        >
          ▶
        </button>
        <button
          type="button"
          {...makeTapButtonProps(() => {
            if (spec.archetype === 'grid_blitz') activateGridCell(1, gridP1Ref.current.cursor);
            else fireProjectile(1);
          })}
          className="py-3 rounded-xl bg-amber-500 text-[#14100b] font-black text-xs"
        >
          ⚡
        </button>
      </div>

      {/* Boss I-I-Gor Counter-Tricks Strip (1–4) */}
      {isIgorMode && (
        <div className={`rounded-2xl border p-3 space-y-2 ${panelBg}`}>
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-rose-300">
              {isEn ? `Counter-Tricks (1–4) · ${titleText}` : `Финты И-И-горя (1–4) · ${titleText}`}
            </span>
            <span className="font-mono-tabular font-bold text-amber-300">
              {isEn ? 'Energy' : 'Энергия'}: {energy}%
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {spec.tricks.map((tr) => (
              <button
                key={tr.key}
                type="button"
                onClick={() => triggerTrick(tr.key)}
                disabled={energy < tr.cost || playState !== 'playing'}
                className="px-2.5 py-2 rounded-xl border border-rose-500/40 bg-rose-950/45 hover:bg-rose-900/55 disabled:opacity-45 text-xs font-bold text-rose-100 cursor-pointer text-left truncate"
              >
                {tr.key} · {isEn ? tr.nameEn : tr.nameRu} ({tr.cost}%)
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Special Ability + Daily Scout Discovery Sources */}
      <div className={`rounded-2xl border p-3.5 space-y-2 text-xs ${panelBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-emerald-300">
            {isEn ? 'Daily Scout Discovery Brief' : 'Находка ежедневного агента'} · {spec.inspiredBy}
          </span>
          <button
            type="button"
            onClick={() => triggerSpecialAbility(1)}
            disabled={playState !== 'playing'}
            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-40 text-amber-200 font-bold cursor-pointer"
          >
            Shift · {abilityLabel}
          </button>
        </div>
        <p className="text-slate-300 leading-relaxed">{summaryText}</p>
        {spec.sources.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] text-slate-400">
              {isEn ? 'Sources:' : 'Источники поиска:'}
            </span>
            {spec.sources
              .filter((src) => isSafeExternalUrl(src.uri))
              .map((src) => (
                <a
                  key={src.uri}
                  href={src.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-cyan-300 hover:text-cyan-200 transition-colors"
                >
                  <span className="truncate max-w-[180px]">{src.title}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};
