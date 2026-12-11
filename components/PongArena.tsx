import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InGameAvatarThumb, usePlayerAvatar } from './PlayerAvatar';
import {
  ArrowDown,
  ArrowUp,
  Flag,
  Flame,
  Magnet,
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
  WifiOff,
  Zap,
} from 'lucide-react';
import {
  drawModernBall,
  drawModernBallTrail,
  drawModernCourtBackground,
  drawModernPaddle,
} from '../game/modernCourtRenderer';
import {
  blurActiveButton,
  isTextInputFocused,
  makeHoldButtonProps,
} from '../game/controlHelpers';
import { soundEngine } from '../game/soundEngine';
import {
  BallEffect,
  CpuDifficulty,
  GameMode,
  MatchRoom,
  ModernDesignConfig,
  PlayState,
  VisualTheme,
} from '../types';

interface PongArenaProps {
  mode: GameMode;
  theme: VisualTheme;
  modernDesign: ModernDesignConfig;
  crtScanlines: boolean;
  winScore: number;
  cpuDifficulty: CpuDifficulty;
  playerName: string;
  onRematchStart?: () => void;
  onRegenerateModernDesign?: () => void;
  // Online 1v1 props
  onlineRoom?: MatchRoom | null;
  myUid?: string | null;
  onSyncHostState?: (state: {
    hostY: number;
    ballX: number;
    ballY: number;
    ballVx: number;
    ballVy: number;
    hostScore: number;
    guestScore: number;
    rally: number;
    ballEffect: BallEffect;
    winnerUid?: string;
    finishReason?: 'score' | 'forfeit';
  }) => void;
  onSyncGuestPaddle?: (guestY: number) => void;
  onForfeitOnline?: (guestY: number) => void;
  onClaimDisconnectWin?: () => Promise<boolean> | void;
  onRecordResult?: (result: {
    mode: GameMode;
    cpuDifficulty: CpuDifficulty;
    won: boolean;
    maxRally: number;
    playerScore: number;
    opponentScore: number;
  }) => void;
  onExitOnlineMatch?: () => void;
  onOpenTokenShop?: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface TrailDot {
  x: number;
  y: number;
  alpha: number;
  color: string;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
}

// Logical normalized coordinate space: 1000 x 620 (rendered crisply at HiDPI)
const COURT_W = 1000;
const COURT_H = 620;
const PADDLE_W = 16;
const BASE_PADDLE_H = 108;
const PADDLE_MARGIN = 36;
const BALL_R = 9;

const DIFFICULTY_LABELS: Record<CpuDifficulty, string> = {
  easy: 'Новичок',
  pro: 'Аркадный',
  master: 'Мастер',
  iigor: 'БОСС И-И-ГОРЬ',
};

export const PongArena: React.FC<PongArenaProps> = ({
  mode,
  theme,
  modernDesign,
  crtScanlines,
  winScore,
  cpuDifficulty,
  playerName,
  onRematchStart,
  onRegenerateModernDesign,
  onlineRoom = null,
  myUid = null,
  onSyncHostState,
  onSyncGuestPaddle,
  onForfeitOnline,
  onClaimDisconnectWin,
  onRecordResult,
  onExitOnlineMatch,
  onOpenTokenShop,
}) => {
  const isAtari = theme === 'atari';
  const { avatarDirectory } = usePlayerAvatar();
  const isIgorMode = mode === 'cpu' && cpuDifficulty === 'iigor';
  const isOnlineHost = Boolean(mode === 'online' && onlineRoom && myUid && onlineRoom.hostUid === myUid);
  const isOnlineGuest = Boolean(mode === 'online' && onlineRoom && myUid && onlineRoom.guestUid === myUid);
  const effectiveWinScore = mode === 'online' && onlineRoom ? onlineRoom.winScore : winScore;

  const arenaContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modernDesignRef = useRef<ModernDesignConfig>(modernDesign);
  useEffect(() => {
    modernDesignRef.current = modernDesign;
  }, [modernDesign]);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const isFullscreenRef = useRef(false);
  const enteredNativeFullscreenRef = useRef(false);
  useEffect(() => {
    isFullscreenRef.current = isFullscreen;
  }, [isFullscreen]);

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false);
    enteredNativeFullscreenRef.current = false;
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {
        // Ignore exit errors
      });
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (isFullscreenRef.current) {
      exitFullscreen();
      return;
    }
    setIsFullscreen(true);
    const el = arenaContainerRef.current;
    if (el && typeof el.requestFullscreen === 'function') {
      el.requestFullscreen()
        .then(() => {
          enteredNativeFullscreenRef.current = true;
        })
        .catch(() => {
          // Graceful fallback: viewport theater fullscreen stays active in iframes
          enteredNativeFullscreenRef.current = false;
        });
    }
  }, [exitFullscreen]);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && enteredNativeFullscreenRef.current) {
        enteredNativeFullscreenRef.current = false;
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen]);

  const [playState, setPlayState] = useState<PlayState>('idle');
  const [countdownVal, setCountdownVal] = useState(3);
  const [leftScore, setLeftScore] = useState(0);
  const [rightScore, setRightScore] = useState(0);
  const [rally, setRally] = useState(0);
  const [maxRally, setMaxRally] = useState(0);
  const [winnerSide, setWinnerSide] = useState<'left' | 'right' | null>(null);
  const [calloutText, setCalloutText] = useState<string | null>(null);
  const [igorBanner, setIgorBanner] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);

  // Online connection watchdog (handles slow lag / disconnects -> 15s server-verified auto-win)
  const [opponentStaleSec, setOpponentStaleSec] = useState(0);
  const [isLocalOffline, setIsLocalOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const lastOppHbServerMsRef = useRef<number>(0);
  const lastOppHbLocalSeenRef = useRef<number>(Date.now());
  const disconnectRoomIdRef = useRef<string | null>(null);
  const lastDisconnectClaimMsRef = useRef<number>(0);

  // Режим «И-И-горь» player tricks energy & timers
  const [trickEnergy, setTrickEnergy] = useState(100);
  const [nowClock, setNowClock] = useState(() => Date.now());
  const [megaPaddleUntil, setMegaPaddleUntil] = useState(0);
  const [shrinkPaddleUntil, setShrinkPaddleUntil] = useState(0);
  const [igorFrozenUntil, setIgorFrozenUntil] = useState(0);
  const [igorWallUntil, setIgorWallUntil] = useState(0);

  // Physics & animation refs (60fps zero-GC lag)
  const playStateRef = useRef<PlayState>('idle');
  const leftYRef = useRef<number>(COURT_H / 2);
  const rightYRef = useRef<number>(COURT_H / 2);
  const ballXRef = useRef<number>(COURT_W / 2);
  const ballYRef = useRef<number>(COURT_H / 2);
  const ballVxRef = useRef<number>(480);
  const ballVyRef = useRef<number>(170);
  const ballSpinRef = useRef<number>(0);
  const ballEffectRef = useRef<BallEffect>('normal');

  const leftScoreRef = useRef<number>(0);
  const rightScoreRef = useRef<number>(0);
  const rallyRef = useRef<number>(0);
  const maxRallyRef = useRef<number>(0);
  const resultRecordedRef = useRef<boolean>(false);
  const onlineRoomStartedRef = useRef<string | null>(null);
  const lastNetworkPushRef = useRef<number>(0);
  const lastSentPaddleRef = useRef<number>(500);
  const serveFreezeUntilRef = useRef<number>(0);
  const onlineRoomRef = useRef<MatchRoom | null>(onlineRoom);
  const onSyncHostStateRef = useRef(onSyncHostState);
  const onSyncGuestPaddleRef = useRef(onSyncGuestPaddle);
  const remoteHostYTargetRef = useRef<number>(COURT_H / 2);
  const remoteGuestYTargetRef = useRef<number>(COURT_H / 2);

  useEffect(() => {
    onlineRoomRef.current = onlineRoom;
  }, [onlineRoom]);
  useEffect(() => {
    onSyncHostStateRef.current = onSyncHostState;
  }, [onSyncHostState]);
  useEffect(() => {
    onSyncGuestPaddleRef.current = onSyncGuestPaddle;
  }, [onSyncGuestPaddle]);

  // Input state refs
  const keysRef = useRef<Set<string>>(new Set());
  const pointerTargetYRef = useRef<number | null>(null);

  // Crazy II-Gor physics refs
  const trickEnergyRef = useRef<number>(100);
  const megaPaddleUntilRef = useRef<number>(0);
  const shrinkPaddleUntilRef = useRef<number>(0);
  const igorFrozenUntilRef = useRef<number>(0);
  const igorWallUntilRef = useRef<number>(0);
  const interceptHoldUntilRef = useRef<number>(0);
  const interceptTargetXRef = useRef<number>(0);
  const interceptTargetYRef = useRef<number>(0);
  const decoyBallRef = useRef<{ x: number; y: number; vx: number; vy: number; until: number } | null>(null);
  const portalFlashRef = useRef<{ x: number; y1: number; y2: number; until: number } | null>(null);

  // Visual FX refs
  const particlesRef = useRef<Particle[]>([]);
  const trailRef = useRef<TrailDot[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);

  useEffect(() => {
    playStateRef.current = playState;
  }, [playState]);

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 18, power = 4.8) => {
    if (theme === 'atari' && !isIgorMode) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * power;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.5 + Math.random() * 4,
        color,
        life: 0,
        maxLife: 280 + Math.random() * 260,
      });
    }
  }, [theme, isIgorMode]);

  const spawnShockwave = useCallback((x: number, y: number, color: string, maxRadius = 120) => {
    if (theme === 'atari' && !isIgorMode) return;
    shockwavesRef.current.push({ x, y, radius: 10, maxRadius, color });
  }, [theme, isIgorMode]);

  const triggerShake = useCallback(() => {
    if (theme === 'atari' && !isIgorMode) return;
    setShaking(true);
    window.setTimeout(() => setShaking(false), 230);
  }, [theme, isIgorMode]);

  const flashCallout = useCallback((text: string, heavy = false) => {
    setCalloutText(text);
    if (heavy) triggerShake();
    window.setTimeout(() => {
      setCalloutText((prev) => (prev === text ? null : prev));
    }, 1300);
  }, [triggerShake]);

  const flashIgorBanner = useCallback((text: string) => {
    setIgorBanner(text);
    triggerShake();
    window.setTimeout(() => {
      setIgorBanner((prev) => (prev === text ? null : prev));
    }, 2500);
  }, [triggerShake]);

  const resetServe = useCallback((towardsRight: boolean) => {
    ballXRef.current = COURT_W / 2;
    ballYRef.current = COURT_H / 2 + (Math.random() - 0.5) * 140;
    const speed = isIgorMode ? 540 : 470;
    const angle = (Math.random() - 0.5) * 0.72;
    ballVxRef.current = Math.cos(angle) * speed * (towardsRight ? 1 : -1);
    ballVyRef.current = Math.sin(angle) * speed;
    ballSpinRef.current = 0;
    ballEffectRef.current = 'normal';
    rallyRef.current = 0;
    setRally(0);
    trailRef.current = [];
    serveFreezeUntilRef.current = performance.now() + 420;
    soundEngine.setIntensity(1);
  }, [isIgorMode]);

  const concludeMatch = useCallback(
    (side: 'left' | 'right') => {
      if (playStateRef.current === 'gameover') return;
      playStateRef.current = 'gameover';
      setPlayState('gameover');
      setWinnerSide(side);
      soundEngine.stopMusic();

      const iWon =
        mode === 'online'
          ? (isOnlineHost && side === 'left') || (isOnlineGuest && side === 'right')
          : side === 'left';

      if (iWon) {
        soundEngine.playVictory();
        if (isIgorMode) {
          soundEngine.speakRussian('Невероятно! Вы разгромили И-И-горя!', 0.9, 1.0);
        }
      } else {
        soundEngine.playGameOver();
        if (isIgorMode) {
          soundEngine.speakRussian('Ха-ха! И-И-горь не проигрывает!', 0.78, 0.94);
        }
      }

      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        onRecordResult?.({
          mode,
          cpuDifficulty,
          won: iWon,
          maxRally: maxRallyRef.current,
          playerScore: isOnlineGuest ? rightScoreRef.current : leftScoreRef.current,
          opponentScore: isOnlineGuest ? leftScoreRef.current : rightScoreRef.current,
        });
      }
    },
    [mode, cpuDifficulty, isIgorMode, isOnlineHost, isOnlineGuest, onRecordResult]
  );

  const startGame = useCallback(() => {
    soundEngine.unlock();
    leftYRef.current = COURT_H / 2;
    rightYRef.current = COURT_H / 2;
    leftScoreRef.current = 0;
    rightScoreRef.current = 0;
    rallyRef.current = 0;
    maxRallyRef.current = 0;
    resultRecordedRef.current = false;

    trickEnergyRef.current = 100;
    megaPaddleUntilRef.current = 0;
    shrinkPaddleUntilRef.current = 0;
    igorFrozenUntilRef.current = 0;
    igorWallUntilRef.current = 0;
    interceptHoldUntilRef.current = 0;
    decoyBallRef.current = null;
    portalFlashRef.current = null;
    particlesRef.current = [];
    trailRef.current = [];
    shockwavesRef.current = [];

    setLeftScore(0);
    setRightScore(0);
    setRally(0);
    setMaxRally(0);
    setWinnerSide(null);
    setCalloutText(null);
    setIgorBanner(null);
    setTrickEnergy(100);
    setMegaPaddleUntil(0);
    setShrinkPaddleUntil(0);
    setIgorFrozenUntil(0);
    setIgorWallUntil(0);

    resetServe(Math.random() < 0.5);

    if (isIgorMode) {
      soundEngine.playIgorWarning();
      flashIgorBanner('ВНИМАНИЕ! ВКЛЮЧЁН РЕЖИМ И-И-ГОРЬ!');
    }

    playStateRef.current = 'countdown';
    setPlayState('countdown');
    setCountdownVal(3);
  }, [isIgorMode, resetServe, flashIgorBanner]);

  // Auto-start online match when room becomes 'playing' & ingest remote updates
  useEffect(() => {
    if (mode !== 'online' || !onlineRoom) return;

    if (onlineRoom.status === 'playing' && onlineRoomStartedRef.current !== onlineRoom.roomId) {
      onlineRoomStartedRef.current = onlineRoom.roomId;
      startGame();
    }

    if (onlineRoom.status === 'playing') {
      if (isOnlineHost) {
        // Host receives Guest paddle Y (smoothly interpolated at 60fps)
        remoteGuestYTargetRef.current = (onlineRoom.guestY / 1000) * COURT_H;
      } else if (isOnlineGuest) {
        // Guest receives Host paddle + authoritative ball/score
        remoteHostYTargetRef.current = (onlineRoom.hostY / 1000) * COURT_H;
        const netBallX = (onlineRoom.ballX / 1000) * COURT_W;
        const netBallY = (onlineRoom.ballY / 1000) * COURT_H;
        const dist = Math.hypot(netBallX - ballXRef.current, netBallY - ballYRef.current);
        if (dist > 140) {
          ballXRef.current = netBallX;
          ballYRef.current = netBallY;
        } else {
          ballXRef.current += (netBallX - ballXRef.current) * 0.65;
          ballYRef.current += (netBallY - ballYRef.current) * 0.65;
        }
        ballVxRef.current = onlineRoom.ballVx;
        ballVyRef.current = onlineRoom.ballVy;
        ballEffectRef.current = onlineRoom.ballEffect;

        if (onlineRoom.hostScore !== leftScoreRef.current || onlineRoom.guestScore !== rightScoreRef.current) {
          const guestScored = onlineRoom.guestScore > rightScoreRef.current;
          leftScoreRef.current = onlineRoom.hostScore;
          rightScoreRef.current = onlineRoom.guestScore;
          setLeftScore(onlineRoom.hostScore);
          setRightScore(onlineRoom.guestScore);
          soundEngine.playScore(guestScored);
        }
        if (onlineRoom.rally !== rallyRef.current) {
          if (onlineRoom.rally > rallyRef.current) {
            soundEngine.playPaddleHit(onlineRoom.rally, onlineRoom.ballEffect === 'fire');
          }
          rallyRef.current = onlineRoom.rally;
          setRally(onlineRoom.rally);
          if (onlineRoom.rally > maxRallyRef.current) {
            maxRallyRef.current = onlineRoom.rally;
            setMaxRally(onlineRoom.rally);
          }
        }
      }
    }

    if (onlineRoom.status === 'finished' && playStateRef.current !== 'gameover') {
      leftScoreRef.current = onlineRoom.hostScore;
      rightScoreRef.current = onlineRoom.guestScore;
      setLeftScore(onlineRoom.hostScore);
      setRightScore(onlineRoom.guestScore);
      setOpponentStaleSec(0);
      const winSide = onlineRoom.winnerUid === onlineRoom.hostUid ? 'left' : 'right';
      concludeMatch(winSide);
    }
  }, [mode, onlineRoom, isOnlineHost, isOnlineGuest, startGame, concludeMatch]);

  // Track local browser online/offline state so we don't blame opponent if OUR Wi-Fi dropped
  useEffect(() => {
    const handleOnline = () => setIsLocalOffline(false);
    const handleOffline = () => setIsLocalOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Clock-skew-immune tracker for opponent's latest server heartbeat timestamp
  useEffect(() => {
    if (mode !== 'online' || !onlineRoom || onlineRoom.status !== 'playing') {
      disconnectRoomIdRef.current = null;
      setOpponentStaleSec(0);
      return;
    }

    const oppHb = isOnlineHost ? onlineRoom.guestHeartbeatAt : onlineRoom.hostHeartbeatAt;
    const oppMs = oppHb?.toMillis?.() ?? 0;

    if (disconnectRoomIdRef.current !== onlineRoom.roomId) {
      disconnectRoomIdRef.current = onlineRoom.roomId;
      lastOppHbServerMsRef.current = oppMs;
      lastOppHbLocalSeenRef.current = Date.now();
      lastDisconnectClaimMsRef.current = 0;
      setOpponentStaleSec(0);
      return;
    }

    if (oppMs > lastOppHbServerMsRef.current) {
      lastOppHbServerMsRef.current = oppMs;
      lastOppHbLocalSeenRef.current = Date.now();
      setOpponentStaleSec(0);
    }
  }, [
    mode,
    onlineRoom?.roomId,
    onlineRoom?.status,
    onlineRoom?.hostHeartbeatAt,
    onlineRoom?.guestHeartbeatAt,
    isOnlineHost,
  ]);

  // Keepalive heartbeat (every 2.5s) + disconnect timeout auto-win watchdog (warns at 5s, claims auto-win at 16s)
  useEffect(() => {
    if (mode !== 'online' || !onlineRoom || onlineRoom.status !== 'playing') return;

    const keepaliveId = window.setInterval(() => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      if (isOnlineHost) {
        onSyncHostState?.({
          hostY: Math.round((leftYRef.current / COURT_H) * 1000),
          ballX: Math.round((ballXRef.current / COURT_W) * 1000),
          ballY: Math.round((ballYRef.current / COURT_H) * 1000),
          ballVx: Math.round(ballVxRef.current),
          ballVy: Math.round(ballVyRef.current),
          hostScore: leftScoreRef.current,
          guestScore: rightScoreRef.current,
          rally: rallyRef.current,
          ballEffect: ballEffectRef.current,
        });
      } else if (isOnlineGuest) {
        onSyncGuestPaddle?.(Math.round((rightYRef.current / COURT_H) * 1000));
      }
    }, 2500);

    const watchdogId = window.setInterval(() => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsLocalOffline(true);
        return;
      }
      const stale = Math.max(0, Math.floor((Date.now() - lastOppHbLocalSeenRef.current) / 1000));
      setOpponentStaleSec(stale);
      if (stale >= 16 && Date.now() - lastDisconnectClaimMsRef.current >= 2000) {
        lastDisconnectClaimMsRef.current = Date.now();
        void onClaimDisconnectWin?.();
      }
    }, 1000);

    return () => {
      window.clearInterval(keepaliveId);
      window.clearInterval(watchdogId);
    };
  }, [
    mode,
    onlineRoom?.roomId,
    onlineRoom?.status,
    isOnlineHost,
    isOnlineGuest,
    onSyncHostState,
    onSyncGuestPaddle,
    onClaimDisconnectWin,
  ]);

  // Reset to idle when switching local modes/difficulty
  useEffect(() => {
    if (mode !== 'online') {
      onlineRoomStartedRef.current = null;
      soundEngine.stopMusic();
      playStateRef.current = 'idle';
      setPlayState('idle');
      setWinnerSide(null);
      setLeftScore(0);
      setRightScore(0);
      leftScoreRef.current = 0;
      rightScoreRef.current = 0;
      leftYRef.current = COURT_H / 2;
      rightYRef.current = COURT_H / 2;
      ballXRef.current = COURT_W / 2;
      ballYRef.current = COURT_H / 2;
    }
  }, [mode, cpuDifficulty]);

  useEffect(() => {
    return () => soundEngine.stopMusic();
  }, []);

  // Countdown 3-2-1
  useEffect(() => {
    if (playState !== 'countdown') return;
    soundEngine.playCountdownBeep(false);
    const t1 = window.setTimeout(() => {
      setCountdownVal(2);
      soundEngine.playCountdownBeep(false);
    }, 580);
    const t2 = window.setTimeout(() => {
      setCountdownVal(1);
      soundEngine.playCountdownBeep(false);
    }, 1160);
    const t3 = window.setTimeout(() => {
      soundEngine.playCountdownBeep(true);
      playStateRef.current = 'playing';
      setPlayState('playing');
      soundEngine.startMusic();
    }, 1740);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [playState]);

  // Режим «И-И-горь»: Energy regen & status clock
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;
    const id = window.setInterval(() => {
      setNowClock(Date.now());
      if (trickEnergyRef.current < 100) {
        trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 1.8);
        setTrickEnergy(Math.floor(trickEnergyRef.current));
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [isIgorMode, playState]);

  // Режим «И-И-горь»: Enemy Boss Cheats & Ball Interceptions!
  useEffect(() => {
    if (!isIgorMode || playState !== 'playing') return;

    const triggerIgorCheat = () => {
      if (playStateRef.current !== 'playing') return;
      const now = Date.now();
      if (now < igorFrozenUntilRef.current) return; // Frozen by player!
      if (performance.now() < serveFreezeUntilRef.current) return;

      const roll = Math.random();

      if (roll < 0.36 && ballXRef.current > COURT_W * 0.42 && ballVxRef.current > 0) {
        // Cheat 1: ПЕРЕХВАТ МЯЧА! (Electric tractor beam snatch -> Fireball or Curveball!)
        interceptHoldUntilRef.current = now + 460;
        interceptTargetXRef.current = ballXRef.current;
        interceptTargetYRef.current = ballYRef.current;
        soundEngine.playTrickSfx('intercept');
        soundEngine.speakRussian('Перехват мяча!', 0.84, 1.06);
        flashIgorBanner('И-И-ГОРЬ ПЕРЕХВАТИЛ МЯЧ МАГНИТОМ И ГОТОВИТ СУПЕР-УДАР!');
        spawnShockwave(ballXRef.current, ballYRef.current, '#F43F5E', 110);
      } else if (roll < 0.56) {
        // Cheat 2: ТЕЛЕПОРТ МЯЧА ПО ВЕРТИКАЛИ!
        const oldY = ballYRef.current;
        const newY = oldY > COURT_H / 2 ? 110 + Math.random() * 140 : COURT_H - 110 - Math.random() * 140;
        portalFlashRef.current = { x: ballXRef.current, y1: oldY, y2: newY, until: now + 680 };
        ballYRef.current = newY;
        soundEngine.playTrickSfx('teleport');
        soundEngine.speakRussian('Телепорт!', 0.86, 1.08);
        flashIgorBanner('ФИНТ И-И-ГОРЯ: ТЕЛЕПОРТ МЯЧА ЧЕРЕЗ ПОРТАЛ!');
        spawnBurst(ballXRef.current, newY, '#A855F7', 22, 5.5);
      } else if (roll < 0.74) {
        // Cheat 3: ЧИТ-СТЕНА ЗА СПИНОЙ ИГОРЯ (3.2 сек)
        const until = now + 3200;
        igorWallUntilRef.current = until;
        setIgorWallUntil(until);
        soundEngine.playTrickSfx('cheat');
        soundEngine.speakRussian('Ха-ха! Я поставил щит!', 0.82, 1.04);
        flashIgorBanner('И-И-ГОРЬ СЧИТЕРИЛ: АКТИВИРОВАЛ ЩИТ-СТЕНУ НА 3 СЕК!');
      } else if (roll < 0.88) {
        // Cheat 4: ФАНТОМНЫЙ ДВОЙНИК МЯЧА!
        decoyBallRef.current = {
          x: ballXRef.current,
          y: ballYRef.current,
          vx: ballVxRef.current * 0.95,
          vy: -ballVyRef.current * 1.15,
          until: now + 3600,
        };
        soundEngine.playTrickSfx('teleport');
        soundEngine.speakRussian('Лови два мяча!', 0.85, 1.04);
        flashIgorBanner('ФИНТ И-И-ГОРЯ: ЗАПУЩЕН ФАНТОМ-ОБМАНКА!');
      } else {
        // Cheat 5: МИНИ-РАКЕТКА НА ИГРОКА (4.5 сек)
        const until = now + 4500;
        shrinkPaddleUntilRef.current = until;
        setShrinkPaddleUntil(until);
        soundEngine.playTrickSfx('cheat');
        soundEngine.speakRussian('Мини-ракетка!', 0.92, 1.06);
        flashIgorBanner('ПРОКЛЯТИЕ И-И-ГОРЯ: ВАША РАКЕТКА УМЕНЬШЕНА!');
      }
    };

    const id = window.setInterval(triggerIgorCheat, 5600);
    return () => window.clearInterval(id);
  }, [isIgorMode, playState, flashIgorBanner, spawnShockwave, spawnBurst]);

  // --- Player's 4 Special Tricks («Набор финтов игрока») ---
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
        // [1] СУПЕР-СМЭШ (Blazing Fireball aimed past Igor!)
        interceptHoldUntilRef.current = 0;
        const targetCornerY = rightYRef.current > COURT_H / 2 ? 75 : COURT_H - 75;
        const dx = COURT_W - PADDLE_MARGIN - ballXRef.current;
        const dy = targetCornerY - ballYRef.current;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const smashSpeed = 940;
        ballVxRef.current = Math.abs((dx / dist) * smashSpeed);
        ballVyRef.current = (dy / dist) * smashSpeed;
        ballEffectRef.current = 'fire';
        ballSpinRef.current = 0;
        soundEngine.playTrickSfx('smash');
        spawnBurst(ballXRef.current, ballYRef.current, '#F97316', 28, 6.8);
        spawnShockwave(ballXRef.current, ballYRef.current, '#F59E0B', 130);
        flashCallout('СУПЕР-СМЭШ! ОГНЕННЫЙ МЯЧ!', true);
      } else if (trickId === 2) {
        // [2] МАГНИТ-ПЕРЕХВАТ + КРУЧЁНАЯ ДУГА
        interceptHoldUntilRef.current = 0;
        ballVxRef.current = Math.max(660, Math.abs(ballVxRef.current) * 1.15);
        ballVyRef.current = ballYRef.current > COURT_H / 2 ? -320 : 320;
        ballSpinRef.current = ballYRef.current > COURT_H / 2 ? 720 : -720;
        ballEffectRef.current = 'curve';
        soundEngine.playTrickSfx('intercept');
        spawnShockwave(ballXRef.current, ballYRef.current, '#06B6D4', 110);
        flashCallout('ФИНТ! КРУЧЁНАЯ ДУГА!', true);
      } else if (trickId === 3) {
        // [3] ЗАМОРОЗКА И-И-ГОРЯ НА 4 СЕК!
        const until = now + 4200;
        igorFrozenUntilRef.current = until;
        setIgorFrozenUntil(until);
        interceptHoldUntilRef.current = 0;
        soundEngine.playTrickSfx('freeze');
        spawnBurst(COURT_W - PADDLE_MARGIN, rightYRef.current, '#38BDF8', 24, 5.2);
        flashCallout('И-И-ГОРЬ ЗАМОРОЖЕН НА 4с!', true);
      } else if (trickId === 4) {
        // [4] МЕГА-РАКЕТКА + СБРОС ВСЕХ ЧИТОВ!
        const until = now + 6200;
        megaPaddleUntilRef.current = until;
        setMegaPaddleUntil(until);
        shrinkPaddleUntilRef.current = 0;
        setShrinkPaddleUntil(0);
        igorWallUntilRef.current = 0;
        setIgorWallUntil(0);
        decoyBallRef.current = null;
        soundEngine.playTrickSfx('shield');
        spawnShockwave(PADDLE_MARGIN, leftYRef.current, '#10B981', 120);
        flashCallout('МЕГА-РАКЕТКА + ЩИТ ИГОРЯ РАЗБИТ!', true);
      }
    },
    [isIgorMode, flashCallout, spawnBurst, spawnShockwave]
  );

  const togglePause = useCallback(() => {
    if (mode === 'online') return;
    if (playStateRef.current === 'playing') {
      playStateRef.current = 'paused';
      setPlayState('paused');
      soundEngine.stopMusic();
    } else if (playStateRef.current === 'paused') {
      playStateRef.current = 'playing';
      setPlayState('playing');
      soundEngine.startMusic();
    }
  }, [mode]);

  const stopGame = useCallback(() => {
    if (mode === 'online') return;
    soundEngine.stopMusic();
    playStateRef.current = 'idle';
    setPlayState('idle');
    setWinnerSide(null);
    setCalloutText(null);
    setIgorBanner(null);
    leftScoreRef.current = 0;
    rightScoreRef.current = 0;
    setLeftScore(0);
    setRightScore(0);
    ballXRef.current = COURT_W / 2;
    ballYRef.current = COURT_H / 2;
    ballVxRef.current = 0;
    ballVyRef.current = 0;
  }, [mode]);

  // Keyboard listener (W/S, Arrows, Space, P, 1-4 tricks)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTextInputFocused(e.target)) {
        return;
      }

      if (e.code === 'KeyF' && !keysRef.current.has('KeyW') && !keysRef.current.has('KeyS')) {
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

      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'Space' ||
        e.code === 'Enter' ||
        e.code === 'NumpadEnter'
      ) {
        e.preventDefault();
        blurActiveButton();
      }

      keysRef.current.add(e.code);
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'KeyW' || e.code === 'KeyS') {
        pointerTargetYRef.current = null;
      }

      if (playStateRef.current === 'playing') {
        if (e.code === 'Digit1') triggerPlayerTrick(1);
        if (e.code === 'Digit2') triggerPlayerTrick(2);
        if (e.code === 'Digit3') triggerPlayerTrick(3);
        if (e.code === 'Digit4') triggerPlayerTrick(4);
      } else if (playStateRef.current === 'idle' && (e.code === 'Space' || e.code === 'Enter') && mode !== 'online') {
        startGame();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const clearKeys = () => {
      keysRef.current.clear();
    };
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
  }, [togglePause, toggleFullscreen, exitFullscreen, triggerPlayerTrick, startGame, mode]);

  // Pointer/Touch paddle tracking directly on canvas
  const updatePointerPaddle = useCallback((clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const relY = ((clientY - rect.top) / rect.height) * COURT_H;
    pointerTargetYRef.current = Math.max(40, Math.min(COURT_H - 40, relY));
  }, []);

  // Main 60fps Game Loop + HiDPI Canvas Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const getLeftPaddleH = (nowMs: number) => {
      if (nowMs < megaPaddleUntilRef.current) return BASE_PADDLE_H * 1.72;
      if (nowMs < shrinkPaddleUntilRef.current) return BASE_PADDLE_H * 0.62;
      return BASE_PADDLE_H;
    };

    const getRightPaddleH = () => BASE_PADDLE_H;

    const frame = (nowPerf: number) => {
      const dt = Math.min(0.032, (nowPerf - lastTs) / 1000);
      lastTs = nowPerf;
      const nowMs = Date.now();

      const leftH = getLeftPaddleH(nowMs);
      const rightH = getRightPaddleH();
      const paddleSpeed = 620;

      // --- 1. UPDATE PHYSICS WHEN PLAYING ---
      if (playStateRef.current === 'playing') {
        const keys = keysRef.current;

        // Move player's controlled paddle
        if (isOnlineGuest) {
          // Guest controls RIGHT paddle
          if (pointerTargetYRef.current !== null) {
            const diff = pointerTargetYRef.current - rightYRef.current;
            rightYRef.current += Math.sign(diff) * Math.min(Math.abs(diff), paddleSpeed * 1.5 * dt);
          } else {
            if (keys.has('ArrowUp') || keys.has('KeyW')) rightYRef.current -= paddleSpeed * dt;
            if (keys.has('ArrowDown') || keys.has('KeyS')) rightYRef.current += paddleSpeed * dt;
          }
          rightYRef.current = Math.max(rightH / 2 + 8, Math.min(COURT_H - rightH / 2 - 8, rightYRef.current));

          // Smoothly interpolate Host's left paddle on Guest screen
          leftYRef.current += (remoteHostYTargetRef.current - leftYRef.current) * Math.min(1, 18 * dt);

          // Throttled guest paddle sync (~95ms only when moved)
          const normGuestY = Math.round((rightYRef.current / COURT_H) * 1000);
          if (
            nowPerf - lastNetworkPushRef.current > 95 &&
            Math.abs(normGuestY - lastSentPaddleRef.current) >= 6
          ) {
            lastNetworkPushRef.current = nowPerf;
            lastSentPaddleRef.current = normGuestY;
            onSyncGuestPaddleRef.current?.(normGuestY);
          }

          // Smooth client-side ball extrapolation between Host sync frames (clamped inside court rails)
          ballXRef.current = Math.max(
            PADDLE_MARGIN,
            Math.min(COURT_W - PADDLE_MARGIN, ballXRef.current + ballVxRef.current * dt)
          );
          ballYRef.current += ballVyRef.current * dt;
          if (ballYRef.current < BALL_R) {
            ballYRef.current = BALL_R;
            ballVyRef.current = Math.abs(ballVyRef.current);
          } else if (ballYRef.current > COURT_H - BALL_R) {
            ballYRef.current = COURT_H - BALL_R;
            ballVyRef.current = -Math.abs(ballVyRef.current);
          }
        } else {
          // Left paddle controlled by Player 1 (Solo/CPU/Igor/Local2P/OnlineHost)
          if (mode !== 'local2p' && pointerTargetYRef.current !== null) {
            const diff = pointerTargetYRef.current - leftYRef.current;
            leftYRef.current += Math.sign(diff) * Math.min(Math.abs(diff), paddleSpeed * 1.65 * dt);
          } else {
            const upPressed = mode === 'local2p' ? keys.has('KeyW') : keys.has('KeyW') || keys.has('ArrowUp');
            const downPressed = mode === 'local2p' ? keys.has('KeyS') : keys.has('KeyS') || keys.has('ArrowDown');
            if (upPressed) leftYRef.current -= paddleSpeed * dt;
            if (downPressed) leftYRef.current += paddleSpeed * dt;
          }
          leftYRef.current = Math.max(leftH / 2 + 8, Math.min(COURT_H - leftH / 2 - 8, leftYRef.current));

          // Right paddle: Local Player 2 OR AI CPU
          if (mode === 'local2p') {
            if (keys.has('ArrowUp')) rightYRef.current -= paddleSpeed * dt;
            if (keys.has('ArrowDown')) rightYRef.current += paddleSpeed * dt;
            rightYRef.current = Math.max(rightH / 2 + 8, Math.min(COURT_H - rightH / 2 - 8, rightYRef.current));
          } else if (mode === 'cpu') {
            if (nowMs >= igorFrozenUntilRef.current) {
              const aiSpeed =
                cpuDifficulty === 'easy'
                  ? 280
                  : cpuDifficulty === 'pro'
                    ? 435
                    : cpuDifficulty === 'master'
                      ? 585
                      : 550; // Igor moves fast AND cheats!
              const aimError =
                cpuDifficulty === 'easy'
                  ? Math.sin(nowPerf * 0.004) * 58
                  : cpuDifficulty === 'pro'
                    ? Math.sin(nowPerf * 0.003) * 24
                    : 0;

              const targetY =
                ballVxRef.current > 0 ? ballYRef.current + aimError : COURT_H / 2;
              const diff = targetY - rightYRef.current;
              if (Math.abs(diff) > 6) {
                rightYRef.current += Math.sign(diff) * Math.min(Math.abs(diff), aiSpeed * dt);
              }
              rightYRef.current = Math.max(rightH / 2 + 8, Math.min(COURT_H - rightH / 2 - 8, rightYRef.current));
            }
          } else if (isOnlineHost) {
            // Smoothly interpolate Guest's right paddle on Host screen
            rightYRef.current += (remoteGuestYTargetRef.current - rightYRef.current) * Math.min(1, 18 * dt);
            rightYRef.current = Math.max(rightH / 2 + 8, Math.min(COURT_H - rightH / 2 - 8, rightYRef.current));
          }

          // Authoritative Ball Physics (CPU, Local 2P, Online Host)
          const isHoldingIntercept = isIgorMode && nowMs < interceptHoldUntilRef.current;
          if (isHoldingIntercept) {
            // Pull ball magnetically toward Igor's intercept point
            ballXRef.current += (interceptTargetXRef.current - ballXRef.current) * 0.2;
            ballYRef.current += (interceptTargetYRef.current - ballYRef.current) * 0.2;
            if (nowMs + 35 >= interceptHoldUntilRef.current) {
              // Release blazing return shot!
              interceptHoldUntilRef.current = 0;
              const isCurve = Math.random() < 0.5;
              const targetY = leftYRef.current > COURT_H / 2 ? 90 : COURT_H - 90;
              const dx = PADDLE_MARGIN - ballXRef.current;
              const dy = targetY - ballYRef.current;
              const dist = Math.max(1, Math.hypot(dx, dy));
              const speed = isCurve ? 690 : 860;
              ballVxRef.current = -Math.abs((dx / dist) * speed);
              ballVyRef.current = (dy / dist) * speed;
              ballEffectRef.current = isCurve ? 'curve' : 'fire';
              ballSpinRef.current = isCurve ? (Math.random() < 0.5 ? 580 : -580) : 0;
              soundEngine.playTrickSfx('smash');
              spawnBurst(ballXRef.current, ballYRef.current, '#F43F5E', 24, 6);
            }
          } else if (nowPerf >= serveFreezeUntilRef.current) {
            // Apply curve spin acceleration
            if (ballSpinRef.current !== 0) {
              ballVyRef.current += ballSpinRef.current * dt;
              ballSpinRef.current *= 0.992;
            }

            ballXRef.current += ballVxRef.current * dt;
            ballYRef.current += ballVyRef.current * dt;

            // Top / Bottom wall bounce
            if (ballYRef.current <= BALL_R) {
              ballYRef.current = BALL_R;
              ballVyRef.current = Math.abs(ballVyRef.current);
              soundEngine.playWallBounce();
              spawnBurst(ballXRef.current, BALL_R, modernDesignRef.current.wallSparkColor, 10, 3.2);
            } else if (ballYRef.current >= COURT_H - BALL_R) {
              ballYRef.current = COURT_H - BALL_R;
              ballVyRef.current = -Math.abs(ballVyRef.current);
              soundEngine.playWallBounce();
              spawnBurst(ballXRef.current, COURT_H - BALL_R, modernDesignRef.current.wallSparkColor, 10, 3.2);
            }

            let networkImportantEvent = false;

            // Left paddle collision
            const leftPaddleRightEdge = PADDLE_MARGIN + PADDLE_W;
            if (
              ballVxRef.current < 0 &&
              ballXRef.current - BALL_R <= leftPaddleRightEdge &&
              ballXRef.current + BALL_R >= PADDLE_MARGIN &&
              ballYRef.current + BALL_R >= leftYRef.current - leftH / 2 &&
              ballYRef.current - BALL_R <= leftYRef.current + leftH / 2
            ) {
              ballXRef.current = leftPaddleRightEdge + BALL_R;
              const relHit = Math.max(-1, Math.min(1, (ballYRef.current - leftYRef.current) / (leftH / 2)));
              const currentSpeed = Math.hypot(ballVxRef.current, ballVyRef.current);
              const nextSpeed = Math.min(1040, Math.max(500, currentSpeed * 1.055));
              const bounceAngle = relHit * 0.92;
              ballVxRef.current = Math.cos(bounceAngle) * nextSpeed;
              ballVyRef.current = Math.sin(bounceAngle) * nextSpeed;

              // Online crazy mode: hitting on paddle edge triggers spin curve!
              if (mode === 'online' && onlineRoomRef.current?.crazyMode && Math.abs(relHit) > 0.65) {
                ballEffectRef.current = 'curve';
                ballSpinRef.current = relHit * 460;
              } else if (ballEffectRef.current !== 'fire') {
                ballEffectRef.current = 'normal';
                ballSpinRef.current = 0;
              } else {
                ballEffectRef.current = 'normal';
              }

              rallyRef.current += 1;
              setRally(rallyRef.current);
              if (rallyRef.current > maxRallyRef.current) {
                maxRallyRef.current = rallyRef.current;
                setMaxRally(rallyRef.current);
              }
              soundEngine.setIntensity(1 + Math.floor(rallyRef.current / 2));
              soundEngine.playPaddleHit(rallyRef.current, nextSpeed > 780);
              spawnBurst(ballXRef.current, ballYRef.current, modernDesignRef.current.leftPaddleColor, 16, 4.5);

              if (isIgorMode) {
                trickEnergyRef.current = Math.min(100, trickEnergyRef.current + 14);
                setTrickEnergy(Math.floor(trickEnergyRef.current));
              }
              networkImportantEvent = true;
            }

            // Right paddle collision (OR Igor's Cheat Shield Wall!)
            const rightPaddleLeftEdge = COURT_W - PADDLE_MARGIN - PADDLE_W;
            const hitRightPaddle =
              ballVxRef.current > 0 &&
              ballXRef.current + BALL_R >= rightPaddleLeftEdge &&
              ballXRef.current - BALL_R <= COURT_W - PADDLE_MARGIN &&
              ballYRef.current + BALL_R >= rightYRef.current - rightH / 2 &&
              ballYRef.current - BALL_R <= rightYRef.current + rightH / 2;

            const hitIgorWall =
              isIgorMode &&
              nowMs < igorWallUntilRef.current &&
              ballVxRef.current > 0 &&
              ballXRef.current + BALL_R >= COURT_W - 14;

            if (hitRightPaddle || hitIgorWall) {
              ballXRef.current = (hitIgorWall ? COURT_W - 14 : rightPaddleLeftEdge) - BALL_R;
              const relHit = hitIgorWall
                ? (Math.random() - 0.5) * 1.1
                : Math.max(-1, Math.min(1, (ballYRef.current - rightYRef.current) / (rightH / 2)));
              const currentSpeed = Math.hypot(ballVxRef.current, ballVyRef.current);
              const nextSpeed = Math.min(1040, Math.max(500, currentSpeed * 1.055));
              const bounceAngle = relHit * 0.92;
              ballVxRef.current = -Math.cos(bounceAngle) * nextSpeed;
              ballVyRef.current = Math.sin(bounceAngle) * nextSpeed;
              ballEffectRef.current = hitIgorWall ? 'fire' : 'normal';
              ballSpinRef.current = 0;

              rallyRef.current += 1;
              setRally(rallyRef.current);
              if (rallyRef.current > maxRallyRef.current) {
                maxRallyRef.current = rallyRef.current;
                setMaxRally(rallyRef.current);
              }
              soundEngine.setIntensity(1 + Math.floor(rallyRef.current / 2));
              soundEngine.playPaddleHit(rallyRef.current, hitIgorWall);
              spawnBurst(
                ballXRef.current,
                ballYRef.current,
                hitIgorWall ? '#F43F5E' : modernDesignRef.current.rightPaddleColor,
                hitIgorWall ? 24 : 16,
                5
              );
              if (hitIgorWall) {
                flashCallout('ЩИТ ИГОРЯ ОТБИЛ МЯЧ!', true);
              }
              networkImportantEvent = true;
            }

            // Goal Scored Checks!
            if (ballXRef.current < -BALL_R * 2) {
              // Right scored!
              rightScoreRef.current += 1;
              setRightScore(rightScoreRef.current);
              soundEngine.playScore(false);
              spawnShockwave(20, ballYRef.current, '#F43F5E', 180);
              triggerShake();
              networkImportantEvent = true;

              if (rightScoreRef.current >= effectiveWinScore) {
                const roomSnap = onlineRoomRef.current;
                if (isOnlineHost && roomSnap) {
                  onSyncHostStateRef.current?.({
                    hostY: Math.round((leftYRef.current / COURT_H) * 1000),
                    ballX: 500,
                    ballY: 500,
                    ballVx: 0,
                    ballVy: 0,
                    hostScore: leftScoreRef.current,
                    guestScore: rightScoreRef.current,
                    rally: 0,
                    ballEffect: 'normal',
                    winnerUid: roomSnap.guestUid,
                  });
                }
                concludeMatch('right');
              } else {
                resetServe(false);
              }
            } else if (ballXRef.current > COURT_W + BALL_R * 2) {
              // Left scored!
              leftScoreRef.current += 1;
              setLeftScore(leftScoreRef.current);
              soundEngine.playScore(true);
              spawnShockwave(COURT_W - 20, ballYRef.current, '#10B981', 180);
              triggerShake();
              networkImportantEvent = true;

              if (leftScoreRef.current >= effectiveWinScore) {
                const roomSnap = onlineRoomRef.current;
                if (isOnlineHost && roomSnap) {
                  onSyncHostStateRef.current?.({
                    hostY: Math.round((leftYRef.current / COURT_H) * 1000),
                    ballX: 500,
                    ballY: 500,
                    ballVx: 0,
                    ballVy: 0,
                    hostScore: leftScoreRef.current,
                    guestScore: rightScoreRef.current,
                    rally: 0,
                    ballEffect: 'normal',
                    winnerUid: roomSnap.hostUid,
                  });
                }
                concludeMatch('left');
              } else {
                resetServe(true);
              }
            }

            // Host pushes authoritative state to Firestore on hits/goals OR ~110ms cadence
            if (
              isOnlineHost &&
              playStateRef.current === 'playing' &&
              (networkImportantEvent || nowPerf - lastNetworkPushRef.current > 110)
            ) {
              lastNetworkPushRef.current = nowPerf;
              onSyncHostStateRef.current?.({
                hostY: Math.round((leftYRef.current / COURT_H) * 1000),
                ballX: Math.round((ballXRef.current / COURT_W) * 1000),
                ballY: Math.round((ballYRef.current / COURT_H) * 1000),
                ballVx: Math.round(ballVxRef.current),
                ballVy: Math.round(ballVyRef.current),
                hostScore: leftScoreRef.current,
                guestScore: rightScoreRef.current,
                rally: rallyRef.current,
                ballEffect: ballEffectRef.current,
              });
            }
          }

          // Update decoy phantom ball if active
          if (decoyBallRef.current) {
            if (nowMs > decoyBallRef.current.until) {
              decoyBallRef.current = null;
            } else {
              const d = decoyBallRef.current;
              d.x += d.vx * dt;
              d.y += d.vy * dt;
              if (d.y < BALL_R || d.y > COURT_H - BALL_R) d.vy *= -1;
              if (d.x < BALL_R || d.x > COURT_W - BALL_R) d.vx *= -1;
            }
          }
        }

        // Update ball trail in Modern / Igor mode
        if (theme !== 'atari' || isIgorMode) {
          const trailColor =
            ballEffectRef.current === 'fire'
              ? '#F97316'
              : ballEffectRef.current === 'curve'
                ? '#A855F7'
                : modernDesignRef.current.trailColor;
          trailRef.current.push({
            x: ballXRef.current,
            y: ballYRef.current,
            alpha: 0.72,
            color: trailColor,
          });
          if (trailRef.current.length > 16) {
            trailRef.current.shift();
          }
          for (const dot of trailRef.current) {
            dot.alpha *= 0.87;
          }
        }
      }

      // --- 2. RENDER 60FPS CANVAS ---
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.floor(COURT_W * dpr);
      const targetH = Math.floor(COURT_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const activeDesign = modernDesignRef.current;
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // Court Background
      if (theme === 'atari' && !isIgorMode) {
        ctx.fillStyle = '#090907';
        ctx.fillRect(0, 0, COURT_W, COURT_H);

        // Classic 1972 Atari dotted center net
        ctx.fillStyle = 'rgba(244, 239, 230, 0.55)';
        for (let y = 14; y < COURT_H - 10; y += 26) {
          ctx.fillRect(COURT_W / 2 - 4, y, 8, 14);
        }

        // Top & bottom subtle phosphor court rails
        ctx.fillStyle = 'rgba(244, 239, 230, 0.22)';
        ctx.fillRect(0, 0, COURT_W, 4);
        ctx.fillRect(0, COURT_H - 4, COURT_W, 4);
      } else {
        drawModernCourtBackground(
          ctx,
          COURT_W,
          COURT_H,
          activeDesign,
          isIgorMode,
          nowPerf,
          reducedMotion
        );
      }

      // Giant Retro Atari 1972 / Modern Scoreboard directly on the court!
      ctx.save();
      ctx.font =
        theme === 'atari' && !isIgorMode
          ? '64px "Press Start 2P", monospace'
          : '700 68px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle =
        theme === 'atari' && !isIgorMode
          ? 'rgba(244, 239, 230, 0.85)'
          : activeDesign.scoreColor;
      ctx.fillText(String(leftScoreRef.current), COURT_W * 0.25, 28);
      ctx.fillText(String(rightScoreRef.current), COURT_W * 0.75, 28);
      ctx.restore();

      // Portal teleport rings (II-Gor mode)
      if (portalFlashRef.current && nowMs < portalFlashRef.current.until) {
        const pf = portalFlashRef.current;
        ctx.save();
        ctx.strokeStyle = '#C084FC';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#A855F7';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(pf.x, pf.y1, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(pf.x, pf.y2, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Igor Cheat Shield Wall visual
      if (isIgorMode && nowMs < igorWallUntilRef.current) {
        ctx.save();
        ctx.fillStyle = 'rgba(244, 63, 94, 0.75)';
        ctx.shadowColor = '#F43F5E';
        ctx.shadowBlur = 20;
        ctx.fillRect(COURT_W - 12, 8, 8, COURT_H - 16);
        ctx.restore();
      }

      // Electric Magnet Tractor Beam when Igor intercepts the ball!
      if (isIgorMode && nowMs < interceptHoldUntilRef.current) {
        ctx.save();
        ctx.strokeStyle = '#FB7185';
        ctx.lineWidth = 3.5;
        ctx.shadowColor = '#F43F5E';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(COURT_W - PADDLE_MARGIN, rightYRef.current);
        const midX = (COURT_W - PADDLE_MARGIN + ballXRef.current) / 2;
        const midY = (rightYRef.current + ballYRef.current) / 2 + (Math.random() - 0.5) * 44;
        ctx.lineTo(midX, midY);
        ctx.lineTo(ballXRef.current, ballYRef.current);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Shockwaves
      if (shockwavesRef.current.length > 0) {
        const aliveWaves: Shockwave[] = [];
        for (const sw of shockwavesRef.current) {
          sw.radius += 6.5;
          if (sw.radius < sw.maxRadius) {
            const alpha = 1 - sw.radius / sw.maxRadius;
            ctx.save();
            ctx.strokeStyle = sw.color;
            ctx.globalAlpha = alpha * 0.7;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            aliveWaves.push(sw);
          }
        }
        shockwavesRef.current = aliveWaves;
      }

      // Draw Ball Motion Trail (Modern / Igor)
      if ((theme !== 'atari' || isIgorMode) && trailRef.current.length > 0) {
        drawModernBallTrail(ctx, trailRef.current, BALL_R, activeDesign);
      }

      // Draw Left Paddle
      const leftTop = leftYRef.current - leftH / 2;
      if (theme === 'atari' && !isIgorMode) {
        ctx.fillStyle = '#F4EFE6';
        ctx.fillRect(PADDLE_MARGIN, leftTop, PADDLE_W, leftH);
      } else {
        const isMega = nowMs < megaPaddleUntilRef.current;
        const isShrunk = nowMs < shrinkPaddleUntilRef.current;
        const pColor = isMega ? '#10B981' : isShrunk ? '#FB7185' : activeDesign.leftPaddleColor;
        drawModernPaddle(ctx, PADDLE_MARGIN, leftTop, PADDLE_W, leftH, pColor, 'left', activeDesign, 18);
      }

      // Draw Right Paddle
      const rightTop = rightYRef.current - rightH / 2;
      if (theme === 'atari' && !isIgorMode) {
        ctx.fillStyle = '#F4EFE6';
        ctx.fillRect(COURT_W - PADDLE_MARGIN - PADDLE_W, rightTop, PADDLE_W, rightH);
      } else {
        const isFrozen = nowMs < igorFrozenUntilRef.current;
        const rColor = isFrozen ? '#7DD3FC' : isIgorMode ? '#F43F5E' : activeDesign.rightPaddleColor;
        drawModernPaddle(
          ctx,
          COURT_W - PADDLE_MARGIN - PADDLE_W,
          rightTop,
          PADDLE_W,
          rightH,
          rColor,
          'right',
          activeDesign,
          isFrozen ? 24 : 18
        );
      }

      // Draw Phantom Decoy Ball if active
      if (decoyBallRef.current) {
        const d = decoyBallRef.current;
        ctx.save();
        ctx.globalAlpha = 0.55 + Math.sin(nowPerf * 0.03) * 0.25;
        ctx.fillStyle = '#E879F9';
        ctx.shadowColor = '#E879F9';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(d.x, d.y, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw Main Ball
      if (theme === 'atari' && !isIgorMode) {
        // Iconic 1972 Atari SQUARE PIXEL BALL!
        ctx.fillStyle = '#FFF9EC';
        ctx.fillRect(
          ballXRef.current - BALL_R,
          ballYRef.current - BALL_R,
          BALL_R * 2,
          BALL_R * 2
        );
      } else {
        drawModernBall(
          ctx,
          ballXRef.current,
          ballYRef.current,
          BALL_R,
          ballEffectRef.current,
          activeDesign,
          nowPerf
        );
      }

      // Draw Spark Particles
      if (particlesRef.current.length > 0) {
        const alive: Particle[] = [];
        for (const p of particlesRef.current) {
          p.life += dt * 1000;
          if (p.life < p.maxLife) {
            p.x += p.vx;
            p.y += p.vy;
            const alpha = 1 - p.life / p.maxLife;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
            ctx.restore();
            alive.push(p);
          }
        }
        particlesRef.current = alive;
      }

      if (playStateRef.current === 'paused' || playStateRef.current === 'gameover') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
        ctx.fillRect(0, 0, COURT_W, COURT_H);
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [
    mode,
    theme,
    cpuDifficulty,
    isIgorMode,
    isOnlineHost,
    isOnlineGuest,
    effectiveWinScore,
    spawnBurst,
    spawnShockwave,
    triggerShake,
    flashCallout,
    concludeMatch,
    resetServe,
  ]);

  const leftLabel =
    mode === 'online' && onlineRoom
      ? onlineRoom.hostName
      : mode === 'local2p'
        ? 'Игрок 1 (W/S)'
        : playerName;

  const rightLabel =
    mode === 'online' && onlineRoom
      ? onlineRoom.guestName || 'Соперник'
      : mode === 'local2p'
        ? 'Игрок 2 (↑/↓)'
        : DIFFICULTY_LABELS[cpuDifficulty];

  const megaSecLeft = Math.max(0, Math.ceil((megaPaddleUntil - nowClock) / 1000));
  const shrinkSecLeft = Math.max(0, Math.ceil((shrinkPaddleUntil - nowClock) / 1000));
  const frozenSecLeft = Math.max(0, Math.ceil((igorFrozenUntil - nowClock) / 1000));
  const wallSecLeft = Math.max(0, Math.ceil((igorWallUntil - nowClock) / 1000));

  const mutedText = isAtari ? 'text-[#b5a898]' : 'text-slate-400';

  const handleForfeit = () => {
    if (mode !== 'online') return;
    if (isOnlineHost && onlineRoom) {
      onSyncHostState?.({
        hostY: Math.round((leftYRef.current / COURT_H) * 1000),
        ballX: 500,
        ballY: 500,
        ballVx: 0,
        ballVy: 0,
        hostScore: leftScoreRef.current,
        guestScore: rightScoreRef.current,
        rally: 0,
        ballEffect: 'normal',
        winnerUid: onlineRoom.guestUid,
        finishReason: 'forfeit',
      });
      concludeMatch('right');
    } else if (isOnlineGuest) {
      onForfeitOnline?.(Math.round((rightYRef.current / COURT_H) * 1000));
      concludeMatch('left');
    }
  };

  return (
    <div className="w-full space-y-5">
      {/* Crazy II-Gor Live Warning & Status Strip (outside fullscreen) */}
      {!isFullscreen && isIgorMode && (igorBanner || shrinkSecLeft > 0 || megaSecLeft > 0 || frozenSecLeft > 0 || wallSecLeft > 0) && (
        <div className="px-4 py-3 rounded-xl bg-rose-950/85 border border-rose-500/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-bold text-amber-300">
            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
            <span>{igorBanner || 'РЕЖИМ И-И-ГОРЬ АКТИВЕН — ОСТОРОЖНО, ЧИТЫ ВРАГА!'}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tabular font-semibold">
            {shrinkSecLeft > 0 && <span className="text-rose-200">Мини-ракетка: {shrinkSecLeft}с</span>}
            {megaSecLeft > 0 && <span className="text-emerald-300">Мега-ракетка: {megaSecLeft}с</span>}
            {frozenSecLeft > 0 && <span className="text-cyan-300">И-И-горь заморожен: {frozenSecLeft}с</span>}
            {wallSecLeft > 0 && <span className="text-amber-200">Щит Игоря: {wallSecLeft}с</span>}
          </div>
        </div>
      )}

      {/* Main Atari Woodgrain / Super Modern Arcade Cabinet (supports Fullscreen Mode) */}
      <div
        ref={arenaContainerRef}
        className={`transition-colors duration-300 ${
          isFullscreen
            ? 'fixed inset-0 z-50 w-screen h-dvh p-2 sm:p-4 flex flex-col rounded-none border-0'
            : 'p-3 sm:p-5 rounded-2xl shadow-2xl'
        } ${
          isIgorMode
            ? isFullscreen
              ? 'bg-gradient-to-br from-[#2a1119] via-[#12080f] to-[#24160c]'
              : 'bg-gradient-to-br from-[#2a1119] via-[#1a0d14] to-[#24160c] border-2 border-rose-500/70 shadow-[0_0_45px_rgba(244,63,94,0.22)]'
            : isAtari
              ? isFullscreen
                ? 'atari-woodgrain'
                : 'atari-woodgrain border-2 border-[#6a482c]'
              : isFullscreen
                ? ''
                : 'border'
        }`}
        style={
          !isAtari && !isIgorMode
            ? {
                backgroundColor: modernDesign.cabinetBg,
                borderColor: modernDesign.cabinetBorder,
              }
            : undefined
        }
      >
        <div
          className={`rounded-xl transition-colors duration-300 ${
            isFullscreen
              ? 'flex-1 min-h-0 flex flex-col justify-between p-2.5 sm:p-4 gap-2.5 sm:gap-3'
              : 'p-3 sm:p-5 space-y-4'
          } ${
            isIgorMode
              ? 'bg-[#120a0f] border border-rose-500/35'
              : isAtari
                ? 'bg-[#120e0b] border border-[#3d2f21]'
                : 'border border-white/10'
          }`}
          style={!isAtari && !isIgorMode ? { backgroundColor: modernDesign.innerBg } : undefined}
        >
          {/* Compact Top Match Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 text-xs sm:text-sm shrink-0">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <span
                className={`inline-flex items-center gap-2 font-bold ${isAtari ? 'text-amber-300' : ''}`}
                style={!isAtari ? { color: modernDesign.leftPaddleColor } : undefined}
              >
                <InGameAvatarThumb
                  name={leftLabel}
                  avatarOverride={
                    mode === 'online' && onlineRoom
                      ? onlineRoom.hostUid === myUid
                        ? undefined
                        : avatarDirectory[onlineRoom.hostUid] || ''
                      : undefined
                  }
                  ringColor={isAtari ? '#FCD34D' : modernDesign.leftPaddleColor}
                  clickable={mode !== 'online' || onlineRoom?.hostUid === myUid}
                />
                {leftLabel}
              </span>
              <span className="font-mono-tabular text-base font-bold">
                {leftScore} : {rightScore}
              </span>
              <span
                className={`inline-flex items-center gap-2 font-bold ${isIgorMode ? 'text-rose-300' : isAtari ? 'text-white' : ''}`}
                style={!isAtari && !isIgorMode ? { color: modernDesign.rightPaddleColor } : undefined}
              >
                {rightLabel}
                {(isIgorMode || (mode === 'online' && onlineRoom?.guestUid)) && (
                  <InGameAvatarThumb
                    name={rightLabel}
                    avatarOverride={
                      mode === 'online' && onlineRoom
                        ? onlineRoom.guestUid === myUid
                          ? undefined
                          : avatarDirectory[onlineRoom.guestUid] || ''
                        : ''
                    }
                    isBoss={isIgorMode && mode !== 'online'}
                    ringColor={isIgorMode ? '#FDA4AF' : isAtari ? '#FFFFFF' : modernDesign.rightPaddleColor}
                    clickable={mode === 'online' && onlineRoom?.guestUid === myUid}
                  />
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-mono-tabular">
              <span className={mutedText}>
                До {effectiveWinScore} · Серия: <strong className="text-white">{rally}</strong> (макс. {maxRally})
              </span>
              {isFullscreen && !isAtari && !isIgorMode && onRegenerateModernDesign && (
                <button
                  type="button"
                  onClick={onRegenerateModernDesign}
                  className="px-2.5 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-slate-100 flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer"
                  title="Сгенерировать новый дизайн арены"
                >
                  <Shuffle className="w-3.5 h-3.5" style={{ color: modernDesign.accentHex }} />
                  Новый вид
                </button>
              )}
              {mode !== 'online' && (playState === 'playing' || playState === 'paused') && (
                <>
                  <button
                    type="button"
                    onClick={togglePause}
                    className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer ${
                      isAtari
                        ? 'border-[#5a4530] hover:border-amber-400 text-amber-200'
                        : 'border-slate-700 hover:border-cyan-400 text-cyan-200'
                    }`}
                  >
                    {playState === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    {playState === 'paused' ? 'Продолжить' : 'Пауза'}
                  </button>
                  <button
                    type="button"
                    onClick={stopGame}
                    className="px-3 py-1.5 rounded-lg border border-rose-500/45 bg-rose-950/35 hover:bg-rose-900/50 text-rose-200 flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer"
                    title="Остановить игру"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    Стоп
                  </button>
                </>
              )}
              {mode === 'online' && (playState === 'playing' || playState === 'countdown') && (
                <button
                  type="button"
                  onClick={handleForfeit}
                  title="Отменить игру и сдаться — сопернику засчитается автопобеда"
                  className="px-3 py-1.5 rounded-lg border border-rose-500/50 text-rose-200 hover:bg-rose-950/60 flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  Сдаться
                </button>
              )}
              <button
                type="button"
                onClick={toggleFullscreen}
                className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 font-sans font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  isAtari
                    ? 'border-[#5a4530] bg-[#1e1711] hover:border-amber-400 text-amber-200'
                    : 'border-white/20 bg-white/5 hover:bg-white/10 text-slate-100'
                }`}
                title="Полноэкранный режим (клавиша F)"
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    Выйти
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    Во весь экран
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Online connection warning & automatic disconnect-win countdown */}
          {mode === 'online' && onlineRoom?.status === 'playing' && (isLocalOffline || opponentStaleSec >= 5) && (
            <div
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex flex-wrap items-center justify-between gap-2 shrink-0 ${
                isLocalOffline
                  ? 'bg-rose-950/80 border-rose-500/70 text-rose-200'
                  : 'bg-amber-950/75 border-amber-400/70 text-amber-200 animate-pulse'
              }`}
            >
              <span className="flex items-center gap-2">
                <WifiOff className="w-4 h-4 shrink-0" />
                {isLocalOffline
                  ? 'Потеряна связь с сервером — переподключение...'
                  : opponentStaleSec >= 15
                    ? 'Соперник вылетел — засчитываем автопобеду...'
                    : `Слабая связь у соперника — автопобеда через ${Math.max(1, 15 - opponentStaleSec)}с`}
              </span>
              {!isLocalOffline && (
                <span className="font-mono-tabular text-[11px] opacity-90">
                  Таймаут связи: {Math.min(15, opponentStaleSec)}/15с
                </span>
              )}
            </div>
          )}

          {/* Compact II-Gor alert inside fullscreen */}
          {isFullscreen && isIgorMode && (igorBanner || shrinkSecLeft > 0 || megaSecLeft > 0 || frozenSecLeft > 0 || wallSecLeft > 0) && (
            <div className="px-3 py-1.5 rounded-lg bg-rose-950/85 border border-rose-500/60 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{igorBanner || 'РЕЖИМ И-И-ГОРЬ АКТИВЕН'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono-tabular font-semibold">
                {shrinkSecLeft > 0 && <span className="text-rose-200">Мини: {shrinkSecLeft}с</span>}
                {megaSecLeft > 0 && <span className="text-emerald-300">Мега: {megaSecLeft}с</span>}
                {frozenSecLeft > 0 && <span className="text-cyan-300">Заморозка: {frozenSecLeft}с</span>}
                {wallSecLeft > 0 && <span className="text-amber-200">Щит: {wallSecLeft}с</span>}
              </div>
            </div>
          )}

          {/* Interactive 16:10 Pong Court Canvas */}
          <div className={isFullscreen ? 'flex-1 min-h-0 w-full flex items-center justify-center' : 'w-full'}>
            <div
              className={`relative mx-auto aspect-[1000/620] overflow-hidden select-none touch-none ${
                isFullscreen ? 'max-h-full max-w-full' : 'w-full max-w-[960px]'
              } ${shaking ? 'animate-board-shake' : ''} ${
                isAtari && !isIgorMode
                  ? 'border-2 border-[#6e553b] bg-[#090907]'
                  : 'rounded-xl border border-slate-700/80 bg-[#060a14]'
              }`}
              style={
                isFullscreen
                  ? {
                      width: isIgorMode
                        ? 'min(100%, calc((100dvh - 220px) * 1.6129))'
                        : 'min(100%, calc((100dvh - 110px) * 1.6129))',
                    }
                  : undefined
              }
              onPointerMove={(e) => {
                if (mode === 'local2p' || playStateRef.current !== 'playing') return;
                if (e.pointerType === 'mouse' || e.buttons > 0) {
                  updatePointerPaddle(e.clientY);
                }
              }}
              onPointerDown={(e) => {
                if (mode === 'local2p' || playStateRef.current !== 'playing') return;
                if ((e.target as HTMLElement | null)?.closest('button')) return;
                updatePointerPaddle(e.clientY);
              }}
            >
            <canvas
              ref={canvasRef}
              className="w-full h-full block"
              aria-label="Игровое поле Atari Ping Pong"
            />

            {crtScanlines && (
              <div className="pointer-events-none absolute inset-0 crt-scanlines opacity-65" />
            )}

            {/* Floating Trick Callout */}
            {calloutText && playState === 'playing' && (
              <div className="pointer-events-none absolute inset-x-0 top-14 flex justify-center z-20 px-3">
                <div
                  className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold shadow-lg ${
                    isIgorMode
                      ? 'bg-rose-500 text-white'
                      : isAtari
                        ? 'font-arcade bg-amber-500 text-[#14100b]'
                        : 'bg-cyan-500 text-slate-950'
                  }`}
                >
                  {calloutText}
                </div>
              </div>
            )}

            {/* Idle Start Overlay */}
            {playState === 'idle' && mode !== 'online' && (
              <div className="absolute inset-0 z-20 bg-black/75 flex flex-col items-center justify-center p-6 text-center space-y-5">
                <div
                  className={`text-lg sm:text-2xl font-bold ${
                    isIgorMode
                      ? 'font-arcade text-rose-400 leading-relaxed'
                      : isAtari
                        ? 'font-arcade text-amber-300 leading-relaxed'
                        : ''
                  }`}
                  style={!isAtari && !isIgorMode ? { color: modernDesign.accentHex } : undefined}
                >
                  {isIgorMode
                    ? 'РЕЖИМ И-И-ГОРЬ'
                    : mode === 'local2p'
                      ? 'ПИНГ-ПОНГ НА ДВОИХ'
                      : isAtari
                        ? 'ATARI PONG 1972'
                        : modernDesign.name.toUpperCase()}
                </div>
                {!isAtari && !isIgorMode && (
                  <div className="text-xs font-medium text-slate-300">
                    Сгенерированный вид: {modernDesign.subtitle}
                  </div>
                )}
                <p className="text-xs sm:text-sm text-[#d6cdc1] leading-relaxed max-w-md">
                  {isIgorMode
                    ? 'Внимание: босс И-И-горь перехватывает мяч магнитом, телепортирует его, ставит щиты и уменьшает ракетку! Отвечайте своими финтами на клавишах 1–4 или кнопках ниже.'
                    : mode === 'local2p'
                      ? 'Игрок 1: клавиши W / S · Игрок 2: Стрелки Вверх / Вниз.'
                      : 'Двигайте ракетку мышкой прямо по полю, касанием пальца или клавишами W / S и Стрелками.'}
                </p>
                <button
                  type="button"
                  onClick={startGame}
                  className={`px-7 py-3 text-sm font-bold rounded-lg transition-transform active:scale-95 whitespace-nowrap cursor-pointer ${
                    isIgorMode
                      ? 'bg-rose-500 hover:bg-rose-400 text-white'
                      : isAtari
                        ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                        : 'hover:brightness-110'
                  }`}
                  style={
                    !isAtari && !isIgorMode
                      ? {
                          backgroundColor: modernDesign.accentHex,
                          color: modernDesign.accentTextHex,
                        }
                      : undefined
                  }
                >
                  {isIgorMode ? 'Запустить режим И-И-горь' : 'Начать матч'}
                </button>
              </div>
            )}

            {/* Countdown Overlay */}
            {playState === 'countdown' && (
              <div className="absolute inset-0 z-20 bg-black/55 flex flex-col items-center justify-center">
                <div
                  className={`font-arcade text-5xl sm:text-6xl ${
                    isIgorMode ? 'text-rose-400' : isAtari ? 'text-amber-400' : 'text-cyan-300'
                  }`}
                >
                  {countdownVal}
                </div>
                <div className="text-xs sm:text-sm text-[#e0d6c9] mt-3 font-medium">
                  {isIgorMode ? 'Внимание: включён режим И-И-горь!' : 'Подача!'}
                </div>
              </div>
            )}

            {/* Pause Overlay */}
            {playState === 'paused' && (
              <div className="absolute inset-0 z-20 bg-black/75 flex flex-col items-center justify-center gap-4 p-6 text-center">
                <div className={`text-xl font-bold ${isAtari ? 'font-arcade text-amber-300' : 'text-white'}`}>
                  ПАУЗА
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={togglePause}
                    className={`px-5 py-2.5 text-sm font-semibold rounded-lg cursor-pointer ${
                      isAtari
                        ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                    }`}
                  >
                    Продолжить
                  </button>
                  <button
                    type="button"
                    onClick={startGame}
                    className="px-4 py-2.5 text-sm font-medium rounded-lg border border-white/25 hover:bg-white/10 text-white cursor-pointer"
                  >
                    Заново
                  </button>
                </div>
              </div>
            )}

            {/* Victory / Game Over Overlay */}
            {playState === 'gameover' && (
              <div className="absolute inset-0 z-20 bg-black/82 flex flex-col items-center justify-center p-6 text-center space-y-4">
                <Trophy className="w-10 h-10 text-amber-400" />
                <div
                  className={`text-lg sm:text-2xl font-bold ${
                    isAtari ? 'font-arcade leading-relaxed' : ''
                  } ${
                    (mode === 'online'
                      ? (isOnlineHost && winnerSide === 'left') || (isOnlineGuest && winnerSide === 'right')
                      : winnerSide === 'left')
                      ? 'text-amber-300'
                      : 'text-rose-300'
                  }`}
                >
                  {mode === 'local2p'
                    ? winnerSide === 'left'
                      ? 'ПОБЕДИЛ ИГРОК 1!'
                      : 'ПОБЕДИЛ ИГРОК 2!'
                    : (mode === 'online'
                          ? (isOnlineHost && winnerSide === 'left') || (isOnlineGuest && winnerSide === 'right')
                          : winnerSide === 'left')
                      ? 'ПОБЕДА!'
                      : 'ПОРАЖЕНИЕ'}
                </div>
                <div className="text-sm font-mono-tabular text-[#e0d6c9]">
                  Итоговый счёт: {leftScore} : {rightScore} · Макс. серия ударов: {maxRally}
                </div>
                {mode === 'online' && onlineRoom && (onlineRoom.finishReason === 'disconnect' || onlineRoom.finishReason === 'forfeit') && (
                  <div
                    className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold ${
                      (isOnlineHost && winnerSide === 'left') || (isOnlineGuest && winnerSide === 'right')
                        ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                        : 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                    }`}
                  >
                    {(isOnlineHost && winnerSide === 'left') || (isOnlineGuest && winnerSide === 'right')
                      ? onlineRoom.finishReason === 'disconnect'
                        ? 'Автопобеда: соперник вылетел или потерял связь'
                        : 'Автопобеда: соперник отменил игру и сдался'
                      : onlineRoom.finishReason === 'disconnect'
                        ? 'Техническое поражение: обрыв связи или таймаут'
                        : 'Вы отменили игру — автопобеда присуждена сопернику'}
                  </div>
                )}
                {mode === 'online' && onlineRoom && (onlineRoom.stake || 0) > 0 && (
                  <div
                    className={`px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold font-mono-tabular ${
                      (isOnlineHost && winnerSide === 'left') || (isOnlineGuest && winnerSide === 'right')
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                    }`}
                  >
                    {(isOnlineHost && winnerSide === 'left') || (isOnlineGuest && winnerSide === 'right')
                      ? `ВЫИГРЫШ ПО СТАВКЕ: +${onlineRoom.stake.toLocaleString('ru-RU')} 🪙 (Банк ${(onlineRoom.stake * 2).toLocaleString('ru-RU')} 🪙)`
                      : `СПИСАНО ПО СТАВКЕ: −${onlineRoom.stake.toLocaleString('ru-RU')} 🪙`}
                  </div>
                )}
                {mode === 'online' ? (
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    {onlineRoom &&
                      (onlineRoom.stake || 0) > 0 &&
                      !((isOnlineHost && winnerSide === 'left') || (isOnlineGuest && winnerSide === 'right')) &&
                      onOpenTokenShop && (
                        <button
                          type="button"
                          onClick={onOpenTokenShop}
                          className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-amber-400 hover:bg-amber-300 text-[#140d04] whitespace-nowrap cursor-pointer"
                        >
                          Докупить 10 000 🪙 ($10)
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => onExitOnlineMatch?.()}
                      className={`px-6 py-2.5 text-sm font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                        isAtari
                          ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                          : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                      }`}
                    >
                      Вернуться в онлайн-зал
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isAtari) onRematchStart?.();
                      startGame();
                    }}
                    className={`px-6 py-2.5 text-sm font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                      isIgorMode
                        ? 'bg-rose-500 hover:bg-rose-400 text-white'
                        : isAtari
                          ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                          : 'hover:brightness-110'
                    }`}
                    style={
                      !isAtari && !isIgorMode
                        ? {
                            backgroundColor: modernDesign.accentHex,
                            color: modernDesign.accentTextHex,
                          }
                        : undefined
                    }
                  >
                    Сыграть реванш
                  </button>
                )}
              </div>
            )}
            </div>
          </div>

          {/* Player's Crazy Tricks Arsenal Panel (Режим «И-И-горь») */}
          {isIgorMode && (
            <div className="pt-2.5 border-t border-rose-500/30 space-y-2.5 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Ваши финты против И-И-горя (клавиши 1–4 или клик)
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-rose-200 font-mono-tabular font-semibold">
                    Энергия: {trickEnergy}%
                  </span>
                  <div className="w-36 h-2.5 bg-black/60 rounded-full overflow-hidden border border-rose-500/40">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-200"
                      style={{ width: `${trickEnergy}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <button
                  type="button"
                  disabled={playState !== 'playing' || trickEnergy < 25}
                  onClick={() => triggerPlayerTrick(1)}
                  className="p-3 rounded-xl border border-amber-500/50 bg-[#211316] hover:bg-amber-500/15 disabled:opacity-40 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                    <span className="flex items-center gap-1.5">
                      <Flame className="w-4 h-4" /> [1] Супер-смэш
                    </span>
                    <span className="font-mono-tabular">25%</span>
                  </div>
                  <div className="text-[11px] text-[#cbbdc4] mt-1">
                    Огненный пушечный удар в угол
                  </div>
                </button>

                <button
                  type="button"
                  disabled={playState !== 'playing' || trickEnergy < 30}
                  onClick={() => triggerPlayerTrick(2)}
                  className="p-3 rounded-xl border border-purple-500/50 bg-[#1e1326] hover:bg-purple-500/15 disabled:opacity-40 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-purple-300">
                    <span className="flex items-center gap-1.5">
                      <Magnet className="w-4 h-4" /> [2] Кручёная дуга
                    </span>
                    <span className="font-mono-tabular">30%</span>
                  </div>
                  <div className="text-[11px] text-[#cbbdc4] mt-1">
                    Перехватывает и закручивает мяч
                  </div>
                </button>

                <button
                  type="button"
                  disabled={playState !== 'playing' || trickEnergy < 35}
                  onClick={() => triggerPlayerTrick(3)}
                  className="p-3 rounded-xl border border-cyan-500/50 bg-[#151824] hover:bg-cyan-500/15 disabled:opacity-40 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-cyan-300">
                    <span className="flex items-center gap-1.5">
                      <Snowflake className="w-4 h-4" /> [3] Заморозка
                    </span>
                    <span className="font-mono-tabular">35%</span>
                  </div>
                  <div className="text-[11px] text-[#cbbdc4] mt-1">
                    Морозит И-И-горя и читы на 4 сек
                  </div>
                </button>

                <button
                  type="button"
                  disabled={playState !== 'playing' || trickEnergy < 40}
                  onClick={() => triggerPlayerTrick(4)}
                  className="p-3 rounded-xl border border-emerald-500/50 bg-[#11201a] hover:bg-emerald-500/15 disabled:opacity-40 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                    <span className="flex items-center gap-1.5">
                      <Shield className="w-4 h-4" /> [4] Мега-щит
                    </span>
                    <span className="font-mono-tabular">40%</span>
                  </div>
                  <div className="text-[11px] text-[#cbbdc4] mt-1">
                    Двойная ракетка + ломает щит Игоря
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Compact Footer Controls Hint */}
          <div className={`flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 ${mutedText}`}>
            <span>
              Управление: мышь по полю, касание пальцем или клавиши W / S / ↑ / ↓ · Полный экран: F · Пауза: P · Мьют: M
            </span>
            {mode === 'online' && onlineRoom && (
              <span className="font-mono-tabular text-amber-300">
                Стол {onlineRoom.roomCode}
                {(onlineRoom.stake || 0) > 0
                  ? ` · НА КОНУ: ${(onlineRoom.stake * 2).toLocaleString('ru-RU')} 🪙 (по ${onlineRoom.stake.toLocaleString('ru-RU')})`
                  : ' · Без ставки'}
                {' · '}Вы играете {isOnlineHost ? 'левой' : 'правой'} ракеткой
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Touch Fallback Buttons (pointer-captured, zero stuck keys, supports Local 2P) */}
      {mode === 'local2p' ? (
        <div className="md:hidden grid grid-cols-2 gap-3 max-w-md mx-auto select-none touch-none">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              {...makeHoldButtonProps((p) => {
                pointerTargetYRef.current = null;
                if (p) keysRef.current.add('KeyW');
                else keysRef.current.delete('KeyW');
              })}
              className="h-14 rounded-xl border border-amber-500/40 bg-amber-500/10 active:bg-amber-500/30 flex items-center justify-center gap-1 text-xs font-bold touch-none select-none"
            >
              <ArrowUp className="w-4 h-4" /> И1
            </button>
            <button
              type="button"
              {...makeHoldButtonProps((p) => {
                pointerTargetYRef.current = null;
                if (p) keysRef.current.add('KeyS');
                else keysRef.current.delete('KeyS');
              })}
              className="h-14 rounded-xl border border-amber-500/40 bg-amber-500/10 active:bg-amber-500/30 flex items-center justify-center gap-1 text-xs font-bold touch-none select-none"
            >
              <ArrowDown className="w-4 h-4" /> И1
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              {...makeHoldButtonProps((p) => {
                pointerTargetYRef.current = null;
                if (p) keysRef.current.add('ArrowUp');
                else keysRef.current.delete('ArrowUp');
              })}
              className="h-14 rounded-xl border border-cyan-500/40 bg-cyan-500/10 active:bg-cyan-500/30 flex items-center justify-center gap-1 text-xs font-bold touch-none select-none"
            >
              <ArrowUp className="w-4 h-4" /> И2
            </button>
            <button
              type="button"
              {...makeHoldButtonProps((p) => {
                pointerTargetYRef.current = null;
                if (p) keysRef.current.add('ArrowDown');
                else keysRef.current.delete('ArrowDown');
              })}
              className="h-14 rounded-xl border border-cyan-500/40 bg-cyan-500/10 active:bg-cyan-500/30 flex items-center justify-center gap-1 text-xs font-bold touch-none select-none"
            >
              <ArrowDown className="w-4 h-4" /> И2
            </button>
          </div>
        </div>
      ) : (
        <div className="md:hidden grid grid-cols-2 gap-3 max-w-xs mx-auto select-none touch-none">
          <button
            type="button"
            {...makeHoldButtonProps((p) => {
              pointerTargetYRef.current = null;
              if (p) keysRef.current.add('ArrowUp');
              else keysRef.current.delete('ArrowUp');
            })}
            className={`h-14 rounded-xl border flex items-center justify-center gap-2 font-semibold active:scale-95 transition-transform cursor-pointer touch-none select-none ${
              isAtari
                ? 'bg-[#1d1711] border-[#4f3d2b] text-amber-200'
                : 'bg-slate-900 border-slate-700 text-slate-100'
            }`}
          >
            <ArrowUp className="w-5 h-5" />
            Вверх
          </button>
          <button
            type="button"
            {...makeHoldButtonProps((p) => {
              pointerTargetYRef.current = null;
              if (p) keysRef.current.add('ArrowDown');
              else keysRef.current.delete('ArrowDown');
            })}
            className={`h-14 rounded-xl border flex items-center justify-center gap-2 font-semibold active:scale-95 transition-transform cursor-pointer touch-none select-none ${
              isAtari
                ? 'bg-[#1d1711] border-[#4f3d2b] text-amber-200'
                : 'bg-slate-900 border-slate-700 text-slate-100'
            }`}
          >
            <ArrowDown className="w-5 h-5" />
            Вниз
          </button>
        </div>
      )}
    </div>
  );
};
