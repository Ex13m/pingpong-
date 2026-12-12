import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { BarChart3, BellRing, BookOpen, Coins, Crown, Flame, Globe, LogOut, Shield, Sparkles, Swords, Tag, Trophy, X, Zap } from 'lucide-react';
import { AdminStatsModal } from './components/AdminStatsModal';
import { AirHockeyArena } from './components/AirHockeyArena';
import { AsteroidsArena } from './components/AsteroidsArena';
import { AudioDeck } from './components/AudioDeck';
import { AvatarPickerModal } from './components/AvatarPickerModal';
import { BombermanArena } from './components/BombermanArena';
import { BreakoutArena } from './components/BreakoutArena';
import { CircuitDuelArena } from './components/CircuitDuelArena';
import { CoinPaywallPrank } from './components/CoinPaywallPrank';
import { CyberTowersArena } from './components/CyberTowersArena';
import { CyberVolleyArena } from './components/CyberVolleyArena';
import { DailyForgeArena } from './components/DailyForgeArena';
import { GameCommentsPanel } from './components/GameCommentsPanel';
import { GameControlsBar } from './components/GameControlsBar';
import { GameSelector } from './components/GameSelector';
import { GlitchRallyArena } from './components/GlitchRallyArena';
import { InvadersArena } from './components/InvadersArena';
import { LaserDuelArena } from './components/LaserDuelArena';
import { MagnetSoccerArena } from './components/MagnetSoccerArena';
import { MechaSumoArena } from './components/MechaSumoArena';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MotionStinger } from './components/MotionStinger';
import { OnlineLobby } from './components/OnlineLobby';
import { OnlineLossSimModal } from './components/OnlineLossSimModal';
import { OrbitArena } from './components/OrbitArena';
import { PacManArena } from './components/PacManArena';
import { PinballArena } from './components/PinballArena';
import { AvatarProvider, PlayerAvatar, sanitizeAvatarValue } from './components/PlayerAvatar';
import { PongArena } from './components/PongArena';
import { QixArena } from './components/QixArena';
import { RemotionMotionHero } from './components/RemotionMotionHero';
import { SnakeArena } from './components/SnakeArena';
import { Squash3DArena } from './components/Squash3DArena';
import { TanksArena } from './components/TanksArena';
import { TetrisDuelArena } from './components/TetrisDuelArena';
import { TronArena } from './components/TronArena';
import {
  IGOR_EFFECT_CATALOG,
  IgorEffectId,
  IgorEffectItem,
  TokenShopModal,
} from './components/TokenShopModal';
import { VersionDocsModal } from './components/VersionDocsModal';
import { APP_VERSION, IGOR_WIN_RULES } from './version';
import MosaicShaderBackground, {
  MosaicAccent,
  MosaicScene,
} from './components/ui/mosaic-shader-background';
import { generateModernDesign } from './game/modernThemes';
import {
  NANO_BANANA_DESIGNS,
  NANO_BANANA_MARQUEE_URL,
  preloadNanoBananaArtworks,
} from './game/nanoBananaThemes';
import { soundEngine } from './game/soundEngine';
import { useCanvasMousePilot } from './game/useCanvasMousePilot';
import { useMobileDevice } from './hooks/useMobileDevice';
import { translateText, useLanguage } from './services/i18n';
import bundledForgedGamesRaw from './data/daily-forged-games.json';
import marqueeImageUrl from './src/assets/images/atari_pong_marquee_1796858787721.jpg';
import {
  adjustPlayerTokens,
  auth,
  cancelWaitingRoom,
  claimDisconnectVictory,
  completeRedirectSignIn,
  createPongRoom,
  DEFAULT_DESIRED_GAME,
  DEFAULT_DESIRED_STAKE,
  DEFAULT_STARTING_TOKENS,
  deleteMyOnlineData,
  fetchDailyForgedGames,
  fetchRichLeaderboard,
  fetchRoomById,
  forfeitGuestPongRoom,
  forfeitHostPongRoom,
  isAdminUser,
  joinPongRoom,
  pushGuestPaddleY,
  pushHostPongState,
  recordRegisteredUserVisit,
  recordSiteVisit,
  sanitizeCallsign,
  sanitizeFavoriteGames,
  sanitizeGameId,
  saveDailyForgedGame,
  signInWithGoogle,
  signOutUser,
  submitPongScore,
  subscribeMyPlayer,
  subscribeOnlinePlayers,
  subscribePublicRooms,
  subscribeRoom,
  updatePlayerAvatar,
  updatePlayerFavorites,
  updatePlayerLobbyPrefs,
  upsertPlayerPresence,
} from './services/firebase';
import {
  ArcadeGameId,
  BallEffect,
  CpuDifficulty,
  DailyAgentStatus,
  ForgedGameSpec,
  GameMode,
  MatchRoom,
  ModernDesignConfig,
  MusicTrack,
  PlayerProfile,
  RichListEntry,
  TokenLedgerEntry,
  VisualTheme,
} from './types';

type NavTab = 'cpu' | 'iigor' | 'local2p' | 'online' | 'leaderboard';

const GAME_TITLES: Record<ArcadeGameId, string> = {
  squash3d: 'ГИПЕР-СКВОШ 3D',
  tron: 'ТРОН-БАЙКИ И-И-ГОРЯ',
  pinball: 'ГЛИТЧ-ПИНБОЛ И-И-ГОРЯ',
  orbit: 'ГРАВИ-РОГАТКА И-И-ГОРЯ',
  qix: 'СВЕТ-КРОЙ 81',
  airhockey: 'КИБЕР-АЭРОХОККЕЙ И-И-ГОРЯ',
  laserduel: 'ЛАЗЕР-РИКОШЕТ 84',
  tetrisduel: 'ТЕТРИС-ДУЭЛЬ 84',
  mechasumo: 'МЕХА-СУМО И-И-ГОРЯ',
  cybervolley: 'КИБЕР-ВОЛЕЙБОЛ И-И-ГОРЯ',
  glitchrally: 'ГЛИТЧ-РАЛЛИ И-И-ГОРЯ',
  magnetsoccer: 'МАГНИТ-ФУТБОЛ И-И-ГОРЯ',
  cybertowers: 'КИБЕР-БАШНИ И-И-ГОРЯ',
  circuitduel: 'ГОНКА ХАКЕР-СЕТКА',
  tanks: 'ТАНЧИКИ 1977',
  bomberman: 'БОМБЕРМЕН',
  pacman: 'ПАКМАН',
  asteroids: 'АСТЕРОИДЫ',
  breakout: 'АРКАНОИД',
  invaders: 'ЗАХВАТЧИКИ',
  snake: 'ЗМЕЙКА',
  pong: 'ПИНГ-ПОНГ 72',
};

const LOCAL_BEST_RALLY_KEY = 'atari_pong_72_best_rally';
const GAMES_USED_KEY = 'atari_arcade_free_games_used';
const PRANK_UNLOCKED_KEY = 'atari_arcade_prank_unlocked';
const LOCAL_TOKENS_KEY = 'atari_arcade_tokens_v1';
const LOCAL_STAKE_KEY = 'atari_arcade_desired_stake_v1';
const LOCAL_GAME_KEY = 'atari_arcade_desired_game_v1';
const LOCAL_GDPR_KEY = 'atari_arcade_gdpr_antispam_v1';
const LOCAL_LEDGER_KEY = 'atari_arcade_token_ledger_v1';
const LOCAL_IGOR_OWNED_FX_KEY = 'atari_arcade_igor_owned_fx_v1';
const LOCAL_IGOR_ACTIVE_FX_KEY = 'atari_arcade_igor_active_fx_v1';
const LOCAL_AVATAR_KEY = 'atari_arcade_player_avatar_v1';
const LOCAL_GOOGLE_PHOTO_KEY = 'atari_arcade_google_photo_v1';
const LOCAL_ACTIVE_MATCH_KEY = 'atari_arcade_active_match_room_v1';
const LOCAL_SETTLED_ROOMS_KEY = 'atari_arcade_settled_rooms_v1';
const LOCAL_FAVORITE_GAMES_KEY = 'atari_arcade_favorite_games_v1';
const FREE_GAMES_LIMIT = 20;
const MARQUEE_IMAGE_PATH = marqueeImageUrl;

const BUNDLED_FORGED_GAMES: ForgedGameSpec[] = (() => {
  const raw: unknown = bundledForgedGamesRaw;
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { games?: unknown }).games)
      ? (raw as { games: unknown[] }).games
      : [];
  return list.filter(
    (g): g is ForgedGameSpec =>
      Boolean(g) &&
      typeof g === 'object' &&
      typeof (g as ForgedGameSpec).id === 'string' &&
      typeof (g as ForgedGameSpec).createdAt === 'string'
  );
})();

function mergeForgedGameLists(...lists: ForgedGameSpec[][]): ForgedGameSpec[] {
  const byId = new Map<string, ForgedGameSpec>();
  for (const list of lists) {
    for (const g of list) {
      if (!g || typeof g.id !== 'string') continue;
      const prev = byId.get(g.id);
      if (!prev || (g.createdAt || '') > (prev.createdAt || '')) {
        byId.set(g.id, g);
      }
    }
  }
  return Array.from(byId.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function buildFallbackAgentStatus(
  games: ForgedGameSpec[],
  base?: DailyAgentStatus | null
): DailyAgentStatus {
  const todayKey = new Date().toISOString().slice(0, 10);
  return {
    todayKey,
    hasTodayGame: games.some((g) => g.dateKey === todayKey),
    isRunning: base?.isRunning ?? false,
    lastRunAt: base?.lastRunAt ?? (games[0]?.createdAt ?? null),
    nextScheduledRunAt: base?.nextScheduledRunAt ?? new Date().toISOString(),
    lastError: base?.lastError ?? null,
    githubAutoPublishEnabled: base?.githubAutoPublishEnabled,
    lastGitHubPushAt: base?.lastGitHubPushAt,
    lastGitHubCommitUrl: base?.lastGitHubCommitUrl,
    intervalDays: base?.intervalDays ?? 3,
    monthlyLimit: base?.monthlyLimit ?? 12,
    monthlyCreatedCount: base?.monthlyCreatedCount,
    dailyLimit: base?.dailyLimit ?? 1,
    dailyCreatedCount: base?.dailyCreatedCount,
    quotaCooldownUntil: base?.quotaCooldownUntil ?? null,
    games,
  };
}

async function readJsonSafely<T>(res: Response): Promise<T | null> {
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (!ct.includes('application/json')) return null;
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

const App: React.FC = () => {
  const { lang, setLang } = useLanguage();
  // Visual & Audio Preferences (3 Themes: Atari 1972 | Супер Модерн | Nano Banana 3)
  const [theme, setTheme] = useState<VisualTheme>('atari');
  const [modernDesign, setModernDesign] = useState<ModernDesignConfig>(() => generateModernDesign());
  const [nanoIndex, setNanoIndex] = useState<number>(0);
  const [track, setTrack] = useState<MusicTrack>('bellaciao');
  const [muted, setMuted] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [crtScanlines, setCrtScanlines] = useState(true);
  const [mousePilotEnabled, setMousePilotEnabled] = useState(true);
  const [captchaVerified, setCaptchaVerified] = useState<boolean>(() => {
    try {
      return Boolean(sessionStorage.getItem('atari_3d_captcha_token_v1'));
    } catch {
      return false;
    }
  });
  const arenaStageRef = useRef<HTMLDivElement | null>(null);
  const musicEnabledRef = useRef(musicEnabled);
  musicEnabledRef.current = musicEnabled;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const audioGestureUnlockedRef = useRef(false);

  useEffect(() => {
    preloadNanoBananaArtworks();
  }, []);

  const cycleNanoDesign = useCallback(() => {
    setNanoIndex((prev) => (prev + 1) % NANO_BANANA_DESIGNS.length);
  }, []);

  const regenerateModernDesign = useCallback(() => {
    if (theme === 'nano') {
      setNanoIndex((prev) => (prev + 1) % NANO_BANANA_DESIGNS.length);
    } else {
      setModernDesign((prev) => generateModernDesign(prev.signature));
    }
  }, [theme]);

  const handleThemeChange = useCallback((nextTheme: VisualTheme) => {
    setTheme(nextTheme);
    setCrtScanlines(nextTheme === 'atari');
    if (nextTheme === 'modern') {
      setModernDesign((prev) => generateModernDesign(prev.signature));
    }
  }, []);

  // Active design object passed to all 8 arenas (procedural for Modern, bespoke 3D art for Nano Banana 3)
  const activeDesign: ModernDesignConfig =
    theme === 'nano' ? NANO_BANANA_DESIGNS[nanoIndex] : modernDesign;

  // 20 Free Games Coin-Op QR Prank Paywall State
  const [gamesUsed, setGamesUsed] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(GAMES_USED_KEY);
      return saved ? Math.max(0, parseInt(saved, 10) || 0) : 0;
    } catch {
      return 0;
    }
  });
  const [prankUnlocked, setPrankUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PRANK_UNLOCKED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [prankOverlay, setPrankOverlay] = useState<'none' | 'qr' | 'reveal'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('prank') === 'iigor') return 'reveal';
    }
    return 'none';
  });

  // Trigger QR paywall automatically once 20 free games are reached
  useEffect(() => {
    if (!prankUnlocked && gamesUsed >= FREE_GAMES_LIMIT && prankOverlay === 'none') {
      setPrankOverlay('qr');
    }
  }, [gamesUsed, prankUnlocked, prankOverlay]);

  const handleUnlockUnlimited = useCallback(() => {
    setPrankUnlocked(true);
    setPrankOverlay('none');
    try {
      localStorage.setItem(PRANK_UNLOCKED_KEY, '1');
    } catch {
      // Ignore storage error
    }
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('prank')) {
        url.searchParams.delete('prank');
        window.history.replaceState({}, '', url.pathname + url.search);
      }
    }
  }, []);

  // Navigation & Match Setup (default to crazy II-Gor Pseudo-3D Tunnel Squash!)
  const [selectedGame, setSelectedGame] = useState<ArcadeGameId>('squash3d');
  const [selectedForgedId, setSelectedForgedId] = useState<string | null>(null);
  const [favoriteGames, setFavoriteGames] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_FAVORITE_GAMES_KEY);
      if (raw) {
        return sanitizeFavoriteGames(JSON.parse(raw));
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });
  const [dailyAgentStatus, setDailyAgentStatus] = useState<DailyAgentStatus | null>(() =>
    BUNDLED_FORGED_GAMES.length > 0 ? buildFallbackAgentStatus(BUNDLED_FORGED_GAMES) : null
  );
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const dailyAutoTriggeredRef = useRef(false);
  const savedToFirestoreIdsRef = useRef<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<NavTab>('cpu');
  const [winScore, setWinScore] = useState(5);
  const [arenaStake, setArenaStake] = useState<number>(500);
  const [arenaStakeToast, setArenaStakeToast] = useState<string | null>(null);
  const [cpuDifficulty, setCpuDifficulty] = useState<CpuDifficulty>('pro');
  const [adminStatsOpen, setAdminStatsOpen] = useState(false);
  const [docsModalOpen, setDocsModalOpen] = useState(false);
  const [docsModalTab, setDocsModalTab] = useState<'changelog' | 'docs'>('changelog');
  const [marqueeFailed, setMarqueeFailed] = useState(false);

  const forgedGames = useMemo(() => dailyAgentStatus?.games ?? [], [dailyAgentStatus]);
  const selectedForgedGame = useMemo(
    () => (selectedForgedId ? forgedGames.find((g) => g.id === selectedForgedId) ?? null : null),
    [forgedGames, selectedForgedId]
  );

  useCanvasMousePilot(
    arenaStageRef,
    selectedForgedGame ? selectedForgedGame.id : selectedGame,
    mousePilotEnabled && (activeTab === 'cpu' || activeTab === 'iigor' || activeTab === 'local2p')
  );

  // Local best rally
  const [localBestRally, setLocalBestRally] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_BEST_RALLY_KEY);
      return saved ? Math.max(0, parseInt(saved, 10) || 0) : 0;
    } catch {
      return 0;
    }
  });

  // Firebase Auth & Multiplayer State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [callsign, setCallsign] = useState('PONG72');
  const [playerAvatar, setPlayerAvatar] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_AVATAR_KEY);
      if (saved !== null) return sanitizeAvatarValue(saved);
    } catch {
      // Ignore storage error
    }
    return 'preset:tron_rider';
  });
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [onlinePlayers, setOnlinePlayers] = useState<PlayerProfile[]>([]);
  const [publicRooms, setPublicRooms] = useState<MatchRoom[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [activeRoom, setActiveRoom] = useState<MatchRoom | null>(null);
  const [leaderboard, setLeaderboard] = useState<RichListEntry[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  const [lobbyMessage, setLobbyMessage] = useState<string | null>(null);

  // Token Wager Economy (10,000 start | $10 = 10k top-up) & II-Gor Purchasable Special Effects
  const [myTokens, setMyTokens] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_TOKENS_KEY);
      if (raw !== null) {
        const parsed = parseInt(raw, 10);
        if (Number.isFinite(parsed) && parsed >= 0) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return DEFAULT_STARTING_TOKENS;
  });
  const [myDesiredStake, setMyDesiredStake] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_STAKE_KEY);
      if (raw !== null) {
        const parsed = parseInt(raw, 10);
        if (Number.isFinite(parsed) && parsed >= 0) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return DEFAULT_DESIRED_STAKE;
  });
  const [tokenLedger, setTokenLedger] = useState<TokenLedgerEntry[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_LEDGER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed
            .filter(
              (item): item is TokenLedgerEntry =>
                Boolean(item) &&
                typeof item === 'object' &&
                typeof item.id === 'string' &&
                typeof item.label === 'string' &&
                typeof item.delta === 'number' &&
                Number.isFinite(item.delta) &&
                typeof item.balanceAfter === 'number' &&
                Number.isFinite(item.balanceAfter)
            )
            .slice(0, 25);
        }
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });
  const [ownedIgorEffects, setOwnedIgorEffects] = useState<IgorEffectId[]>(() => {
    const validIds = new Set<string>(IGOR_EFFECT_CATALOG.map((fx) => fx.id));
    try {
      const raw = localStorage.getItem(LOCAL_IGOR_OWNED_FX_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((id): id is IgorEffectId => typeof id === 'string' && validIds.has(id));
        }
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });
  const [activeIgorEffects, setActiveIgorEffects] = useState<IgorEffectId[]>(() => {
    const validIds = new Set<string>(IGOR_EFFECT_CATALOG.map((fx) => fx.id));
    try {
      const raw = localStorage.getItem(LOCAL_IGOR_ACTIVE_FX_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((id): id is IgorEffectId => typeof id === 'string' && validIds.has(id));
        }
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });
  const [myDesiredGame, setMyDesiredGame] = useState<ArcadeGameId>(() => {
    try {
      return sanitizeGameId(localStorage.getItem(LOCAL_GAME_KEY), DEFAULT_DESIRED_GAME);
    } catch {
      return DEFAULT_DESIRED_GAME;
    }
  });
  const [gdprConsent, setGdprConsent] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LOCAL_GDPR_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [antiSpamVerified, setAntiSpamVerified] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LOCAL_GDPR_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [tokenShopOpen, setTokenShopOpen] = useState(false);
  const [tokenShopTab, setTokenShopTab] = useState<'topup' | 'igor_fx'>('topup');
  const [lossSimOpen, setLossSimOpen] = useState(false);
  const [lossSimStake, setLossSimStake] = useState<number>(2500);
  const { isMobile } = useMobileDevice();
  const [stingerState, setStingerState] = useState<{ key: string; label: string }>({
    key: 'init',
    label: 'ATARI ARCADE 72',
  });
  const triggerStinger = useCallback((label: string) => {
    setStingerState({ key: `${Date.now()}_${label}`, label });
  }, []);

  const settledRoomsRef = useRef<Set<string>>(
    (() => {
      try {
        const raw = localStorage.getItem(LOCAL_SETTLED_ROOMS_KEY);
        if (raw) {
          const arr = JSON.parse(raw);
          if (Array.isArray(arr)) {
            return new Set<string>(arr.filter((x): x is string => typeof x === 'string'));
          }
        }
      } catch {
        // Ignore storage error
      }
      return new Set<string>();
    })()
  );
  const alertedMatchRoomsRef = useRef<Set<string>>(new Set());
  const alertedIncomingChallengesRef = useRef<Set<string>>(new Set());
  const onlineArenaRef = useRef<HTMLDivElement | null>(null);
  const titleFlashTimerRef = useRef<number | null>(null);
  const wakeFlashTimerRef = useRef<number | null>(null);
  const alertBannerTimerRef = useRef<number | null>(null);
  const baseDocumentTitleRef = useRef<string>(
    typeof document !== 'undefined' && document.title ? document.title : 'ATARI ARCADE 72'
  );
  const [screenWakeFlash, setScreenWakeFlash] = useState(false);
  const [matchAlertBanner, setMatchAlertBanner] = useState<{
    id: string;
    title: string;
    subtitle: string;
    stake: number;
    isTest?: boolean;
  } | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const myTokensRef = useRef<number>(myTokens);
  const callsignRef = useRef<string>(callsign);
  const activeRoomIdRef = useRef<string | null>(activeRoomId);
  const playerAvatarRef = useRef<string>(playerAvatar);
  useEffect(() => {
    callsignRef.current = callsign;
  }, [callsign]);
  useEffect(() => {
    activeRoomIdRef.current = activeRoomId;
  }, [activeRoomId]);
  useEffect(() => {
    playerAvatarRef.current = playerAvatar;
  }, [playerAvatar]);
  useEffect(() => {
    myTokensRef.current = myTokens;
    try {
      localStorage.setItem(LOCAL_TOKENS_KEY, String(myTokens));
    } catch {
      // Ignore storage error
    }
  }, [myTokens]);

  // Sync SoundEngine
  useEffect(() => {
    soundEngine.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    soundEngine.setTrack(track);
  }, [track]);

  useEffect(() => {
    soundEngine.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    soundEngine.setMusicEnabled(musicEnabled);
  }, [musicEnabled]);

  useEffect(() => {
    soundEngine.setSfxEnabled(sfxEnabled);
  }, [sfxEnabled]);

  // Continuous Atari Background Music: start seamlessly on first user interaction & pause in hidden tab
  useEffect(() => {
    const startAmbientOnGesture = () => {
      audioGestureUnlockedRef.current = true;
      soundEngine.unlock();
      if (musicEnabledRef.current && !mutedRef.current) {
        soundEngine.startMusic();
      }
      window.removeEventListener('pointerdown', startAmbientOnGesture);
      window.removeEventListener('keydown', startAmbientOnGesture);
    };
    window.addEventListener('pointerdown', startAmbientOnGesture, { passive: true });
    window.addEventListener('keydown', startAmbientOnGesture, { passive: true });

    const onVisibility = () => {
      if (document.hidden) {
        soundEngine.stopMusic(true);
      } else if (audioGestureUnlockedRef.current && musicEnabledRef.current && !mutedRef.current) {
        soundEngine.unlock();
        soundEngine.startMusic();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointerdown', startAmbientOnGesture);
      window.removeEventListener('keydown', startAmbientOnGesture);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const handleTrackChange = useCallback((nextTrack: MusicTrack) => {
    audioGestureUnlockedRef.current = true;
    soundEngine.unlock();
    setTrack(nextTrack);
    soundEngine.setTrack(nextTrack);
    if (!musicEnabledRef.current) {
      setMusicEnabled(true);
      soundEngine.setMusicEnabled(true);
    }
    if (!mutedRef.current) {
      soundEngine.startMusic();
    }
  }, []);

  const handleToggleMusic = useCallback(() => {
    audioGestureUnlockedRef.current = true;
    setMusicEnabled((prev) => {
      const next = !prev;
      soundEngine.setMusicEnabled(next);
      if (next && !mutedRef.current) {
        soundEngine.unlock();
        soundEngine.startMusic();
      }
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    audioGestureUnlockedRef.current = true;
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      if (!next && musicEnabledRef.current) {
        soundEngine.unlock();
        soundEngine.startMusic();
      }
      return next;
    });
  }, []);

  const handleCaptchaVerified = useCallback((token: string) => {
    setCaptchaVerified(true);
    try {
      sessionStorage.setItem('atari_3d_captcha_token_v1', token);
    } catch {
      // Ignore storage error
    }
  }, []);

  // Global Mute Hotkey (M)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyM') {
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleToggleMute]);

  // Auth listener + complete mobile redirect sign-in
  useEffect(() => {
    void completeRedirectSignIn();
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        const defaultName = sanitizeCallsign(firebaseUser.displayName, 'PLAYER72');
        setCallsign((prev) => (prev === 'PONG72' ? defaultName : prev));
      } else {
        setOnlinePlayers([]);
        setPublicRooms([]);
        setLeaderboard([]);
        setCallsign('PONG72');
        setActiveRoomId(null);
        setActiveRoom(null);
        setAdminStatsOpen(false);
      }
    });
    return unsub;
  }, []);

  const isAdmin = isAdminUser(user);

  const resolvedGooglePhotoUrl = useMemo(() => {
    if (!user) return '';
    const candidates = [
      user.photoURL,
      ...(user.providerData || []).map((p) => p?.photoURL),
    ];
    for (const candidate of candidates) {
      const clean = sanitizeAvatarValue(candidate || '');
      if (clean) return clean;
    }
    try {
      const cached = localStorage.getItem(`${LOCAL_GOOGLE_PHOTO_KEY}_${user.uid}`);
      if (cached) return sanitizeAvatarValue(cached);
    } catch {
      // Ignore storage error
    }
    return '';
  }, [user]);

  useEffect(() => {
    if (!user?.uid || !resolvedGooglePhotoUrl) return;
    try {
      localStorage.setItem(`${LOCAL_GOOGLE_PHOTO_KEY}_${user.uid}`, resolvedGooglePhotoUrl);
    } catch {
      // Ignore storage error
    }
  }, [user?.uid, resolvedGooglePhotoUrl]);

  // Record 1 site visit per browser session (write-only in Firestore; readable only by admin)
  useEffect(() => {
    if (!authReady) return;
    void recordSiteVisit({ user, lang, isMobile });
  }, [authReady, user, lang, isMobile]);

  // Record/update every verified Google user in private admin-only registered_users registry
  useEffect(() => {
    if (!authReady || !user) return;
    void recordRegisteredUserVisit(user, {
      callsign:
        callsignRef.current === 'PONG72'
          ? user.displayName || 'PLAYER72'
          : callsignRef.current,
      avatar: playerAvatarRef.current || user.photoURL || '',
      lang,
      isMobile,
    });
  }, [authReady, user, lang, isMobile]);

  // Live online presence & rooms listeners (only publish own presence after GDPR + Anti-Spam consent!)
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !user || !uid) return;

    const publishHeartbeat = (includeInitialMeta = false) => {
      if (!gdprConsent || !antiSpamVerified) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      const currentName = sanitizeCallsign(
        callsignRef.current === 'PONG72' ? user.displayName : callsignRef.current,
        'PLAYER72'
      );
      void upsertPlayerPresence(
        user,
        currentName,
        activeRoomIdRef.current ? 'in_match' : 'lobby',
        activeRoomIdRef.current || '',
        includeInitialMeta
          ? { desiredGame: myDesiredGame, avatar: playerAvatarRef.current || user.photoURL || '' }
          : undefined
      );
    };

    publishHeartbeat(true);

    const heartbeatId = window.setInterval(() => {
      publishHeartbeat(false);
    }, 20000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        publishHeartbeat(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const unsubPlayers = subscribeOnlinePlayers(setOnlinePlayers);
    const unsubRooms = subscribePublicRooms(setPublicRooms);
    const unsubMe = subscribeMyPlayer(uid, (profile) => {
      if (profile) {
        setMyTokens(profile.tokens);
        setMyDesiredStake(profile.desiredStake);
        setMyDesiredGame(profile.desiredGame);
        if (profile.callsign) {
          setCallsign((prev) => (prev === 'PONG72' ? profile.callsign : prev));
        }
        if (Array.isArray(profile.favoriteGames) && profile.favoriteGames.length > 0) {
          setFavoriteGames((prev) => {
            const merged = sanitizeFavoriteGames([...prev, ...profile.favoriteGames!]);
            try {
              localStorage.setItem(LOCAL_FAVORITE_GAMES_KEY, JSON.stringify(merged));
            } catch {
              // Ignore storage error
            }
            return merged;
          });
        }
        if (profile.avatar) {
          let hasExplicitLocalChoice = false;
          try {
            hasExplicitLocalChoice = localStorage.getItem(LOCAL_AVATAR_KEY) !== null;
          } catch {
            hasExplicitLocalChoice = false;
          }
          if (!hasExplicitLocalChoice) {
            setPlayerAvatar((prev) => {
              if (!prev || prev === 'preset:tron_rider') {
                try {
                  localStorage.setItem(LOCAL_AVATAR_KEY, profile.avatar);
                } catch {
                  // Ignore storage error
                }
                return profile.avatar;
              }
              return prev;
            });
          }
        }
      }
    });

    return () => {
      window.clearInterval(heartbeatId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      unsubPlayers();
      unsubRooms();
      unsubMe();
    };
  }, [authReady, user, uid, gdprConsent, antiSpamVerified, myDesiredGame]);

  const stopTitleFlash = useCallback(() => {
    if (titleFlashTimerRef.current !== null) {
      window.clearInterval(titleFlashTimerRef.current);
      titleFlashTimerRef.current = null;
    }
    if (typeof document !== 'undefined') {
      document.title = baseDocumentTitleRef.current;
    }
  }, []);

  const startTitleFlash = useCallback(
    (alertTitle: string) => {
      if (typeof document === 'undefined') return;
      stopTitleFlash();
      let toggle = true;
      document.title = alertTitle;
      titleFlashTimerRef.current = window.setInterval(() => {
        toggle = !toggle;
        document.title = toggle ? alertTitle : baseDocumentTitleRef.current;
      }, 700);
    },
    [stopTitleFlash]
  );

  // Stop tab title blinking as soon as the user focuses/returns to the tab
  useEffect(() => {
    const onFocusOrVisible = () => {
      if (typeof document === 'undefined' || !document.hidden) {
        stopTitleFlash();
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      stopTitleFlash();
      if (wakeFlashTimerRef.current !== null) window.clearTimeout(wakeFlashTimerRef.current);
      if (alertBannerTimerRef.current !== null) window.clearTimeout(alertBannerTimerRef.current);
    };
  }, [stopTitleFlash]);

  const handleRequestNotifications = useCallback(async () => {
    soundEngine.unlock();
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifPermission('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotifPermission(result);
      if (result === 'granted') {
        setLobbyMessage('Фоновые уведомления включены — вы точно не пропустите принятый вызов!');
      } else if (result === 'denied') {
        setLobbyMessage('Уведомления браузера отключены в настройках — звуковой сигнал и вспышка экрана продолжат работать.');
      }
    } catch {
      // Ignore browser permission API errors
    }
  }, []);

  const triggerOnlineScreenActivation = useCallback(
    (opts: {
      rivalName: string;
      stake: number;
      gameTitle?: string;
      isTest?: boolean;
    }) => {
      const { rivalName, stake, gameTitle, isTest = false } = opts;

      // 1. Loud arcade fanfare + Russian voice callout
      soundEngine.unlock();
      soundEngine.playMatchAcceptedAlarm(rivalName);

      // 2. Haptic vibration on supported mobile devices
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate([180, 80, 220, 80, 260]);
        }
      } catch {
        // Ignore vibration API errors
      }

      // 3. Activate screen: switch to online arena, close blocking modals, bring window to front & scroll
      if (!isTest) {
        setActiveTab('online');
      }
      setDocsModalOpen(false);
      setAvatarPickerOpen(false);
      setTokenShopOpen(false);
      setAdminStatsOpen(false);
      setLossSimOpen(false);

      try {
        window.focus();
      } catch {
        // Ignore iframe focus restrictions
      }

      window.setTimeout(() => {
        if (!isTest && onlineArenaRef.current) {
          onlineArenaRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 90);

      // 4. Dramatic full-screen wake pulse + broadcast stinger + floating banner
      triggerStinger(isTest ? 'ТЕСТ СИГНАЛА: ВЫЗОВ ПРИНЯТ!' : 'ВЫЗОВ ПРИНЯТ! В БОЙ!');
      setScreenWakeFlash(true);
      if (wakeFlashTimerRef.current !== null) window.clearTimeout(wakeFlashTimerRef.current);
      wakeFlashTimerRef.current = window.setTimeout(() => {
        setScreenWakeFlash(false);
      }, 2800);

      const subtitle = `${rivalName}${gameTitle ? ` · ${gameTitle}` : ''}${
        stake > 0 ? ` · Ставка ${stake.toLocaleString('ru-RU')} 🪙` : ' · Дружеский матч'
      }`;
      setMatchAlertBanner({
        id: `${Date.now()}`,
        title: isTest ? 'ТЕСТ СИГНАЛА — ВЫЗОВ ПРИНЯТ!' : 'ВЫЗОВ ПРИНЯТ! МАТЧ НАЧИНАЕТСЯ!',
        subtitle,
        stake,
        isTest,
      });
      if (alertBannerTimerRef.current !== null) window.clearTimeout(alertBannerTimerRef.current);
      alertBannerTimerRef.current = window.setTimeout(() => {
        setMatchAlertBanner(null);
      }, 5500);

      // 5. Background tab blinking + OS Desktop Notification when tab is hidden (or during test)
      const isHidden = typeof document !== 'undefined' && document.hidden;
      if (isHidden) {
        startTitleFlash(translateText('🔔 ВЫЗОВ ПРИНЯТ! В БОЙ! — ATARI ARCADE 72', lang));
      }
      if (
        (isHidden || isTest) &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          const notifTitle = translateText(
            isTest ? '🔔 Тест сигнала — Вызов принят!' : '🔔 Вызов принят! Соперник в игре!',
            lang
          );
          const notifBody = translateText(subtitle, lang);
          const notif = new Notification(notifTitle, {
            body: notifBody,
            tag: isTest ? 'atari-match-test' : 'atari-match-accepted',
            requireInteraction: !isTest,
          });
          notif.onclick = () => {
            try {
              window.focus();
            } catch {
              // Ignore
            }
            notif.close();
          };
        } catch {
          // Ignore Notification constructor errors in restricted iframes
        }
      }
    },
    [lang, startTitleFlash, triggerStinger]
  );

  // Active room listener: loud sound signal + screen activation the moment opponent accepts!
  useEffect(() => {
    if (!authReady || !uid || !activeRoomId) {
      setActiveRoom(null);
      return;
    }
    const unsub = subscribeRoom(activeRoomId, (room) => {
      setActiveRoom(room);
      if (!room) {
        setActiveRoomId(null);
      } else if (room.status === 'playing') {
        const isMyMatch = room.hostUid === uid || room.guestUid === uid;
        if (isMyMatch && !alertedMatchRoomsRef.current.has(room.roomId)) {
          alertedMatchRoomsRef.current.add(room.roomId);
          const rivalName =
            room.hostUid === uid
              ? room.guestName || 'Соперник'
              : room.hostName || 'Соперник';
          triggerOnlineScreenActivation({
            rivalName,
            stake: room.stake || 0,
            gameTitle: GAME_TITLES[room.gameId],
          });
        } else {
          setActiveTab((prev) => (prev !== 'online' ? 'online' : prev));
        }
      }
    });
    return unsub;
  }, [authReady, uid, activeRoomId, triggerOnlineScreenActivation]);

  // Incoming direct challenges watcher: ring & alert even if user is on another tab!
  const incomingDirectChallenges = useMemo(() => {
    if (!uid) return [];
    return publicRooms.filter(
      (r) => r.status === 'waiting' && r.targetUid === uid && r.hostUid !== uid
    );
  }, [publicRooms, uid]);

  useEffect(() => {
    if (!uid || incomingDirectChallenges.length === 0) return;
    for (const challenge of incomingDirectChallenges) {
      if (alertedIncomingChallengesRef.current.has(challenge.roomId)) continue;
      alertedIncomingChallengesRef.current.add(challenge.roomId);

      soundEngine.unlock();
      soundEngine.playIncomingChallengePing(challenge.hostName);
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate([140, 80, 140]);
        }
      } catch {
        // Ignore vibration error
      }
      setScreenWakeFlash(true);
      if (wakeFlashTimerRef.current !== null) window.clearTimeout(wakeFlashTimerRef.current);
      wakeFlashTimerRef.current = window.setTimeout(() => setScreenWakeFlash(false), 2200);

      if (typeof document !== 'undefined' && document.hidden) {
        startTitleFlash(
          translateText(`⚔️ ВЫЗОВ ОТ ${challenge.hostName.toUpperCase()}!`, lang)
        );
        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            const notif = new Notification(
              translateText(`⚔️ Вас вызывает ${challenge.hostName}!`, lang),
              {
                body: translateText(
                  `${GAME_TITLES[challenge.gameId]} · ${
                    challenge.stake > 0
                      ? `Ставка ${challenge.stake.toLocaleString('ru-RU')} 🪙`
                      : 'Без ставки'
                  }`,
                  lang
                ),
                tag: `atari-challenge-${challenge.roomId}`,
              }
            );
            notif.onclick = () => {
              try {
                window.focus();
              } catch {
                // Ignore
              }
              setActiveTab('online');
              notif.close();
            };
          } catch {
            // Ignore
          }
        }
      }
    }
  }, [uid, incomingDirectChallenges, lang, startTitleFlash]);

  const openTokenShop = useCallback((tab: 'topup' | 'igor_fx' = 'topup') => {
    setTokenShopTab(tab);
    setTokenShopOpen(true);
  }, []);

  const applyTokenDelta = useCallback(
    async (
      delta: number,
      type: TokenLedgerEntry['type'],
      label: string
    ): Promise<number> => {
      const cleanDelta = Math.round(delta);
      let nextBalance = Math.max(0, Math.min(99999999, myTokensRef.current + cleanDelta));

      if (user) {
        try {
          nextBalance = await adjustPlayerTokens(
            user,
            sanitizeCallsign(callsign || user.displayName, 'PLAYER72'),
            cleanDelta,
            activeRoomId ? 'in_match' : 'lobby',
            activeRoomId || ''
          );
        } catch {
          // Keep optimistic local balance on transient error
        }
      }

      setMyTokens(nextBalance);
      myTokensRef.current = nextBalance;

      const entry: TokenLedgerEntry = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type,
        delta: cleanDelta,
        balanceAfter: nextBalance,
        label,
        createdAt: Date.now(),
      };
      setTokenLedger((prev) => {
        const updated = [entry, ...prev].slice(0, 25);
        try {
          localStorage.setItem(LOCAL_LEDGER_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage error
        }
        return updated;
      });
      return nextBalance;
    },
    [user, callsign, activeRoomId]
  );

  const settleFinishedRoom = useCallback(
    (room: MatchRoom) => {
      if (!user) return;
      if (room.status !== 'finished' || !room.winnerUid) return;
      const roomStake = room.stake || 0;
      if (roomStake <= 0) return;
      if (settledRoomsRef.current.has(room.roomId)) return;

      const isParticipant = room.hostUid === user.uid || room.guestUid === user.uid;
      if (!isParticipant) return;

      settledRoomsRef.current.add(room.roomId);
      try {
        const recent = Array.from(settledRoomsRef.current).slice(-50);
        localStorage.setItem(LOCAL_SETTLED_ROOMS_KEY, JSON.stringify(recent));
      } catch {
        // Ignore storage error
      }

      const won = room.winnerUid === user.uid;
      const rivalName =
        room.hostUid === user.uid
          ? room.guestName || 'Соперник'
          : room.hostName || 'Соперник';

      void applyTokenDelta(
        won ? roomStake : -roomStake,
        won ? 'wager_win' : 'wager_loss',
        won
          ? `Победа на кон против ${rivalName} (стол ${room.roomCode})`
          : `Проигрыш на кон против ${rivalName} (стол ${room.roomCode})`
      );
    },
    [user, applyTokenDelta]
  );

  // Settle finished online 1v1 wager match once per roomId
  useEffect(() => {
    if (!activeRoom) return;
    if (activeRoom.status === 'playing') {
      try {
        localStorage.setItem(LOCAL_ACTIVE_MATCH_KEY, activeRoom.roomId);
      } catch {
        // Ignore storage error
      }
    } else if (activeRoom.status === 'finished') {
      settleFinishedRoom(activeRoom);
      try {
        const stored = localStorage.getItem(LOCAL_ACTIVE_MATCH_KEY);
        if (stored === activeRoom.roomId) {
          localStorage.removeItem(LOCAL_ACTIVE_MATCH_KEY);
        }
      } catch {
        // Ignore storage error
      }
    }
  }, [activeRoom, settleFinishedRoom]);

  // Startup recovery: reconnect to live match or settle finished wager match if browser reloaded mid-game
  useEffect(() => {
    if (!authReady || !user) return;
    let savedRoomId = '';
    try {
      savedRoomId = localStorage.getItem(LOCAL_ACTIVE_MATCH_KEY) || '';
    } catch {
      savedRoomId = '';
    }
    if (!savedRoomId || activeRoomId === savedRoomId) return;

    let cancelled = false;
    void fetchRoomById(savedRoomId).then((room) => {
      if (cancelled) return;
      if (!room) {
        try {
          localStorage.removeItem(LOCAL_ACTIVE_MATCH_KEY);
        } catch {
          // Ignore storage error
        }
        return;
      }
      const isParticipant = room.hostUid === user.uid || room.guestUid === user.uid;
      if (!isParticipant) {
        try {
          localStorage.removeItem(LOCAL_ACTIVE_MATCH_KEY);
        } catch {
          // Ignore storage error
        }
        return;
      }
      if (room.status === 'finished') {
        settleFinishedRoom(room);
        try {
          localStorage.removeItem(LOCAL_ACTIVE_MATCH_KEY);
        } catch {
          // Ignore storage error
        }
        if (room.winnerUid === user.uid) {
          setLobbyMessage('Автопобеда засчитана — соперник вышел или потерял связь!');
        } else {
          setLobbyMessage('Матч завершён техническим поражением из-за разрыва связи или выхода.');
        }
      } else if (room.status === 'playing') {
        setActiveRoomId(room.roomId);
        setActiveTab('online');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, user, activeRoomId, settleFinishedRoom]);

  const forfeitActiveOnlineRoom = useCallback(
    async (room: MatchRoom | null, currentUser: User | null) => {
      if (!room || !currentUser || room.status !== 'playing') return;
      if (room.hostUid === currentUser.uid && room.guestUid) {
        await forfeitHostPongRoom(
          room.roomId,
          room.guestUid,
          room.hostY,
          room.hostScore,
          room.guestScore
        );
        settleFinishedRoom({
          ...room,
          status: 'finished',
          winnerUid: room.guestUid,
          finishReason: 'forfeit',
        });
      } else if (room.guestUid === currentUser.uid && room.hostUid) {
        await forfeitGuestPongRoom(room.roomId, room.hostUid, room.guestY);
        settleFinishedRoom({
          ...room,
          status: 'finished',
          winnerUid: room.hostUid,
          finishReason: 'forfeit',
        });
      }
      try {
        localStorage.removeItem(LOCAL_ACTIVE_MATCH_KEY);
      } catch {
        // Ignore storage error
      }
    },
    [settleFinishedRoom]
  );

  // Best-effort automatic forfeit if player closes or reloads the tab during an active online match
  useEffect(() => {
    if (!user || !activeRoom || activeRoom.status !== 'playing') return;
    const handleUnloadForfeit = () => {
      if (activeRoom.hostUid === user.uid && activeRoom.guestUid) {
        void forfeitHostPongRoom(
          activeRoom.roomId,
          activeRoom.guestUid,
          activeRoom.hostY,
          activeRoom.hostScore,
          activeRoom.guestScore
        );
      } else if (activeRoom.guestUid === user.uid && activeRoom.hostUid) {
        void forfeitGuestPongRoom(activeRoom.roomId, activeRoom.hostUid, activeRoom.guestY);
      }
    };
    window.addEventListener('pagehide', handleUnloadForfeit);
    return () => {
      window.removeEventListener('pagehide', handleUnloadForfeit);
    };
  }, [user, activeRoom]);

  const handleAcceptGdprAndAntiSpam = useCallback(() => {
    setGdprConsent(true);
    setAntiSpamVerified(true);
    try {
      localStorage.setItem(LOCAL_GDPR_KEY, '1');
    } catch {
      // Ignore storage error
    }
    setLobbyMessage('GDPR и антиспам подтверждены — вы в списке игроков!');
  }, []);

  const handleDeleteGdprData = useCallback(async () => {
    if (!user) return;
    await deleteMyOnlineData(user.uid);
    setActiveRoomId(null);
    setActiveRoom(null);
    setGdprConsent(false);
    setAntiSpamVerified(false);
    try {
      localStorage.removeItem(LOCAL_GDPR_KEY);
    } catch {
      // Ignore storage error
    }
    await signOutUser();
    setLobbyMessage('Все ваши онлайн-данные (профиль, рекорды, заявки) удалены по GDPR.');
  }, [user]);

  const handleUpdateMyLobbyPrefs = useCallback(
    async (nextStake: number, nextGame: ArcadeGameId) => {
      const cleanStake = Math.max(0, Math.min(100000, Math.round(nextStake)));
      const cleanGame = sanitizeGameId(nextGame, 'pong');
      setMyDesiredStake(cleanStake);
      setMyDesiredGame(cleanGame);
      try {
        localStorage.setItem(LOCAL_STAKE_KEY, String(cleanStake));
        localStorage.setItem(LOCAL_GAME_KEY, cleanGame);
      } catch {
        // Ignore storage error
      }
      if (user && gdprConsent && antiSpamVerified) {
        await updatePlayerLobbyPrefs(
          user,
          sanitizeCallsign(callsign || user.displayName, 'PLAYER72'),
          cleanStake,
          cleanGame,
          activeRoomId ? 'in_match' : 'lobby',
          activeRoomId || ''
        );
      }
      setLobbyMessage(
        `Заявка обновлена: ${GAME_TITLES[cleanGame]} · ${
          cleanStake > 0 ? `${cleanStake.toLocaleString('ru-RU')} 🪙` : 'без ставки'
        }`
      );
    },
    [user, callsign, activeRoomId, gdprConsent, antiSpamVerified]
  );

  const handleTopUpTokens = useCallback(
    async (tokensAmount: number, usdAmount: number) => {
      await applyTokenDelta(
        tokensAmount,
        'topup',
        `Пополнение пакета $${usdAmount} (+${tokensAmount.toLocaleString('ru-RU')} 🪙)`
      );
    },
    [applyTokenDelta]
  );

  const handleClaimFreeTokens = useCallback(() => {
    if (myTokensRef.current >= 500) return;
    void applyTokenDelta(1000, 'topup', 'Бесплатный аркадный бонус (+1 000 🪙)');
    setArenaStakeToast('Начислен бесплатный бонус +1 000 🪙 — можно снова играть на токены!');
    window.setTimeout(() => setArenaStakeToast(null), 4000);
  }, [applyTokenDelta]);

  const handleSpendTokensSync = useCallback(
    (amount: number, label: string): boolean => {
      const clean = Math.max(0, Math.round(amount));
      if (clean <= 0 || myTokensRef.current < clean) return false;
      void applyTokenDelta(-clean, 'igor_fx', label);
      return true;
    },
    [applyTokenDelta]
  );

  const handleBuyIgorEffect = useCallback(
    async (effect: IgorEffectItem): Promise<boolean> => {
      if (ownedIgorEffects.includes(effect.id)) return true;
      if (myTokensRef.current < effect.price) return false;
      await applyTokenDelta(
        -effect.price,
        'igor_fx',
        `Спецэффект И-И-горя: ${effect.name}`
      );
      setOwnedIgorEffects((prev) => {
        const next = prev.includes(effect.id) ? prev : [...prev, effect.id];
        try {
          localStorage.setItem(LOCAL_IGOR_OWNED_FX_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        return next;
      });
      setActiveIgorEffects((prev) => {
        const next = prev.includes(effect.id) ? prev : [...prev, effect.id];
        try {
          localStorage.setItem(LOCAL_IGOR_ACTIVE_FX_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        return next;
      });
      return true;
    },
    [ownedIgorEffects, applyTokenDelta]
  );

  const handleToggleIgorEffect = useCallback((effectId: IgorEffectId) => {
    setActiveIgorEffects((prev) => {
      const next = prev.includes(effectId)
        ? prev.filter((id) => id !== effectId)
        : [...prev, effectId];
      try {
        localStorage.setItem(LOCAL_IGOR_ACTIVE_FX_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
    soundEngine.unlock();
    soundEngine.playPowerup();
  }, []);

  const handleCommitLossSim = useCallback(
    async (stakeLost: number, opponentName: string): Promise<number> => {
      return applyTokenDelta(
        -stakeLost,
        'sim_loss',
        `Симуляция онлайн-проигрыша против ${opponentName}`
      );
    },
    [applyTokenDelta]
  );

  // Rich List & Leaderboard loader
  const loadLeaderboard = useCallback(async () => {
    if (!authReady || !uid) return;
    setLoadingLeaderboard(true);
    try {
      const entries = await fetchRichLeaderboard();
      setLeaderboard(entries);
    } catch {
      // Logged in firebase service
    } finally {
      setLoadingLeaderboard(false);
    }
  }, [authReady, uid]);

  useEffect(() => {
    if (activeTab === 'leaderboard' && authReady && uid) {
      void loadLeaderboard();
    }
  }, [activeTab, authReady, uid, loadLeaderboard]);

  const openAvatarPicker = useCallback(() => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    setAvatarPickerOpen(true);
  }, []);

  const handleSaveAvatar = useCallback(
    async (nextAvatar: string) => {
      const clean = sanitizeAvatarValue(nextAvatar);
      playerAvatarRef.current = clean;
      setPlayerAvatar(clean);
      try {
        localStorage.setItem(LOCAL_AVATAR_KEY, clean);
      } catch {
        // Ignore storage error
      }
      if (user && gdprConsent && antiSpamVerified) {
        await updatePlayerAvatar(
          user,
          sanitizeCallsign(callsign || user.displayName, 'PLAYER72'),
          clean,
          activeRoomId ? 'in_match' : 'lobby',
          activeRoomId || ''
        );
        if (activeTab === 'leaderboard') {
          void loadLeaderboard();
        }
      }
      setLobbyMessage('Аватарка обновлена — теперь она видна во всех 22 играх и рейтинге!');
    },
    [user, gdprConsent, antiSpamVerified, callsign, activeRoomId, activeTab, loadLeaderboard]
  );

  const handleToggleFavorite = useCallback(
    (gameId: string) => {
      soundEngine.unlock();
      soundEngine.playPowerup();
      setFavoriteGames((prev) => {
        const exists = prev.includes(gameId);
        const next = sanitizeFavoriteGames(
          exists ? prev.filter((id) => id !== gameId) : [gameId, ...prev]
        );
        try {
          localStorage.setItem(LOCAL_FAVORITE_GAMES_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        if (user && gdprConsent && antiSpamVerified) {
          void updatePlayerFavorites(
            user,
            sanitizeCallsign(callsign || user.displayName, 'PLAYER72'),
            next,
            activeRoomId ? 'in_match' : 'lobby',
            activeRoomId || ''
          ).catch(() => {
            // Keep local favorites on transient error
          });
        }
        return next;
      });
    },
    [user, gdprConsent, antiSpamVerified, callsign, activeRoomId]
  );

  const handleRunDailyAgent = useCallback(
    async (force: boolean, hint?: string) => {
      setAgentLoading(true);
      setAgentError(null);
      try {
        const res = await fetch('/api/daily-agent/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ force, hint: hint || undefined }),
        });
        const data = await readJsonSafely<{
          ok?: boolean;
          error?: string;
          game?: ForgedGameSpec;
          status?: DailyAgentStatus;
        }>(res);
        if (!data) {
          throw new Error(
            translateText(
              'Серверный API агента ещё не подключён на этом хостинге. Проверьте деплой Netlify Functions и переменную GEMINI_API_KEY в настройках сайта.',
              lang
            )
          );
        }
        if (!res.ok || !data.ok) {
          throw new Error(data.error || `Daily agent failed (${res.status})`);
        }
        if (data.status) {
          const merged = mergeForgedGameLists(BUNDLED_FORGED_GAMES, data.status.games);
          setDailyAgentStatus({ ...data.status, games: merged });
        }
        if (data.game) {
          if (user?.emailVerified && !savedToFirestoreIdsRef.current.has(data.game.id)) {
            void saveDailyForgedGame(user, data.game).then((ok) => {
              if (ok && data.game) savedToFirestoreIdsRef.current.add(data.game.id);
            });
          }
          if (force || hint) {
            setSelectedForgedId(data.game.id);
            triggerStinger((lang === 'en' ? data.game.titleEn : data.game.titleRu).toUpperCase());
            if (data.game.atariSong) {
              soundEngine.registerForgedSongs([data.game]);
              if (musicEnabledRef.current && !mutedRef.current) {
                handleTrackChange(data.game.id as MusicTrack);
              }
            }
          }
        }
      } catch (err) {
        setAgentError(err instanceof Error ? err.message : String(err));
      } finally {
        setAgentLoading(false);
      }
    },
    [user, lang, triggerStinger, handleTrackChange]
  );

  // Hydrate Daily Forged Games from bundled archive + backend + permanent Firestore archive on mount
  useEffect(() => {
    let cancelled = false;
    const bootstrapDailyAgent = async () => {
      try {
        const [apiRes, firestoreGames] = await Promise.all([
          fetch('/api/daily-agent/games')
            .then((r) => (r.ok ? readJsonSafely<DailyAgentStatus>(r) : null))
            .catch(() => null),
          fetchDailyForgedGames().catch(() => [] as ForgedGameSpec[]),
        ]);
        if (cancelled) return;

        for (const fg of firestoreGames) {
          savedToFirestoreIdsRef.current.add(fg.id);
        }

        let latestStatus: DailyAgentStatus | null =
          apiRes && typeof apiRes === 'object' && Array.isArray(apiRes.games) ? apiRes : null;

        const seedToSync = mergeForgedGameLists(BUNDLED_FORGED_GAMES, firestoreGames);
        if (latestStatus && seedToSync.length > 0) {
          try {
            const syncRes = await fetch('/api/daily-agent/sync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ games: seedToSync }),
            });
            const synced = syncRes.ok ? await readJsonSafely<DailyAgentStatus>(syncRes) : null;
            if (synced && Array.isArray(synced.games)) {
              latestStatus = synced;
            }
          } catch {
            // Fall through to client-side merge below
          }
        }

        const mergedList = mergeForgedGameLists(
          BUNDLED_FORGED_GAMES,
          latestStatus?.games ?? [],
          firestoreGames
        );

        if ((latestStatus || mergedList.length > 0) && !cancelled) {
          const finalStatus = buildFallbackAgentStatus(mergedList, latestStatus);
          soundEngine.registerForgedSongs(finalStatus.games);
          setDailyAgentStatus(finalStatus);
          dailyAutoTriggeredRef.current = true;
        }
      } catch {
        // Non-fatal
      }
    };
    void bootstrapDailyAgent();
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep soundEngine synchronized with all accumulated Atari chiptune songs
  useEffect(() => {
    if (forgedGames.length > 0) {
      soundEngine.registerForgedSongs(forgedGames);
    }
  }, [forgedGames]);

  // Persist ALL unsaved accumulated forged games to Firestore once a verified user is signed in
  useEffect(() => {
    if (!user?.emailVerified || forgedGames.length === 0) return;
    const unsaved = forgedGames.filter((g) => !savedToFirestoreIdsRef.current.has(g.id));
    if (unsaved.length === 0) return;
    let cancelled = false;
    void (async () => {
      for (const spec of unsaved) {
        if (cancelled) break;
        const ok = await saveDailyForgedGame(user, spec);
        if (ok) {
          savedToFirestoreIdsRef.current.add(spec.id);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, forgedGames]);

  const avatarDirectory = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of onlinePlayers) {
      if (p.avatar) map[p.uid] = p.avatar;
    }
    for (const r of leaderboard) {
      if (r.avatar && !map[r.uid]) map[r.uid] = r.avatar;
    }
    if (user?.uid && playerAvatar) {
      map[user.uid] = playerAvatar;
    }
    return map;
  }, [onlinePlayers, leaderboard, user, playerAvatar]);

  const handleSignIn = async () => {
    setLobbyMessage(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('unauthorized-domain')) {
        setLobbyMessage('Добавьте этот домен в Firebase Authorized Domains.');
      } else {
        setLobbyMessage('Не удалось войти через Google. Попробуйте ещё раз.');
      }
    }
  };

  const handleSignOut = async () => {
    if (activeRoom?.status === 'playing' && user) {
      try {
        await forfeitActiveOnlineRoom(activeRoom, user);
      } catch {
        // Ignore cleanup error
      }
    } else if (activeRoomId && activeRoom?.status === 'waiting') {
      try {
        await cancelWaitingRoom(activeRoomId);
      } catch {
        // Ignore cleanup error
      }
    }
    setActiveRoomId(null);
    setActiveRoom(null);
    await signOutUser();
  };

  const handleSaveCallsign = async () => {
    if (!user) return;
    const clean = sanitizeCallsign(callsign, 'PLAYER72');
    setCallsign(clean);
    try {
      await upsertPlayerPresence(user, clean, activeRoomId ? 'in_match' : 'lobby', activeRoomId || '');
      setLobbyMessage(`Позывной «${clean}» сохранён.`);
    } catch {
      setLobbyMessage('Не удалось сохранить позывной. Проверьте соединение с сетью.');
    }
  };

  const handlePublishReadySlot = async (
    targetScore: number,
    crazy: boolean,
    stake: number,
    gameId: ArcadeGameId,
    targetUid = ''
  ) => {
    if (!user) return;
    soundEngine.unlock();
    const cleanStake = Math.max(0, Math.min(100000, Math.round(stake)));
    if (cleanStake > myTokensRef.current) {
      setLobbyMessage(
        `Недостаточно токенов для ставки ${cleanStake.toLocaleString('ru-RU')} 🪙. Докупите пакет $10 = 10 000 🪙!`
      );
      openTokenShop('topup');
      return;
    }
    setLobbyMessage(null);
    try {
      const created = await createPongRoom(
        user,
        callsign,
        targetScore,
        crazy,
        cleanStake,
        gameId,
        targetUid
      );
      setActiveRoomId(created.roomId);
      setActiveRoom(created);
      await upsertPlayerPresence(user, callsign, 'lobby', created.roomId, {
        desiredStake: cleanStake,
        desiredGame: gameId,
      });
      setLobbyMessage(
        targetUid
          ? 'Вызов отправлен игроку! Как только он нажмёт «Принять», матч сразу начнётся.'
          : 'Вы в списке готовых игроков — любой может нажать на вас и сразу начать игру!'
      );
    } catch {
      setLobbyMessage('Не удалось опубликовать заявку. Проверьте интернет и попробуйте снова.');
    }
  };

  const handleJoinRoom = async (room: MatchRoom) => {
    if (!user || room.hostUid === user.uid) return;
    soundEngine.unlock();
    const requiredStake = room.stake || 0;
    if (requiredStake > myTokensRef.current) {
      setLobbyMessage(
        `Для игры с этим соперником нужно ${requiredStake.toLocaleString('ru-RU')} 🪙. Докупите токены ($10 = 10к)!`
      );
      openTokenShop('topup');
      return;
    }
    setLobbyMessage(null);
    try {
      await joinPongRoom(room.roomId, user, callsign);
      setActiveRoomId(room.roomId);
      await upsertPlayerPresence(user, callsign, 'in_match', room.roomId);
    } catch {
      setLobbyMessage('Игрок уже начал другой матч или снял заявку. Выберите другого соперника!');
    }
  };

  const handleCancelWaitingRoom = async () => {
    if (!user) return;
    const targetId =
      activeRoomId || publicRooms.find((r) => r.hostUid === user.uid && r.status === 'waiting')?.roomId;
    if (targetId) {
      try {
        await cancelWaitingRoom(targetId);
      } catch {
        // Ignore if already removed
      }
    }
    setActiveRoomId(null);
    setActiveRoom(null);
    await upsertPlayerPresence(user, callsign, 'lobby', '');
    setLobbyMessage('Заявка снята.');
  };

  const handleSyncHostState = useCallback(
    (state: {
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
    }) => {
      if (!activeRoom) return;
      void pushHostPongState(activeRoom.roomId, state);
    },
    [activeRoom]
  );

  const handleSyncGuestPaddle = useCallback(
    (guestY: number) => {
      if (!activeRoom) return;
      void pushGuestPaddleY(activeRoom.roomId, guestY);
    },
    [activeRoom]
  );

  const handleForfeitOnline = useCallback(
    (guestY: number) => {
      if (!activeRoom) return;
      void forfeitGuestPongRoom(activeRoom.roomId, activeRoom.hostUid, guestY);
    },
    [activeRoom]
  );

  const handleClaimDisconnectWin = useCallback(async (): Promise<boolean> => {
    if (!activeRoom || !user || activeRoom.status !== 'playing') return false;
    const role: 'host' | 'guest' | null =
      activeRoom.hostUid === user.uid
        ? 'host'
        : activeRoom.guestUid === user.uid
          ? 'guest'
          : null;
    if (!role) return false;
    return claimDisconnectVictory(activeRoom.roomId, role, user.uid);
  }, [activeRoom, user]);

  const handleRecordResult = useCallback(
    (result: {
      mode: GameMode;
      cpuDifficulty: CpuDifficulty;
      won: boolean;
      maxRally: number;
      playerScore: number;
      opponentScore: number;
    }) => {
      // Count played games toward 20 free games limit (then trigger QR II-Gor prank!)
      setGamesUsed((prev) => {
        const next = prev + 1;
        try {
          localStorage.setItem(GAMES_USED_KEY, String(next));
        } catch {
          // Ignore storage error
        }
        return next;
      });

      if (result.maxRally > localBestRally) {
        setLocalBestRally(result.maxRally);
        try {
          localStorage.setItem(LOCAL_BEST_RALLY_KEY, String(result.maxRally));
        } catch {
          // Ignore storage error
        }
      }
      // Universal Token Wagering & Rewards for ALL players (guests + signed-in) across all 16 games!
      if (result.mode !== 'online') {
        const beatIgor = result.mode === 'cpu' && result.cpuDifficulty === 'iigor' && result.won;
        const effectiveStake = Math.min(Math.max(0, Math.round(arenaStake)), myTokensRef.current);
        if (effectiveStake > 0) {
          const payout = result.won
            ? beatIgor
              ? Math.round(effectiveStake * 1.5)
              : effectiveStake
            : -effectiveStake;
          const gameLabel = selectedForgedGame
            ? lang === 'en'
              ? selectedForgedGame.titleEn
              : selectedForgedGame.titleRu
            : GAME_TITLES[selectedGame];
          void applyTokenDelta(
            payout,
            result.won ? 'wager_win' : 'wager_loss',
            result.won
              ? `Выигрыш ставки (${gameLabel}${beatIgor ? ' · И-И-горь x1.5' : ''})`
              : `Проигрыш ставки (${gameLabel})`
          );
          const msg = result.won
            ? `+${payout.toLocaleString('ru-RU')} 🪙 Выигрыш ставки${beatIgor ? ' (бонус И-И-горя x1.5!)' : '!'}`
            : `−${effectiveStake.toLocaleString('ru-RU')} 🪙 Ставка списана. Попробуйте реванш!`;
          setArenaStakeToast(msg);
          window.setTimeout(() => setArenaStakeToast((prev) => (prev === msg ? null : prev)), 4500);
        } else if (result.won) {
          const bonus = beatIgor ? 150 : 50;
          const winGameLabel = selectedForgedGame
            ? lang === 'en'
              ? selectedForgedGame.titleEn
              : selectedForgedGame.titleRu
            : GAME_TITLES[selectedGame];
          void applyTokenDelta(bonus, 'win', `Приз за победу (${winGameLabel})`);
        }
      }

      if (user) {
        const beatIgor = result.mode === 'cpu' && result.cpuDifficulty === 'iigor' && result.won;
        const ratingDelta = result.won
          ? beatIgor
            ? 250
            : result.mode === 'online'
              ? 180
              : 100
          : Math.min(120, 20 + result.maxRally * 2);

        void submitPongScore(user, callsign, {
          ratingDelta,
          won: result.won,
          beatIgor,
          rally: result.maxRally,
          avatar: playerAvatar,
        });
        void upsertPlayerPresence(
          user,
          callsign,
          activeRoomId ? 'in_match' : 'lobby',
          activeRoomId || '',
          {
            win: result.mode === 'online' && result.won,
            loss: result.mode === 'online' && !result.won,
            rally: result.maxRally,
            avatar: playerAvatar,
          }
        );
      }
    },
    [
      localBestRally,
      user,
      callsign,
      activeRoomId,
      playerAvatar,
      arenaStake,
      selectedGame,
      selectedForgedGame,
      lang,
      applyTokenDelta,
    ]
  );

  const handleExitOnlineMatch = async () => {
    if (activeRoom?.status === 'playing' && user) {
      try {
        await forfeitActiveOnlineRoom(activeRoom, user);
      } catch {
        // Non-fatal
      }
    }
    try {
      localStorage.removeItem(LOCAL_ACTIVE_MATCH_KEY);
    } catch {
      // Ignore storage error
    }
    setActiveRoomId(null);
    setActiveRoom(null);
    if (user) {
      await upsertPlayerPresence(user, callsign, 'lobby', '');
    }
  };

  const isAtari = theme === 'atari';
  const isNano = theme === 'nano';
  const isIgorTab = activeTab === 'iigor' || (activeTab === 'cpu' && cpuDifficulty === 'iigor');
  const isOnlineMatchActive = Boolean(
    activeTab === 'online' &&
      activeRoom &&
      (activeRoom.status === 'playing' || activeRoom.status === 'finished')
  );
  const remainingFree = Math.max(0, FREE_GAMES_LIMIT - gamesUsed);

  const shaderScene: MosaicScene = isIgorTab
    ? 'waves'
    : isAtari
      ? 'mosaic'
      : isNano
        ? 'waves'
        : 'prism';
  const shaderAccent: MosaicAccent = isIgorTab
    ? 'igor'
    : isAtari
      ? 'atari'
      : isNano
        ? 'lime'
        : 'ice';
  const shaderHex = !isAtari && !isIgorTab ? activeDesign.accentHex : undefined;

  const handleSelectNavTab = useCallback(
    (nextTab: NavTab) => {
      if (nextTab !== 'online' && activeRoom?.status === 'playing' && user) {
        void forfeitActiveOnlineRoom(activeRoom, user);
        setActiveRoomId(null);
        setActiveRoom(null);
        setLobbyMessage('Вы вышли из онлайн-матча — автоматическая победа присуждена сопернику.');
        void upsertPlayerPresence(user, callsign, 'lobby', '');
      }
      setActiveTab(nextTab);
      if (nextTab === 'iigor') {
        setCpuDifficulty('iigor');
        soundEngine.unlock();
        soundEngine.playIgorWarning();
        triggerStinger('РЕЖИМ И-И-ГОРЬ');
      } else {
        if (nextTab === 'cpu' && cpuDifficulty === 'iigor') {
          setCpuDifficulty('pro');
        }
        const labels: Record<NavTab, string> = {
          cpu: GAME_TITLES[selectedGame],
          iigor: 'РЕЖИМ И-И-ГОРЬ',
          local2p: 'ИГРА НА ДВОИХ',
          online: 'ОНЛАЙН 1 НА 1',
          leaderboard: 'ТАБЛИЦА РЕКОРДОВ',
        };
        triggerStinger(labels[nextTab]);
      }
    },
    [activeRoom, user, callsign, forfeitActiveOnlineRoom, cpuDifficulty, selectedGame, triggerStinger]
  );

  const heroTitle = isIgorTab
    ? 'РЕЖИМ И-И-ГОРЬ: ПЕРЕХВАТЫ, ЧИТЫ И 14 АВТОРСКИХ ИГР'
    : isAtari
      ? 'ATARI ARCADE — 22 ЛЕГЕНДАРНЫЕ ИГРЫ'
      : isNano
        ? `NANO BANANA 3 · ${nanoIndex + 1}/5 ${activeDesign.name.toUpperCase()}`
        : `СУПЕР МОДЕРН · ${activeDesign.name.toUpperCase()}`;
  const heroSubtitle = isAtari
    ? '14 хитов И-И-горя (Сквош 3D, Трон, Пинбол, Рогатка, Свет-Крой, Хоккей, Лазер, Тетрис-Дуэль, Сумо, Волейбол, Ралли, Магнит-Футбол, Башни, Хакер-Сетка) + 8 классик Atari'
    : `Арена: ${activeDesign.subtitle}`;

  return (
    <AvatarProvider
      playerAvatar={playerAvatar}
      openAvatarPicker={openAvatarPicker}
      avatarDirectory={avatarDirectory}
    >
    <div
      className={`relative min-h-screen flex flex-col transition-colors duration-300 ${
        isAtari ? 'text-[#f4efe6]' : 'text-slate-100'
      }`}
    >
      {/* Animated WebGL Mosaic Shader Background tuned to our project colors */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <MosaicShaderBackground
          scene={shaderScene}
          accent={shaderAccent}
          accentHex={shaderHex}
          interactive={!isMobile}
          height="100%"
        />
      </div>

      {/* Remotion-Style Kinetic Broadcast Wipe Stinger */}
      <MotionStinger
        triggerKey={stingerState.key}
        label={stingerState.label}
        accentHex={isAtari ? '#F59E0B' : activeDesign.accentHex}
        isIgor={isIgorTab}
      />

      {/* Full-Screen Wake Flash Overlay when Online Challenge is Accepted / Received */}
      {screenWakeFlash && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-50 pointer-events-none animate-pulse border-[6px] sm:border-[10px] border-emerald-400 bg-emerald-400/10 shadow-[inset_0_0_90px_rgba(52,211,153,0.55)]"
        />
      )}

      {/* High-Contrast Floating Match-Accepted Screen Activation Banner */}
      {matchAlertBanner && (
        <div
          role="alert"
          onClick={() => setMatchAlertBanner(null)}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-xl cursor-pointer rounded-2xl border-2 border-emerald-300 bg-emerald-950/95 px-5 py-3.5 shadow-[0_0_45px_rgba(16,185,129,0.65)] backdrop-blur-md transition-all"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400 text-slate-950 animate-bounce">
                <BellRing className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-black tracking-wide text-emerald-200">
                  {matchAlertBanner.title}
                </div>
                <div className="truncate text-xs text-white/90 font-medium">
                  {matchAlertBanner.subtitle}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMatchAlertBanner(null);
              }}
              className="rounded-lg p-1.5 text-emerald-200 hover:bg-emerald-800/70 hover:text-white cursor-pointer"
              aria-label="Закрыть оповещение"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Cross-Tab Floating Incoming Direct Challenge Alert (visible even while playing CPU / И-И-горь) */}
      {incomingDirectChallenges.length > 0 && activeTab !== 'online' && !isOnlineMatchActive && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 w-[92vw] max-w-md rounded-2xl border-2 border-amber-400 bg-[#140e08]/95 p-4 shadow-[0_0_40px_rgba(245,158,11,0.45)] backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-amber-300 mb-2">
            <Swords className="h-4 w-4 animate-pulse" />
            Вас вызвали в онлайн-игру!
          </div>
          <div className="space-y-2">
            {incomingDirectChallenges.slice(0, 2).map((room) => (
              <div
                key={room.roomId}
                className="flex items-center justify-between gap-3 rounded-xl bg-white/5 px-3 py-2"
              >
                <div className="min-w-0 text-xs text-slate-100">
                  <div className="font-bold truncate">{room.hostName}</div>
                  <div className="text-[11px] text-amber-200/90">
                    {GAME_TITLES[room.gameId]} ·{' '}
                    {room.stake > 0 ? `${room.stake.toLocaleString('ru-RU')} 🪙` : 'Без ставки'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('online');
                    void handleJoinRoom(room);
                  }}
                  className="shrink-0 rounded-lg bg-emerald-400 hover:bg-emerald-300 px-3.5 py-2 text-xs font-extrabold text-slate-950 cursor-pointer"
                >
                  Принять!
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Bar Contract: 3 zones — Wordmark | 5 Single-line Nav Links (md+) | 1 Primary Action */}
      <header
        className={`relative z-30 w-full border-b px-3.5 md:px-8 py-2.5 md:py-3.5 backdrop-blur-xl transition-colors ${
          isAtari
            ? 'bg-[#17120e]/85 border-[#3d2e20]'
            : 'bg-black/55'
        }`}
        style={!isAtari ? { borderColor: activeDesign.cabinetBorder } : undefined}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 md:gap-8">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectNavTab('cpu')}
              className={`min-h-[40px] inline-flex items-center gap-2 text-xs sm:text-sm md:text-base font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer ${
                isAtari ? 'font-arcade text-amber-400' : ''
              }`}
              style={!isAtari ? { color: activeDesign.accentHex } : undefined}
            >
              <img
                src="/favicon-192x192.png"
                alt="ATARI ARCADE 72"
                referrerPolicy="no-referrer"
                className="w-6 h-6 sm:w-7 sm:h-7 rounded-md shrink-0 shadow-[0_0_12px_rgba(245,158,11,0.35)]"
              />
              <span>ATARI ARCADE 72</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDocsModalTab('changelog');
                setDocsModalOpen(true);
              }}
              className={`px-2 py-0.5 rounded-md border text-[11px] font-mono-tabular font-bold transition-colors whitespace-nowrap cursor-pointer ${
                isAtari
                  ? 'border-[#5a432b] bg-[#241b13] text-amber-300 hover:border-amber-400'
                  : 'border-slate-700 bg-slate-900/90 text-cyan-300 hover:border-cyan-400'
              }`}
              title="Открыть историю версий и документацию проекта"
            >
              v{APP_VERSION}
            </button>
            <div
              data-no-i18n="1"
              className={`inline-flex items-center rounded-md border p-0.5 text-[11px] font-bold ${
                isAtari
                  ? 'border-[#5a432b] bg-[#1a140e]'
                  : 'border-slate-700 bg-slate-900/90'
              }`}
              title="Switch Language / Переключить язык (EN / RU)"
            >
              <Globe className="w-3 h-3 mx-1 text-slate-400 hidden sm:inline" />
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  setLang('en');
                }}
                className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                  lang === 'en'
                    ? isAtari
                      ? 'bg-amber-500 text-[#14100b]'
                      : 'bg-cyan-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  setLang('ru');
                }}
                className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                  lang === 'ru'
                    ? isAtari
                      ? 'bg-amber-500 text-[#14100b]'
                      : 'bg-cyan-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                RU
              </button>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 overflow-x-auto">
            {(
              [
                { id: 'cpu', label: 'Против ИИ' },
                { id: 'iigor', label: 'И-И-горь' },
                { id: 'local2p', label: 'На двоих' },
                { id: 'online', label: 'Онлайн 1 на 1' },
                { id: 'leaderboard', label: 'Рейтинг 🪙' },
              ] as Array<{ id: NavTab; label: string }>
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNavTab(item.id)}
                  className={`text-sm font-medium pb-0.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? item.id === 'iigor'
                        ? 'border-rose-400 text-rose-300 font-bold'
                        : isAtari
                          ? 'border-amber-400 text-amber-300'
                          : 'border-cyan-400 text-cyan-300'
                      : item.id === 'iigor'
                        ? 'border-transparent text-rose-300/80 hover:text-rose-200'
                        : 'border-transparent text-[#b8ab9b] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setAdminStatsOpen(true)}
                data-no-i18n="1"
                className={`min-h-[40px] px-2.5 sm:px-3 py-2 text-xs font-semibold rounded-lg border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isAtari
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200 hover:border-emerald-400 hover:bg-emerald-500/25'
                    : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:border-emerald-300 hover:bg-emerald-500/25'
                }`}
                title={lang === 'en' ? 'Owner Statistics (Admin Only)' : 'Статистика посещений и пользователей'}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{lang === 'en' ? 'Stats' : 'Статистика'}</span>
              </button>
            )}
            <PlayerAvatar
              avatar={playerAvatar}
              name={user ? callsign : 'Игрок 1'}
              size="sm"
              ringColor={isAtari ? '#f59e0b' : activeDesign.accentHex}
              onClick={() => setAvatarPickerOpen(true)}
              title="Нажмите, чтобы загрузить или сменить аватарку"
            />
            {user ? (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className={`min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isAtari
                    ? 'border-[#57422e] text-[#f4efe6] hover:border-amber-400'
                    : 'border-slate-700 text-slate-200 hover:border-cyan-400'
                }`}
                title="Выйти из аккаунта"
              >
                <span className="max-w-[96px] md:max-w-[110px] truncate">{callsign}</span>
                <LogOut className="w-3.5 h-3.5 opacity-75" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className={`min-h-[40px] px-3.5 md:px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isAtari
                    ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                    : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                }`}
              >
                Войти в онлайн
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content (pb-24 on mobile leaves room for Fixed Mobile Bottom Nav) */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-3 sm:px-4 md:px-8 py-3.5 md:py-5 pb-24 md:pb-6 space-y-3.5 md:space-y-5">
        <div className="space-y-3 md:space-y-4">
          {!isOnlineMatchActive && (
            <RemotionMotionHero
              theme={theme}
              activeDesign={activeDesign}
              isIgorTab={isIgorTab}
              isNano={isNano}
              nanoIndex={nanoIndex}
              isMobile={isMobile}
              imageSrc={isNano ? NANO_BANANA_MARQUEE_URL : MARQUEE_IMAGE_PATH}
              imageFailed={marqueeFailed}
              onImageError={() => setMarqueeFailed(true)}
              title={heroTitle}
              subtitle={heroSubtitle}
              localBestRally={localBestRally}
              myTokens={myTokens}
              remainingFree={remainingFree}
              freeGamesLimit={FREE_GAMES_LIMIT}
              prankUnlocked={prankUnlocked}
              motionKey={`${theme}_${nanoIndex}_${isIgorTab ? 'igor' : 'std'}_${activeTab}`}
              onOpenTokenShop={() => openTokenShop('topup')}
              onOpenPrankQr={() => setPrankOverlay('qr')}
            />
          )}

          {/* Theme + Music + SFX + CRT + Mute Deck (Bottom Sheet on Phone, Full Bar on Desktop) */}
          <AudioDeck
            theme={theme}
            onThemeChange={(nextTheme) => {
              handleThemeChange(nextTheme);
              triggerStinger(
                nextTheme === 'atari'
                  ? 'ATARI 1972'
                  : nextTheme === 'nano'
                    ? 'NANO BANANA 3'
                    : 'СУПЕР МОДЕРН'
              );
            }}
            modernDesign={activeDesign}
            onRegenerateModernDesign={regenerateModernDesign}
            nanoIndex={nanoIndex}
            onSelectNanoIndex={setNanoIndex}
            onCycleNanoDesign={cycleNanoDesign}
            track={track}
            onTrackChange={handleTrackChange}
            forgedGames={forgedGames}
            lang={lang}
            muted={muted}
            onToggleMute={handleToggleMute}
            musicEnabled={musicEnabled}
            onToggleMusic={handleToggleMusic}
            sfxEnabled={sfxEnabled}
            onToggleSfx={() => setSfxEnabled((v) => !v)}
            crtScanlines={crtScanlines}
            onToggleCrt={() => setCrtScanlines((v) => !v)}
          />
        </div>

        {/* 8-Game Atari Cartridge Selector + Match Settings */}
        {(activeTab === 'cpu' || activeTab === 'iigor' || activeTab === 'local2p') && (
          <div className="space-y-3 md:space-y-4">
            <GameSelector
              selectedGame={selectedGame}
              selectedForgedId={selectedForgedId}
              onSelectGame={(g) => {
                setSelectedForgedId(null);
                setSelectedGame(g);
                triggerStinger(GAME_TITLES[g]);
                if (theme === 'modern') regenerateModernDesign();
              }}
              onSelectForgedGame={(spec) => {
                setSelectedForgedId(spec.id);
                triggerStinger((lang === 'en' ? spec.titleEn : spec.titleRu).toUpperCase());
                if (spec.atariSong && musicEnabledRef.current && !mutedRef.current) {
                  soundEngine.registerForgedSongs([spec]);
                  handleTrackChange(spec.id as MusicTrack);
                }
                if (theme === 'modern') regenerateModernDesign();
              }}
              favoriteGames={favoriteGames}
              onToggleFavorite={handleToggleFavorite}
              forgedGames={forgedGames}
              agentStatus={dailyAgentStatus}
              agentLoading={agentLoading}
              agentError={agentError}
              onRunDailyAgent={(force, hint) => void handleRunDailyAgent(force, hint)}
              theme={theme}
              modernDesign={activeDesign}
              isIgorMode={isIgorTab}
            />

            <div className="flex flex-wrap items-center justify-between gap-4">
              {(Boolean(selectedForgedGame) ||
                selectedGame === 'pong' ||
                selectedGame === 'tron' ||
                (selectedGame === 'pinball' && activeTab === 'local2p') ||
                selectedGame === 'orbit' ||
                selectedGame === 'airhockey' ||
                selectedGame === 'laserduel' ||
                selectedGame === 'tetrisduel' ||
                selectedGame === 'mechasumo' ||
                selectedGame === 'cybervolley' ||
                selectedGame === 'glitchrally' ||
                selectedGame === 'magnetsoccer' ||
                selectedGame === 'cybertowers' ||
                selectedGame === 'circuitduel' ||
                selectedGame === 'tanks' ||
                selectedGame === 'bomberman' ||
                selectedGame === 'snake') ? (
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs text-[#b5a898] font-medium">Игра до побед:</span>
                  <div className="inline-flex flex-wrap items-center gap-1">
                    {[1, 3, 5, 7, 10, 15].map((pts) => (
                      <button
                        key={pts}
                        type="button"
                        onClick={() => setWinScore(pts)}
                        className={`px-2.5 py-1 text-xs font-mono-tabular font-semibold rounded-md border transition-colors cursor-pointer ${
                          winScore === pts
                            ? isAtari
                              ? 'bg-amber-500 border-amber-400 text-[#14100b]'
                              : 'bg-cyan-500 border-cyan-400 text-slate-950'
                            : isAtari
                              ? 'border-[#4a3928] text-[#cfc5b7] hover:border-amber-400'
                              : 'border-slate-700 text-slate-300 hover:border-cyan-400'
                        }`}
                      >
                        {pts}
                      </button>
                    ))}
                    <div
                      className={`inline-flex items-center rounded-md border overflow-hidden ml-1 ${
                        isAtari
                          ? 'border-[#4a3928] bg-[#17120e]'
                          : 'border-slate-700 bg-slate-900'
                      }`}
                    >
                      <button
                        type="button"
                        aria-label="Уменьшить количество побед"
                        onClick={() => setWinScore((v) => Math.max(1, v - 1))}
                        className="px-2 py-1 text-xs font-bold text-[#cfc5b7] hover:bg-white/10 cursor-pointer"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={winScore}
                        aria-label="Любое количество побед от 1 до 99"
                        onChange={(e) => {
                          const parsed = parseInt(e.target.value, 10);
                          if (!Number.isNaN(parsed)) {
                            setWinScore(Math.max(1, Math.min(99, parsed)));
                          }
                        }}
                        className="w-11 py-1 bg-transparent text-center text-xs font-mono-tabular font-bold text-amber-300 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        aria-label="Увеличить количество побед"
                        onClick={() => setWinScore((v) => Math.min(99, v + 1))}
                        className="px-2 py-1 text-xs font-bold text-[#cfc5b7] hover:bg-white/10 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-[#b5a898]">
                  {isIgorTab
                    ? `Босс-режим: ${IGOR_WIN_RULES[selectedGame].winCondition(winScore)}`
                    : 'Уровни и скорость ускоряются автоматически по ходу игры'}
                </div>
              )}

              {(activeTab === 'cpu' || activeTab === 'iigor') && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[#b5a898] font-medium">Сложность:</span>
                  <div
                    className={`inline-flex items-center p-1 rounded-lg ${
                      isAtari
                        ? 'bg-[#17120e] border border-[#3e3022]'
                        : 'bg-slate-900 border border-slate-800'
                    }`}
                  >
                    {(
                      [
                        { id: 'easy', label: 'Новичок' },
                        { id: 'pro', label: 'Аркадный' },
                        { id: 'master', label: 'Мастер' },
                        { id: 'iigor', label: 'И-И-горь' },
                      ] as Array<{ id: CpuDifficulty; label: string }>
                    ).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setCpuDifficulty(d.id);
                          setActiveTab(d.id === 'iigor' ? 'iigor' : 'cpu');
                          if (d.id === 'iigor') {
                            soundEngine.unlock();
                            soundEngine.playIgorWarning();
                          }
                        }}
                        className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          cpuDifficulty === d.id
                            ? d.id === 'iigor'
                              ? 'bg-rose-500 text-white'
                              : isAtari
                                ? 'bg-amber-500 text-[#14100b]'
                                : 'bg-cyan-500 text-slate-950'
                            : d.id === 'iigor'
                              ? 'text-rose-300 hover:text-rose-200'
                              : 'text-[#b5a898] hover:text-white'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Universal Token Wagering Bar — Available to EVERYONE (Guests & Signed-in) across all 16 games! */}
            <div
              className={`px-3.5 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2.5 text-xs ${
                isAtari
                  ? 'bg-[#17120e]/90 border-[#4a3928]'
                  : 'bg-slate-950/75 border-amber-500/30'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-amber-300 whitespace-nowrap">
                  <Coins className="w-4 h-4" />
                  Ставка на матч:
                </span>
                <div className="inline-flex flex-wrap items-center gap-1">
                  {[0, 100, 500, 1000, 2500, 5000].map((st) => {
                    const cantAfford = st > myTokens;
                    const active = Math.min(arenaStake, myTokens) === st && (st > 0 || arenaStake === 0);
                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={cantAfford}
                        onClick={() => setArenaStake(st)}
                        className={`px-2 py-1 rounded-md border font-mono-tabular font-semibold transition-colors cursor-pointer disabled:opacity-35 ${
                          active
                            ? 'bg-amber-500 border-amber-400 text-[#14100b]'
                            : 'border-white/15 text-slate-300 hover:border-amber-400'
                        }`}
                      >
                        {st === 0 ? 'Без ставки' : `${st.toLocaleString('ru-RU')} 🪙`}
                      </button>
                    );
                  })}
                  <input
                    type="number"
                    min={0}
                    max={Math.max(0, myTokens)}
                    step={100}
                    value={Math.min(arenaStake, myTokens)}
                    aria-label="Своя ставка в токенах"
                    onChange={(e) => {
                      const parsed = parseInt(e.target.value, 10);
                      if (!Number.isNaN(parsed)) {
                        setArenaStake(Math.max(0, Math.min(myTokens, parsed)));
                      }
                    }}
                    className="w-20 px-2 py-1 rounded-md border border-white/15 bg-black/40 text-center font-mono-tabular font-bold text-amber-300 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono-tabular text-[#d5c8b6]">
                  Банк: <strong className="text-amber-300">{myTokens.toLocaleString('ru-RU')} 🪙</strong>
                  {isIgorTab && arenaStake > 0 && (
                    <span className="ml-1.5 text-rose-300 font-bold">· Босс x1.5</span>
                  )}
                </span>
                {myTokens < 500 && (
                  <button
                    type="button"
                    onClick={handleClaimFreeTokens}
                    className="px-2.5 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer whitespace-nowrap"
                  >
                    +1 000 🪙 Бесплатно
                  </button>
                )}
              </div>
            </div>

            {arenaStakeToast && (
              <div className="px-3.5 py-2 rounded-xl border border-amber-400/50 bg-amber-500/15 text-amber-200 text-xs sm:text-sm font-semibold flex items-center justify-between gap-2">
                <span>{arenaStakeToast}</span>
                <button
                  type="button"
                  onClick={() => setArenaStakeToast(null)}
                  className="text-amber-300 hover:text-white cursor-pointer"
                  aria-label="Закрыть уведомление"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Explicit Boss II-Gor Win Condition Strip (Crystal clear for all 14 games!) */}
        {(activeTab === 'cpu' || activeTab === 'iigor') && isIgorTab && (
          <div className="px-4 py-2.5 rounded-xl border border-amber-400/45 bg-gradient-to-r from-[#241216]/90 via-[#1a0d12]/90 to-[#1f170c]/90 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm min-w-0">
              <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="font-bold text-amber-300 whitespace-nowrap">
                Условие победы над И-И-горем:
              </span>
              <span className="text-white font-semibold">
                {selectedForgedGame
                  ? `${lang === 'en' ? 'Beat Boss Ee-Ee-gor to' : 'Обыграй босса И-И-горя до'} ${winScore} — ${lang === 'en' ? selectedForgedGame.rulesEn : selectedForgedGame.rulesRu}`
                  : IGOR_WIN_RULES[selectedGame].winCondition(winScore)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setDocsModalTab('docs');
                setDocsModalOpen(true);
              }}
              className="px-2.5 py-1 rounded-lg border border-amber-400/45 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Все 22 правила и финты
            </button>
          </div>
        )}

        {/* Purchasable II-Gor Special Effects Control Strip */}
        {(activeTab === 'cpu' || activeTab === 'iigor') && isIgorTab && (
          <div className="p-3.5 rounded-xl border border-rose-500/45 bg-gradient-to-r from-rose-950/60 via-[#1a0d14]/80 to-amber-950/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-200">
                <Sparkles className="w-4 h-4 text-amber-300" />
                Спецэффекты И-И-горя:
              </span>
              {ownedIgorEffects.length === 0 ? (
                <span className="text-xs text-rose-200/80">
                  Усильте арену молниями, золотым щитом, плазмой и короной босса за токены!
                </span>
              ) : (
                IGOR_EFFECT_CATALOG.filter((fx) => ownedIgorEffects.includes(fx.id)).map((fx) => {
                  const isActive = activeIgorEffects.includes(fx.id);
                  return (
                    <button
                      key={fx.id}
                      type="button"
                      onClick={() => handleToggleIgorEffect(fx.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-200'
                          : 'bg-black/35 border-white/15 text-slate-300 hover:border-white/35'
                      }`}
                    >
                      {fx.id === 'neon_storm' && <Zap className="w-3 h-3 text-cyan-300" />}
                      {fx.id === 'golden_shield' && <Shield className="w-3 h-3 text-amber-300" />}
                      {fx.id === 'turbo_overdrive' && <Flame className="w-3 h-3 text-rose-300" />}
                      {fx.id === 'boss_crusher' && <Crown className="w-3 h-3 text-emerald-300" />}
                      {fx.badge} {isActive ? 'ВКЛ' : 'ВЫКЛ'}
                    </button>
                  );
                })
              )}
            </div>
            <button
              type="button"
              onClick={() => openTokenShop('igor_fx')}
              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-rose-500 to-amber-500 hover:brightness-110 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Докупить спецэффекты ({ownedIgorEffects.length}/{IGOR_EFFECT_CATALOG.length})
            </button>
          </div>
        )}

        {/* Active Arcade Arena for Selected Game (VS CPU / II-Gor / Local 2P) */}
        {(activeTab === 'cpu' || activeTab === 'iigor' || activeTab === 'local2p') && (
          <div className="space-y-3">
          <div
            ref={arenaStageRef}
            className={`relative rounded-2xl transition-all duration-300 ${
              isIgorTab && activeIgorEffects.length > 0
                ? [
                    'p-1.5',
                    activeIgorEffects.includes('boss_crusher')
                      ? 'ring-2 ring-emerald-400/80 shadow-[0_0_45px_rgba(16,185,129,0.28)]'
                      : '',
                    activeIgorEffects.includes('golden_shield')
                      ? 'ring-2 ring-amber-400/80 shadow-[0_0_40px_rgba(245,158,11,0.32)]'
                      : '',
                    activeIgorEffects.includes('neon_storm')
                      ? 'shadow-[0_0_50px_rgba(34,211,238,0.32)] bg-gradient-to-br from-cyan-500/20 via-transparent to-fuchsia-500/20'
                      : '',
                    activeIgorEffects.includes('turbo_overdrive')
                      ? 'bg-gradient-to-r from-rose-600/30 via-amber-500/20 to-rose-600/30 ring-2 ring-rose-500/75 shadow-[0_0_50px_rgba(244,63,94,0.38)]'
                      : '',
                  ].join(' ')
                : ''
            }`}
          >
            {isIgorTab && activeIgorEffects.length > 0 && (
              <div className="pointer-events-none mb-2 px-3 py-1.5 rounded-lg bg-black/55 border border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
                <span className="text-amber-300 font-bold">
                  АКТИВНЫЕ СПЕЦЭФФЕКТЫ И-И-ГОРЯ:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {activeIgorEffects.includes('neon_storm') && (
                    <span className="text-cyan-300">⚡ НЕОН-ШТОРМ</span>
                  )}
                  {activeIgorEffects.includes('golden_shield') && (
                    <span className="text-amber-300">🛡 ЗОЛОТОЙ ЩИТ</span>
                  )}
                  {activeIgorEffects.includes('turbo_overdrive') && (
                    <span className="text-rose-300">🔥 ПЛАЗМА-ПЕРЕГРУЗКА</span>
                  )}
                  {activeIgorEffects.includes('boss_crusher') && (
                    <span className="text-emerald-300">👑 КОРОНА БОССА</span>
                  )}
                </div>
              </div>
            )}
            {selectedForgedGame ? (
              <DailyForgeArena
                key={selectedForgedGame.id}
                spec={selectedForgedGame}
                mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                theme={theme}
                modernDesign={activeDesign}
                crtScanlines={crtScanlines}
                winScore={winScore}
                cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                playerName={user ? callsign : 'Игрок 1'}
                isFavorite={favoriteGames.includes(selectedForgedGame.id)}
                onToggleFavorite={() => handleToggleFavorite(selectedForgedGame.id)}
                onExitGame={() => {
                  setSelectedForgedId(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onRematchStart={regenerateModernDesign}
                onRegenerateModernDesign={regenerateModernDesign}
                onRecordResult={handleRecordResult}
              />
            ) : (
              <>
                {selectedGame === 'squash3d' && (
                  <Squash3DArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'tron' && (
                  <TronArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'pinball' && (
                  <PinballArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'orbit' && (
                  <OrbitArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'qix' && (
                  <QixArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    myTokens={myTokens}
                    onSpendTokens={handleSpendTokensSync}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'airhockey' && (
                  <AirHockeyArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'laserduel' && (
                  <LaserDuelArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'tetrisduel' && (
                  <TetrisDuelArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'mechasumo' && (
                  <MechaSumoArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'cybervolley' && (
                  <CyberVolleyArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'glitchrally' && (
                  <GlitchRallyArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'magnetsoccer' && (
                  <MagnetSoccerArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'cybertowers' && (
                  <CyberTowersArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'circuitduel' && (
                  <CircuitDuelArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'pong' && (
                  <PongArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                    onOpenTokenShop={() => openTokenShop('topup')}
                  />
                )}
                {selectedGame === 'tanks' && (
                  <TanksArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'bomberman' && (
                  <BombermanArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'pacman' && (
                  <PacManArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'asteroids' && (
                  <AsteroidsArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'breakout' && (
                  <BreakoutArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'invaders' && (
                  <InvadersArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
                {selectedGame === 'snake' && (
                  <SnakeArena
                    mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                    theme={theme}
                    modernDesign={activeDesign}
                    crtScanlines={crtScanlines}
                    winScore={winScore}
                    cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                    playerName={user ? callsign : 'Игрок 1'}
                    onRematchStart={regenerateModernDesign}
                    onRegenerateModernDesign={regenerateModernDesign}
                    onRecordResult={handleRecordResult}
                  />
                )}
              </>
            )}
          </div>

          <GameControlsBar
            gameId={selectedGame}
            forgedGame={selectedForgedGame}
            mode={activeTab === 'local2p' ? 'local2p' : activeTab === 'iigor' ? 'iigor' : 'cpu'}
            theme={theme}
            modernDesign={activeDesign}
            lang={lang}
            mousePilotEnabled={mousePilotEnabled}
            onToggleMousePilot={() => setMousePilotEnabled((v) => !v)}
          />

          <GameCommentsPanel
            gameId={selectedForgedGame ? selectedForgedGame.id : selectedGame}
            gameTitle={
              selectedForgedGame
                ? lang === 'en'
                  ? selectedForgedGame.titleEn
                  : selectedForgedGame.titleRu
                : GAME_TITLES[selectedGame]
            }
            user={user}
            callsign={callsign}
            playerAvatar={playerAvatar}
            theme={theme}
            modernDesign={activeDesign}
            captchaVerified={captchaVerified}
            onCaptchaVerified={handleCaptchaVerified}
            onRequestSignIn={() => void handleSignIn()}
          />
          </div>
        )}

        {/* Active Online 1v1 Pong Match */}
        {activeTab === 'online' && isOnlineMatchActive && activeRoom && (
          <div ref={onlineArenaRef}>
            <PongArena
              mode="online"
              theme={theme}
              modernDesign={activeDesign}
              crtScanlines={crtScanlines}
              winScore={activeRoom.winScore}
              cpuDifficulty="pro"
              playerName={callsign}
              onlineRoom={activeRoom}
              myUid={user?.uid}
              onRegenerateModernDesign={regenerateModernDesign}
              onSyncHostState={handleSyncHostState}
              onSyncGuestPaddle={handleSyncGuestPaddle}
              onForfeitOnline={handleForfeitOnline}
              onClaimDisconnectWin={handleClaimDisconnectWin}
              onRecordResult={handleRecordResult}
              onExitOnlineMatch={() => void handleExitOnlineMatch()}
              onOpenTokenShop={() => openTokenShop('topup')}
            />
          </div>
        )}

        {/* Zero-Code Live Player List, Anti-Spam, GDPR & Leaderboard */}
        {(activeTab === 'leaderboard' || (activeTab === 'online' && !isOnlineMatchActive)) && (
          <OnlineLobby
            theme={theme}
            user={user}
            authReady={authReady}
            gdprConsent={gdprConsent}
            antiSpamVerified={antiSpamVerified}
            onAcceptGdprAndAntiSpam={handleAcceptGdprAndAntiSpam}
            onDeleteGdprData={handleDeleteGdprData}
            callsign={callsign}
            myAvatar={playerAvatar}
            onOpenAvatarPicker={() => setAvatarPickerOpen(true)}
            onCallsignChange={setCallsign}
            onSaveCallsign={() => void handleSaveCallsign()}
            onSignIn={handleSignIn}
            myTokens={myTokens}
            myDesiredStake={myDesiredStake}
            myDesiredGame={myDesiredGame}
            onUpdateMyLobbyPrefs={handleUpdateMyLobbyPrefs}
            onOpenTokenShop={() => openTokenShop('topup')}
            onClaimFreeTokens={handleClaimFreeTokens}
            onStartLossSim={(stakeArg) => {
              setLossSimStake(stakeArg ?? Math.min(2500, Math.max(500, myTokens)));
              setLossSimOpen(true);
            }}
            onlinePlayers={onlinePlayers}
            publicRooms={publicRooms}
            activeRoom={activeRoom}
            onPublishReadySlot={handlePublishReadySlot}
            onJoinRoom={handleJoinRoom}
            onCancelWaitingRoom={handleCancelWaitingRoom}
            leaderboard={leaderboard}
            loadingLeaderboard={loadingLeaderboard}
            onRefreshLeaderboard={() => void loadLeaderboard()}
            statusMessage={lobbyMessage}
            modeView={activeTab === 'leaderboard' ? 'leaderboard' : 'online'}
            notifPermission={notifPermission}
            onRequestNotifications={() => void handleRequestNotifications()}
            onTestMatchSignal={() =>
              triggerOnlineScreenActivation({
                rivalName: 'СОПЕРНИК-72',
                stake: myDesiredStake,
                gameTitle: GAME_TITLES[myDesiredGame],
                isTest: true,
              })
            }
          />
        )}
      </main>

      {/* Clean Quiet Footer (Desktop & above mobile bottom nav) */}
      <footer
        className={`relative z-10 w-full border-t px-4 md:px-8 py-4 pb-24 md:pb-4 mt-6 backdrop-blur-md ${
          isAtari
            ? 'bg-[#120e0b]/75 border-[#33271b] text-[#9b8e7e]'
            : 'bg-slate-950/65 border-slate-800/80 text-slate-400'
        }`}
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          <span>
            Atari Arcade <strong className="font-mono-tabular text-amber-300">v{APP_VERSION}</strong> · 22 игры (14 авторских хитов И-И-горя + 8 классик) · Atari 1972 / Супер Модерн / Nano Banana 3
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setDocsModalTab('changelog');
                setDocsModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors underline underline-offset-4 cursor-pointer"
            >
              <Tag className="w-3.5 h-3.5" />
              Версии и документация (v{APP_VERSION})
            </button>
          </div>
        </div>
      </footer>

      {/* Dedicated Mobile Thumb-Zone Bottom Navigation (< 768px) */}
      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectNavTab}
        theme={theme}
        modernDesign={activeDesign}
      />

      {isAdmin && (
        <AdminStatsModal
          open={adminStatsOpen}
          isAdmin={isAdmin}
          theme={theme}
          onClose={() => setAdminStatsOpen(false)}
        />
      )}

      <VersionDocsModal
        open={docsModalOpen}
        initialTab={docsModalTab}
        theme={theme}
        winScore={winScore}
        selectedGame={selectedGame}
        forgedGames={forgedGames}
        agentStatus={dailyAgentStatus}
        onClose={() => setDocsModalOpen(false)}
      />

      <TokenShopModal
        open={tokenShopOpen}
        initialTab={tokenShopTab}
        theme={theme}
        tokens={myTokens}
        ownedEffects={ownedIgorEffects}
        activeEffects={activeIgorEffects}
        ledger={tokenLedger}
        onClose={() => setTokenShopOpen(false)}
        onTopUp={handleTopUpTokens}
        onBuyEffect={handleBuyIgorEffect}
        onToggleEffect={handleToggleIgorEffect}
      />

      <AvatarPickerModal
        open={avatarPickerOpen}
        theme={theme}
        playerName={user ? callsign : 'Игрок 1'}
        currentAvatar={playerAvatar}
        googlePhotoUrl={resolvedGooglePhotoUrl}
        isSignedIn={Boolean(user)}
        onRequestSignIn={handleSignIn}
        onSaveAvatar={handleSaveAvatar}
        onClose={() => setAvatarPickerOpen(false)}
      />

      <OnlineLossSimModal
        open={lossSimOpen}
        theme={theme}
        playerName={user ? callsign : 'Игрок 1'}
        currentTokens={myTokens}
        initialStake={lossSimStake}
        onClose={() => setLossSimOpen(false)}
        onCommitLoss={handleCommitLossSim}
        onOpenTokenShop={() => openTokenShop('topup')}
      />

      {prankOverlay !== 'none' && (
        <CoinPaywallPrank
          mode={prankOverlay}
          gamesUsed={gamesUsed}
          freeLimit={FREE_GAMES_LIMIT}
          onOpenReveal={() => setPrankOverlay('reveal')}
          onUnlockUnlimited={handleUnlockUnlimited}
          onClosePreview={() => setPrankOverlay('none')}
          canClosePreview={prankUnlocked || gamesUsed < FREE_GAMES_LIMIT}
        />
      )}
    </div>
    </AvatarProvider>
  );
};

export default App;
