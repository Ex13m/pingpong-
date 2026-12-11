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
import { soundEngine } from '../game/soundEngine';
import { useArcadeFullscreen } from '../game/useArcadeFullscreen';
import {
  CpuDifficulty,
  GameMode,
  ModernDesignConfig,
  PlayState,
  VisualTheme,
} from '../types';

interface CyberTowersArenaProps {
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
const TERRAIN_STEP = 4;
const TERRAIN_LEN = Math.ceil(W / TERRAIN_STEP) + 1;
const P1_TOWER_X = 116;
const P2_TOWER_X = W - 116;
const GRAV = 420;

interface TowerState {
  x: number;
  hp: number;
  angle: number; // radians
  power: number; // 240..780
  reloadUntil: number;
  shieldHits: number;
  ricochetArmed: boolean;
}

interface Shell {
  x: number;
  y: number;
  vx: number;
  vy: number;
  owner: 1 | 2;
  damage: number;
  craterR: number;
  bouncesLeft: number;
  mega: boolean;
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

function generateTerrain(): number[] {
  const arr = new Array<number>(TERRAIN_LEN);
  const p1 = Math.random() * Math.PI * 2;
  const p2 = Math.random() * Math.PI * 2;
  const peakH = 115 + Math.random() * 80;
  for (let i = 0; i < TERRAIN_LEN; i++) {
    const x = i * TERRAIN_STEP;
    const norm = x / W;
    // Flat plateaus under both towers, dramatic mountain ridge in middle
    const centerBump = Math.sin(norm * Math.PI) ** 1.4 * peakH;
    const ridge = Math.sin(norm * 11 + p1) * 26 + Math.cos(norm * 23 + p2) * 12;
    const edgeFlatten = Math.min(1, Math.min(Math.abs(x - P1_TOWER_X), Math.abs(x - P2_TOWER_X)) / 75);
    const y = 455 - (centerBump + ridge) * edgeFlatten;
    arr[i] = Math.max(210, Math.min(515, y));
  }
  return arr;
}

export const CyberTowersArena: React.FC<CyberTowersArenaProps> = ({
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
  const terrainRef = useRef<number[]>(generateTerrain());
  const windRef = useRef(0);
  const p1Ref = useRef<TowerState>({
    x: P1_TOWER_X,
    hp: 100,
    angle: -0.78,
    power: 560,
    reloadUntil: 0,
    shieldHits: 0,
    ricochetArmed: false,
  });
  const p2Ref = useRef<TowerState>({
    x: P2_TOWER_X,
    hp: 100,
    angle: -Math.PI + 0.78,
    power: 560,
    reloadUntil: 0,
    shieldHits: 0,
    ricochetArmed: false,
  });

  const shellsRef = useRef<Shell[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const shotsRef = useRef(0);
  const energyRef = useRef(100);
  const roundPauseUntilRef = useRef(0);

  // Tricks & Boss Cheats
  const megaShellArmedRef = useRef(false);
  const bossJamUntilRef = useRef(0);
  const nextCheatAtRef = useRef(0);
  const aiNextShotAtRef = useRef(0);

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
      const sp = 60 + Math.random() * 230;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        color,
        size: 3 + Math.random() * 4,
      });
    }
  }, []);

  const terrainYAt = useCallback((x: number): number => {
    const idx = Math.max(0, Math.min(TERRAIN_LEN - 1, Math.round(x / TERRAIN_STEP)));
    return terrainRef.current[idx] ?? 460;
  }, []);

  const carveCrater = useCallback((cx: number, cy: number, r: number) => {
    const arr = terrainRef.current;
    for (let i = 0; i < TERRAIN_LEN; i++) {
      const x = i * TERRAIN_STEP;
      const dx = x - cx;
      if (Math.abs(dx) < r) {
        const dy = Math.sqrt(r * r - dx * dx);
        const craterFloor = cy + dy;
        if (craterFloor > arr[i]) {
          arr[i] = Math.min(545, craterFloor);
        }
      }
    }
  }, []);

  const resetRound = useCallback(() => {
    terrainRef.current = generateTerrain();
    windRef.current = Math.round((Math.random() - 0.5) * 140);
    shellsRef.current = [];
    p1Ref.current = {
      x: P1_TOWER_X,
      hp: 100,
      angle: -0.78,
      power: 560,
      reloadUntil: 0,
      shieldHits: 0,
      ricochetArmed: false,
    };
    p2Ref.current = {
      x: P2_TOWER_X,
      hp: 100,
      angle: -Math.PI + 0.78,
      power: 560,
      reloadUntil: 0,
      shieldHits: 0,
      ricochetArmed: false,
    };
    megaShellArmedRef.current = false;
    bossJamUntilRef.current = 0;
    nextCheatAtRef.current = performance.now() + 7500;
    aiNextShotAtRef.current = performance.now() + 1400;
  }, []);

  const fireCannon = useCallback(
    (who: 1 | 2, spread = false) => {
      if (playStateRef.current !== 'playing') return;
      const now = performance.now();
      const t = who === 1 ? p1Ref.current : p2Ref.current;
      if (!spread && now < t.reloadUntil) return;
      if (!spread) t.reloadUntil = now + 980;

      const baseY = terrainYAt(t.x) - 24;
      const isMega = who === 1 && megaShellArmedRef.current;
      if (isMega) megaShellArmedRef.current = false;
      const bounces = t.ricochetArmed || spread ? 2 : 0;
      t.ricochetArmed = false;

      const angles = spread ? [t.angle - 0.08, t.angle, t.angle + 0.08] : [t.angle];
      for (const a of angles) {
        shellsRef.current.push({
          x: t.x + Math.cos(a) * 28,
          y: baseY + Math.sin(a) * 28,
          vx: Math.cos(a) * t.power,
          vy: Math.sin(a) * t.power,
          owner: who,
          damage: isMega ? 48 : spread ? 20 : 28,
          craterR: isMega ? 48 : 30,
          bouncesLeft: bounces,
          mega: isMega,
          trail: [],
        });
      }
      shotsRef.current += 1;
      soundEngine.playShoot(isMega || spread);
      spawnBurst(t.x + Math.cos(t.angle) * 26, baseY + Math.sin(t.angle) * 26, '#fde047', 8);
    },
    [spawnBurst, terrainYAt]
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
        megaShellArmedRef.current = true;
        soundEngine.playTrickSfx('smash');
        flashCallout('🔥 МЕГА-СНАРЯД x2 ЗАРЯЖЕН!', true);
      } else if (slot === 2) {
        p1Ref.current.shieldHits = 2;
        soundEngine.playTrickSfx('shield');
        flashCallout('🛡 ЭНЕРГОКУПОЛ БАШНИ (+2 ХИТА)!', true);
      } else if (slot === 3) {
        bossJamUntilRef.current = now + 4200;
        soundEngine.playTrickSfx('freeze');
        flashCallout('❄ ПУШКА И-И-ГОРЯ ЗАМОРОЖЕНА! (4.2с)', true);
      } else {
        fireCannon(1, true);
        soundEngine.playTrickSfx('intercept');
        flashCallout('✨ ТРОЙНОЙ РИКОШЕТ-ЗАЛП!', true);
      }
    },
    [fireCannon, flashCallout, isIgorMode]
  );

  const finishMatch = useCallback(
    (playerWon: boolean) => {
      playStateRef.current = 'gameover';
      setPlayState('gameover');
      const isBoss = modeRef.current === 'cpu' && difficultyRef.current === 'iigor';
      if (modeRef.current === 'local2p') {
        setWinnerText(playerWon ? 'ПОБЕДИЛ ИГРОК 1!' : 'ПОБЕДИЛ ИГРОК 2!');
      } else if (playerWon) {
        setWinnerText(isBoss ? 'ЦИТАДЕЛЬ И-И-ГОРЯ ПОВЕРЖЕНА!' : 'ПОБЕДА В КИБЕР-БАШНЯХ!');
      } else {
        setWinnerText(isBoss ? 'И-И-ГОРЬ СНЁС ТВОЮ БАШНЮ!' : 'БАШНЯ РАЗРУШЕНА!');
      }
      if (playerWon) {
        soundEngine.playVictory();
        if (isBoss) soundEngine.speakRussian('Моя неприступная башня в руинах!');
      } else {
        soundEngine.playGameOver();
        if (isBoss) soundEngine.speakRussian('Прямое попадание! Артиллерия за И-И-горем!');
      }
      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode: modeRef.current,
          cpuDifficulty: difficultyRef.current,
          won: playerWon,
          maxRally: Math.max(shotsRef.current, 1),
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
    shotsRef.current = 0;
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
            soundEngine.speakRussian('Орудия к бою! Снеси цитадель И-И-горя!');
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
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (playStateRef.current === 'idle' || playStateRef.current === 'gameover') {
        if (e.code === 'Space' || e.code === 'Enter') startMatch();
        return;
      }
      if (playStateRef.current !== 'playing') return;

      keysRef.current.add(e.code);
      if (e.code === 'Space') fireCannon(1);
      if (e.code === 'ShiftLeft' || e.code === 'KeyE') {
        p1Ref.current.ricochetArmed = true;
        soundEngine.playPowerup();
        flashCallout('⚡ РИКОШЕТ-СНАРЯД P1 ГОТОВ!');
      }
      if (modeRef.current === 'local2p') {
        if (e.code === 'Enter' || e.code === 'NumpadEnter') fireCannon(2);
        if (e.code === 'ShiftRight' || e.code === 'ControlRight') {
          p2Ref.current.ricochetArmed = true;
          soundEngine.playPowerup();
          flashCallout('⚡ РИКОШЕТ-СНАРЯД P2 ГОТОВ!');
        }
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
  }, [exitFullscreen, fireCannon, flashCallout, isIgorMode, startMatch, toggleFullscreen, togglePause, triggerTrick]);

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
      const paused = now < roundPauseUntilRef.current;

      if (playing && !paused) {
        // Boss cheats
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
              windRef.current = (windRef.current >= 0 ? -1 : 1) * (110 + Math.random() * 65);
              flashCallout('И-И-ГОРЬ: УРАГАННЫЙ СДВИГ ВЕТРА!', true);
            } else if (roll === 1) {
              p2Ref.current.shieldHits = 1;
              flashCallout('И-И-ГОРЬ: ЭНЕРГОЩИТ ЦИТАДЕЛИ!', true);
            } else {
              fireCannon(2, true);
              flashCallout('И-И-ГОРЬ: КАССЕТНЫЙ ЗАЛП x3!', true);
            }
          }
        }

        const p1 = p1Ref.current;
        const p2 = p2Ref.current;
        const keys = keysRef.current;
        const is2p = modeRef.current === 'local2p';

        // P1 aim & power
        if (keys.has('KeyW') || (!is2p && keys.has('ArrowUp'))) {
          p1.angle = Math.max(-1.42, p1.angle - dt * 1.15);
        }
        if (keys.has('KeyS') || (!is2p && keys.has('ArrowDown'))) {
          p1.angle = Math.min(-0.18, p1.angle + dt * 1.15);
        }
        if (keys.has('KeyD') || (!is2p && keys.has('ArrowRight'))) {
          p1.power = Math.min(820, p1.power + dt * 260);
        }
        if (keys.has('KeyA') || (!is2p && keys.has('ArrowLeft'))) {
          p1.power = Math.max(260, p1.power - dt * 260);
        }

        // P2 / AI aim & fire
        if (now >= bossJamUntilRef.current) {
          if (is2p) {
            if (keys.has('ArrowUp')) {
              p2.angle = Math.min(-Math.PI + 1.42, p2.angle + dt * 1.15);
            }
            if (keys.has('ArrowDown')) {
              p2.angle = Math.max(-Math.PI + 0.18, p2.angle - dt * 1.15);
            }
            if (keys.has('ArrowLeft')) {
              p2.power = Math.min(820, p2.power + dt * 260);
            }
            if (keys.has('ArrowRight')) {
              p2.power = Math.max(260, p2.power - dt * 260);
            }
          } else if (now >= aiNextShotAtRef.current) {
            // Compute ballistic solution toward P1 with difficulty-scaled spread!
            const spread =
              difficultyRef.current === 'easy'
                ? 95
                : difficultyRef.current === 'pro'
                ? 48
                : difficultyRef.current === 'master'
                ? 22
                : 18;
            const aimAngle = -Math.PI + (0.72 + Math.random() * 0.36);
            const dx = P1_TOWER_X - P2_TOWER_X; // negative
            const cosA = Math.cos(aimAngle);
            const sinA = Math.sin(aimAngle);
            // Approximate flight time t ~ 1.75s, solve speed compensating wind
            const estT = 1.6 + Math.random() * 0.4;
            const neededVx = (dx - 0.5 * windRef.current * estT * estT) / estT;
            const estPower = Math.max(360, Math.min(790, neededVx / cosA + (Math.random() - 0.5) * spread));
            p2.angle = aimAngle;
            p2.power = estPower;
            // Ensure high enough arc to clear mountain
            if (Math.abs(sinA * estPower) < 310) p2.power = Math.min(800, p2.power + 95);
            fireCannon(2);
            const cd =
              difficultyRef.current === 'easy'
                ? 2400
                : difficultyRef.current === 'pro'
                ? 1750
                : 1350;
            aiNextShotAtRef.current = now + cd + Math.random() * 500;
          }
        }

        // Update shells
        for (let i = shellsRef.current.length - 1; i >= 0; i--) {
          const sh = shellsRef.current[i];
          sh.vx += windRef.current * dt;
          sh.vy += GRAV * dt;
          sh.x += sh.vx * dt;
          sh.y += sh.vy * dt;
          sh.trail.push({ x: sh.x, y: sh.y });
          if (sh.trail.length > 16) sh.trail.shift();

          // Side walls ricochet or out of bounds
          if (sh.x < 6 || sh.x > W - 6) {
            if (sh.bouncesLeft > 0) {
              sh.bouncesLeft -= 1;
              sh.vx = -sh.vx * 0.85;
              sh.x = Math.max(8, Math.min(W - 8, sh.x));
              soundEngine.playWallBounce();
            } else {
              shellsRef.current.splice(i, 1);
              continue;
            }
          }

          // Check direct tower hits
          let hit = false;
          for (const [targetIdx, tower] of [
            [1, p1],
            [2, p2],
          ] as const) {
            if (sh.owner === targetIdx && sh.trail.length < 6) continue;
            const ty = terrainYAt(tower.x) - 18;
            if (Math.hypot(sh.x - tower.x, sh.y - ty) < 30) {
              if (tower.shieldHits > 0) {
                tower.shieldHits -= 1;
                soundEngine.playTrickSfx('shield');
                spawnBurst(tower.x, ty, '#34d399', 18);
                flashCallout('🛡 ЭНЕРГОЩИТ ПОГЛОТИЛ УДАР!');
              } else {
                tower.hp = Math.max(0, tower.hp - sh.damage);
                soundEngine.playExplosion(sh.mega);
                spawnBurst(sh.x, sh.y, sh.mega ? '#f43f5e' : '#fbbf24', 24);
                carveCrater(sh.x, sh.y, sh.craterR * 0.6);
                flashCallout(
                  targetIdx === 2
                    ? `💥 ПОПАДАНИЕ ПО БАШНЕ P2! −${sh.damage} HP`
                    : `💥 ПОПАДАНИЕ ПО БАШНЕ P1! −${sh.damage} HP`
                );
              }
              shellsRef.current.splice(i, 1);
              hit = true;
              break;
            }
          }
          if (hit) {
            if (p2.hp <= 0 || p1.hp <= 0) {
              const p1Won = p2.hp <= 0;
              if (p1Won) {
                scoresRef.current.p1 += 1;
                soundEngine.playScore(true);
              } else {
                scoresRef.current.p2 += 1;
                soundEngine.playScore(false);
              }
              setScores({ ...scoresRef.current });
              if (scoresRef.current.p1 >= winScoreRef.current) finishMatch(true);
              else if (scoresRef.current.p2 >= winScoreRef.current) finishMatch(false);
              else {
                roundPauseUntilRef.current = now + 1000;
                window.setTimeout(() => {
                  if (playStateRef.current === 'playing') resetRound();
                }, 900);
              }
            }
            continue;
          }

          // Terrain impact
          const groundY = terrainYAt(sh.x);
          if (sh.y >= groundY) {
            if (sh.bouncesLeft > 0) {
              sh.bouncesLeft -= 1;
              sh.y = groundY - 4;
              sh.vy = -Math.abs(sh.vy) * 0.72;
              soundEngine.playWallBounce();
              spawnBurst(sh.x, groundY, '#38bdf8', 8);
            } else {
              carveCrater(sh.x, groundY, sh.craterR);
              soundEngine.playExplosion(sh.mega);
              spawnBurst(sh.x, groundY, '#fb923c', 18);
              // Splash damage if close to a tower
              for (const tower of [p1, p2]) {
                const d = Math.hypot(sh.x - tower.x, groundY - (terrainYAt(tower.x) - 16));
                if (d < sh.craterR + 22 && tower.shieldHits === 0) {
                  tower.hp = Math.max(0, tower.hp - Math.round(sh.damage * 0.45));
                }
              }
              shellsRef.current.splice(i, 1);
            }
          }
        }
      }

      // Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 360 * dt;
        p.life -= dt;
        if (p.life <= 0) particlesRef.current.splice(i, 1);
      }

      // Render Backdrop
      if (curTheme === 'atari') {
        ctx.fillStyle = '#070910';
        ctx.fillRect(0, 0, W, H);
      } else if (curTheme === 'nano' && nanoArtImgRef.current) {
        ctx.drawImage(nanoArtImgRef.current, 0, 0, W, H);
        ctx.fillStyle = 'rgba(5, 8, 18, 0.36)';
        ctx.fillRect(0, 0, W, H);
      } else {
        drawModernCourtBackground(ctx, W, H, curDesign, modeRef.current === 'cpu' && difficultyRef.current === 'iigor', now, false);
      }

      // Draw destructible mountain terrain
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let i = 0; i < TERRAIN_LEN; i++) {
        ctx.lineTo(i * TERRAIN_STEP, terrainRef.current[i]);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      if (curTheme === 'atari') {
        ctx.fillStyle = '#2d2418';
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else {
        const tg = ctx.createLinearGradient(0, 220, 0, H);
        tg.addColorStop(0, curTheme === 'nano' ? '#334155' : '#1e293b');
        tg.addColorStop(1, '#090d1a');
        ctx.fillStyle = tg;
        ctx.fill();
        ctx.strokeStyle = curDesign.accentHex;
        ctx.lineWidth = 3;
        ctx.shadowColor = curDesign.accentHex;
        ctx.shadowBlur = 12;
        ctx.stroke();
      }
      ctx.restore();

      // Draw Towers
      const drawTower = (
        t: TowerState,
        color: string,
        label: string,
        jammed: boolean
      ) => {
        const gy = terrainYAt(t.x);
        ctx.save();
        // Base citadel
        ctx.fillStyle = jammed ? '#38bdf8' : color;
        ctx.shadowColor = color;
        ctx.shadowBlur = curTheme === 'atari' ? 0 : 12;
        ctx.fillRect(t.x - 22, gy - 26, 44, 28);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(t.x - 14, gy - 18, 28, 10);

        // Turret barrel
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(t.x, gy - 24);
        ctx.lineTo(t.x + Math.cos(t.angle) * 32, gy - 24 + Math.sin(t.angle) * 32);
        ctx.stroke();

        // Aim preview arc dots
        ctx.shadowBlur = 0;
        ctx.fillStyle = color;
        for (let k = 1; k <= 5; k++) {
          const st = k * 0.14;
          const ax = t.x + Math.cos(t.angle) * t.power * st + 0.5 * windRef.current * st * st;
          const ay = gy - 24 + Math.sin(t.angle) * t.power * st + 0.5 * GRAV * st * st;
          ctx.globalAlpha = 0.7 - k * 0.11;
          ctx.beginPath();
          ctx.arc(ax, ay, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Energy shield dome
        if (t.shieldHits > 0) {
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(t.x, gy - 16, 36, Math.PI, 0);
          ctx.stroke();
        }

        // HP bar & power readout
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(t.x - 32, gy + 8, 64, 8);
        ctx.fillStyle = t.hp > 40 ? '#4ade80' : '#f43f5e';
        ctx.fillRect(t.x - 31, gy + 9, (62 * t.hp) / 100, 6);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${label} · ${Math.round(((t.power - 260) / 560) * 100)}%`, t.x, gy - 44);
        ctx.restore();
      };

      drawTower(
        p1Ref.current,
        curTheme === 'atari' ? '#fbbf24' : curDesign.leftPaddleColor,
        modeRef.current === 'local2p' ? 'P1' : playerNameRef.current.slice(0, 8),
        false
      );
      drawTower(
        p2Ref.current,
        curTheme === 'atari' ? '#38bdf8' : curDesign.rightPaddleColor,
        modeRef.current === 'local2p'
          ? 'P2'
          : difficultyRef.current === 'iigor'
          ? 'И-И-ГОРЬ'
          : 'CPU',
        now < bossJamUntilRef.current
      );

      // Shells & trails
      for (const sh of shellsRef.current) {
        for (let i = 0; i < sh.trail.length; i++) {
          const pt = sh.trail[i];
          ctx.fillStyle = sh.mega ? '#f43f5e' : sh.owner === 1 ? '#fbbf24' : '#38bdf8';
          ctx.globalAlpha = ((i + 1) / sh.trail.length) * 0.5;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, sh.mega ? 5 : 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, sh.mega ? 7 : 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Particles
      for (const p of particlesRef.current) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.restore();
      }

      // Top Score & Wind Gauge
      ctx.save();
      ctx.fillStyle = curTheme === 'atari' ? '#fbbf24' : '#f8fafc';
      ctx.font = '900 28px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${scoresRef.current.p1}  :  ${scoresRef.current.p2}`, W / 2, 36);
      const wVal = Math.round(windRef.current);
      const wArrow = wVal > 8 ? '→' : wVal < -8 ? '←' : '•';
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText(`WIND ${wArrow} ${Math.abs(wVal)}`, W / 2, 58);
      ctx.restore();

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [carveCrater, finishMatch, fireCannon, flashCallout, resetRound, spawnBurst, terrainYAt]);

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
                  {isIgorMode ? 'КИБЕР-БАШНИ · БОСС И-И-ГОРЬ' : 'КИБЕР-БАШНИ'}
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
                aria-label="Кибер-Башни"
              />
              {crtScanlines && (
                <div className="pointer-events-none absolute inset-0 crt-scanlines opacity-65" />
              )}
              {callout && playState === 'playing' && (
                <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg bg-black/80 border border-amber-400/50 text-amber-300 text-xs sm:text-sm font-black tracking-wide text-center">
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
                    {isIgorMode ? 'КИБЕР-БАШНИ И-И-ГОРЯ' : 'КИБЕР-БАШНИ'}
                  </div>
                  <p className="max-w-lg text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {mode === 'local2p'
                      ? `Артиллерийская дуэль на разрушаемых горах до ${winScore} побед! P1 (W/S угол, A/D сила, Пробел залп, Shift рикошет) против P2 (↑/↓, ←/→, Enter, Прав. Shift)!`
                      : isIgorMode
                      ? `Разрушь цитадель И-И-горя ${winScore} раз с учётом ветра! W/S — угол, A/D — сила, Пробел — залп, Shift — рикошет-снаряд, 1–4 — финты!`
                      : `Боевая артиллерия 1 на 1 до ${winScore} разрушенных башен! W/S — угол пушки, A/D — мощность, Пробел — выстрел, Shift — рикошет!`}
                  </p>
                  <button
                    type="button"
                    onClick={startMatch}
                    className="px-6 py-2.5 text-sm font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14100b] cursor-pointer"
                  >
                    Огонь!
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
                −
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
                +
              </button>
            </div>
            <button
              type="button"
              onClick={() => fireCannon(1)}
              className="px-5 py-3 rounded-xl bg-amber-500 text-[#14100b] text-xs font-bold"
            >
              💥 Залп
            </button>
          </div>

          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2 shrink-0">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-amber-300 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Финты Кибер-Башен (1–4)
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
                  1 · Мега x2 (30%)
                </button>
                <button
                  type="button"
                  onClick={() => triggerTrick(2)}
                  className="px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5" />
                  2 · Купол (35%)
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
                  4 · Залп x3 (40%)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
